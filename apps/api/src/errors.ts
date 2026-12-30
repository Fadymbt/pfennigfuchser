import { z } from 'zod';

// The shape of every error of the API. The web app translates the code.
export const errorResponse = z.object({
  statusCode: z.number(),
  code: z.string(),
  error: z.string(),
  message: z.string(),
});
