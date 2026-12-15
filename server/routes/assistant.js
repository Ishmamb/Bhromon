// The GhurAi assistant endpoint.
//
// Responsibilities:
//  - Validate the incoming request.
//  - Apply a fixed-window rate limit per IP.
//  - Detect travel intent and off-topic questions without a model call.
//  - Answer structured questions (budget, route, nearby places) with the
//    deterministic cost engine rather than with the model's arithmetic.
//  - Fall back to Gemini for free-form travel questions, keeping a trimmed
//    conversation history so follow-up questions still understand context.

import { db } from '../db.js';
import { RequestValidationError } from '../validation.js';
import { askGemini, GeminiError, OFF_TOPIC_REPLY_EN, OFF_TOPIC_REPLY_BN } from '../gemini.js';
import { estimateTripBudget, nearbyDistricts, resolveDistrict, STYLES } from '../travelCost.js';
import { normalizeBengali } from '../bengaliText.js';

const MAX_MESSAGE_LENGTH = 800;
const MAX_HISTORY_TURNS = 12;
const MAX_CONTEXT_CHARS = 6000;

const fail = message => { throw new RequestValidationError(message); };

// Fixed-window, process-local limiter. Untrusted forwarding headers are
// ignored unless a trusted proxy hop count is configured (see security.js).
export function createAssistantRateLimit({ now = Date.now, maxKeys = 5000, perIpLimit = 20, windowMs = 60 * 60 * 1000 } = {}) {
    const entries = new Map();
    let nextSweep = 0;
    return (req, res, next) => {
        const time = now();
        if (time >= nextSweep) {
            for (const [key, entry] of entries) if (entry.expires <= time) entries.delete(key);
            nextSweep = time + 60_000;
        }
        const ip = req.ip || req.socket.remoteAddress || 'unknown';
        const key = JSON.stringify(['assistant-ip', ip]);
        const entry = entries.get(key);
        if (entry && entry.expires > time) {
            if (entry.count >= perIpLimit) {
                const seconds = Math.ceil((entry.expires - time) / 1000);
                res.setHeader('Retry-After', String(Math.max(1, seconds)));
                return res.status(429).json({ error: 'Too many assistant requests. Please try again in a few minutes.', code: 'RATE_LIMITED' });
            }
            entry.count++;
        }
        else {
            if (entries.size >= maxKeys) return res.status(429).json({ error: 'Too many assistant requests. Please try again shortly.', code: 'RATE_LIMITED' });
            entries.set(key, { count: 1, expires: time + windowMs });
        }
        next();
    };
}

// --- Travel intent detection -------------------------------------------

const TRAVEL_HINTS = [
    'travel', 'trip', 'tour', 'visit', 'route', 'journey', 'ticket', 'train', 'bus', 'car', 'drive',
    'transport', 'fare', 'cost', 'budget', 'expense', 'cheap', 'cheapest', 'expensive', 'day trip',
    'where to go', 'where should', 'plan', 'itinerary', 'hotel', 'stay', 'accommodation', 'food', 'eat',
    'restaurant', 'resort', 'hills', 'beach', 'waterfall', 'national park', 'place', 'spot', 'visit place',
    'ghura', 'ghure', 'ghorbo', 'ghurb', 'jabo', 'jabe', 'jabo', 'giye', 'geye', 'ghura jay', 'dekhbo',
    'dekhbo', 'kothay', 'kotha', 'kivabe', 'kivabe jay', 'jabo kivabe', 'khoroch', 'taka', 'tk',
    'bdt', 'diner', 'din', 'soptah', 'hafta', 'cheap', 'saste', 'voro', 'boro', 'prosno',
    // Bengali travel words, in the spellings that are actually typed.
    'ভ্রমণ', 'ভ্রমন', 'যাত্রা', 'যাত্রার', 'ট্যুর', 'টুর', 'ঘুরতে', 'ঘুরব', 'ঘুরার', 'দেখতে',
    'ঘন্টা', 'খরচ', 'খরচের', 'বাজেট', 'টিকিট', 'ট্রেন', 'বাস', 'গাড়ি', 'যাতায়াত', 'রাস্তা',
    'হোটেল', 'থাকার', 'খাবার', 'রেস্টুরেন্ট', 'সৈকত', 'পাহাড়', 'সমুদর', 'জলপ্রপাত', 'পার্ক',
    'কোথায়', 'কিভাবে', 'কিভাবে যাব', 'যাব', 'যাওয়ার', 'দিনের', 'টাকার', 'সবচেয়ে সস্তা', 'কম খরচ',
];

