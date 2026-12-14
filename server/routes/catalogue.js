import { db } from '../db.js';

export function registerCatalogueRoutes(app) {
    function findDistrictRecord(identifier) {
        if (!identifier)
            return undefined;
        const raw = String(identifier).trim();
        const lower = raw.toLowerCase();
        const clean = lower.replace(/^dist-/, '').replace(/[^a-z0-9]/g, '');
        return db.districts.find((d) => {
            if (d.id === raw || d.id === `dist-${raw}`)
                return true;
            if (d.id.toLowerCase() === lower || d.id.toLowerCase() === `dist-${lower}`)
                return true;
            const dClean = d.id.toLowerCase().replace(/^dist-/, '').replace(/[^a-z0-9]/g, '');
            if (dClean && clean && dClean === clean)
                return true;
            const nameClean = d.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (nameClean && clean && nameClean === clean)
                return true;
            if (d.name.toLowerCase() === lower || d.nameBn === raw)
                return true;
            return false;
        });
    }
    function findDestinationRecord(identifier) {
        if (!identifier)
            return undefined;
        const raw = String(identifier).trim();
        const lower = raw.toLowerCase();
        const clean = lower.replace(/^dest-/, '').replace(/[^a-z0-9]/g, '');
        return db.destinations.find((d) => {
            if (!d.published) return false;
            if (d.id === raw || d.id === `dest-${raw}`)
                return true;
            if (d.id.toLowerCase() === lower || d.id.toLowerCase() === `dest-${lower}`)
                return true;
            const dClean = d.id.toLowerCase().replace(/^dest-/, '').replace(/[^a-z0-9]/g, '');
            if (dClean && clean && dClean === clean)
                return true;
            const nameClean = d.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (nameClean && clean && nameClean === clean)
                return true;
            if (d.name.toLowerCase() === lower || d.nameBn === raw)
                return true;
            return false;
        });
    }
    // --- DIVISIONS & DISTRICTS ---
    app.get('/api/divisions', (_req, res) => {
        res.json(db.divisions);
    });
    app.get('/api/districts', (req, res) => {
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
            list = list.filter((d) => d.name.toLowerCase().includes(term) ||
                d.nameBn.includes(term) ||
                d.mainAttraction.toLowerCase().includes(term));
        }
        const enriched = list.map((d) => ({
            ...d,
            destinationCount: db.destinations.filter((dest) => dest.districtId === d.id && dest.published).length,
        }));
        res.json(enriched);
    });
    app.get('/api/districts/:id', (req, res) => {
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
    app.get('/api/destinations', (req, res) => {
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
        if (popular === 'true')
            list = list.filter((d) => d.isPopular);
        if (hiddenGem === 'true')
            list = list.filter((d) => d.isHiddenGem);
        if (q && String(q).trim()) {
            const term = String(q).trim().toLowerCase();
            list = list.filter((d) => d.name.toLowerCase().includes(term) ||
                d.nameBn.includes(term) ||
                d.category.toLowerCase().includes(term));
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
    app.get('/api/destinations/:id', (req, res) => {
        const dest = findDestinationRecord(req.params.id);
        if (!dest) {
            res.status(404).json({ error: 'Destination not found' });
            return;
        }
        const district = db.districts.find((d) => d.id === dest.districtId);
        res.json({ ...dest, district });
    });
    // --- FOODS & PRODUCTS ---
    app.get('/api/foods', (req, res) => {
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
        if (districtId && districtId !== 'all')
            list = list.filter((f) => f.districtId === districtId);
        if (type && type !== 'All')
            list = list.filter((f) => f.type === type);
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
    app.get('/api/trains', (req, res) => {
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
        }
        else if (sort === 'fare') {
            list.sort((a, b) => a.fareBdt - b.fareBdt);
        }
        else {
            list.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
        }
        res.json(list);
    });
    // --- GLOBAL SEARCH ---
    app.get('/api/search', (req, res) => {
        const q = String(req.query.q || '').trim().toLowerCase();
        if (!q) {
            res.json({ districts: [], destinations: [], foods: [] });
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
        res.json({ districts, destinations, foods });
    });
}
