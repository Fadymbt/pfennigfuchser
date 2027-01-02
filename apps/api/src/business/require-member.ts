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
export const Suspended = createError(
  'BUSINESS_SUSPENDED',
  'This business is suspended and can only be read',
  403,
);

/** The roles that can change clients, products and drafts. */
export const writers: Role[] = ['owner', 'approver', 'editor'];

/** The roles that can send and cancel invoices. */
export const approvers: Role[] = ['owner', 'approver'];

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
  if (membership.business.suspendedAt && request.method !== 'GET') {
    throw new Suspended();
  }

  return membership;
};
