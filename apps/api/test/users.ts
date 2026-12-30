import { randomUUID } from 'node:crypto';
import { createSession } from '../src/auth/sessions.ts';
import type { Database } from '../src/database.ts';

/** Creates a logged-in user directly, for tests that are not about the login. */
export const createUser = async (db: Database) => {
  const { id, email } = await db.user.create({
    data: {
      email: `${randomUUID()}@example.com`,
      passwordHash: 'not-a-real-hash',
      name: 'Erika Mustermann',
    },
  });

  return { id, email, session: await createSession(db, id) };
};
