import { defineConfig } from 'vite';

const serverPort = Number(process.env.PORT ?? 8787);
/** Second game server with simulated latency; only the netcode tests start one. */
const lagPort = Number(process.env.LAG_PORT ?? 8788);
/** Tests must not reload because someone saved a file. */
const frozen = process.env.CLIENT_NO_HMR === '1';

export default defineConfig({
  // Vite allows one dev server per cache directory. Tests bring their own, so they can run next to `npm run dev`.
  cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: Number(process.env.CLIENT_PORT ?? 5173),
    strictPort: true,
    hmr: frozen ? false : undefined,
    watch: frozen ? null : undefined,
    proxy: {
      '/ws-lag': { target: `ws://127.0.0.1:${lagPort}`, ws: true, rewrite: () => '/ws' },
      '/ws': { target: `ws://127.0.0.1:${serverPort}`, ws: true },
      '/api': { target: `http://127.0.0.1:${serverPort}` },
    },
  },
  // Two pages: the game, and the game master's desk, which must not drag the game along.
  build: { target: 'es2023', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'admin.html'] } },
});