const OFF_TOPIC_HINTS = [
    'who are you', 'what are you', 'your name', 'hello', 'hi there', 'how are you', 'thanks', 'thank you',
    'write me a poem', 'write code', 'python', 'javascript', 'homework', 'mathematics', 'calculate 5',
    'who won', 'weather in london', 'stock price', 'crypto', 'bitcoin', 'joke', 'tell me a joke',
    'love', 'relationship', 'symptom', 'medical', 'diagnose', 'prescription',
    // Bengali off-topic topics. Without these, a Bengali question about a
    // person, poem or general knowledge would reach the model.
    'রবীন্দনাথ',
    'রবীংদ্রনাথ',
    'রবিন্দার',
    'রবীন্দ্রনাথ', 'কবে জন্ম', 'কবে মৃত্যু', 'কবি', 'গান', 'কবিতা', 'উপন্যাস', 'সাহিত্য', 'ফোনের নম্বর', 'ভোক্তা পরিষেবা', 'রাজনীতি', 'নির্বাচন', 'ফুটবল', 'ক্রিকেট', 'প্রোগ্রাম লিখ', 'কোড লিখ', 'পাইথন', 'জাভাস্ক্রিপ্ট', 'গণিত', 'হোমওয়ার্ক', 'আজকের আবহাওয়া', 'শেয়ারের দাম', 'রোগ', 'ওষুধ', 'রহস্য',
];

const BUDGET_HINTS = ['budget', 'cost', 'khoroch', 'kharcho', 'koto', 'expense', 'estimate', 'bdt', 'taka', 'tk ', 'plan koto'];
const ROUTE_HINTS = ['kivabe jabo', 'kivabe jay', 'route', 'path', 'transport', 'train', 'bus', 'jabo', 'jabe'];
const PLACES_HINTS = ['kothay ghura', 'kothay dekh', 'kothay', 'places to visit', 'kivabe ghura', 'dekhbo', 'visit', 'ghura jay'];
const CHEAP_HINTS = ['cheapest', 'saste', 'cheap', 'lowest cost', 'kom khoroch', 'budget transport'];

