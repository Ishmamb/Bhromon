import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  createInitialUsers,
  type DivisionRecord, type DistrictRecord, type DestinationRecord,
  type FoodProductRecord, type TrainRecord, type QuizQuestionRecord, type ArticleRecord,
} from './data/seedData.ts';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  preferredLang: string;
  savedDestinationIds: string[];
  savedFoodIds: string[];
  visitedDistrictIds: string[];
  visitedCountryCodes: string[];
  passportStamps: Array<{ stampName: string; district: string; stampedAt: string }>;
}

export interface TripRecord {
  id: string;
  userId: string;
  title: string;
  startLocation: string;
  days: number;
  people: number;
  budgetBdt: number;
  travelStyle: string;
  transportMode: string;
  totalEstimatedBdt: number;
  destinationIds: string[];
  createdAt: string;
}

export interface QuizAttemptRecord {
  id: string;
  userId: string;
  userName: string;
  mode: string;
  score: number;
  totalQuestions: number;
  createdAt: string;
}

export interface DatabaseSchema {
  divisions: DivisionRecord[];
  districts: DistrictRecord[];
  destinations: DestinationRecord[];
  foods: FoodProductRecord[];
  trains: TrainRecord[];
  quizQuestions: QuizQuestionRecord[];
  articles: ArticleRecord[];
  users: UserRecord[];
  trips: TripRecord[];
  quizAttempts: QuizAttemptRecord[];
}


// SQLite is the authoritative store. The in-process arrays retain the existing
// REST API's filtering/sorting logic and are rehydrated on every restart.
process.env.DATABASE_URL ||= 'file:./bhromon.sqlite';
export const prisma = new PrismaClient();

type Table = keyof DatabaseSchema;
type Row = { id: string; [key: string]: unknown };
const tables: Table[] = ['divisions', 'districts', 'destinations', 'foods', 'trains',
  'quizQuestions', 'articles', 'users', 'trips', 'quizAttempts'];
const models = {
  divisions: 'division', districts: 'district', destinations: 'destination',
  foods: 'foodProduct', trains: 'train', quizQuestions: 'quizQuestion',
  articles: 'article', users: 'user', trips: 'trip', quizAttempts: 'quizAttempt',
} as const;

// All delegates share these operations. Each table has its own typed Prisma
// model in schema.prisma; this adapter keeps the original API record shapes.
type Delegate = {
  findMany(args: {orderBy: {sortOrder: 'asc'}}): Promise<Row[]>;
  createMany(args: {data: Row[]}): Promise<unknown>;
  upsert(args: {where: {id: string}; create: Row; update: Row}): Promise<unknown>;
  deleteMany(args: {where: {id: {in: string[]}}}): Promise<unknown>;
};
function delegate(client: object, table: Table): Delegate {
  return (client as Record<string, Delegate>)[models[table]];
}
export const db = {} as DatabaseSchema;
let persisted = {} as DatabaseSchema;

function rows(store: DatabaseSchema, table: Table): Row[] {
  return store[table] as unknown as Row[];
}

function stripOrder(row: Row): Row {
  const { sortOrder: _order, ...record } = row;
  return record;
}

async function reload() {
  for (const table of tables) {
    const records = await delegate(prisma, table).findMany({orderBy: {sortOrder: 'asc'}});
    (db as unknown as Record<Table, Row[]>)[table] = records.map(stripOrder);
  }
  persisted = structuredClone(db);
}

// Update only the previous stock image assignments. Existing trips, users,
// bookmarks and custom/admin image edits are retained.
type PlacePhotoUpdate = {
  table: 'districts' | 'destinations' | 'quizQuestions';
  id: string;
  previousImageUrl: string;
  imageUrl: string;
};
async function refreshPlacePhotos() {
  const updates = JSON.parse(fs.readFileSync(path.resolve('server/data/place-images.json'), 'utf8')) as PlacePhotoUpdate[];
  await prisma.$transaction(async (tx) => {
    for (const { table, id, previousImageUrl, imageUrl } of updates) {
      if (previousImageUrl === imageUrl) continue;
      const where = { id, imageUrl: previousImageUrl };
      const data = { imageUrl };
      if (table === 'districts') await tx.district.updateMany({ where, data });
      else if (table === 'destinations') await tx.destination.updateMany({ where, data });
      else await tx.quizQuestion.updateMany({ where, data });
    }
  }, {timeout: 30000});
}

// Apply the 64-district food catalogue once per database. Non-fruit IDs
// remain unchanged, so their existing bookmarks remain valid.
const FOOD_CATALOG_RELEASE = 'food-catalog-206-v1';
type CatalogFood = FoodProductRecord & { previousImageUrl?: string };

