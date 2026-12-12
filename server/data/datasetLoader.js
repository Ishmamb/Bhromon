import fs from 'fs';
import path from 'path';
import { IMAGES, } from './seedData.js';
function parseCsvLines(content) {
    const clean = content.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (inQuotes) {
            if (ch === '"') {
                if (clean[i + 1] === '"') {
                    field += '"';
                    i++;
                }
                else {
                    inQuotes = false;
                }
            }
            else {
                field += ch;
            }
        }
        else {
            if (ch === '"') {
                inQuotes = true;
            }
            else if (ch === ',') {
                row.push(field.trim());
                field = '';
            }
            else if (ch === '\r') {
                // Ignore CR, handle on LF
            }
            else if (ch === '\n') {
                row.push(field.trim());
                if (row.some((cell) => cell.length > 0)) {
                    rows.push(row);
                }
                row = [];
                field = '';
            }
            else {
                field += ch;
            }
        }
    }
    if (field.length > 0 || row.length > 0) {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) {
            rows.push(row);
        }
    }
    return rows;
}
function normalizeName(input) {
    return input
        .toLowerCase()
        .replace(/['’`]/g, '')
        .replace(/\(.*?\)/g, ' ')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}
const DISTRICT_ALIASES = {
    jhalokathi: 'dist-jhalokati',
    'coxs bazar': 'dist-cox-s-bazar',
};
function resolveDistrict(districtName, districts) {
    const clean = normalizeName(districtName);
    const aliasedId = DISTRICT_ALIASES[clean];
    if (aliasedId) {
        return districts.find((d) => d.id === aliasedId);
    }
    const slugId = `dist-${districtName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    return (districts.find((d) => d.id === slugId) ||
        districts.find((d) => normalizeName(d.name) === clean));
}
const SPOT_ALIASES = {
    'panam nagar': 'panam city',
    'khaiyachara waterfall': 'khoiyachora waterfall',
    'nilgiri': 'nilgiri hills',
    'keokradong': 'keokradong peak',
    'alutila cave': 'alutila mysterious cave',
    'paharpur buddhist vihara': 'somapura mahavihara',
    'bhimruli floating market': 'bhimruli floating guava market',
    'bisnakandi': 'bichanakandi',
    'niladri lake': 'niladri lake',
    'flatland tea gardens': 'tetulia tea gardens',
    'tetulia': 'tetulia tea gardens',
    'birishiri': 'birishiri ceramic hills',
    'gajni abakash kendra': 'gajni obokash',
    'sundarbans khulna side': 'sundarbans mangrove forest',
};
function pickRealImage(name, category) {
    const txt = `${name} ${category}`.toLowerCase();
    if (txt.includes('waterfall') || txt.includes('khum') || txt.includes('cascade'))
        return IMAGES.waterfall;
    if (txt.includes('island') || txt.includes('dwip') || txt.includes('coral') || txt.includes('char'))
        return IMAGES.island;
    if (txt.includes('beach') || txt.includes('kuakata') || txt.includes('patenga'))
        return IMAGES.beach;
    if (txt.includes('tea'))
        return IMAGES.tea;
    if (txt.includes('swamp') || txt.includes('ratargul'))
        return IMAGES.swamp;
    if (txt.includes('haor') || txt.includes('beel') || txt.includes('wetland') || txt.includes('shapla'))
        return IMAGES.haor;
    if (txt.includes('sundarban') || txt.includes('forest') || txt.includes('wildlife') || txt.includes('safari') || txt.includes('park'))
        return IMAGES.sundarbans;
    if (txt.includes('hill') || txt.includes('pahar') || txt.includes('peak') || txt.includes('cave') || txt.includes('gorge') || txt.includes('sajek'))
        return IMAGES.sajek;
    if (txt.includes('floating'))
        return '/public/images/real/dest_floating_boats.jpg';
    if (txt.includes('lake') || txt.includes('dighi') || txt.includes('pukur') || txt.includes('sagar'))
        return IMAGES.lake;
    if (txt.includes('fort'))
        return IMAGES.lalbagh;
    if (txt.includes('palace') || txt.includes('rajbari') || txt.includes('zamindar') || txt.includes('manzil') || txt.includes('lodge') || txt.includes('ganabhaban'))
        return IMAGES.palace;
    if (txt.includes('mosque') || txt.includes('temple') || txt.includes('vihara') || txt.includes('shrine') || txt.includes('church') || txt.includes('archaeological') || txt.includes('museum') || txt.includes('memorial') || txt.includes('mazar') || txt.includes('kuthibari'))
        return IMAGES.heritage;
    if (txt.includes('river') || txt.includes('ghat') || txt.includes('bridge') || txt.includes('port') || txt.includes('barrage'))
        return IMAGES.boat;
    if (txt.includes('mango'))
        return IMAGES.foodMango;
    return IMAGES.heroTea;
}
function normalizePrimaryCategory(rawCategory) {
    const primary = rawCategory.split('/')[0].trim();
    if (primary === 'Tea Garden')
        return 'Nature';
    if (primary === 'Scenic Road')
        return 'Nature';
    if (primary === 'Garden')
        return 'Nature';
    if (primary === 'Literary' || primary === 'Art' || primary === 'Landmark')
        return 'Heritage';
    if (primary === 'Forest' || primary === 'Wetland')
        return 'Nature';
    if (primary === 'Cave' || primary === 'Gorge')
        return 'Adventure';
    return primary || 'Heritage';
}
function estimateCostForPlace(division, category) {
    const cat = category.toLowerCase();
    if (cat.includes('island') || cat.includes('coral'))
        return 7500;
    if (cat.includes('hill') || cat.includes('waterfall') || cat.includes('adventure'))
        return 5500;
    if (cat.includes('forest') || cat.includes('wildlife') || cat.includes('haor'))
        return 4800;
    if (division === 'Dhaka')
        return 1800;
    return 3200;
}
function extractBestTime(notes, category) {
    if (notes) {
        const match = notes.match(/Best[^;,.]*/i);
        if (match)
            return match[0].trim();
    }
    const c = category.toLowerCase();
    if (c.includes('waterfall') || c.includes('haor') || c.includes('wetland'))
        return 'June to October';
    return 'November to March';
}
function loadPhotoRefs() {
    const map = new Map();
    const jsonPath = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'bangladesh_tourist_spots_be83de83.json');
    if (!fs.existsSync(jsonPath))
        return map;
    try {
        const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        for (const districtData of Object.values(parsed)) {
            for (const spot of districtData.spots || []) {
                const key = normalizeName(spot.name);
                map.set(key, {
                    wikimedia: spot.photo_wikimedia || '',
                    google: spot.photo_google || '',
                });
            }
        }
    }
    catch (err) {
        console.warn('Could not parse bangladesh_tourist_spots JSON:', err);
    }
    return map;
}
export function mergeCsvTouristDataset(existingDestinations, districts) {
    const csvPath = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'Bangladesh_Tourist_Places_4c5a2373.csv');
    if (!fs.existsSync(csvPath)) {
        return existingDestinations;
    }
    const raw = fs.readFileSync(csvPath, 'utf-8');
    const rows = parseCsvLines(raw);
    if (rows.length <= 1)
        return existingDestinations;
    const photoRefs = loadPhotoRefs();
    const result = existingDestinations.map((d) => ({ ...d }));
    // Build quick lookup by normalized name and district
    const findExisting = (placeName, districtId) => {
        const norm = normalizeName(placeName);
        const alias = SPOT_ALIASES[norm];
        return result.find((d) => {
            if (d.districtId !== districtId)
                return false;
            const dNorm = normalizeName(d.name);
            if (dNorm === norm)
                return true;
            if (alias && (dNorm === alias || dNorm.includes(alias) || alias.includes(dNorm)))
                return true;
            if (dNorm.length >= 6 && norm.length >= 6 && (dNorm.includes(norm) || norm.includes(dNorm)))
                return true;
            return false;
        });
    };
    // Track count per district so lat/lng offsets spread cleanly on maps
    const districtOffsets = new Map();
    for (let i = 1; i < rows.length; i++) {
        const cols = rows[i];
        if (cols.length < 7)
            continue;
        const csvRow = {
            id: cols[0],
            division: cols[1],
            district: cols[2],
            touristPlace: cols[3],
            category: cols[4],
            location: cols[5],
            description: cols[6],
            notes: cols[7] || '',
        };
        const district = resolveDistrict(csvRow.district, districts);
        if (!district)
            continue;
        const normSpot = normalizeName(csvRow.touristPlace);
        const refLinks = photoRefs.get(normSpot) || photoRefs.get(SPOT_ALIASES[normSpot] || '');
        const queryStr = encodeURIComponent(`${csvRow.touristPlace} ${district.name} Bangladesh`);
        const wikimediaUrl = refLinks?.wikimedia || `https://commons.wikimedia.org/w/index.php?search=${queryStr}&ns6=1`;
        const googlePhotosUrl = refLinks?.google || `https://www.google.com/search?tbm=isch&q=${queryStr}`;
        const existing = findExisting(csvRow.touristPlace, district.id);
        if (existing) {
            if (!existing.upazila && csvRow.location)
                existing.upazila = csvRow.location;
            if (!existing.notes && csvRow.notes)
                existing.notes = csvRow.notes;
            if (!existing.wikimediaUrl)
                existing.wikimediaUrl = wikimediaUrl;
            if (!existing.googlePhotosUrl)
                existing.googlePhotosUrl = googlePhotosUrl;
            continue;
        }
        const csvId = `dest-csv-${csvRow.id}`;
        if (result.some((d) => d.id === csvId))
            continue;
        const idx = districtOffsets.get(district.id) || 0;
        districtOffsets.set(district.id, idx + 1);
        const angle = (idx * 137.5 * Math.PI) / 180;
        const radius = 0.025 + (idx % 4) * 0.012;
        const lat = Number((district.lat + Math.cos(angle) * radius).toFixed(4));
        const lng = Number((district.lng + Math.sin(angle) * radius).toFixed(4));
        const primaryCat = normalizePrimaryCategory(csvRow.category);
        const isTopLandmark = csvRow.category.includes('UNESCO') || csvRow.category.includes('Wildlife');
        result.push({
            id: csvId,
            name: csvRow.touristPlace,
            nameBn: csvRow.touristPlace,
            districtId: district.id,
            category: primaryCat,
            description: csvRow.description,
            descriptionBn: `${district.nameBn} জেলার ${csvRow.location} এলাকায় অবস্থিত দর্শনীয় স্থান: ${csvRow.description}`,
            lat,
            lng,
            imageUrl: pickRealImage(csvRow.touristPlace, csvRow.category),
            bestTime: extractBestTime(csvRow.notes, csvRow.category),
            estimatedCostBdt: estimateCostForPlace(csvRow.division, csvRow.category),
            entryFeeBdt: csvRow.notes.toLowerCase().includes('entry fee') ? 50 : 0,
            nearbyHotels: district.accommodation,
            nearbyRestaurants: `Local ${district.name} restaurants & traditional eateries`,
            transportInfo: `${district.howToReach} Local transport to ${csvRow.location}.`,
            safetyNotes: csvRow.notes || 'Respect local culture and travel during daylight hours.',
            openingHours: '8:00 AM – 6:00 PM',
            isPopular: isTopLandmark,
            isHiddenGem: !isTopLandmark && idx % 3 === 0,
            published: true,
            upazila: csvRow.location,
            notes: csvRow.notes || undefined,
            wikimediaUrl,
            googlePhotosUrl,
        });
    }
    return result;
}
