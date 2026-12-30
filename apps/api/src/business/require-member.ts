import createError from '@fastify/error';
import type { FastifyRequest } from 'fastify';
import { requireUser } from '../auth/require-user.ts';
import type { Database } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';

export const NotFound = createError('NOT_FOUND', 'This does not exist', 404);
export const NotAllowed = createError(
  'NOT_ALLOWED',
  'Your role cannot do this',
  403,
);

const everyRole: Role[] = ['owner', 'approver', 'editor', 'viewer'];

// The one place that decides who may work with a business.
export const requireMember = async (
  db: Database,
  request: FastifyRequest,
  businessId: string,
  allowed = everyRole,
) => {
  const { id: userId } = await requireUser(db, request);

  const membership = await db.membership.findUnique({
    where: { userId_businessId: { userId, businessId } },
    include: { business: true },
  });

  // Strangers get "not found", so nobody can find out which businesses exist.
  if (!membership) throw new NotFound();
  if (!allowed.includes(membership.role)) throw new NotAllowed();

  return membership;
};