async function refreshFoodCatalog() {
  const catalogue = JSON.parse(
    fs.readFileSync(path.resolve('server/data/food-catalog.json'), 'utf8')
  ) as CatalogFood[];
  await prisma.$transaction(async tx => {
    if (await tx.catalogMigration.findUnique({ where: { id: FOOD_CATALOG_RELEASE } })) return;
    const existing = new Map((await tx.foodProduct.findMany()).map(row => [row.id, row]));
    for (const [sortOrder, item] of catalogue.entries()) {
      const { previousImageUrl, ...data } = item;
      const old = existing.get(data.id);
      // A manually assigned image is not replaced by the bundled photo.
      const imageUrl = old && previousImageUrl && old.imageUrl !== previousImageUrl && old.imageUrl !== data.imageUrl
        ? old.imageUrl : data.imageUrl;
      await tx.foodProduct.upsert({
        where: { id: data.id },
        create: { ...data, sortOrder },
        update: { ...data, imageUrl, sortOrder },
      });
    }
    await tx.catalogMigration.create({ data: { id: FOOD_CATALOG_RELEASE } });
  }, { timeout: 30000 });
}

// Remove the retired fruit category even from databases that already applied
// the original catalogue migration. Preserve all other items and bookmarks.
async function removeFruitCatalog() {
  await prisma.$transaction(async tx => {
    const fruits = await tx.foodProduct.findMany({ where: { type: 'Fruits' }, select: { id: true } });
    if (!fruits.length) return;
    const removed = new Set(fruits.map(f => f.id));
    for (const user of await tx.user.findMany({ select: { id: true, savedFoodIds: true } })) {
      if (!Array.isArray(user.savedFoodIds)) continue;
      const saved = user.savedFoodIds.filter(id => typeof id === 'string' && !removed.has(id));
      if (saved.length !== user.savedFoodIds.length) {
        await tx.user.update({ where: { id: user.id }, data: { savedFoodIds: saved } });
      }
    }
    await tx.foodProduct.deleteMany({ where: { type: 'Fruits' } });
  }, { timeout: 30000 });
}

// A fresh database is seeded once. Subsequent runs never overwrite changes.
export async function initDb() {
  await prisma.$connect();
  if (await prisma.division.count() === 0) {
    const seed = JSON.parse(fs.readFileSync(path.resolve('server/data/initial.json'), 'utf8')) as DatabaseSchema;
    // Only provision demo users configured locally; dependent demo records require their owner.
    seed.users = createInitialUsers();
    const configuredIds = new Set(seed.users.map(u => u.id));
    seed.trips = seed.trips.filter(t => configuredIds.has(t.userId));
    seed.quizAttempts = seed.quizAttempts.filter(a => configuredIds.has(a.userId));
    await prisma.$transaction(async (tx) => {
      for (const table of tables) {
        const data = rows(seed, table).map((record, sortOrder) => ({...record, sortOrder}));
        if (data.length) await delegate(tx, table).createMany({data});
      }
    }, {timeout: 30000});
  }
  // Provision optional classroom accounts only when explicitly configured.
  // Never overwrite an existing user's password or assign a role to an existing email.
  for (const account of createInitialUsers()) {
    if (await prisma.user.findFirst({where: { OR: [{id: account.id}, {email: account.email}] }})) continue;
    const sortOrder = await prisma.user.count();
    await prisma.user.create({data: {...account, sortOrder}});
  }
  await refreshPlacePhotos();
  await refreshFoodCatalog();
  await removeFruitCatalog();
  await reload();
}

// Persist only changed rows using Prisma, within an atomic transaction.
// A failed write reloads the last committed state and returns an API error.
export async function saveDb(table: Table): Promise<void> {
  try {
    const before = rows(persisted, table);
    const current = rows(db, table);
    const byId = new Map(before.map((row, i) => [row.id, {row, i}]));
    const ids = new Set(current.map(row => row.id));
    const removed = before.filter(row => !ids.has(row.id)).map(row => row.id);
    await prisma.$transaction(async tx => {
      const model = delegate(tx, table);
      if (removed.length) await model.deleteMany({where: {id: {in: removed}}});
      for (const [sortOrder, row] of current.entries()) {
        const old = byId.get(row.id);
        if (old && old.i === sortOrder && JSON.stringify(old.row) === JSON.stringify(row)) continue;
        const record = {...row, sortOrder};
        await model.upsert({where: {id: row.id}, create: record, update: record});
      }
    }, {timeout: 30000});
    persisted = structuredClone(db);
  } catch (err) {
    await reload();
    throw err;
  }
}
