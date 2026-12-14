import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, saveDb } from '../db.js';
import { sanitizeUser, sessionCookieOptions } from '../security.js';
import { validateRegistration, validateLogin, validateProfile } from '../validation.js';

export function registerAuthRoutes(app, { JWT_SECRET, requireAuth, writeHandler }) {
    // Similar bcrypt work for unknown accounts reduces timing differences.
    const dummyHash = bcrypt.hashSync(randomUUID(), 10);
    // --- AUTH ---
    app.post('/api/auth/register', writeHandler(async (req, res) => {
        const { email: normalizedEmail, name, password } = validateRegistration(req.body);
        if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
            res.status(409).json({ error: 'Email already registered' });
            return;
        }
        const newUser = {
            id: `user-${randomUUID()}`,
            email: normalizedEmail,
            name,
            passwordHash: await bcrypt.hash(password, 10),
            role: 'USER',
            isSuspended: false,
            sessionVersion: 0,
            preferredLang: 'en',
            savedDestinationIds: [],
            savedFoodIds: [],
            visitedDistrictIds: [],
            visitedCountryCodes: [], // Legacy database field retained for compatibility.
            passportStamps: [],
        };
        db.users.push(newUser);
        await saveDb('users');
        const token = jwt.sign({ userId: newUser.id, sessionVersion: newUser.sessionVersion }, JWT_SECRET, { expiresIn: '7d' });
        res.cookie('bv_token', token, { ...sessionCookieOptions(req), maxAge: 7 * 86400 * 1000 });
        res.status(201).json({ user: sanitizeUser(newUser), token });
    }));
    app.post('/api/auth/login', writeHandler(async (req, res) => {
        const { email, password } = validateLogin(req.body);
        const found = db.users.find(u => u.email.toLowerCase() === email);
        const matches = await bcrypt.compare(password, found?.passwordHash || dummyHash);
        if (!found || !matches) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        if (found.isSuspended) {
            res.status(403).json({ error: 'This account is suspended. Contact an administrator.' });
            return;
        }
        const token = jwt.sign({ userId: found.id, sessionVersion: found.sessionVersion ?? 0 }, JWT_SECRET, { expiresIn: '7d' });
        res.cookie('bv_token', token, { ...sessionCookieOptions(req), maxAge: 7 * 86400 * 1000 });
        res.json({ user: sanitizeUser(found), token });
    }));
    app.post('/api/auth/logout', (req, res) => {
        res.clearCookie('bv_token', sessionCookieOptions(req));
        res.json({ ok: true });
    });
    app.get('/api/auth/me', (req, res) => {
        if (!req.user) {
            res.json({ user: null });
            return;
        }
        res.json({ user: sanitizeUser(req.user) });
    });
    app.patch('/api/auth/profile', requireAuth, writeHandler(async (req, res) => {
        Object.assign(req.user, validateProfile(req.body));
        await saveDb('users');
        res.json({ user: sanitizeUser(req.user) });
    }));
}
