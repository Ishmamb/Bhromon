import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import * as XLSX from 'xlsx';
import { db, initDb, saveDb, type UserRecord } from './server/db.ts';

// Use a private configured secret, or an ephemeral random secret for local use.
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

interface AuthRequest extends Request {
  user?: UserRecord;
}

function sanitizeUser(u: UserRecord) {
  const { passwordHash: _, visitedCountryCodes: _legacyCountries, ...rest } = u;
  return rest;
}

function attachUser(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.cookies?.bv_token || req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
      const found = db.users.find((u) => u.id === payload.userId);
      if (found) req.user = found;
    } catch {
      // Invalid or expired token
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

async function startServer() {
  await initDb();
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  // Serialize API requests around the existing in-memory read cache so
  // no request observes a change before the SQLite transaction commits.
  let queue = Promise.resolve();
  app.use('/api', (_req, res, next) => {
    const previous = queue;
    let release: () => void;
    queue = new Promise<void>(resolve => { release = resolve; });
    previous.then(() => {
      if (res.destroyed) { release(); return; }
      res.once('finish', release);
      res.once('close', release);
      next();
    }).catch(next);
  });
  app.use(attachUser);

  app.use('/public', express.static(path.resolve(process.cwd(), 'public')));
  app.use('/src/assets', express.static(path.resolve(process.cwd(), 'src/assets')));

  function writeHandler(handler: (req: AuthRequest, res: Response) => Promise<void>) {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
      handler(req, res).catch(next);
    };
  }

  // --- AUTH ---
  app.post('/api/auth/register', writeHandler(async (req: Request, res: Response) => {
    const { email, name, password } = req.body;
    if (!email || !name || !password || String(password).length < 6) {
      res.status(400).json({ error: 'Valid name, email, and password (min 6 chars) required' });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    const newUser: UserRecord = {
      id: `user-${Date.now()}`,
      email: normalizedEmail,
      name: String(name).trim(),
      passwordHash: bcrypt.hashSync(String(password), 10),
      role: 'USER',
      preferredLang: 'en',
      savedDestinationIds: [],
      savedFoodIds: [],
      visitedDistrictIds: [],
      visitedCountryCodes: [], // Legacy database field retained for compatibility.
      passportStamps: [],
    };
    db.users.push(newUser);
    await saveDb('users');

    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('bv_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400 * 1000 });
    res.status(201).json({ user: sanitizeUser(newUser), token });
  }));

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }
    const found = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!found || !bcrypt.compareSync(String(password), found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = jwt.sign({ userId: found.id }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('bv_token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 86400 * 1000 });
    res.json({ user: sanitizeUser(found), token });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie('bv_token');
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(req.user) });
  });

  app.patch('/api/auth/profile', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const { name, preferredLang } = req.body;
    if (name && String(name).trim()) req.user!.name = String(name).trim();
    if (preferredLang === 'en' || preferredLang === 'bn') req.user!.preferredLang = preferredLang;
    await saveDb('users');
    res.json({ user: sanitizeUser(req.user!) });
  }));

  function findDistrictRecord(identifier?: string) {
    if (!identifier) return undefined;
    const raw = String(identifier).trim();
    const lower = raw.toLowerCase();
    const clean = lower.replace(/^dist-/, '').replace(/[^a-z0-9]/g, '');

    return db.districts.find((d) => {
      if (d.id === raw || d.id === `dist-${raw}`) return true;
      if (d.id.toLowerCase() === lower || d.id.toLowerCase() === `dist-${lower}`) return true;
      const dClean = d.id.toLowerCase().replace(/^dist-/, '').replace(/[^a-z0-9]/g, '');
      if (dClean && clean && dClean === clean) return true;
      const nameClean = d.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (nameClean && clean && nameClean === clean) return true;
      if (d.name.toLowerCase() === lower || d.nameBn === raw) return true;
      return false;
    });
  }

  function findDestinationRecord(identifier?: string) {
    if (!identifier) return undefined;
    const raw = String(identifier).trim();
    const lower = raw.toLowerCase();
    const clean = lower.replace(/^dest-/, '').replace(/[^a-z0-9]/g, '');

    return db.destinations.find((d) => {
      if (d.id === raw || d.id === `dest-${raw}`) return true;
      if (d.id.toLowerCase() === lower || d.id.toLowerCase() === `dest-${lower}`) return true;
      const dClean = d.id.toLowerCase().replace(/^dest-/, '').replace(/[^a-z0-9]/g, '');
      if (dClean && clean && dClean === clean) return true;
      const nameClean = d.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (nameClean && clean && nameClean === clean) return true;
      if (d.name.toLowerCase() === lower || d.nameBn === raw) return true;
      return false;
    });
  }

  // --- DIVISIONS & DISTRICTS ---
  app.get('/api/divisions', (_req: Request, res: Response) => {
    res.json(db.divisions);
  });

  app.get('/api/districts', (req: Request, res: Response) => {
    const { divisionId, q, id } = req.query;
    if (id && String(id).trim()) {
      const district = findDistrictRecord(String(id));
      if (!district) {
        res.status(404).json({ error: 'District not found' });
        return;
      }
      const division = db.divisions.find((div) => div.id === district.divisionId);
      const destinations = db.destinations.filter((dest) => dest.districtId === district.id && dest.published);
      const foods = db.foods.filter((f) => f.districtId === district.id);
      const nearby = db.districts
        .filter((d) => d.divisionId === district.divisionId && d.id !== district.id)
        .slice(0, 4);
      res.json({ ...district, division, destinations, foods, nearby });
      return;
    }

    let list = db.districts;
    if (divisionId && divisionId !== 'all') {
      list = list.filter((d) => d.divisionId === divisionId);
    }
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(term) ||
          d.nameBn.includes(term) ||
          d.mainAttraction.toLowerCase().includes(term)
      );
    }
    const enriched = list.map((d) => ({
      ...d,
      destinationCount: db.destinations.filter((dest) => dest.districtId === d.id && dest.published).length,
    }));
    res.json(enriched);
  });

  app.get('/api/districts/:id', (req: Request, res: Response) => {
    const district = findDistrictRecord(req.params.id);
    if (!district) {
      res.status(404).json({ error: 'District not found' });
      return;
    }
    const division = db.divisions.find((div) => div.id === district.divisionId);
    const destinations = db.destinations.filter((dest) => dest.districtId === district.id && dest.published);
    const foods = db.foods.filter((f) => f.districtId === district.id);
    const nearby = db.districts
      .filter((d) => d.divisionId === district.divisionId && d.id !== district.id)
      .slice(0, 4);
    res.json({ ...district, division, destinations, foods, nearby });
  });

  // --- DESTINATIONS ---
  app.get('/api/destinations', (req: Request, res: Response) => {
    const { districtId, divisionId, category, popular, hiddenGem, q, id } = req.query;
    if (id && String(id).trim()) {
      const dest = findDestinationRecord(String(id));
      if (!dest) {
        res.status(404).json({ error: 'Destination not found' });
        return;
      }
      const district = db.districts.find((d) => d.id === dest.districtId);
      res.json({ ...dest, district });
      return;
    }

    let list = db.destinations.filter((d) => d.published);
    if (districtId && districtId !== 'all') {
      list = list.filter((d) => d.districtId === districtId);
    }
    if (divisionId && divisionId !== 'all') {
      const distIds = new Set(db.districts.filter((dist) => dist.divisionId === divisionId).map((dist) => dist.id));
      list = list.filter((d) => distIds.has(d.districtId));
    }
    if (category && category !== 'All') {
      list = list.filter((d) => d.category.toLowerCase() === String(category).toLowerCase());
    }
    if (popular === 'true') list = list.filter((d) => d.isPopular);
    if (hiddenGem === 'true') list = list.filter((d) => d.isHiddenGem);
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(term) ||
          d.nameBn.includes(term) ||
          d.category.toLowerCase().includes(term)
      );
    }
    const enriched = list.map((d) => {
      const dist = db.districts.find((x) => x.id === d.districtId);
      return {
        ...d,
        districtName: dist?.name || '',
        districtNameBn: dist?.nameBn || '',
        divisionId: dist?.divisionId || '',
      };
    });
    res.json(enriched);
  });

  app.get('/api/destinations/:id', (req: Request, res: Response) => {
    const dest = findDestinationRecord(req.params.id);
    if (!dest) {
      res.status(404).json({ error: 'Destination not found' });
      return;
    }
    const district = db.districts.find((d) => d.id === dest.districtId);
    res.json({ ...dest, district });
  });

  // --- FOODS & PRODUCTS ---
  app.get('/api/foods', (req: Request, res: Response) => {
    const { districtId, type, q, id } = req.query;
    if (id && String(id).trim()) {
      const food = db.foods.find((f) => f.id === String(id).trim());
      if (!food) {
        res.status(404).json({ error: 'Food item not found' });
        return;
      }
      const dist = db.districts.find((d) => d.id === food.districtId);
      res.json({ ...food, districtName: dist?.name || '', districtNameBn: dist?.nameBn || '' });
      return;
    }

    let list = db.foods;
    if (districtId && districtId !== 'all') list = list.filter((f) => f.districtId === districtId);
    if (type && type !== 'All') list = list.filter((f) => f.type === type);
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      list = list.filter((f) => {
        const d = db.districts.find(d => d.id === f.districtId);
        return f.name.toLowerCase().includes(term) || f.nameBn.includes(term)
          || (d?.name || '').toLowerCase().includes(term) || (d?.nameBn || '').includes(term);
      });
    }
    const enriched = list.map((f) => {
      const dist = db.districts.find((d) => d.id === f.districtId);
      return { ...f, districtName: dist?.name || '', districtNameBn: dist?.nameBn || '' };
    });
    res.json(enriched);
  });

  // --- TRAINS ---
  app.get('/api/trains', (req: Request, res: Response) => {
    const { from, to, sort } = req.query;
    let list = [...db.trains];
    if (from && from !== 'All') {
      list = list.filter((t) => t.fromStation.toLowerCase() === String(from).toLowerCase());
    }
    if (to && to !== 'All') {
      list = list.filter((t) => t.toStation.toLowerCase() === String(to).toLowerCase());
    }
    if (sort === 'duration') {
      list.sort((a, b) => a.durationMins - b.durationMins);
    } else if (sort === 'fare') {
      list.sort((a, b) => a.fareBdt - b.fareBdt);
    } else {
      list.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
    }
    res.json(list);
  });

  // --- ARTICLES ---
  app.get('/api/articles', (req: Request, res: Response) => {
    const { category } = req.query;
    let list = db.articles.filter((a) => a.published);
    if (category && category !== 'All') {
      list = list.filter((a) => a.category === category);
    }
    res.json(list);
  });

  // --- QUIZ & LEADERBOARD ---
  app.get('/api/quiz/questions', (req: Request, res: Response) => {
    const { mode } = req.query;
    let list = db.quizQuestions;
    if (mode && mode !== 'all') {
      list = list.filter((q) => q.mode === mode);
    }
    res.json(list.slice(0, 10));
  });

  app.post('/api/quiz/attempt', writeHandler(async (req: AuthRequest, res: Response) => {
    const { mode, score, totalQuestions, guestName } = req.body;
    const attempt = {
      id: `qa-${Date.now()}`,
      userId: req.user?.id || 'guest',
      userName: req.user?.name || guestName || 'Guest Traveler',
      mode: mode || 'general',
      score: Number(score) || 0,
      totalQuestions: Number(totalQuestions) || 10,
      createdAt: new Date().toISOString(),
    };
    db.quizAttempts.push(attempt);
    await saveDb('quizAttempts');
    res.status(201).json(attempt);
  }));

  app.get('/api/leaderboard', (req: Request, res: Response) => {
    const { period } = req.query;
    const now = Date.now();
    let attempts = [...db.quizAttempts];
    if (period === 'today') {
      attempts = attempts.filter((a) => now - new Date(a.createdAt).getTime() <= 86400 * 1000);
    } else if (period === 'week') {
      attempts = attempts.filter((a) => now - new Date(a.createdAt).getTime() <= 7 * 86400 * 1000);
    }

    const byUser = new Map<string, { userName: string; totalScore: number; quizzesCompleted: number }>();
    for (const a of attempts) {
      const entry = byUser.get(a.userName) || { userName: a.userName, totalScore: 0, quizzesCompleted: 0 };
      entry.totalScore += a.score;
      entry.quizzesCompleted += 1;
      byUser.set(a.userName, entry);
    }

    const ranked = Array.from(byUser.values())
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((item, idx) => ({ rank: idx + 1, ...item }));

    res.json(ranked);
  });

  // --- GLOBAL SEARCH ---
  app.get('/api/search', (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.json({ districts: [], destinations: [], foods: [], trains: [], articles: [] });
      return;
    }
    const districts = db.districts
      .filter((d) => d.name.toLowerCase().includes(q) || d.nameBn.includes(q))
      .slice(0, 6);
    const destinations = db.destinations
      .filter((d) => d.published && (d.name.toLowerCase().includes(q) || d.nameBn.includes(q) || d.category.toLowerCase().includes(q)))
      .slice(0, 6);
    const foods = db.foods
      .filter((f) => f.name.toLowerCase().includes(q) || f.nameBn.includes(q))
      .slice(0, 6);
    const trains = db.trains
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.fromStation.toLowerCase().includes(q) ||
          t.toStation.toLowerCase().includes(q)
      )
      .slice(0, 6);
    const articles = db.articles
      .filter((a) => a.published && (a.title.toLowerCase().includes(q) || a.titleBn.includes(q)))
      .slice(0, 4);

    res.json({ districts, destinations, foods, trains, articles });
  });

  // --- USER JOURNEY (SAVED, VISITED, TRIPS, PASSPORT) ---
  app.post('/api/user/saved-destinations/:id', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const idx = req.user!.savedDestinationIds.indexOf(id);
    if (idx >= 0) {
      req.user!.savedDestinationIds.splice(idx, 1);
    } else {
      req.user!.savedDestinationIds.push(id);
    }
    await saveDb('users');
    res.json({ savedDestinationIds: req.user!.savedDestinationIds });
  }));

  app.post('/api/user/saved-foods/:id', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    if (!db.foods.some(f => f.id === id)) { res.status(404).json({ error: 'Food or product not found' }); return; }
    const idx = req.user!.savedFoodIds.indexOf(id);
    if (idx >= 0) {
      req.user!.savedFoodIds.splice(idx, 1);
    } else {
      req.user!.savedFoodIds.push(id);
    }
    await saveDb('users');
    res.json({ savedFoodIds: req.user!.savedFoodIds });
  }));

  app.post('/api/user/visited-districts/:id', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const district = db.districts.find(d => d.id === id);
    if (!district) { res.status(404).json({ error: 'District not found' }); return; }
    const idx = req.user!.visitedDistrictIds.indexOf(id);
    if (idx >= 0) {
      req.user!.visitedDistrictIds.splice(idx, 1);
    } else {
      req.user!.visitedDistrictIds.push(id);
      const dist = db.districts.find((d) => d.id === id);
      if (dist && !req.user!.passportStamps.some((s) => s.district === dist.name)) {
        req.user!.passportStamps.push({
          stampName: dist.name,
          district: dist.name,
          stampedAt: new Date().toISOString().slice(0, 10),
        });
      }
    }
    await saveDb('users');
    res.json({
      visitedDistrictIds: req.user!.visitedDistrictIds,
      passportStamps: req.user!.passportStamps,
    });
  }));



  app.get('/api/user/trips', requireAuth, (req: AuthRequest, res: Response) => {
    const trips = db.trips.filter((t) => t.userId === req.user!.id);
    res.json(trips);
  });

  app.post('/api/user/trips', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const { title, startLocation, days, people, budgetBdt, travelStyle, transportMode, totalEstimatedBdt, destinationIds } =
      req.body;
    if (!title || !startLocation) {
      res.status(400).json({ error: 'Trip title and start location required' });
      return;
    }
    const trip = {
      id: `trip-${Date.now()}`,
      userId: req.user!.id,
      title: String(title),
      startLocation: String(startLocation),
      days: Number(days) || 3,
      people: Number(people) || 2,
      budgetBdt: Number(budgetBdt) || 20000,
      travelStyle: String(travelStyle || 'Standard'),
      transportMode: String(transportMode || 'Train'),
      totalEstimatedBdt: Number(totalEstimatedBdt) || 0,
      destinationIds: Array.isArray(destinationIds) ? destinationIds : [],
      createdAt: new Date().toISOString(),
    };
    db.trips.unshift(trip);
    await saveDb('trips');
    res.status(201).json(trip);
  }));

  app.delete('/api/user/trips/:id', requireAuth, writeHandler(async (req: AuthRequest, res: Response) => {
    const idx = db.trips.findIndex((t) => t.id === req.params.id && t.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }
    db.trips.splice(idx, 1);
    await saveDb('trips');
    res.json({ ok: true });
  }));

  // --- ADMIN CRUD ---
  app.get('/api/admin/overview', requireAdmin, (_req: Request, res: Response) => {
    res.json({
      districts: db.districts.length,
      destinations: db.destinations.length,
      foods: db.foods.length,
      trains: db.trains.length,
      quizQuestions: db.quizQuestions.length,
      articles: db.articles.length,
      users: db.users.length,
    });
  });

  app.post('/api/admin/destinations', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const { name, nameBn, districtId, category, description, estimatedCostBdt, isPopular, isHiddenGem } = req.body;
    if (!name || !districtId || !category) {
      res.status(400).json({ error: 'Name, district, and category are required' });
      return;
    }
    const dist = db.districts.find((d) => d.id === districtId);
    const created = {
      id: `dest-${Date.now()}`,
      name: String(name),
      nameBn: String(nameBn || name),
      districtId: String(districtId),
      category: String(category),
      description: String(description || ''),
      descriptionBn: String(description || ''),
      lat: dist?.lat || 23.8103,
      lng: dist?.lng || 90.4125,
      imageUrl: dist?.imageUrl || '/public/images/real/hero_bangladesh.jpg',
      bestTime: 'November to March',
      estimatedCostBdt: Number(estimatedCostBdt) || 3500,
      entryFeeBdt: 50,
      nearbyHotels: 'Local Guesthouses',
      nearbyRestaurants: 'Local Restaurants',
      transportInfo: 'Bus or Train',
      safetyNotes: 'Travel safely',
      openingHours: '8:00 AM – 6:00 PM',
      isPopular: Boolean(isPopular),
      isHiddenGem: Boolean(isHiddenGem),
      published: true,
    };
    db.destinations.unshift(created);
    await saveDb('destinations');
    res.status(201).json(created);
  }));

  app.patch('/api/admin/destinations/:id', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const dest = db.destinations.find((d) => d.id === req.params.id);
    if (!dest) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    for (const key of Object.keys(dest)) {
      if (key !== 'id' && Object.prototype.hasOwnProperty.call(req.body, key)) {
        (dest as unknown as Record<string, unknown>)[key] = req.body[key];
      }
    }
    await saveDb('destinations');
    res.json(dest);
  }));

  app.delete('/api/admin/destinations/:id', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const idx = db.destinations.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    db.destinations.splice(idx, 1);
    await saveDb('destinations');
    res.json({ ok: true });
  }));

  app.post('/api/admin/foods', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const { name, nameBn, type, districtId, description } = req.body;
    const foodTypes = ['Famous Food', 'Sweets', 'Handicrafts', 'Traditional Products', 'Clothing'];
    if (type != null && !foodTypes.includes(type)) {
      res.status(400).json({ error: 'Invalid food or product type' });
      return;
    }
    if (!name || !districtId) {
      res.status(400).json({ error: 'Name and district required' });
      return;
    }
    const created = {
      id: `food-${Date.now()}`,
      name: String(name),
      nameBn: String(nameBn || name),
      type: type || 'Famous Food',
      districtId: String(districtId),
      description: String(description || ''),
      imageUrl: typeof req.body.imageUrl === 'string' ? req.body.imageUrl : '',
    };
    db.foods.unshift(created);
    await saveDb('foods');
    res.status(201).json(created);
  }));

  app.delete('/api/admin/foods/:id', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const idx = db.foods.findIndex((f) => f.id === req.params.id);
    if (idx !== -1) {
      db.foods.splice(idx, 1);
      await saveDb('foods');
    }
    res.json({ ok: true });
  }));

  app.post('/api/admin/trains', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const { name, trainNumber, fromStation, toStation, departureTime, arrivalTime, fareBdt } = req.body;
    if (!name || !fromStation || !toStation) {
      res.status(400).json({ error: 'Train name, from, and to stations required' });
      return;
    }
    const created = {
      id: `tr-${Date.now()}`,
      name: String(name),
      nameBn: String(name),
      trainNumber: String(trainNumber || '799'),
      fromStation: String(fromStation),
      toStation: String(toStation),
      departureTime: String(departureTime || '08:00'),
      arrivalTime: String(arrivalTime || '14:00'),
      durationMins: 360,
      weeklyOff: 'None',
      seatClasses: 'Snigdha, Shovon Chair',
      fareBdt: Number(fareBdt) || 400,
    };
    db.trains.unshift(created);
    await saveDb('trains');
    res.status(201).json(created);
  }));

  app.delete('/api/admin/trains/:id', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const idx = db.trains.findIndex((t) => t.id === req.params.id);
    if (idx !== -1) {
      db.trains.splice(idx, 1);
      await saveDb('trains');
    }
    res.json({ ok: true });
  }));

  app.post('/api/admin/articles', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const { title, author, category, excerpt, content } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Title required' });
      return;
    }
    const created = {
      id: `art-${Date.now()}`,
      title: String(title),
      titleBn: String(title),
      author: String(author || 'Admin'),
      category: category || 'Travel Guide',
      readingTime: 5,
      coverImage: '/public/images/real/dest_tea_estate.jpg',
      excerpt: String(excerpt || ''),
      content: String(content || ''),
      published: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.articles.unshift(created);
    await saveDb('articles');
    res.status(201).json(created);
  }));

  app.delete('/api/admin/articles/:id', requireAdmin, writeHandler(async (req: Request, res: Response) => {
    const idx = db.articles.findIndex((a) => a.id === req.params.id);
    if (idx !== -1) {
      db.articles.splice(idx, 1);
      await saveDb('articles');
    }
    res.json({ ok: true });
  }));

  app.get('/api/admin/users', requireAdmin, (_req: Request, res: Response) => {
    res.json(db.users.map(sanitizeUser));
  });

  // --- EXCEL (.XLSX) EXPORT ENDPOINTS ---
  app.get('/api/export/destinations.xlsx', (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();
    const rows = db.destinations.map((d) => {
      const dist = db.districts.find((x) => x.id === d.districtId);
      return {
        'ID': d.id,
        'Name': d.name,
        'Bengali Name': d.nameBn || '',
        'District': dist?.name || d.districtId,
        'Division': dist?.divisionId?.replace('div-', '').toUpperCase() || '',
        'Category': d.category,
        'Location (Upazila / Area)': d.upazila || '',
        'Est. Cost BDT': d.estimatedCostBdt,
        'Entry Fee BDT': d.entryFeeBdt || 0,
        'Best Time': d.bestTime,
        'Notes': d.notes || '',
        'Opening Hours': d.openingHours || '',
        'Transport Info': d.transportInfo || '',
        'Nearby Hotels': d.nearbyHotels || '',
        'Popular Spot': d.isPopular ? 'Yes' : 'No',
        'Hidden Gem': d.isHiddenGem ? 'Yes' : 'No',
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Destinations');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Destinations.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  });

  app.get('/api/export/districts.xlsx', (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();
    const rows = db.districts.map((d) => ({
      'ID': d.id,
      'District Name': d.name,
      'Bengali Name': d.nameBn || '',
      'Division': d.divisionId.replace('div-', '').toUpperCase(),
      'Latitude': d.lat,
      'Longitude': d.lng,
      'Main Attraction': d.mainAttraction || '',
      'Best Time': d.bestTime || '',
      'How to Reach': d.howToReach || '',
      'Transport Cost': d.transportCost || '',
      'Accommodation': d.accommodation || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, '64 Districts');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_64_Districts.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  });

  app.get('/api/export/trains.xlsx', (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();
    const rows = db.trains.map((t) => ({
      'Train Number': t.trainNumber,
      'Train Name': t.name,
      'Bengali Name': t.nameBn || '',
      'From Station': t.fromStation,
      'To Station': t.toStation,
      'Departure Time': t.departureTime,
      'Arrival Time': t.arrivalTime,
      'Duration (Mins)': t.durationMins,
      'Weekly Off': t.weeklyOff,
      'Seat Classes': t.seatClasses,
      'Fare (BDT)': t.fareBdt,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Bangladesh Railway Trains');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Trains.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  });

  app.get('/api/export/foods.xlsx', (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();
    const rows = db.foods.map((f) => {
      const dist = db.districts.find((x) => x.id === f.districtId);
      return {
        'ID': f.id,
        'Food Name': f.name,
        'Bengali Name': f.nameBn || '',
        'District': dist?.name || f.districtId,
        'Type': f.type,
        'Description': f.description,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Famous Foods');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Foods.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  });

  app.get('/api/export/catalog.xlsx', (_req: Request, res: Response) => {
    const wb = XLSX.utils.book_new();
    // Sheet 1: Destinations
    const dRows = db.destinations.map((d) => {
      const dist = db.districts.find((x) => x.id === d.districtId);
      return {
        'ID': d.id,
        'Name': d.name,
        'Bengali Name': d.nameBn || '',
        'District': dist?.name || d.districtId,
        'Category': d.category,
        'Est. Cost BDT': d.estimatedCostBdt,
        'Best Time': d.bestTime,
      };
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dRows), 'Destinations');

    // Sheet 2: Districts
    const distRows = db.districts.map((d) => ({
      'ID': d.id,
      'District Name': d.name,
      'Bengali Name': d.nameBn || '',
      'Division': d.divisionId.replace('div-', '').toUpperCase(),
      'Main Attraction': d.mainAttraction || '',
      'Best Time': d.bestTime || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(distRows), '64 Districts');

    // Sheet 3: Foods
    const fRows = db.foods.map((f) => ({
      'ID': f.id,
      'Name': f.name,
      'Bengali Name': f.nameBn || '',
      'District ID': f.districtId,
      'Type': f.type,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(fRows), 'Foods & Products');

    // Sheet 4: Trains
    const tRows = db.trains.map((t) => ({
      'Train #': t.trainNumber,
      'Train Name': t.name,
      'Route': `${t.fromStation} -> ${t.toStation}`,
      'Dep': t.departureTime,
      'Arr': t.arrivalTime,
      'Fare (BDT)': t.fareBdt,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tRows), 'Trains');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="BanglaVoyage_Complete_Catalog.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  });

  // Unknown API routes should return JSON rather than the frontend shell.
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found' }); });

  // --- VITE / STATIC ---
  if (!production) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: 'Request failed; no database change was committed.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BanglaVoyage server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => { console.error('Startup failed:', err); process.exit(1); });
