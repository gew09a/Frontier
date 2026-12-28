import { loadEnvFile } from '../config.ts';
import { DatabaseUnavailable, describeUrl } from './database.ts';
import { MigrationError, migrate, pendingMigrations } from './migrate.ts';
import { makeSchema, worldUrl } from './worldSchema.ts';

/** `npm run db:migrate`, or `npm run db:migrate -- --status` to only look. */
async function main(): Promise<void> {
  loadEnvFile();
  const url = worldUrl(process.env.DATABASE_URL);
  if (!url) throw new MigrationError('DATABASE_URL is not set. Put it into .env (see .env.example), or use `npm run dev`, which finds a database by itself.');
  await makeSchema(url);
  if (process.argv.includes('--status')) {
    const files = await pendingMigrations(url);
    console.log(files.length === 0 ? `[db] ${describeUrl(url)} is up to date` : `[db] ${describeUrl(url)} still needs: ${files.join(', ')}`);
    return;
  }
  const applied = await migrate(url, { log: (line) => console.log(`[db] ${line}`) });
  console.log(`[db] ${describeUrl(url)} is up to date${applied.length === 0 ? ', nothing to do' : ''}`);
}

main().catch((err: unknown) => {
  console.error('[db]', err instanceof MigrationError || err instanceof DatabaseUnavailable ? err.message : err);
  process.exit(1);
});
