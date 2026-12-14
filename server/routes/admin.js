import { randomUUID } from 'node:crypto';
import express from 'express';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { destinationFields, foodFields, uploadedImageExtension } from '../adminValidation.js';
import { db, saveDb } from '../db.js';

export function registerAdminRoutes(app, { requireAdmin, writeHandler, uploadDir }) {
    // --- ADMIN CRUD ---
    function withDistrict(record) {
        const district = db.districts.find(d => d.id === record.districtId);
        return { ...record, districtName: district?.name || '', districtNameBn: district?.nameBn || '' };
    }
    function adminUser(user) {
        return {
            id: user.id, name: user.name, email: user.email, role: user.role,
            isSuspended: Boolean(user.isSuspended),
            tripCount: db.trips.filter(trip => trip.userId === user.id).length,
            visitedCount: (user.visitedDistrictIds || []).length,
        };
    }
    app.get('/api/admin/overview', requireAdmin, (_req, res) => {
        res.json({
            districts: db.districts.length,
            destinations: db.destinations.length,
            publishedDestinations: db.destinations.filter(d => d.published).length,
            drafts: db.destinations.filter(d => !d.published).length,
            foods: db.foods.length,
            trains: db.trains.length,
            users: db.users.length,
            activeUsers: db.users.filter(u => !u.isSuspended).length,
            suspendedUsers: db.users.filter(u => u.isSuspended).length,
            admins: db.users.filter(u => u.role === 'ADMIN' && !u.isSuspended).length,
            trips: db.trips.length,
        });
    });
    app.get('/api/admin/destinations', requireAdmin, (_req, res) => {
        res.json(db.destinations.map(withDistrict));
    });
    app.get('/api/admin/foods', requireAdmin, (_req, res) => {
        res.json(db.foods.map(withDistrict));
    });
    app.post('/api/admin/images', requireAdmin,
        express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
        writeHandler(async (req, res) => {
            const ext = uploadedImageExtension(req.get('Content-Type')?.split(';')[0], req.body);
            if (!ext) {
                res.status(400).json({ error: 'Choose a valid JPEG, PNG or WebP image (up to 5 MB).' });
                return;
            }
            const filename = randomUUID() + '.' + ext;
            await mkdir(uploadDir, { recursive: true });
            await writeFile(path.join(uploadDir, filename), req.body, { flag: 'wx' });
            res.status(201).json({ imageUrl: '/public/images/admin-uploads/' + filename });
        }));
    app.post('/api/admin/destinations', requireAdmin, writeHandler(async (req, res) => {
        const fields = destinationFields(req.body, db.districts, true);
        const dist = db.districts.find(d => d.id === fields.districtId);
        const fallback = dist.imageUrl || '/public/images/real/hero_bangladesh.jpg';
        const created = {
            id: 'dest-' + randomUUID(),
            nameBn: fields.name,
            description: '',
            descriptionBn: fields.description || '',
            lat: dist.lat,
            lng: dist.lng,
            imageUrl: fallback.includes('photoContext=') ? fallback : fallback + (fallback.includes('?') ? '&' : '?') + 'photoContext=district',
            bestTime: 'November to March',
            estimatedCostBdt: 3500,
            entryFeeBdt: 50,
            nearbyHotels: '',
            nearbyRestaurants: '',
            transportInfo: '',
            safetyNotes: '',
            openingHours: '',
            isPopular: false,
            isHiddenGem: false,
            published: true,
            ...fields,
        };
        if (!created.nameBn) created.nameBn = created.name;
        db.destinations.unshift(created);
        await saveDb('destinations');
        res.status(201).json(withDistrict(created));
    }));
    app.patch('/api/admin/destinations/:id', requireAdmin, writeHandler(async (req, res) => {
        const dest = db.destinations.find(d => d.id === req.params.id);
        if (!dest) return res.status(404).json({ error: 'Destination not found' });
        const fields = destinationFields(req.body, db.districts);
        Object.assign(dest, fields);
        await saveDb('destinations');
        res.json(withDistrict(dest));
    }));
    app.delete('/api/admin/destinations/:id', requireAdmin, writeHandler(async (req, res) => {
        const idx = db.destinations.findIndex(d => d.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: 'Destination not found' });
        db.destinations.splice(idx, 1);
        await saveDb('destinations');
        res.json({ ok: true });
    }));
    app.post('/api/admin/foods', requireAdmin, writeHandler(async (req, res) => {
        const fields = foodFields(req.body, db.districts, true);
        const created = {
            id: 'food-' + randomUUID(),
            nameBn: fields.name,
            type: 'Famous Food',
            description: '',
            imageUrl: '',
            ...fields,
        };
        if (!created.nameBn) created.nameBn = created.name;
        db.foods.unshift(created);
        await saveDb('foods');
        res.status(201).json(withDistrict(created));
    }));
    app.patch('/api/admin/foods/:id', requireAdmin, writeHandler(async (req, res) => {
        const food = db.foods.find(f => f.id === req.params.id);
        if (!food) return res.status(404).json({ error: 'Food or product not found' });
        const fields = foodFields(req.body, db.districts);
        Object.assign(food, fields);
        await saveDb('foods');
        res.json(withDistrict(food));
    }));
    app.delete('/api/admin/foods/:id', requireAdmin, writeHandler(async (req, res) => {
        const idx = db.foods.findIndex(f => f.id === req.params.id);
        if (idx === -1) return res.status(404).json({ error: 'Food or product not found' });
        db.foods.splice(idx, 1);
        await saveDb('foods');
        res.json({ ok: true });
    }));
    app.post('/api/admin/trains', requireAdmin, writeHandler(async (req, res) => {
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
    app.delete('/api/admin/trains/:id', requireAdmin, writeHandler(async (req, res) => {
        const idx = db.trains.findIndex((t) => t.id === req.params.id);
        if (idx !== -1) {
            db.trains.splice(idx, 1);
            await saveDb('trains');
        }
        res.json({ ok: true });
    }));
    app.get('/api/admin/users', requireAdmin, (_req, res) => {
        res.json(db.users.map(adminUser));
    });
    app.patch('/api/admin/users/:id', requireAdmin, writeHandler(async (req, res) => {
        const target = db.users.find(u => u.id === req.params.id);
        if (!target) return res.status(404).json({ error: 'User not found' });
        if (target.id === req.user.id) return res.status(400).json({ error: 'You cannot change your own role or suspension status.' });
        const { role, isSuspended } = req.body || {};
        if (role !== undefined && !['USER', 'ADMIN'].includes(role)) return res.status(400).json({ error: 'Invalid role.' });
        if (isSuspended !== undefined && typeof isSuspended !== 'boolean') return res.status(400).json({ error: 'Invalid suspension status.' });
        const nextRole = role ?? target.role;
        const nextSuspended = isSuspended ?? Boolean(target.isSuspended);
        if (target.role === 'ADMIN' && !target.isSuspended && (nextRole !== 'ADMIN' || nextSuspended)
            && db.users.filter(u => u.role === 'ADMIN' && !u.isSuspended).length <= 1) {
            return res.status(400).json({ error: 'At least one active administrator must remain.' });
        }
        if (nextRole !== target.role || nextSuspended !== Boolean(target.isSuspended)) {
            target.role = nextRole;
            target.isSuspended = nextSuspended;
            target.sessionVersion = (target.sessionVersion ?? 0) + 1;
            await saveDb('users');
        }
        res.json(adminUser(target));
    }));
}
