import cookie, { type CookieSerializeOptions } from '@fastify/cookie';
import createError from '@fastify/error';
import rateLimit from '@fastify/rate-limit';
import type { FastifyRequest } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Database } from '../database.ts';
import { Prisma } from '../generated/prisma/client.ts';
import { hashPassword, verifyPassword } from './password.ts';
import {
  createSession,
  deleteSession,
  findSessionUser,
  SESSION_DAYS,
} from './sessions.ts';

const COOKIE_NAME = 'session';

const cookieOptions: CookieSerializeOptions = {
  path: '/',
  httpOnly: true, // JavaScript cannot read it, so injected scripts cannot steal it
  secure: true, // only sent over HTTPS, and browsers also allow localhost
  sameSite: 'lax', // other websites cannot send requests in the user's name
};

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

const locale = z.enum(['de', 'en']);

const signUpBody = z.object({
  email,
  password: z.string().min(12).max(128),
  name: z.string().trim().min(1).max(100),
  locale: locale.default('de'),
});

const changesBody = z.object({ locale });

const loginBody = z.object({ email, password: z.string().max(128) });

// Also decides what leaves the API: other fields, such as the password hash,
// are removed.
const userResponse = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  locale,
});

const errorResponse = z.object({
  statusCode: z.number(),
  code: z.string(),
  error: z.string(),
  message: z.string(),
});

const EmailTaken = createError(
  'EMAIL_TAKEN',
  'An account with this email already exists',
  409,
);
const InvalidCredentials = createError(
  'INVALID_CREDENTIALS',
  'The email or the password is wrong',
  401,
);
const NotLoggedIn = createError('NOT_LOGGED_IN', 'Please log in first', 401);

// Checked when the email is unknown, so both cases take equally long.
const unusedHash = await hashPassword('no account uses this password');

export const authRoutes: FastifyPluginAsyncZod<{ db: Database }> = async (
  app,
  { db },
) => {
  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  const limit = { rateLimit: { max: 10, timeWindow: '1 minute' } };
  const sessionCookie = {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };

  const requireUser = async (request: FastifyRequest) => {
    const token = request.cookies[COOKIE_NAME];
    const user = token && (await findSessionUser(db, token));
    if (!user) throw new NotLoggedIn();

    return user;
  };

  app.post(
    '/sign-up',
    {
      config: limit,
      schema: {
        body: signUpBody,
        response: { 201: userResponse, 409: errorResponse },
      },
    },
    async (request, reply) => {
      const { password, ...profile } = request.body;
      const passwordHash = await hashPassword(password);

      const user = await db.user
        .create({ data: { ...profile, passwordHash } })
        .catch((error: unknown) => {
          const isDuplicate =
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002';
          throw isDuplicate ? new EmailTaken() : error;
        });

      reply.setCookie(
        COOKIE_NAME,
        await createSession(db, user.id),
        sessionCookie,
      );
      return reply.code(201).send(user);
    },
  );

  app.post(
    '/login',
    {
      config: limit,
      schema: {
        body: loginBody,
        response: { 200: userResponse, 401: errorResponse },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const user = await db.user.findUnique({ where: { email } });

      const isCorrect = await verifyPassword(
        password,
        user?.passwordHash ?? unusedHash,
      );
      if (!user || !isCorrect) throw new InvalidCredentials();

      reply.setCookie(
        COOKIE_NAME,
        await createSession(db, user.id),
        sessionCookie,
      );
      return user;
    },
  );

  app.post(
    '/logout',
    { schema: { response: { 204: z.null() } } },
    async (request, reply) => {
      const token = request.cookies[COOKIE_NAME];
      if (token) await deleteSession(db, token);

      return reply.clearCookie(COOKIE_NAME, cookieOptions).code(204).send(null);
    },
  );

  app.get(
    '/me',
    { schema: { response: { 200: userResponse, 401: errorResponse } } },
    (request) => requireUser(request),
  );

  app.patch(
    '/me',
    {
      schema: {
        body: changesBody,
        response: { 200: userResponse, 401: errorResponse },
      },
    },
    async (request) => {
      const { id } = await requireUser(request);

      return db.user.update({ where: { id }, data: request.body });
    },
  );
};
