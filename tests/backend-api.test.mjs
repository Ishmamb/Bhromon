import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

// No production data or fixed passwords: each run gets an isolated database,
// random test credentials, its own uploads folder and an available local port.
test('backend modules, authorization, validation, rate limiting and restart persistence', { timeout: 120000 }, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'banglavoyage-backend-'));
    const database = path.join(dir, 'test.sqlite');
    writeFileSync(database, '');
    const probe = createServer();
    probe.listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const port = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    const adminPassword = randomBytes(24).toString('hex');
    const password = randomBytes(24).toString('hex');
    const email = 'integration-' + randomBytes(8).toString('hex') + '@example.com';
    const env = { ...process.env, DATABASE_URL: 'file:' + database, PORT: String(port),
        JWT_SECRET: randomBytes(32).toString('hex'), BHROMON_UPLOAD_DIR: path.join(dir, 'uploads'),
        BHROMON_DEMO_ADMIN_PASSWORD: adminPassword, BHROMON_DEMO_TRAVELER_PASSWORD: '',
        COOKIE_SECURE: 'false', TRUST_PROXY_HOPS: '0' };
    const base = 'http://127.0.0.1:' + port;
    let child; let output = '';
    const stop = async () => {
        if (child && child.exitCode === null && child.signalCode === null) {
            const closed = once(child, 'exit');
            child.kill();
            await closed;
        }
    };
    const start = async () => {
        child = spawn(process.execPath, ['server.js', '--production'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
        child.stdout.on('data', d => { output += d; });
        child.stderr.on('data', d => { output += d; });
        for (let i = 0; i < 200; i++) {
            if (child.exitCode !== null) throw Error(output);
            try { if ((await fetch(base + '/api/divisions')).ok) return; } catch {}
            await wait(100);
        }
        throw Error('Server did not become ready: ' + output);
    };
    const request = async (endpoint, method = 'GET', body, token, extraHeaders = {}) => {
        const response = await fetch(base + endpoint, { method,
            headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
                ...(token ? { Authorization: 'Bearer ' + token } : {}), ...extraHeaders },
            body: body === undefined ? undefined : JSON.stringify(body) });
        const data = await response.json();
        return { response, data };
    };
    try {
        execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'], { env, stdio: 'pipe' });
        await start();
        const catalogue = await request('/api/districts');
        assert.equal(catalogue.data.length, 64);
        assert.equal((await request('/api/divisions')).data.length, 8);
        assert.equal(catalogue.response.headers.get('cache-control'), 'no-store');
        assert.equal(catalogue.response.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(catalogue.response.headers.get('x-frame-options'), 'SAMEORIGIN');
        assert.equal(catalogue.response.headers.get('x-powered-by'), null);
        const docs = (await request('/api/docs')).data;
        assert.equal(docs.openapi, '3.0.3');
        for (const file of ['auth', 'catalogue', 'journey', 'admin', 'exports']) {
            const source = readFileSync('server/routes/' + file + '.js', 'utf8');
            for (const match of source.matchAll(/app\.(get|post|patch|delete)\('([^']+)'/g)) {
                const route = match[2].replace(/:([\w]+)/g, '{$1}');
                assert.ok(docs.paths[route]?.[match[1]], 'Missing docs for ' + match[1] + ' ' + route);
            }
        }
        assert.equal((await request('/api/does-not-exist')).response.status, 404);
        assert.equal((await request('/api/user/trips')).response.status, 401);
        const destinations = (await request('/api/destinations')).data;
        assert.ok(destinations.length > 100);
        const foods = (await request('/api/foods')).data;
        assert.ok(foods.length > 0);
        assert.ok((await request('/api/search?q=Dhaka')).data.districts.length);
        const exportResponse = await fetch(base + '/api/export/catalog.xlsx');
        assert.equal(exportResponse.status, 200);
        assert.match(exportResponse.headers.get('content-type'), /spreadsheetml/);
        assert.ok((await exportResponse.arrayBuffer()).byteLength > 1000);

        const malformed = await fetch(base + '/api/auth/register', { method: 'POST',
            headers: { 'Content-Type': 'application/json' }, body: '{"name":' });
        assert.equal(malformed.status, 400);
        assert.equal((await request('/api/auth/register', 'POST', { email: 'bad', name: 'Tester', password })).response.status, 400);
        const registered = await request('/api/auth/register', 'POST', { email, name: 'Tester', password, role: 'ADMIN' });
        assert.equal(registered.response.status, 201);
        assert.equal(registered.data.user.role, 'USER');
        assert.equal(registered.data.user.passwordHash, undefined);
        assert.equal(registered.data.user.sessionVersion, undefined);
        const cookie = registered.response.headers.get('set-cookie');
        assert.match(cookie, /HttpOnly/i);
        assert.match(cookie, /SameSite=Lax/i);
        assert.doesNotMatch(cookie, /; Secure/i);
        const token = registered.data.token;
        const cookieMe = await request('/api/auth/me', 'GET', undefined, null, { Cookie: cookie.split(';')[0] });
        assert.equal(cookieMe.data.user.id, registered.data.user.id);
        assert.equal((await request('/api/admin/users', 'GET', undefined, token)).response.status, 403);
        assert.equal((await request('/api/auth/profile', 'PATCH', { preferredLang: 'xx' }, token)).response.status, 400);
        assert.equal((await request('/api/auth/profile', 'PATCH', { name: 'New Name', role: 'ADMIN', preferredLang: 'bn' }, token)).data.user.role, 'USER');
        assert.equal((await request('/api/user/saved-destinations/invalid', 'POST', {}, token)).response.status, 404);
        const bookmark = await request('/api/user/saved-destinations/' + destinations[0].id, 'POST', {}, token);
        assert.ok(bookmark.data.savedDestinationIds.includes(destinations[0].id));
        assert.equal((await request('/api/user/saved-foods/' + foods[0].id, 'POST', {}, token)).response.status, 200);
        const trip = { title: 'Weekend', startLocation: 'Dhaka', days: 2, people: 2, budgetBdt: 15000,
            travelStyle: 'Standard', transportMode: 'Train', travelDate: '2027-01-15', totalEstimatedBdt: 1, destinationIds: [destinations[0].id] };
        assert.equal((await request('/api/user/trips', 'POST', { ...trip, days: -1 }, token)).response.status, 400);
        assert.equal((await request('/api/user/trips', 'POST', { ...trip, destinationIds: ['invalid'] }, token)).response.status, 400);
        const estimate = await request('/api/trips/estimate', 'POST', trip);
        assert.equal(estimate.response.status, 200);
        assert.equal(estimate.data.calculatedBy, 'server');
        assert.ok(estimate.data.costs.totalBdt > 1);
        assert.equal(estimate.data.dayPlans.length, trip.days);
        assert.equal(estimate.data.dayPlans[0].date, trip.travelDate);
        assert.equal((await request('/api/trips/estimate', 'POST', { ...trip, travelDate: '2027-02-30' })).response.status, 400);
        assert.equal((await request('/api/trips/estimate', 'POST', { ...trip, startLocation: 'unknown' })).response.status, 400);
        const saved = await request('/api/user/trips', 'POST', trip, token);
        assert.equal(saved.response.status, 201);
        assert.equal(saved.data.title, trip.title);
        assert.equal(saved.data.totalEstimatedBdt, estimate.data.costs.totalBdt);
        assert.deepEqual(saved.data.destinationIds, estimate.data.orderedDestinations.map(d => d.id));
        assert.deepEqual(saved.data.warnings, estimate.data.warnings);
        const admin = await request('/api/auth/login', 'POST', { email: 'admin@banglavoyage.com', password: adminPassword });
        assert.equal(admin.response.status, 200);
        assert.equal((await request('/api/admin/overview', 'GET', undefined, admin.data.token)).response.status, 200);
        const invalidImage = await fetch(base + '/api/admin/images', { method: 'POST',
            headers: { Authorization: 'Bearer ' + admin.data.token, 'Content-Type': 'image/webp' }, body: 'not an image' });
        assert.equal(invalidImage.status, 400);
        const food = await request('/api/admin/foods', 'POST', { name: 'Test food', districtId: 'dist-dhaka', type: 'Famous Food' }, admin.data.token);
        assert.equal(food.response.status, 201);
        assert.equal((await request('/api/admin/foods/' + food.data.id, 'DELETE', undefined, admin.data.token)).response.status, 200);
        // A second traveler cannot read or delete someone else's trip.
        const other = await request('/api/auth/register', 'POST', { email: 'other-' + email, name: 'Other', password });
        assert.equal(other.response.status, 201);
        assert.deepEqual((await request('/api/user/trips', 'GET', undefined, other.data.token)).data, []);
        assert.equal((await request('/api/user/trips/' + saved.data.id, 'DELETE', undefined, other.data.token)).response.status, 404);

        await stop();
        await start();
        const persistedTrips = (await request('/api/user/trips', 'GET', undefined, token)).data;
        assert.equal(persistedTrips[0].id, saved.data.id);
        assert.equal(persistedTrips[0].totalEstimatedBdt, estimate.data.costs.totalBdt);
        assert.ok((await request('/api/auth/me', 'GET', undefined, token)).data.user.savedDestinationIds.includes(destinations[0].id));
        const loggedIn = await request('/api/auth/login', 'POST', { email, password });
        assert.equal(loggedIn.response.status, 200);
        const suspension = await request('/api/admin/users/' + registered.data.user.id, 'PATCH', { isSuspended: true }, admin.data.token);
        assert.equal(suspension.response.status, 200);
        assert.equal((await request('/api/user/trips', 'GET', undefined, loggedIn.data.token)).response.status, 401);
        const logout = await request('/api/auth/logout', 'POST');
        assert.match(logout.response.headers.get('set-cookie'), /bv_token=;/);

        // Unknown email login attempts eventually receive 429 with Retry-After.
        const randomEmail = 'unknown-' + email;
        for (let i = 0; i < 10; i++)
            assert.equal((await request('/api/auth/login', 'POST', { email: randomEmail, password })).response.status, 401);
        const throttled = await request('/api/auth/login', 'POST', { email: randomEmail, password }, null, { 'X-Forwarded-For': '192.0.2.10' });
        assert.equal(throttled.response.status, 429);
        assert.ok(Number(throttled.response.headers.get('retry-after')) > 0);
    } finally {
        await stop();
        rmSync(dir, { recursive: true, force: true });
    }
});
