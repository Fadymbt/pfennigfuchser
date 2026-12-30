import createError from '@fastify/error';
import type { FastifyRequest } from 'fastify';
import type { Database } from '../database.ts';
import { findSessionUser } from './sessions.ts';

export const COOKIE_NAME = 'session';

const NotLoggedIn = createError('NOT_LOGGED_IN', 'Please log in first', 401);

export const requireUser = async (db: Database, request: FastifyRequest) => {
  const token = request.cookies[COOKIE_NAME];
  const user = token && (await findSessionUser(db, token));
  if (!user) throw new NotLoggedIn();

  return user;
};
