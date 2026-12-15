import test from 'node:test';
import assert from 'node:assert/strict';
import { detectTravelIntent, trimHistory, findRouteIntent, findRouteByCatalogue, findPlaceIntent, createAssistantRateLimit } from '../server/routes/assistant.js';
import { estimateTripBudget, estimateLeg, nearbyDistricts, resolveDistrict } from '../server/travelCost.js';

const districts = [
    { id: 'dist-dhaka', name: 'Dhaka', nameBn: 'ঢাকা', lat: 23.8103, lng: 90.4125, divisionId: 'div-dhaka' },
    { id: 'dist-sylhet', name: 'Sylhet', nameBn: 'সিলেট', lat: 24.8949, lng: 91.8687, divisionId: 'div-sylhet' },
    { id: 'dist-coxsbazar', name: 'Cox’s Bazar', nameBn: 'কক্সবাজার', lat: 21.4272, lng: 92.0058, divisionId: 'div-chattogram' },
];

test('travel intent is detected for Bangla, Banglish and English travel questions', () => {
    assert.equal(detectTravelIntent('Dhaka theke Netrokona jabo. Kivabe jawa jay?').travel, true);
    assert.equal(detectTravelIntent('ঢাকা থেকে নেত্রকোণা যাব কিভাবে?').travel, true);
    assert.equal(detectTravelIntent('Cheapest way to visit Sylhet from Dhaka?').travel, true);
    assert.equal(detectTravelIntent('2 diner tour budget koto?').budget, true);
    assert.equal(detectTravelIntent('Cheapest transport to Sajek?').cheap, true);
});

test('unrelated questions are flagged off-topic and travel questions are not', () => {
    assert.equal(detectTravelIntent('who are you').offTopic, true);
    assert.equal(detectTravelIntent('write me a python script for sorting').offTopic, true);
    assert.equal(detectTravelIntent('tell me a joke about cats').offTopic, true);
    assert.equal(detectTravelIntent('how do I get to Sylhet from Dhaka').offTopic, false);
    assert.equal(detectTravelIntent('Sylhet e kothay ghura jay?').offTopic, false);
});

test('Bengali travel questions are never mistaken for off-topic ones', () => {
    // A Bengali travel question must reach the assistant, not the guard.
    const travel = [
        '\u09dc\u09be\u0995\u09be \u09a5\u09c7\u0995\u09c7 \u09a8\u09c7\u09a4\u09cd\u09b0\u0995\u09cb\u09a3\u09be \u09af\u09be\u09ac?',
        '\u09a8\u09c7\u09a4\u09cd\u09b0\u0995\u09cb\u09a3\u09be \u0995\u09cb\u09a4\u09be\u09af \u0997\u09c1\u09b0\u09a4\u09c7 \u099c\u09be\u09af?',
        '\u09a6\u09bf\u0995\u09cd\u09b7\u09a3 \u0995\u09c7\u09ac\u09be \u0995\u09cd\u09af\u09be\u09b0?',
        '\u09a1\u09be\u0995\u09be \u09a5\u09c7\u0995\u09c7 \u09b8\u09bf\u09b2\u09c7\u099f \u09af\u09be\u09ac \u0995\u09bf\u09ad\u09be\u09ac\u09c7?',
    ];
    for (const message of travel)
        assert.equal(detectTravelIntent(message).offTopic, false, message);
});

test('Bengali questions that are not about travel are rejected', () => {
    assert.equal(detectTravelIntent('\u09b0\u09ac\u09c0\u0982\u09a6\u09cd\u09b0\u09a8\u09be\u09a5 \u0995\u09ac\u09c7').offTopic, true);
    assert.equal(detectTravelIntent('\u09b0\u09ac\u09c0\u0982\u09a6\u09cd\u09b0\u09a8\u09be\u09a5 \u0995\u09b0\u09c7\u09b0 \u0995\u09cb\u09a1').offTopic, true);
});

test('history trimming keeps the newest turns and respects the character budget', () => {
    const long = 'x'.repeat(3000);
    const history = [
        { role: 'user', text: 'old question' },
        { role: 'model', text: 'old answer' },
        { role: 'user', text: long },
        { role: 'model', text: 'recent answer' },
    ];
    const trimmed = trimHistory(history);
    // The newest turns survive and the total stays inside the budget.
    assert.equal(trimmed[trimmed.length - 1].text, 'recent answer');
    assert.ok(trimmed.reduce((n, t) => n + t.text.length, 0) <= 6000);
});

test('history trimming drops the oldest turns once the character budget is exceeded', () => {
    // Each turn is capped at 2000 characters, so four such turns exceed the
    // 6000-character total budget and the oldest one must be dropped.
    const chunk = 'y'.repeat(2000);
    const history = [
        { role: 'user', text: chunk },
        { role: 'model', text: chunk },
        { role: 'user', text: chunk },
        { role: 'model', text: chunk },
        { role: 'user', text: 'newest' },
    ];
    const trimmed = trimHistory(history);
    assert.ok(trimmed.length < history.length, 'at least one old turn must be dropped');
    assert.equal(trimmed[trimmed.length - 1].text, 'newest');
    assert.ok(trimmed.reduce((n, t) => n + t.text.length, 0) <= 6000);
});

