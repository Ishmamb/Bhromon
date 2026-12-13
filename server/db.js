import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { createInitialUsers, } from './data/seedData.js';
import { refreshCatalogueLanguage } from './languageCorrections.js';
// SQLite is the authoritative store. The in-process arrays retain the existing
// REST API's filtering/sorting logic and are rehydrated on every restart.
process.env.DATABASE_URL ||= 'file:./bhromon.sqlite';
export const prisma = new PrismaClient();
const tables = ['divisions', 'districts', 'destinations', 'foods', 'trains',
    'users', 'trips'];
const models = {
    divisions: 'division', districts: 'district', destinations: 'destination',
    foods: 'foodProduct', trains: 'train', users: 'user', trips: 'trip',
};
function delegate(client, table) {
    return client[models[table]];
}
export const db = {};
let persisted = {};
function rows(store, table) {
    return store[table];
}
function stripOrder(row) {
    const { sortOrder: _order, ...record } = row;
    return record;
}
async function reload() {
    for (const table of tables) {
        const records = await delegate(prisma, table).findMany({ orderBy: { sortOrder: 'asc' } });
        db[table] = records.map(stripOrder);
    }
    persisted = structuredClone(db);
}
async function refreshPlacePhotos() {
    const updates = JSON.parse(fs.readFileSync(path.resolve('server/data/place-images.json'), 'utf8'));
    await prisma.$transaction(async (tx) => {
        for (const { table, id, previousImageUrl, imageUrl } of updates) {
            if (previousImageUrl === imageUrl)
                continue;
            const where = { id, imageUrl: previousImageUrl };
            const data = { imageUrl };
            if (table === 'districts')
                await tx.district.updateMany({ where, data });
            else if (table === 'destinations')
                await tx.destination.updateMany({ where, data });
        }
    }, { timeout: 30000 });
}
// Apply the 64-district food catalogue once per database. Non-fruit IDs
// remain unchanged, so their existing bookmarks remain valid.
const FOOD_CATALOG_RELEASE = 'food-catalog-206-v1';
async function refreshFoodCatalog() {
    const catalogue = JSON.parse(fs.readFileSync(path.resolve('server/data/food-catalog.json'), 'utf8'));
    await prisma.$transaction(async (tx) => {
        if (await tx.catalogMigration.findUnique({ where: { id: FOOD_CATALOG_RELEASE } }))
            return;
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
// Import the administrator's additions and name corrections once. The uploaded
// SQLite file is deliberately not distributed: only public catalogue data is used.
const ADMIN_CONTENT_RELEASE = 'admin-content-20261213-v1';
async function importAdminContent() {
    const manifest = JSON.parse(fs.readFileSync(path.resolve('server/data/admin-content-import.json'), 'utf8'));
    const catalogue = JSON.parse(fs.readFileSync(path.resolve('server/data/food-catalog.json'), 'utf8'));
    const byId = new Map(catalogue.map(item => [item.id, item]));
    await prisma.$transaction(async tx => {
        if (await tx.catalogMigration.findUnique({ where: { id: ADMIN_CONTENT_RELEASE } }))
            return;
        let sortOrder = (await tx.foodProduct.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? -1;
        for (const id of manifest.addedFoodIds) {
            const { previousImageUrl, ...item } = byId.get(id);
            const existing = await tx.foodProduct.findUnique({ where: { id } });
            if (!existing)
                await tx.foodProduct.create({ data: { ...item, sortOrder: ++sortOrder } });
            else if (!existing.catalogId)
                await tx.foodProduct.update({ where: { id }, data: { catalogId: item.catalogId } });
        }
        for (const { id, field, previous, value } of manifest.foodNameUpdates) {
            // Do not overwrite subsequent edits on another deployed database.
            if (!['name', 'nameBn'].includes(field))
                continue;
            await tx.foodProduct.updateMany({ where: { id, [field]: previous }, data: { [field]: value } });
        }
        for (const { id, previous, value } of manifest.foodDistrictUpdates) {
            // Correct the submitted district only when it still has the original assignment.
            await tx.foodProduct.updateMany({ where: { id, districtId: previous }, data: { districtId: value } });
        }
        if (manifest.deletedFoodIds.length) {
            const deleted = new Set(manifest.deletedFoodIds);
            for (const user of await tx.user.findMany({ select: { id: true, savedFoodIds: true } })) {
                if (!Array.isArray(user.savedFoodIds))
                    continue;
                const saved = user.savedFoodIds.filter(id => !deleted.has(id));
                if (saved.length !== user.savedFoodIds.length)
                    await tx.user.update({ where: { id: user.id }, data: { savedFoodIds: saved } });
            }
            await tx.foodProduct.deleteMany({ where: { id: { in: manifest.deletedFoodIds } } });
        }
        await tx.catalogMigration.create({ data: { id: ADMIN_CONTENT_RELEASE } });
    }, { timeout: 30000 });
}
// Apply corrections to the bundled food photos without overwriting an admin's upload.
async function refreshFoodPhotos() {
    const updates = JSON.parse(fs.readFileSync(path.resolve('server/data/food-image-updates.json'), 'utf8'));
    await prisma.$transaction(async tx => {
        for (const { id, previousImageUrl, imageUrl } of updates) {
            await tx.foodProduct.updateMany({ where: { id, imageUrl: previousImageUrl }, data: { imageUrl } });
        }
    }, { timeout: 30000 });
}
// Remove retired fruits and regional examples from existing databases without
// replacing other admin-edited records. Keep reclassified specialties.
async function removeRetiredFoodItems() {
    const retiredRegionalIds = JSON.parse(fs.readFileSync(path.resolve('server/data/retired-regional-food-ids.json'), 'utf8'));
    const retired = new Set(retiredRegionalIds);
    await prisma.$transaction(async (tx) => {
        const foods = await tx.foodProduct.findMany({ select: { id: true, type: true, recognition: true } });
        const existing = new Set(foods.map(food => food.id));
        const removed = new Set(retiredRegionalIds.filter(id => !existing.has(id)));
        const toDelete = foods.filter(food => {
            const recognition = (food.recognition || '').trim().toLowerCase();
            return food.type === 'Fruits' || recognition === 'regional example' ||
                (!recognition && retired.has(food.id));
        }).map(food => food.id);
        for (const id of toDelete)
            removed.add(id);
        if (!removed.size)
            return;
        for (const user of await tx.user.findMany({ select: { id: true, savedFoodIds: true } })) {
            if (!Array.isArray(user.savedFoodIds))
                continue;
            const saved = user.savedFoodIds.filter(id => typeof id === 'string' && !removed.has(id));
            if (saved.length !== user.savedFoodIds.length) {
                await tx.user.update({ where: { id: user.id }, data: { savedFoodIds: saved } });
            }
        }
        if (toDelete.length)
            await tx.foodProduct.deleteMany({ where: { id: { in: toDelete } } });
    }, { timeout: 30000 });
}
// A fresh database is seeded once. Subsequent runs never overwrite changes.
export async function initDb() {
    await prisma.$connect();
    if (await prisma.division.count() === 0) {
        const seed = JSON.parse(fs.readFileSync(path.resolve('server/data/initial.json'), 'utf8'));
        // Only provision demo users configured locally; dependent demo records require their owner.
        seed.users = createInitialUsers();
        const configuredIds = new Set(seed.users.map(u => u.id));
        seed.trips = seed.trips.filter(t => configuredIds.has(t.userId));
        await prisma.$transaction(async (tx) => {
            for (const table of tables) {
                const data = rows(seed, table).map((record, sortOrder) => ({ ...record, sortOrder }));
                if (data.length)
                    await delegate(tx, table).createMany({ data });
            }
        }, { timeout: 30000 });
    }
    // Provision optional classroom accounts only when explicitly configured.
    // Never overwrite an existing user's password or assign a role to an existing email.
    for (const account of createInitialUsers()) {
        if (await prisma.user.findFirst({ where: { OR: [{ id: account.id }, { email: account.email }] } }))
            continue;
        const sortOrder = await prisma.user.count();
        await prisma.user.create({ data: { ...account, sortOrder } });
    }
    await refreshPlacePhotos();
    await refreshFoodCatalog();
    await importAdminContent();
    await refreshFoodPhotos();
    await removeRetiredFoodItems();
    await refreshCatalogueLanguage(prisma);
    await reload();
}
// Persist only changed rows using Prisma, within an atomic transaction.
// A failed write reloads the last committed state and returns an API error.
export async function saveDb(table) {
    try {
        const before = rows(persisted, table);
        const current = rows(db, table);
        const byId = new Map(before.map((row, i) => [row.id, { row, i }]));
        const ids = new Set(current.map(row => row.id));
        const removed = before.filter(row => !ids.has(row.id)).map(row => row.id);
        await prisma.$transaction(async (tx) => {
            const model = delegate(tx, table);
            if (removed.length)
                await model.deleteMany({ where: { id: { in: removed } } });
            for (const [sortOrder, row] of current.entries()) {
                const old = byId.get(row.id);
                if (old && old.i === sortOrder && JSON.stringify(old.row) === JSON.stringify(row))
                    continue;
                const record = { ...row, sortOrder };
                await model.upsert({ where: { id: row.id }, create: record, update: record });
            }
        }, { timeout: 30000 });
        persisted = structuredClone(db);
    }
    catch (err) {
        await reload();
        throw err;
    }
}
