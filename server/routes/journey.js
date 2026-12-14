import { randomUUID } from 'node:crypto';
import { db, saveDb } from '../db.js';
import { planTrip } from '../tripPlanner.js';

export function registerJourneyRoutes(app, { requireAuth, writeHandler }) {
    // --- USER JOURNEY (SAVED, VISITED, TRIPS, PASSPORT) ---
    app.post('/api/user/saved-destinations/:id', requireAuth, writeHandler(async (req, res) => {
        const id = req.params.id;
        const idx = req.user.savedDestinationIds.indexOf(id);
        if (idx >= 0) {
            req.user.savedDestinationIds.splice(idx, 1);
        }
        else {
            if (!db.destinations.some(d => d.id === id && d.published))
                return res.status(404).json({ error: 'Destination not found' });
            req.user.savedDestinationIds.push(id);
        }
        await saveDb('users');
        res.json({ savedDestinationIds: req.user.savedDestinationIds });
    }));
    app.post('/api/user/saved-foods/:id', requireAuth, writeHandler(async (req, res) => {
        const id = req.params.id;
        if (!db.foods.some(f => f.id === id)) {
            res.status(404).json({ error: 'Food or product not found' });
            return;
        }
        const idx = req.user.savedFoodIds.indexOf(id);
        if (idx >= 0) {
            req.user.savedFoodIds.splice(idx, 1);
        }
        else {
            req.user.savedFoodIds.push(id);
        }
        await saveDb('users');
        res.json({ savedFoodIds: req.user.savedFoodIds });
    }));
    app.post('/api/user/visited-districts/:id', requireAuth, writeHandler(async (req, res) => {
        const id = req.params.id;
        const district = db.districts.find(d => d.id === id);
        if (!district) {
            res.status(404).json({ error: 'District not found' });
            return;
        }
        const idx = req.user.visitedDistrictIds.indexOf(id);
        if (idx >= 0) {
            req.user.visitedDistrictIds.splice(idx, 1);
        }
        else {
            req.user.visitedDistrictIds.push(id);
            const dist = db.districts.find((d) => d.id === id);
            if (dist && !req.user.passportStamps.some((s) => s.district === dist.name)) {
                req.user.passportStamps.push({
                    stampName: dist.name,
                    district: dist.name,
                    stampedAt: new Date().toISOString().slice(0, 10),
                });
            }
        }
        await saveDb('users');
        res.json({
            visitedDistrictIds: req.user.visitedDistrictIds,
            passportStamps: req.user.passportStamps,
        });
    }));
    // Public read-only preview. The same model is used again when saving.
    app.post('/api/trips/estimate', writeHandler(async (req, res) => {
        const plan = planTrip(req.body, db);
        res.json({ ...plan.itinerary, travelDate: plan.travelDate, calculatedBy: 'server' });
    }));
    app.get('/api/user/trips', requireAuth, (req, res) => {
        const trips = db.trips.filter((t) => t.userId === req.user.id);
        res.json(trips);
    });
    app.post('/api/user/trips', requireAuth, writeHandler(async (req, res) => {
        const { fields, itinerary, travelDate } = planTrip(req.body, db, { requireTitle: true });
        // Save the recomputed total and order, not the untrusted client claim.
        // An overloaded itinerary may be saved as a draft plan but warnings
        // accompany the response; it is not a confirmed travel booking.
        const trip = {
            id: `trip-${randomUUID()}`,
            userId: req.user.id,
            ...fields,
            createdAt: new Date().toISOString(),
        };
        db.trips.unshift(trip);
        await saveDb('trips');
        res.status(201).json({ ...trip, travelDate, warnings: itinerary.warnings, isFeasible: itinerary.isFeasible });
    }));
    app.delete('/api/user/trips/:id', requireAuth, writeHandler(async (req, res) => {
        const idx = db.trips.findIndex((t) => t.id === req.params.id && t.userId === req.user.id);
        if (idx === -1) {
            res.status(404).json({ error: 'Trip not found' });
            return;
        }
        db.trips.splice(idx, 1);
        await saveDb('trips');
        res.json({ ok: true });
    }));
}