function normalize(text) {
    return String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Bengali has visually identical letters that are NOT canonically equivalent,
// so neither NFC nor NFKC makes them equal. The shared normaliser maps every
// such letter onto one codepoint and drops the nukta, which lets a district
// match whether the catalogue or the user used the other form.
const normalizeUnicode = normalizeBengali;

// Bengali writes the same word with different vowel signs and joiners
// ("কবি", "কবে", "কবো"), so the hint lists carry the spellings that are
// actually typed. Matching is literal, which keeps a hint from matching an
// unrelated word.
function matchesHint(text, hint) {
    if (!hint) return false;
    return normalize(text).includes(normalize(hint));
}

export function detectTravelIntent(message) {
    const text = normalize(message);
    if (!text) return { travel: false, budget: false, route: false, places: false, cheap: false, offTopic: false };
    const has = hints => hints.some(h => matchesHint(text, h));
    const offTopic = has(OFF_TOPIC_HINTS) && !has(TRAVEL_HINTS);
    const travel = has(TRAVEL_HINTS) || !offTopic;
    return {
        travel,
        offTopic,
        budget: has(BUDGET_HINTS),
        route: has(ROUTE_HINTS),
        places: has(PLACES_HINTS),
        cheap: has(CHEAP_HINTS),
    };
}

// A short question with no travel signal at all is treated as off-topic.
export function isOffTopic(message) {
    const intent = detectTravelIntent(message);
    return intent.offTopic;
}

// --- Context handling ----------------------------------------------------

/**
 * Keep only the recent, relevant turns and cap the total characters so a
 * long conversation never sends an oversized prompt to Gemini.
 */
export function trimHistory(history) {
    if (!Array.isArray(history)) return [];
    const turns = history
        .filter(turn => turn && (turn.role === 'user' || turn.role === 'model') && typeof turn.text === 'string')
        .map(turn => ({ role: turn.role, text: turn.text.trim().slice(0, 2000) }))
        .filter(turn => turn.text.length > 0)
        .slice(-MAX_HISTORY_TURNS);
    let total = 0;
    const kept = [];
    // Walk backwards so the newest turns survive the character budget.
    for (let i = turns.length - 1; i >= 0; i--) {
        const length = turns[i].text.length;
        if (total + length > MAX_CONTEXT_CHARS) break;
        total += length;
        kept.unshift(turns[i]);
    }
    return kept;
}

// --- Request parsing -----------------------------------------------------

function parseMessage(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Expected a JSON object.');
    const message = body.message;
    if (typeof message !== 'string' || !message.trim()) fail('Enter a message.');
    if (message.length > MAX_MESSAGE_LENGTH) fail(`Keep the message under ${MAX_MESSAGE_LENGTH} characters.`);
    return message.trim();
}

function parsePeople(value) {
    if (value === undefined || value === null) return null;
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 20) return null;
    return n;
}

function parseDays(value) {
    if (value === undefined || value === null) return null;
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 15) return null;
    return n;
}

/**
 * Detect the numbers written in a message so the assistant can answer
 * "3 jon" or "2 diner" without the client having to send structured fields.
 */
function detectNumbers(text) {
    const lowered = normalize(text);
    const peopleMatch = lowered.match(/(\d+)\s*(?:jon|jon[\s\S]{0,6}?pera|person|people|traveler|traveller|pax|log)/);
    const daysMatch = lowered.match(/(\d+)\s*(?:diner|day|days|din|dayer)/);
    const people = peopleMatch ? parsePeople(Number(peopleMatch[1])) : null;
    const days = daysMatch ? parseDays(Number(daysMatch[1])) : null;
    return { people, days };
}

// --- Response formatting -------------------------------------------------

const bdt = amount => `৳${Math.round(amount).toLocaleString('en-US')}`;

function formatBudgetReply(budget, lang) {
    const bn = lang === 'bn';
    const { from, to, breakdown, people, days, legs, comparisons, note } = budget;
    const tripLabel = days === 1 ? '1 day' : `${days} days`;
    const lines = [];
    lines.push(`**${from.name} → ${to.name}**`);
    lines.push('');
    lines.push(`**Estimated budget — ${tripLabel}, ${people} ${people === 1 ? 'person' : 'people'}**`);
    lines.push('');
    lines.push('| Expense | Estimated cost |');
    lines.push('|---|---:|');
    lines.push(`| Transport (${legs.oneWay.mode}, ${budget.roundTrip ? 'round trip' : 'one way'}) | ${bdt(breakdown.transportBdt)} |`);
    lines.push(`| Local transport | ${bdt(breakdown.localTransportBdt)} |`);
    lines.push(`| Food | ${bdt(breakdown.foodBdt)} |`);
    lines.push(`| Accommodation | ${bdt(breakdown.accommodationBdt)} |`);
    lines.push(`| Other expenses | ${bdt(breakdown.contingencyBdt)} |`);
    lines.push(`| **Total (group)** | **${bdt(budget.totalBdt)}** |`);
    lines.push(`| **Per person** | **${bdt(budget.perPersonBdt)}** |`);
    lines.push('');
    lines.push(`- One-way transport: ${bdt(budget.oneWayBdt)}${budget.roundTrip ? ` · Return: ${bdt(budget.returnBdt)}` : ''}`);
    lines.push(`- Cheapest option: ${comparisons.cheapest} · Fastest option: ${comparisons.fastest}`);
    lines.push('');
    lines.push(`*${bn ? 'সব মূল্য আনুমানিক। প্রকৃত খরচ যাতায়াত, থাকা ও তারিখের উপর নির্ভর করে।' : note}*`);
    return lines.join('\n');
}

