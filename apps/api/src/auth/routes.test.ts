import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app.ts';
import { createDatabase } from '../database.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');
const password = 'correct horse battery';

const newAccount = () => ({
  email: `${randomUUID()}@example.com`,
  password,
  name: 'Erika Mustermann',
});

describe('accounts', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  // A new app for each test, so the login limits start at zero.
  beforeEach(async () => {
    app = await buildApp(db);
  });

  afterEach(() => app.close());
  afterAll(() => db.$disconnect());

  const post = (path: string, payload: object) =>
    app.inject({ method: 'POST', url: `/api/auth/${path}`, payload });

  const sessionOf = (response: Awaited<ReturnType<typeof post>>) =>
    response.cookies.find((cookie) => cookie.name === 'session')?.value ?? '';

  const getMe = (session: string) =>
    app.inject({ url: '/api/auth/me', cookies: { session } });

  it('creates an account and logs the user in', async () => {
    const account = newAccount();

    const response = await post('sign-up', account);

    expect(response.statusCode).toBe(201);
    const me = await getMe(sessionOf(response));
    expect(me.json()).toEqual({
      id: expect.any(String) as string,
      email: account.email,
      name: account.name,
      locale: 'de',
      isOperator: false,
    });
  });

  it('sets a cookie that scripts and other websites cannot use', async () => {
    const response = await post('sign-up', newAccount());

    expect(response.cookies).toEqual([
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
      }),
    ]);
  });

  it('stores neither the password nor the session token', async () => {
    const account = newAccount();

    const token = sessionOf(await post('sign-up', account));

    const user = await db.user.findUniqueOrThrow({
      where: { email: account.email },
      include: { sessions: true },
    });
    expect(user.passwordHash).toMatch(/^argon2id\$/);
    expect(JSON.stringify(user)).not.toContain(password);
    expect(JSON.stringify(user)).not.toContain(token);
  });

  it('rejects a second account that differs only in upper case', async () => {
    const account = newAccount();
    await post('sign-up', account);

    const response = await post('sign-up', {
      ...account,
      email: account.email.toUpperCase(),
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('rejects a short password', async () => {
    const response = await post('sign-up', {
      ...newAccount(),
      password: 'too short',
    });

    expect(response.statusCode).toBe(400);
  });

  it('logs in with the right password', async () => {
    const account = newAccount();
    await post('sign-up', account);

    const response = await post('login', account);

    expect(response.statusCode).toBe(200);
    expect((await getMe(sessionOf(response))).statusCode).toBe(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const account = newAccount();
    await post('sign-up', account);

    const wrongPassword = await post('login', {
      ...account,
      password: 'wrong password',
    });
    const unknownEmail = await post('login', newAccount());

    expect(wrongPassword.statusCode).toBe(401);
    expect(wrongPassword.json()).toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(unknownEmail.json()).toEqual(wrongPassword.json());
  });

  it('ends the session on the server when the user logs out', async () => {
    const session = sessionOf(await post('sign-up', newAccount()));

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies: { session },
    });

    expect(response.statusCode).toBe(204);
    expect((await getMe(session)).statusCode).toBe(401);
  });

  it('saves the language only for the logged-in user', async () => {
    const session = sessionOf(await post('sign-up', newAccount()));
    const other = sessionOf(await post('sign-up', newAccount()));
    const change = { method: 'PATCH', url: '/api/auth/me' } as const;
    const payload = { locale: 'en' };

    const visitor = await app.inject({ ...change, payload });
    await app.inject({ ...change, payload, cookies: { session } });

    expect(visitor.statusCode).toBe(401);
    expect((await getMe(session)).json()).toMatchObject({ locale: 'en' });
    expect((await getMe(other)).json()).toMatchObject({ locale: 'de' });
  });

  it('does not accept an expired session', async () => {
    const account = newAccount();
    const session = sessionOf(await post('sign-up', account));
    await db.session.updateMany({
      where: { user: { email: account.email } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect((await getMe(session)).statusCode).toBe(401);
  });

  it('blocks more than 10 login attempts per minute', async () => {
    const account = newAccount();
    for (let attempt = 1; attempt <= 10; attempt++) {
      expect((await post('login', account)).statusCode).toBe(401);
    }

    expect((await post('login', account)).statusCode).toBe(429);
  });
});
