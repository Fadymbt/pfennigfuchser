import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createDatabase } from './database.ts';

const config = loadConfig();

const db = createDatabase(config.DATABASE_URL);

const app = await buildApp(db, { logger: true });
app.addHook('onClose', () => db.$disconnect());

// Finish open requests before stopping, for example when Docker stops us.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ host: '0.0.0.0', port: config.PORT });
