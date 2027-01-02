import { z } from 'zod';

// The shape of every error of the API. The web app translates the code.
export const errorResponse = z.object({
  statusCode: z.number(),
  code: z.string(),
  error: z.string(),
  message: z.string(),
});

/** The errors of a route that checks the input and the role. */
export const commonErrors = {
  400: errorResponse,
  401: errorResponse,
  403: errorResponse,
  404: errorResponse,
};