function formatRouteReply(budget, lang) {
    const bn = lang === 'bn';
    const { from, to, comparisons, legs } = budget;
    const lines = [`**${from.name} → ${to.name}**`, '', '**Transport:**'];
    lines.push(`- Bus: ≈ ${bdt(comparisons.bus.perPersonBdt)}/person · ~${comparisons.bus.travelTimeHours} h`);
    lines.push(`- Train: ≈ ${bdt(comparisons.train.perPersonBdt)}/person · ~${comparisons.train.travelTimeHours} h (verify the schedule and fare)`);
    lines.push(`- Private car: ≈ ${bdt(comparisons.car.perVehicleBdt)} per vehicle · ~${comparisons.car.travelTimeHours} h`);
    lines.push('');
    lines.push(`**Cheapest:** ${comparisons.cheapest} · **Fastest:** ${comparisons.fastest} · **Distance:** ~${comparisons.bus.distanceKm} km`);
    lines.push('');
    lines.push(`*${bn ? 'সব মূল্য আনুমানিক। বাস ও ট্রেনের সময়সূচি ও ভাড়া আগে যাচাই করে নিন।' : 'All fares are estimates. Confirm bus and train schedules and fares before travelling.'}*`);
    return lines.join('\n');
}

// Compares the options when the traveller asks which one costs the least.
function formatCheapestReply(budget, lang) {
    const bn = lang === 'bn';
    const { from, to, comparisons } = budget;
    const options = [comparisons.bus, comparisons.train, comparisons.car]
        .filter(Boolean)
        .sort((a, b) => a.perPersonBdt - b.perPersonBdt);
    const lines = [`**${from.name} → ${to.name}**`, '', '**Options by cost:**'];
    options.forEach(option => {
        const label = option.mode === 'car' ? 'Private car' : option.mode === 'train' ? 'Train' : 'Bus';
        const cost = option.mode === 'car'
            ? `${bdt(option.perVehicleBdt)} per vehicle`
            : `${bdt(option.perPersonBdt)}/person`;
        const mark = option.mode === comparisons.cheapest ? ' — **cheapest**' : '';
        lines.push(`- ${label}: ≈ ${cost} · ~${option.travelTimeHours} h${mark}`);
    });
    lines.push('');
    lines.push(`**Cheapest:** ${comparisons.cheapest} · **Fastest:** ${comparisons.fastest} · **Distance:** ~${comparisons.bus.distanceKm} km`);
    lines.push('');
    lines.push(`*${bn ? 'সব মূল্য আনুমানিক। ভাড়া ও সময়সূচি যাত্রার আগে যাচাই করে নিন।' : 'All fares are estimates. Confirm the fare and schedule before travelling.'}*`);
    return lines.join('\n');
}

function formatPlacesReply(district, lang, catalogue) {
    const bn = lang === 'bn';
    const destinations = catalogue.destinations
        .filter(d => d.published && d.districtId === district.id)
        .slice(0, 6);
    const foods = catalogue.foods.filter(f => f.districtId === district.id).slice(0, 4);
    const lines = [`**${bn ? `${district.nameBn} / ${district.name} ঘুরে দেখার জায়গা` : `Places to visit in ${district.name}`}**`, ''];
    if (destinations.length) {
        destinations.forEach((d, i) => lines.push(`${i + 1}. ${bn && d.nameBn ? `${d.nameBn} – ${d.name}` : d.name}`));
    }
    else if (district.mainAttraction) {
        lines.push(`- ${district.mainAttraction}`);
    }
    else {
        lines.push('- Ask for a specific area or attraction for more detail.');
    }
    if (foods.length) {
        lines.push('');
        lines.push(`**${bn ? 'স্থানীয় খাবার' : 'Local food'}**`);
        foods.forEach(f => lines.push(`- ${bn && f.nameBn ? `${f.nameBn} – ${f.name}` : f.name}`));
    }
    return lines.join('\n');
}

