import { z } from 'zod';

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const role = z.enum(['owner', 'approver', 'editor', 'viewer']);
