import type { Database } from '../database.ts';
import { createToken, hashToken } from './tokens.ts';

export const SESSION_DAYS = 30;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// Returns the token for the cookie. The database only ever sees its hash.
export const createSession = async (
  db: Database,
  userId: string,
): Promise<string> => {
  const token = createToken();
  const now = Date.now();

  await db.session.deleteMany({
    where: { userId, expiresAt: { lte: new Date(now) } },
  });
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now + SESSION_DAYS * DAY_IN_MS),
    },
  });

  return token;
};

export const findSessionUser = async (db: Database, token: string) => {
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    include: { user: true },
  });

  return session?.user;
};

export const deleteSession = async (
  db: Database,
  token: string,
): Promise<void> => {
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
};
