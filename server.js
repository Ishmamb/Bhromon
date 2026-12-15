import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { AdminValidationError } from './server/adminValidation.js';
import { initDb } from './server/db.js';
import { createAuthMiddleware, createAuthRateLimit, securityHeaders, configureProxy, requireAuth, requireAdmin } from './server/security.js';
import { RequestValidationError } from './server/validation.js';
import { GeminiError } from './server/gemini.js';
import { registerAuthRoutes } from './server/routes/auth.js';
import { registerCatalogueRoutes } from './server/routes/catalogue.js';
import { registerJourneyRoutes } from './server/routes/journey.js';
import { registerAdminRoutes } from './server/routes/admin.js';
import { registerExportRoutes } from './server/routes/exports.js';
import { registerAssistantRoutes } from './server/routes/assistant.js';

const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
if (production && !process.env.JWT_SECRET)
    console.warn('JWT_SECRET is not configured; existing sessions will expire on restart.');

async function startServer() {
    await initDb();
    const app = express();
    app.disable('x-powered-by');
    configureProxy(app);
    app.use(securityHeaders(production));
    app.use('/api', (_req, res, next) => {
        res.setHeader('Cache-Control', 'no-store');
        next();
    });
    app.use(express.json({ limit: '100kb' }));
    app.use('/api/auth', createAuthRateLimit());
    app.use(cookieParser());
    // Serialize API requests around the existing in-memory read cache so
    // no request observes a change before the SQLite transaction commits.
    let queue = Promise.resolve();
    app.use('/api', (_req, res, next) => {
        const previous = queue;
        let release;
        queue = new Promise(resolve => { release = resolve; });
        previous.then(() => {
            if (res.destroyed) {
                release();
                return;
            }
            res.once('finish', release);
            res.once('close', release);
            next();
        }).catch(next);
    });
    app.use(createAuthMiddleware(JWT_SECRET));
    const uploadDir = path.resolve(process.env.BHROMON_UPLOAD_DIR || 'public/images/admin-uploads');
    app.use('/public/images/admin-uploads', express.static(uploadDir, { setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff') }));
    app.use('/public', express.static(path.resolve(process.cwd(), 'public')));
    app.use('/src/assets', express.static(path.resolve(process.cwd(), 'src/assets')));
    function writeHandler(handler) {
        return (req, res, next) => {
            handler(req, res).catch(next);
        };
    }
    registerAuthRoutes(app, { JWT_SECRET, requireAuth, writeHandler });
    registerCatalogueRoutes(app);
    registerJourneyRoutes(app, { requireAuth, writeHandler });
    registerAdminRoutes(app, { requireAdmin, writeHandler, uploadDir });
    registerExportRoutes(app);
    registerAssistantRoutes(app, { writeHandler });

    // Machine-readable OpenAPI documentation, without external dependencies.
    const openapi = JSON.parse(await readFile(new URL('./docs/openapi.json', import.meta.url), 'utf8'));
    app.get(['/api/docs', '/api/docs/openapi.json'], (_req, res) => res.json(openapi));
    // Unknown API routes should return JSON rather than the frontend shell.
    app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found' }); });
    // --- VITE / STATIC ---
    if (!production) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    else {
        const distPath = path.resolve(process.cwd(), 'dist');
        app.use(express.static(distPath));
        app.get('*', (_req, res) => {
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }
    app.use((err, _req, res, _next) => {
        if (res.headersSent) return _next(err);
        if (err instanceof AdminValidationError || err instanceof RequestValidationError) return res.status(400).json({ error: err.message });
        if (err instanceof GeminiError) {
            console.error('Assistant failure:', err.code);
            return res.status(err.status).json({ error: err.message, code: err.code });
        }
        if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON request.' });
        if (err.status === 413) return res.status(413).json({ error: 'File or request is too large (image limit: 5 MB).' });
        console.error('Request failed:', err.name, err.code || '');
        res.status(500).json({ error: 'Request failed; no database change was committed.' });
    });
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`BanglaVoyage server running on http://localhost:${PORT}`);
    });
}
startServer().catch(err => { console.error('Startup failed:', err); process.exit(1); });
