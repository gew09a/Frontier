import { ConfigError, loadConfig, type ServerConfig } from './config.ts';
import { startServer } from './server.ts';

const BANNER = `
  ############################################################
  #  EPHEMERAL SANDBOX: no database, NOTHING IS SAVED.       #
  #  Characters, loot and progress vanish on disconnect.     #
  ############################################################
`;

async function main(): Promise<void> {
  const config: ServerConfig = loadConfig(process.env, process.argv.slice(2));
  if (config.ephemeral) console.warn(BANNER);
  const server = await startServer(config);
  console.log(`[server] listening on http://${config.host}:${server.port} (ws at /ws), dev commands ${config.devCommands ? 'on' : 'off'}`);
  if (config.simLatencyMs > 0 || config.simJitterMs > 0) console.log(`[server] simulating ${config.simLatencyMs} ms RTT + 0-${config.simJitterMs} ms jitter each way`);

  const shutdown = (signal: string): void => {
    console.log(`[server] ${signal}, shutting down`);
    // A second signal, or a hung connection, must still end the process.
    process.once(signal, () => process.exit(1));
    setTimeout(() => process.exit(1), 5000).unref();
    void server.close().then(() => process.exit(0));
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  if (err instanceof ConfigError) console.error(`[server] refusing to start: ${err.message}`);
  else if ((err as NodeJS.ErrnoException)?.code === 'EADDRINUSE') console.error(`[server] refusing to start: port already in use (${(err as Error).message})`);
  else console.error('[server] failed to start:', err);
  process.exit(1);
});
