import type { FastifyRequest } from 'fastify';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireUser } from '../auth/require-user.ts';
import { NotFound } from '../business/require-member.ts';
import type { Database } from '../database.ts';
import { errorResponse } from '../errors.ts';

const PAGE_SIZE = 20;

const listQuery = z.object({
  search: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

// Everything an operator may know about a business. Addresses, tax and bank
// details, clients and invoices are the private data of the business.
const businessSelect = {
  id: true,
  name: true,
  createdAt: true,
  suspendedAt: true,
  memberships: {
    where: { role: 'owner' },
    select: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  },
  _count: { select: { memberships: true } },
} as const;

const listResponse = z.object({
  totals: z.object({
    businesses: z.number(),
    suspended: z.number(),
    users: z.number(),
  }),
  found: z.number(),
  pageCount: z.number(),
  businesses: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      createdAt: z.date(),
      isSuspended: z.boolean(),
      owners: z.array(z.object({ name: z.string(), email: z.string() })),
      userCount: z.number(),
    }),
  ),
});

const requireOperator = async (db: Database, request: FastifyRequest) => {
  const user = await requireUser(db, request);
  // For everybody else, these addresses do not exist.
  if (!user.isOperator) throw new NotFound();

  return user;
};

export const manageRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  app.get(
    '/businesses',
    {
      schema: {
        querystring: listQuery,
        response: { 200: listResponse, 404: errorResponse },
      },
    },
    async (request) => {
      await requireOperator(db, request);
      const { search, page } = request.query;

      const contains = { contains: search, mode: 'insensitive' } as const;
      const where = search
        ? {
            OR: [
              { name: contains },
              {
                memberships: {
                  some: { role: 'owner', user: { email: contains } },
                },
              } as const,
            ],
          }
        : {};

      const [businesses, found, all, suspended, users] = await Promise.all([
        db.business.findMany({
          where,
          select: businessSelect,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        db.business.count({ where }),
        db.business.count(),
        db.business.count({ where: { suspendedAt: { not: null } } }),
        db.user.count(),
      ]);

      return {
        totals: { businesses: all, suspended, users },
        found,
        pageCount: Math.max(1, Math.ceil(found / PAGE_SIZE)),
        businesses: businesses.map(
          ({ suspendedAt, memberships, _count, ...business }) => ({
            ...business,
            isSuspended: suspendedAt !== null,
            owners: memberships.map(({ user }) => user),
            userCount: _count.memberships,
          }),
        ),
      };
    },
  );

  app.put(
    '/businesses/:businessId/suspension',
    {
      schema: {
        params: z.object({ businessId: z.uuid() }),
        body: z.object({ isSuspended: z.boolean() }),
        response: { 204: z.null(), 404: errorResponse },
      },
    },
    async (request, reply) => {
      const operator = await requireOperator(db, request);
      const { businessId } = request.params;
      const { isSuspended } = request.body;

      const { count } = await db.business.updateMany({
        where: { id: businessId },
        data: { suspendedAt: isSuspended ? new Date() : null },
      });
      if (count === 0) throw new NotFound();

      request.log.info(
        { operatorId: operator.id, businessId, isSuspended },
        'An operator changed the suspension of a business',
      );
      return reply.code(204).send(null);
    },
  );

  done();
};
