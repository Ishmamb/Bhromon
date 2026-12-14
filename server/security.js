import jwt from 'jsonwebtoken';
import { db } from './db.js';

// Responses retain their existing API shape. Internal credentials and session
// version are never returned by the public user endpoint.
export function sanitizeUser(user) {
    const { passwordHash: _password, visitedCountryCodes: _legacy, sessionVersion: _version, ...safe } = user;
    return safe;
}

export function createAuthMiddleware(secret) {
    return (req, _res, next) => {
        const token = req.cookies?.bv_token || req.get('Authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
        if (typeof token === 'string') {
            try {
                const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
                const found = db.users.find(u => u.id === payload.userId);
                if (found && !found.isSuspended && (payload.sessionVersion ?? 0) === (found.sessionVersion ?? 0))
                    req.user = found;
            } catch {
                // Invalid, expired, or revoked token: leave request anonymous.
            }
        }
        next();
    };
}

export function requireAuth(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    next();
}

export function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'ADMIN')
        return res.status(403).json({ error: 'Admin access required' });
    next();
}

export function configureProxy(app) {
    const raw = process.env.TRUST_PROXY_HOPS;
    if (raw === undefined || raw === '') return;
    const hops = Number(raw);
    if (!Number.isInteger(hops) || hops < 0 || hops > 10)
        throw new Error('TRUST_PROXY_HOPS must be an integer from 0 to 10');
    app.set('trust proxy', hops);
}

export function sessionCookieOptions(req) {
    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure || process.env.COOKIE_SECURE === 'true',
        path: '/',
    };
}

export function securityHeaders(production) {
    return (req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        if (production && req.secure)
            res.setHeader('Strict-Transport-Security', 'max-age=31536000');
        next();
    };
}

// Fixed-window, process-local limiter with bounded memory. Untrusted forwarding
// headers are ignored by Express unless a trusted proxy hop count is configured.
export function createAuthRateLimit({ now = Date.now, maxKeys = 10000,
    loginIpLimit = 30, loginAccountLimit = 10, registerIpLimit = 10 } = {}) {
    const entries = new Map();
    const tenMinutes = 10 * 60 * 1000;
    const oneHour = 60 * 60 * 1000;
    let nextSweep = 0;
    return (req, res, next) => {
        if (req.method !== 'POST' || !['/login', '/register'].includes(req.path.toLowerCase().replace(/\/$/, '')))
            return next();
        const login = req.path.toLowerCase().replace(/\/$/, '') === '/login';
        const time = now();
        if (time >= nextSweep) {
            for (const [key, entry] of entries) if (entry.expires <= time) entries.delete(key);
            nextSweep = time + 60_000;
        }
        const ip = req.ip || req.socket.remoteAddress || 'unknown';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
        const rules = login
            ? [[JSON.stringify(['login-ip', ip]), loginIpLimit, tenMinutes],
               [JSON.stringify(['login-account', ip, email]), loginAccountLimit, tenMinutes]]
            : [[JSON.stringify(['register-ip', ip]), registerIpLimit, oneHour]];
        const reject = (seconds) => {
            res.setHeader('Retry-After', String(Math.max(1, seconds)));
            return res.status(429).json({ error: 'Too many authentication attempts. Please try again later.' });
        };
        for (const [key, limit] of rules) {
            const entry = entries.get(key);
            if (entry?.expires <= time) entries.delete(key);
            else if (entry?.count >= limit) return reject(Math.ceil((entry.expires - time) / 1000));
        }
        const newKeys = rules.filter(([key]) => !entries.has(key)).length;
        if (entries.size + newKeys > maxKeys) return reject(60);
        for (const [key, , window] of rules) {
            const entry = entries.get(key) || { count: 0, expires: time + window };
            entry.count++;
            entries.set(key, entry);
        }
        next();
    };
}
