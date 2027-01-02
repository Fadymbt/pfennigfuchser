import { z } from 'zod';

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const text = z.string().trim().min(1).max(200);

export const postalCode = z.string().regex(/^\d{5}$/);

// People type these numbers with spaces, but we store them without.
export const compact = z
  .string()
  .overwrite((value) => value.replace(/\s/g, '').toUpperCase());

export const vatId = compact.regex(/^DE\d{9}$/);

export const role = z.enum(['owner', 'approver', 'editor', 'viewer']);
