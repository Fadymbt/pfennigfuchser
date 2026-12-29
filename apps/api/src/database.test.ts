import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { createDatabase } from './database.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

const newUser = () => ({
  email: `${randomUUID()}@example.com`,
  passwordHash: 'not-a-real-hash',
  name: 'Test User',
});

describe('database rules', () => {
  afterAll(() => db.$disconnect());

  it('rejects a second account with the same email', async () => {
    const data = newUser();
    await db.user.create({ data });

    await expect(db.user.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('deletes the sessions of a deleted user', async () => {
    const user = await db.user.create({
      data: {
        ...newUser(),
        sessions: {
          create: { tokenHash: randomUUID(), expiresAt: new Date() },
        },
      },
    });

    await db.user.delete({ where: { id: user.id } });

    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
  });
});
