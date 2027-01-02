import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  NotFound,
  requireMember,
  writers,
} from '../business/require-member.ts';
import type { Database } from '../database.ts';
import { commonErrors } from '../errors.ts';
import type { Client } from '../generated/prisma/client.ts';
import { archivePageQuery, countPages, toRange } from '../paging.ts';
import { email, postalCode, text, vatId } from '../schemas.ts';

// Only clients in Germany for now. Other countries have their own VAT rules.
const clientBody = z.object({
  name: text,
  street: text,
  postalCode,
  city: text,
  email: email.nullable(),
  vatId: vatId.nullable(),
  buyerReference: text.nullable(), // public offices call it Leitweg-ID
});

const clientResponse = clientBody.extend({
  id: z.uuid(),
  isArchived: z.boolean(),
});

const params = z.object({ businessId: z.uuid() });
const clientParams = params.extend({ clientId: z.uuid() });

const toResponse = ({ archivedAt, ...client }: Client) => ({
  ...client,
  isArchived: archivedAt !== null,
});

export const clientRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  app.get(
    '/',
    {
      schema: {
        params,
        querystring: archivePageQuery,
        response: {
          200: z.object({
            found: z.number(),
            pageCount: z.number(),
            clients: z.array(clientResponse),
          }),
          ...commonErrors,
        },
      },
    },
    async (request) => {
      const { businessId } = request.params;
      const { search, page, pageSize, archived } = request.query;
      await requireMember(db, request, businessId);

      const where = {
        businessId,
        archivedAt: archived ? { not: null } : null,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { city: { contains: search, mode: 'insensitive' as const } },
          ],
        }),
      };
      const [clients, found] = await Promise.all([
        db.client.findMany({
          where,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          ...toRange(page, pageSize),
        }),
        db.client.count({ where }),
      ]);

      return {
        found,
        pageCount: countPages(found, pageSize),
        clients: clients.map(toResponse),
      };
    },
  );

  app.post(
    '/',
    {
      schema: {
        params,
        body: clientBody,
        response: { 201: clientResponse, ...commonErrors },
      },
    },
    async (request, reply) => {
      const { businessId } = request.params;
      await requireMember(db, request, businessId, writers);

      const client = await db.client.create({
        data: { ...request.body, businessId },
      });

      return reply.code(201).send(toResponse(client));
    },
  );

  app.get(
    '/:clientId',
    {
      schema: {
        params: clientParams,
        response: { 200: clientResponse, ...commonErrors },
      },
    },
    async (request) => {
      const { businessId, clientId } = request.params;
      await requireMember(db, request, businessId);

      const client = await db.client.findFirst({
        where: { id: clientId, businessId },
      });
      if (!client) throw new NotFound();

      return toResponse(client);
    },
  );

  // Clients are archived and not deleted, so a click by mistake can be undone.
  app.put(
    '/:clientId',
    {
      schema: {
        params: clientParams,
        body: clientBody.extend({ isArchived: z.boolean() }),
        response: { 204: z.null(), ...commonErrors },
      },
    },
    async (request, reply) => {
      const { businessId, clientId } = request.params;
      const { isArchived, ...data } = request.body;
      await requireMember(db, request, businessId, writers);

      const { count } = await db.client.updateMany({
        where: { id: clientId, businessId },
        data: { ...data, archivedAt: isArchived ? new Date() : null },
      });
      if (count === 0) throw new NotFound();

      return reply.code(204).send(null);
    },
  );

  done();
};
