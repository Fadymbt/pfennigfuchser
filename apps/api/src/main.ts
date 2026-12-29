import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';

const config = loadConfig();

const app = await buildApp({ logger: true });

// Finish open requests before stopping, for example when Docker stops us.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

await app.listen({ host: '0.0.0.0', port: config.PORT });