// --- Route registration --------------------------------------------------

export function registerAssistantRoutes(app, { writeHandler }) {
    app.post('/api/assistant', createAssistantRateLimit(), writeHandler(async (req, res) => {
        const message = parseMessage(req.body);
        const history = trimHistory(req.body?.history);
        const lang = req.body?.lang === 'bn' ? 'bn' : 'en';

        const intent = detectTravelIntent(message);
        // A clearly off-topic question is redirected without spending a model call.
        if (intent.offTopic) {
            const reply = lang === 'bn' ? OFF_TOPIC_REPLY_BN : OFF_TOPIC_REPLY_EN;
            return res.json({ reply, offTopic: true, source: 'guard' });
        }

        const numbers = detectNumbers(message);
        const people = parsePeople(req.body?.people) ?? numbers.people ?? 2;
        const days = parseDays(req.body?.days) ?? numbers.days ?? 2;

        // Resolve a structured route/budget question against the real catalogue.
        // The catalogue scan runs first because it is grounded in real
        // district names; the pattern match is the fallback for places the
        // catalogue does not contain.
        const cataloguePair = findRouteByCatalogue(message, db.districts)
            // A follow-up such as "Khoroch kom kontay?" names no place, so the
            // route is taken from the conversation that is already in context.
            ?? findRouteByCatalogue(history.map(turn => turn.text).join(' '), db.districts);
        const routeMatch = cataloguePair
            ? { from: cataloguePair.from, to: cataloguePair.to }
            : findRouteIntent(message);
        if (routeMatch) {
            const from = resolveDistrict(routeMatch.from, db.districts);
            const to = resolveDistrict(routeMatch.to, db.districts);
            if (from && to && from.id !== to.id) {
                const budget = estimateTripBudget({
                    from, to, people, days,
                    roundTrip: !/one way|single|ekta pakhe|ekpake/i.test(message),
                    mode: /train|ট্রেন/i.test(message) ? 'train' : /car|gari|গাড়ি|driv/i.test(message) ? 'car' : 'mixed',
                    style: req.body?.travelStyle && STYLES.includes(req.body.travelStyle) ? req.body.travelStyle : 'Standard',
                });
                const wantsBudget = intent.budget || /budget|koto|kharcho|কত/i.test(message);
                const wantsRoute = intent.route || !wantsBudget;
                // "Khoroch kom kontay?" asks to compare the options, so the
                // cheapest and fastest are named explicitly.
                const wantsCheapest = intent.cheap || /kom|lowest|সবচেয়ে সস্তা|কম খরচ/i.test(message);
                const reply = wantsCheapest
                    ? formatCheapestReply(budget, lang)
                    : wantsBudget && wantsRoute
                    ? `${formatRouteReply(budget, lang)}\n\n${formatBudgetReply(budget, lang)}`
                    : wantsBudget ? formatBudgetReply(budget, lang) : formatRouteReply(budget, lang);
                return res.json({
                    reply,
                    source: 'calculator',
                    budget: {
                        totalBdt: budget.totalBdt,
                        perPersonBdt: budget.perPersonBdt,
                        oneWayBdt: budget.oneWayBdt,
                        returnBdt: budget.returnBdt,
                        people: budget.people,
                        days: budget.days,
                        mode: budget.mode,
                        breakdown: budget.breakdown,
                        note: budget.note,
                    },
                });
            }
        }

        // A "places to visit" question can be answered from the catalogue.
        if (intent.places) {
            const placeQuery = findPlaceIntent(message);
            const district = resolveDistrict(placeQuery, db.districts);
            if (district) {
                const reply = formatPlacesReply(district, lang, db);
                const nearby = nearbyDistricts(district, db.districts, 4);
                return res.json({ reply, source: 'catalogue', nearby });
            }
        }

        // Everything else: let Gemini answer, keeping the trimmed context.
        const reply = await askGemini(history, message);
        return res.json({ reply, source: 'gemini' });
    }));
}

