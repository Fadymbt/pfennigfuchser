import createError from '@fastify/error';
import { calculateTotals } from '@pfennigfuchser/einvoice';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  NotFound,
  requireMember,
  writers,
} from '../business/require-member.ts';
import type { Database, Transaction } from '../database.ts';
import { commonErrors, errorResponse } from '../errors.ts';
import type { Membership, Prisma } from '../generated/prisma/client.ts';
import { countPages, pageQuery, toRange } from '../paging.ts';
import { text } from '../schemas.ts';
import { lockInvoice, visibleDepartments, visibleInvoices } from './access.ts';
import { today } from './days.ts';
import {
  invoiceBody,
  invoiceResponse,
  invoiceSummary,
  toResponse,
  withDetails,
} from './response.ts';

// The database stores whole cents up to about 21 million euros.
const MAX_TOTAL_CENTS = 2_000_000_000;

const params = z.object({ businessId: z.uuid() });
const invoiceParams = params.extend({ invoiceId: z.uuid() });

const listQuery = pageQuery.extend({
  status: z
    .enum(['draft', 'pending', 'sent', 'overdue', 'paid', 'cancelled'])
    .optional(),
});

type StatusFilter = NonNullable<z.infer<typeof listQuery>['status']>;

const statusFilter = (status: StatusFilter): Prisma.InvoiceWhereInput => {
  if (status === 'cancelled') {
    return { OR: [{ status }, { type: 'cancellation' }] };
  }
  // Nobody pays a cancellation, so it is never open or overdue.
  return status === 'overdue'
    ? {
        status: 'sent',
        type: 'invoice',
        dueDate: { lt: new Date(today()) },
      }
    : { status, type: 'invoice' };
};

const errors = { ...commonErrors, 409: errorResponse };

const UnknownClient = createError(
  'UNKNOWN_CLIENT',
  'This client does not exist',
  400,
);
const UnknownDepartment = createError(
  'UNKNOWN_DEPARTMENT',
  'This department does not exist, or you are not in it',
  400,
);
const WrongServicePeriod = createError(
  'WRONG_SERVICE_PERIOD',
  'The service period ends before it starts',
  400,
);
const TotalTooHigh = createError(
  'TOTAL_TOO_HIGH',
  'The total of the invoice is too high',
  400,
);

type InvoiceBody = z.infer<typeof invoiceBody>;

const check = async (
  tx: Transaction,
  membership: Membership,
  { clientId, departmentId, serviceStart, serviceEnd, lines }: InvoiceBody,
) => {
  if (serviceEnd && serviceEnd < serviceStart) throw new WrongServicePeriod();
  // With VAT, which is the higher total.
  if (calculateTotals(lines, false).grossCents > MAX_TOTAL_CENTS) {
    throw new TotalTooHigh();
  }

  const { businessId } = membership;
  const client = await tx.client.count({ where: { id: clientId, businessId } });
  if (client === 0) throw new UnknownClient();

  const department = await tx.department.count({
    where: { id: departmentId, ...visibleDepartments(membership) },
  });
  if (department === 0) throw new UnknownDepartment();
};

const toData = ({ lines, serviceStart, serviceEnd, ...body }: InvoiceBody) => ({
  ...body,
  serviceStart: new Date(serviceStart),
  serviceEnd: serviceEnd && new Date(serviceEnd),
  lines: {
    create: lines.map((line, position) => ({ ...line, position })),
  },
});

export const invoiceRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  app.get(
    '/',
    {
      schema: {
        params,
        querystring: listQuery,
        response: {
          200: z.object({
            found: z.number(),
            pageCount: z.number(),
            invoices: z.array(invoiceSummary),
          }),
          ...commonErrors,
        },
      },
    },
    async (request) => {
      const { search, page, status } = request.query;
      const membership = await requireMember(
        db,
        request,
        request.params.businessId,
      );

      const where = {
        ...visibleInvoices(membership),
        AND: [
          status ? statusFilter(status) : {},
          search
            ? {
                OR: [
                  {
                    client: { name: { contains: search, mode: 'insensitive' } },
                  },
                  { number: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {},
        ],
      } satisfies Prisma.InvoiceWhereInput;
      const [invoices, found] = await Promise.all([
        db.invoice.findMany({
          where,
          include: withDetails,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          ...toRange(page),
        }),
        db.invoice.count({ where }),
      ]);

      return {
        found,
        pageCount: countPages(found),
        invoices: invoices.map(toResponse),
      };
    },
  );

  // The departments in which the user can write a new invoice.
  app.get(
    '/departments',
    {
      schema: {
        params,
        response: {
          200: z.array(z.object({ id: z.uuid(), name: text })),
          ...commonErrors,
        },
      },
    },
    async (request) => {
      const membership = await requireMember(
        db,
        request,
        request.params.businessId,
      );

      return db.department.findMany({
        where: { ...visibleDepartments(membership), archivedAt: null },
        orderBy: { name: 'asc' },
      });
    },
  );

  app.post(
    '/',
    {
      schema: {
        params,
        body: invoiceBody,
        response: { 201: invoiceResponse, ...errors },
      },
    },
    async (request, reply) => {
      const { body } = request;
      const { businessId } = request.params;
      const member = await requireMember(db, request, businessId, writers);
      await check(db, member, body);

      const invoice = await db.invoice.create({
        data: {
          ...toData(body),
          businessId,
          createdById: member.userId,
          events: { create: { action: 'created', userId: member.userId } },
        },
        include: withDetails,
      });

      return reply.code(201).send(toResponse(invoice));
    },
  );

  app.get(
    '/:invoiceId',
    {
      schema: {
        params: invoiceParams,
        response: { 200: invoiceResponse, ...commonErrors },
      },
    },
    async (request) => {
      const { businessId, invoiceId } = request.params;
      const membership = await requireMember(db, request, businessId);

      const invoice = await db.invoice.findFirst({
        where: { id: invoiceId, ...visibleInvoices(membership) },
        include: withDetails,
      });
      if (!invoice) throw new NotFound();

      return toResponse(invoice);
    },
  );

  app.put(
    '/:invoiceId',
    {
      schema: {
        params: invoiceParams,
        body: invoiceBody,
        response: { 200: invoiceResponse, ...errors },
      },
    },
    async (request) => {
      const { body } = request;
      const { businessId, invoiceId } = request.params;
      const member = await requireMember(db, request, businessId, writers);

      const invoice = await db.$transaction(async (tx) => {
        await lockInvoice(tx, member, invoiceId, ['draft']);
        await check(tx, member, body);

        await tx.invoiceLine.deleteMany({ where: { invoiceId } });
        return tx.invoice.update({
          where: { id: invoiceId },
          data: { ...toData(body), version: { increment: 1 } },
          include: withDetails,
        });
      });

      return toResponse(invoice);
    },
  );

  // A draft has no number yet, so deleting it leaves no gap.
  app.delete(
    '/:invoiceId',
    {
      schema: {
        params: invoiceParams,
        response: { 204: z.null(), ...errors },
      },
    },
    async (request, reply) => {
      const { businessId, invoiceId } = request.params;
      const member = await requireMember(db, request, businessId, writers);

      await db.$transaction(async (tx) => {
        await lockInvoice(tx, member, invoiceId, ['draft']);
        await tx.invoice.delete({ where: { id: invoiceId } });
      });

      return reply.code(204).send(null);
    },
  );

  done();
};
