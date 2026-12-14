import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { validateRegistration, validateLogin, validateProfile, validateTrip, RequestValidationError } from '../server/validation.js';
import { createAuthRateLimit, sessionCookieOptions } from '../server/security.js';

const password = randomBytes(16).toString('hex');

test('registration validates email, text, and bcrypt byte limit', () => {
    const valid = { email: '  Visitor@EXAMPLE.COM ', name: ' Visitor ', password };
    assert.equal(validateRegistration(valid).email, 'visitor@example.com');
    assert.equal(validateRegistration(valid).name, 'Visitor');
    for (const changes of [{ email: 'missing-at' }, { name: ' ' }, { password: 'অ'.repeat(25) }, { password: 123456 }])
        assert.throws(() => validateRegistration({ ...valid, ...changes }), RequestValidationError);
    assert.throws(() => validateRegistration([]), RequestValidationError);
    assert.equal(validateLogin({ email: 'OldAccount', password }).email, 'oldaccount');
});

test('profile cannot change roles and validates languages', () => {
    assert.deepEqual(validateProfile({ name: ' Visitor ', role: 'ADMIN', preferredLang: 'bn' }), { name: 'Visitor', preferredLang: 'bn' });
    assert.throws(() => validateProfile({ preferredLang: 'xx' }), RequestValidationError);
});

test('trip validation rejects invalid ranges, duplicate stops and unpublished destinations', () => {
    const destinations = [{ id: 'a', published: true }, { id: 'draft', published: false }];
    const body = { title: 'Trip', startLocation: 'Dhaka', destinationIds: ['a'] };
    assert.equal(validateTrip(body, destinations).days, 3);
    for (const changes of [{ days: -1 }, { days: 16 }, { people: 0 }, { people: 2.5 },
        { budgetBdt: -1 }, { totalEstimatedBdt: 1e20 }, { transportMode: 'invalid' },
        { travelStyle: 'invalid' }, { destinationIds: [] }, { destinationIds: ['a', 'a'] },
        { destinationIds: ['draft'] }, { destinationIds: ['unknown'] }])
        assert.throws(() => validateTrip({ ...body, ...changes }, destinations), RequestValidationError);
});

test('authentication limiter enforces per-account and per-IP ceilings, then expires', () => {
    let time = 0;
    const limit = createAuthRateLimit({ now: () => time, loginIpLimit: 3, loginAccountLimit: 2, registerIpLimit: 1 });
    function attempt(email, ip = '127.0.0.1', path = '/login') {
        let code = 200; let retry;
        const req = { method: 'POST', path, ip, body: { email } };
        const res = { setHeader(_key, value) { retry = value; }, status(value) { code = value; return this; }, json() {} };
        limit(req, res, () => {});
        if (code === 429) assert.ok(Number(retry) > 0);
        return code;
    }
    assert.equal(attempt('User@Example.com'), 200);
    assert.equal(attempt(' user@example.com '), 200);
    assert.equal(attempt('USER@example.com'), 429);
    assert.equal(attempt('other@example.com'), 200);
    assert.equal(attempt('third@example.com'), 429);
    assert.equal(attempt('third@example.com', '127.0.0.2'), 200);
    assert.equal(attempt('user@example.com', '127.0.0.1', '/register'), 200);
    assert.equal(attempt('other@example.com', '127.0.0.1', '/register'), 429);
    time = 600001;
    assert.equal(attempt('user@example.com'), 200);
});

test('cookie security follows HTTPS and keeps HTTP-only, SameSite protection', () => {
    assert.equal(sessionCookieOptions({ secure: true }).secure, true);
    assert.equal(sessionCookieOptions({ secure: false }).httpOnly, true);
    assert.equal(sessionCookieOptions({ secure: false }).sameSite, 'lax');
});