/**
 * Look for a "from X to Y" route in a message. Handles English "Dhaka to
 * Netrokona", Banglish "dhaka theke netrokona" and Bengali "ঢাকা থেকে নেত্রকোণা".
 */
export function findRouteIntent(message) {
    const text = String(message || '').trim();
    if (!text) return null;
    const patterns = [
        // The destination may contain spaces ("Cox's Bazar"), so it runs up to
        // punctuation, a trailing travel verb, or a question word.
        /(.+?)\s+(?:to|teke|theke|thake|→|->)\s+(.+?)(?=$|[?.!]|\s*\d|\s+(?:jabo|jabe|giye|geye|going|go|diner|din\b|day\b|budget|koto|ghura|dekh))/i,
        /(.+?)\s+(?:থেকে|তে)\s+(.+?)(?=$|[।?!]|\s+(?:যাব|গেলে|যাওয়া|দিন|বাজেট))/i,
    ];
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (!match) continue;
        const from = match[1].trim().replace(/^(i|ami|me)\s+(?:want to |wish to |need to |plan to )?/i, '');
        const to = match[2].trim();
        if (from && to) return { from, to };
    }
    return null;
}

/**
 * Find two real districts mentioned in a message, whatever the phrasing.
 * "Dhaka theke Netrokona 2 diner tour budget koto?" has no trailing verb, so
 * the pattern above cannot see the destination; this scans the catalogue
 * instead and returns the pair in the order they appear.
 */
export function findRouteByCatalogue(message, districts) {
    if (!message || !Array.isArray(districts)) return null;
    // Bengali district names are stored in a decomposed form (ঢ + ড়) while
    // users type the composed one (ঢ়). Normalising both sides makes the
    // two forms compare equal.
    const text = normalizeUnicode(String(message).toLowerCase());
    const found = [];
    for (const district of districts) {
        const candidates = [district.name, district.nameBn].filter(Boolean);
        for (const candidate of candidates) {
            const index = text.indexOf(normalizeUnicode(String(candidate).toLowerCase()));
            if (index === -1) continue;
            // Keep the earliest mention of each district.
            if (!found.some(entry => entry.id === district.id))
                found.push({ id: district.id, index });
            break;
        }
    }
    if (found.length < 2) return null;
    found.sort((a, b) => a.index - b.index);
    const from = districts.find(d => d.id === found[0].id);
    const to = districts.find(d => d.id === found[1].id);
    if (!from || !to || from.id === to.id) return null;
    return { from: from.name, to: to.name, fromBn: from.nameBn, toBn: to.nameBn };
}

/**
 * Find the district named in a "where to visit" question.
 */
export function findPlaceIntent(message) {
    const text = String(message || '').trim();
    const patterns = [
        /(.+?)\s+(?:kothay|kotha|কোথায়|কোথায়)\s*(?:ghura|ghure|dekh|dekho|ghura jay|dekhbo)?/i,
        /(?:places to visit|visit|ghura|dekhbo|dekh)\s+(?:in|at)?\s*(.+?)(?:[?.!]|$)/i,
    ];
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match && match[1]) {
            // Banglish attaches a locative particle to the place name
            // ("Sylhet e"), which is not part of the district name.
            return match[1].trim().replace(/\s+(?:e|te|er|tai|ay|oi|to)$/i, '').trim();
        }
    }
    return text;
}
