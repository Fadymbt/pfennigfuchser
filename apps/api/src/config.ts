import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().default(3000),
});

// Stops the app at startup with a clear message if a setting is missing.
export const loadConfig = (env = process.env) => configSchema.parse(env);
