import { z } from 'zod';

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const text = z.string().trim().min(1).max(200);

export const postalCode = z.string().regex(/^\d{5}$/);

// People type these numbers with spaces, but we store them without.
export const compact = z
  .string()
  .overwrite((value) => value.replace(/\s/g, '').toUpperCase());

export const vatId = compact.regex(/^DE\d{9}$/);

export const unit = z.enum([
  'piece',
  'hour',
  'day',
  'month',
  'kilometer',
  'flatRate',
]);

export const vatRate = z.enum(['standard', 'reduced', 'zero']);

// Cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript.
export const priceCents = z.number().int().min(0).max(999_999_999);

export const role = z.enum(['owner', 'approver', 'editor', 'viewer']);
