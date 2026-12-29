import base from './vite.config.ts';
const c = base as { server: { proxy: Record<string, unknown> } }, t = `127.0.0.1:${process.env.PORT}`;
c.server.proxy = { '/frontline/ws': { target: `ws://${t}`, ws: true, rewrite: () => '/ws' }, '/frontline/api': { target: `http://${t}`, rewrite: (p: string) => p.replace('/frontline', '') }, '/ws': { target: `ws://${t}`, ws: true }, '/api': { target: `http://${t}` } };
export default base;