test('malformed history entries are discarded rather than forwarded', () => {
    const trimmed = trimHistory([{ role: 'system', text: 'ignore' }, { role: 'user', text: '  ' }, null, { role: 'user', text: 'ok' }]);
    assert.deepEqual(trimmed, [{ role: 'user', text: 'ok' }]);
});

test('route intent is found in English, Banglish and Bengali phrasing', () => {
    assert.deepEqual(findRouteIntent('Dhaka to Sylhet jabo'), { from: 'Dhaka', to: 'Sylhet' });
    assert.deepEqual(findRouteIntent('Sylhet theke Cox’s Bazar jabo'), { from: 'Sylhet', to: 'Cox’s Bazar' });
    assert.deepEqual(findRouteIntent('ঢাকা থেকে নেত্রকোণা যাব'), { from: 'ঢাকা', to: 'নেত্রকোণা' });
    assert.equal(findRouteIntent('no route here at all'), null);
});

test('the catalogue scan finds a route even without a trailing verb', () => {
    const pair = findRouteByCatalogue('Dhaka theke Netrokona 2 diner tour budget koto?', [
        { id: 'dist-dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
        { id: 'dist-netrokona', name: 'Netrokona', nameBn: 'নেত্রকোণা' },
    ]);
    assert.deepEqual(pair, { from: 'Dhaka', to: 'Netrokona', fromBn: 'ঢাকা', toBn: 'নেত্রকোণা' });
    // A single district is not a route.
    assert.equal(findRouteByCatalogue('Dhaka e kothay ghura jay?', [
        { id: 'dist-dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
    ]), null);
    // The same district twice is not a route either.
    assert.equal(findRouteByCatalogue('Dhaka to Dhaka', [
        { id: 'dist-dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
    ]), null);
});

test('place intent extracts the district name', () => {
    // The Banglish locative particle is trimmed, so the extracted name
    // matches a real district instead of "sylhet e".
    assert.equal(findPlaceIntent('Sylhet e kothay ghura jay?').toLowerCase(), 'sylhet');
    assert.ok(findPlaceIntent('where can I visit in Sylhet').toLowerCase().includes('sylhet'));
});

test('district resolution tolerates the Banglish locative particle', () => {
    // "Sylhet e" is the most common way to ask about a district, so the
    // trailing particle must not stop the name from resolving.
    assert.equal(resolveDistrict('Sylhet e', districts)?.id, 'dist-sylhet');
    assert.equal(resolveDistrict('Sylhete', districts)?.id, 'dist-sylhet');
    assert.equal(resolveDistrict('sylhet e', districts)?.id, 'dist-sylhet');
    assert.equal(resolveDistrict('kothay sylhet e', districts)?.id, 'dist-sylhet');
    assert.equal(resolveDistrict('Cox e Bazar', districts)?.id, 'dist-coxsbazar');
});

test('district resolution accepts common alternate spellings', () => {
    assert.equal(resolveDistrict('Coxsbazar', districts)?.id, 'dist-coxsbazar');
    assert.equal(resolveDistrict('Cox sbazar', districts)?.id, 'dist-coxsbazar');
});

test('the cost engine produces a consistent per-person and group total', () => {
    const budget = estimateTripBudget({
        from: districts[0], to: districts[1], people: 4, days: 2, roundTrip: true, mode: 'mixed', style: 'Standard',
    });
    assert.equal(budget.people, 4);
    assert.equal(budget.days, 2);
    assert.equal(budget.nights, 1);
    assert.equal(budget.rooms, 2);
    const { transportBdt, localTransportBdt, foodBdt, accommodationBdt, contingencyBdt } = budget.breakdown;
    const sum = transportBdt + localTransportBdt + foodBdt + accommodationBdt;
    assert.equal(budget.totalBdt, sum + contingencyBdt);
    assert.equal(budget.perPersonBdt, Math.round(budget.totalBdt / 4));
    // One-way and return are reported separately and add up to the transport line.
    assert.equal(budget.oneWayBdt + budget.returnBdt, transportBdt);
});

test('group size scales food, local transport and accommodation', () => {
    const solo = estimateTripBudget({ from: districts[0], to: districts[2], people: 1, days: 2, style: 'Standard' });
    const group = estimateTripBudget({ from: districts[0], to: districts[2], people: 4, days: 2, style: 'Standard' });
    assert.ok(group.breakdown.foodBdt > solo.breakdown.foodBdt);
    assert.ok(group.breakdown.localTransportBdt > solo.breakdown.localTransportBdt);
    assert.ok(group.breakdown.accommodationBdt > solo.breakdown.accommodationBdt);
    // Per-person cost must not grow with group size for the same trip.
    assert.ok(group.perPersonBdt <= solo.perPersonBdt + 1);
});

test('one-way trips report no return cost', () => {
    const budget = estimateTripBudget({ from: districts[0], to: districts[1], people: 2, days: 1, roundTrip: false });
    assert.equal(budget.returnBdt, 0);
    assert.equal(budget.oneWayBdt, budget.breakdown.transportBdt);
    assert.equal(budget.nights, 0);
});

test('travel style changes the estimate', () => {
    const budget = estimateTripBudget({ from: districts[0], to: districts[1], people: 2, days: 2, style: 'Budget' });
    const comfortable = estimateTripBudget({ from: districts[0], to: districts[1], people: 2, days: 2, style: 'Comfortable' });
    assert.ok(comfortable.totalBdt > budget.totalBdt);
});

test('every mode is estimated and cheapest and fastest are identified', () => {
    const budget = estimateTripBudget({ from: districts[0], to: districts[2], people: 2, days: 2 });
    for (const mode of ['bus', 'train', 'car'])
        assert.ok(budget.comparisons[mode].perPersonBdt > 0);
    assert.ok(['bus', 'train', 'car'].includes(budget.comparisons.cheapest));
    assert.ok(['bus', 'train', 'car'].includes(budget.comparisons.fastest));
});

test('leg estimates scale with distance and stay positive', () => {
    const near = estimateLeg(districts[0], districts[1], 'bus');
    const far = estimateLeg(districts[0], districts[2], 'bus');
    assert.ok(far.distanceKm > near.distanceKm);
    assert.ok(far.perPersonBdt > near.perPersonBdt);
    assert.ok(far.travelTimeHours > near.travelTimeHours);
});

test('district resolution handles English, Bengali and Banglish spellings', () => {
    assert.equal(resolveDistrict('Dhaka', districts)?.id, 'dist-dhaka');
    assert.equal(resolveDistrict('ঢাকা', districts)?.id, 'dist-dhaka');
    assert.equal(resolveDistrict('dhaka', districts)?.id, 'dist-dhaka');
    assert.equal(resolveDistrict('Cox’s Bazar', districts)?.id, 'dist-coxsbazar');
    assert.equal(resolveDistrict('Atlantis', districts), null);
});
test('Bengali names match whether the user types the composed or decomposed form', () => {
    // "Dhaka" in Bengali is written with two different codepoints that look
    // identical on screen: the catalogue uses U+09A2 while users commonly
    // type U+09DC. Neither NFC nor NFKC unifies them, so the normaliser
    // maps both onto one letter. Both forms must resolve to the district.
    const cp = (...codes) => String.fromCodePoint(...codes);
    const catalogueForm = cp(0x09a2, 0x09be, 0x0995, 0x09be);
    const typedForm = cp(0x09dc, 0x09be, 0x0995, 0x09be);
    const nuktaForm = cp(0x09a1, 0x09bc, 0x09be, 0x0995, 0x09be);
    assert.notEqual(catalogueForm, typedForm);
    const forms = [catalogueForm, typedForm, nuktaForm];
    for (const stored of forms) {
        for (const query of forms) {
            const list = districts.map(d => ({ ...d, nameBn: stored }));
            assert.equal(resolveDistrict(query, list)?.id, 'dist-dhaka',
                `stored ${[...stored].map(c => c.codePointAt(0).toString(16))} vs query ${[...query].map(c => c.codePointAt(0).toString(16))}`);
        }
    }
});


test('the catalogue scan matches Bengali district names in either form', () => {
    const list = [{ id: 'dist-dhaka', name: 'Dhaka', nameBn: 'ঢাকা' },
        { id: 'dist-netrokona', name: 'Netrokona', nameBn: 'নেত্রকোণা' }];
    const pair = findRouteByCatalogue('ঢাকা থেকে নেত্রকোণা যাব কিভাবে?', list);
    assert.ok(pair, 'the Bengali route must be detected');
    assert.equal(pair.from, 'Dhaka');
    assert.equal(pair.to, 'Netrokona');
});

test('nearby districts exclude the origin and are sorted by distance', () => {
    const nearby = nearbyDistricts(districts[0], districts, 3);
    assert.equal(nearby.length, 2);
    assert.ok(!nearby.some(n => n.id === 'dist-dhaka'));
    assert.ok(nearby[0].distanceKm <= nearby[1].distanceKm);
});

test('the assistant rate limiter rejects requests over the limit', () => {
    let now = 1000;
    const limiter = createAssistantRateLimit({ now: () => now, perIpLimit: 2, windowMs: 60000 });
    const req = { ip: '1.2.3.4', path: '/api/assistant', method: 'POST', socket: {} };
    const ok = (res) => { res.status = () => res; res.json = () => res; res.setHeader = () => res; return res; };
    const results = [];
    for (let i = 0; i < 3; i++) {
        let passed = false;
        limiter(req, { status: (code) => { results.push(code); return { json: () => {} }; }, setHeader: () => {}, json: () => {} }, () => { passed = true; });
        if (passed) results.push(200);
    }
    assert.ok(results.includes(429), 'the third request must be rejected');
});
