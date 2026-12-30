import { createHash, randomBytes } from 'node:crypto';

export const createToken = (): string => randomBytes(32).toString('base64url');

// The token is long and random, so a fast hash is enough. Only passwords,
// which people choose themselves, need a slow one.
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
