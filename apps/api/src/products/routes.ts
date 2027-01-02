import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  NotFound,
  requireMember,
  writers,
} from '../business/require-member.ts';
import type { Database } from '../database.ts';
import { commonErrors } from '../errors.ts';
import type { Product } from '../generated/prisma/client.ts';
import { archivePageQuery, countPages, toRange } from '../paging.ts';
import { text } from '../schemas.ts';

const productBody = z.object({
  name: text,
  unit: z.enum(['piece', 'hour', 'day', 'month', 'kilometer', 'flatRate']),
  // Cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript.
  unitPriceCents: z.number().int().min(0).max(999_999_999),
  vatRate: z.enum(['standard', 'reduced', 'zero']),
});

const productResponse = productBody.extend({
  id: z.uuid(),
  isArchived: z.boolean(),
});

const params = z.object({ businessId: z.uuid() });
const productParams = params.extend({ productId: z.uuid() });

const toResponse = ({ archivedAt, ...product }: Product) => ({
  ...product,
  isArchived: archivedAt !== null,
});

export const productRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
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
            products: z.array(productResponse),
          }),
          ...commonErrors,
        },
      },
    },
    async (request) => {
      const { businessId } = request.params;
      const { search, page, archived } = request.query;
      await requireMember(db, request, businessId);

      const where = {
        businessId,
        archivedAt: archived ? { not: null } : null,
        ...(search && {
          name: { contains: search, mode: 'insensitive' as const },
        }),
      };
      const [products, found] = await Promise.all([
        db.product.findMany({
          where,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          ...toRange(page),
        }),
        db.product.count({ where }),
      ]);

      return {
        found,
        pageCount: countPages(found),
        products: products.map(toResponse),
      };
    },
  );

  app.post(
    '/',
    {
      schema: {
        params,
        body: productBody,
        response: { 201: productResponse, ...commonErrors },
      },
    },
    async (request, reply) => {
      const { businessId } = request.params;
      await requireMember(db, request, businessId, writers);

      const product = await db.product.create({
        data: { ...request.body, businessId },
      });

      return reply.code(201).send(toResponse(product));
    },
  );

  app.get(
    '/:productId',
    {
      schema: {
        params: productParams,
        response: { 200: productResponse, ...commonErrors },
      },
    },
    async (request) => {
      const { businessId, productId } = request.params;
      await requireMember(db, request, businessId);

      const product = await db.product.findFirst({
        where: { id: productId, businessId },
      });
      if (!product) throw new NotFound();

      return toResponse(product);
    },
  );

  // Products are archived and not deleted, so a click by mistake can be undone.
  app.put(
    '/:productId',
    {
      schema: {
        params: productParams,
        body: productBody.extend({ isArchived: z.boolean() }),
        response: { 204: z.null(), ...commonErrors },
      },
    },
    async (request, reply) => {
      const { businessId, productId } = request.params;
      const { isArchived, ...data } = request.body;
      await requireMember(db, request, businessId, writers);

      const { count } = await db.product.updateMany({
        where: { id: productId, businessId },
        data: { ...data, archivedAt: isArchived ? new Date() : null },
      });
      if (count === 0) throw new NotFound();

      return reply.code(204).send(null);
    },
  );

  done();
};
