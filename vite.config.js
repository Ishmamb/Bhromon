import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
export default defineConfig(() => {
    return {
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('.', import.meta.url)),
            },
        },
        server: {
            // HMR is disabled in AI Studio via DISABLE_HMR env var.
            // Do not modify—file watching is disabled to prevent flickering during agent edits.
            hmr: process.env.DISABLE_HMR !== 'true',
            // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
            watch: process.env.DISABLE_HMR === 'true' ? null : {},
            // When Vite runs standalone ("npx vite"), the API lives on the
            // Express server instead of the same origin. Without this proxy
            // /api/* falls through to the SPA fallback, the browser receives
            // HTML where it expected JSON, and the request fails to parse.
            // The Express dev server ("npm run dev") uses Vite in middleware
            // mode, where the API is already same-origin and this is unused.
            proxy: {
                '/api': {
                    target: `http://localhost:${process.env.PORT || 3000}`,
                    changeOrigin: true,
                },
            },
        },
    };
});
