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
import { priceCents, text, unit, vatRate } from '../schemas.ts';

// The database stores whole cents up to about 21 million euros.
const MAX_TOTAL_CENTS = 2_000_000_000;

const lineBody = z.object({
  description: z.string().trim().min(1).max(1000),
  quantityThousandths: z.number().int().min(1).max(99_999_999),
  unit,
  unitPriceCents: priceCents,
  vatRate,
});

const invoiceBody = z.object({
  clientId: z.uuid(),
  departmentId: z.uuid(),
  serviceStart: z.iso.date(),
  serviceEnd: z.iso.date().nullable(),
  paymentTermDays: z.number().int().min(0).max(365),
  note: z.string().trim().min(1).max(2000).nullable(),
  lines: z.array(lineBody).min(1).max(200),
});

const invoiceSummary = z.object({
  id: z.uuid(),
  status: z.enum(['draft', 'pending', 'sent', 'paid', 'cancelled']),
  createdAt: z.date(),
  client: z.object({ id: z.uuid(), name: z.string() }),
  department: z.object({ id: z.uuid(), name: z.string() }),
  netCents: z.number(),
  grossCents: z.number(),
});

const invoiceResponse = invoiceBody.extend(invoiceSummary.shape);

const params = z.object({ businessId: z.uuid() });
const invoiceParams = params.extend({ invoiceId: z.uuid() });

const errors = { ...commonErrors, 409: errorResponse };

const NotADraft = createError(
  'NOT_A_DRAFT',
  'Only drafts can be changed or deleted',
  409,
);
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

// Owners see all departments, everybody else only their own.
const visibleDepartments = ({ businessId, userId, role }: Membership) =>
  ({
    businessId,
    ...(role !== 'owner' && { members: { some: { userId } } }),
  }) satisfies Prisma.DepartmentWhereInput;

const visibleInvoices = (membership: Membership) =>
  ({
    businessId: membership.businessId,
    department: visibleDepartments(membership),
  }) satisfies Prisma.InvoiceWhereInput;

const withDetails = {
  client: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  business: { select: { isSmallBusiness: true } },
  lines: { orderBy: { position: 'asc' } },
} satisfies Prisma.InvoiceInclude;

type InvoiceWithDetails = Prisma.InvoiceGetPayload<{
  include: typeof withDetails;
}>;

const toDay = (date: Date) => date.toISOString().slice(0, 10);

const toResponse = ({ business, ...invoice }: InvoiceWithDetails) => ({
  ...invoice,
  ...calculateTotals(invoice.lines, business.isSmallBusiness),
  serviceStart: toDay(invoice.serviceStart),
  serviceEnd: invoice.serviceEnd && toDay(invoice.serviceEnd),
});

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

// Locks the invoice, so nobody can send it while somebody else changes it.
const lockDraft = async (
  tx: Transaction,
  membership: Membership,
  invoiceId: string,
) => {
  await tx.$queryRaw`SELECT id FROM invoices WHERE id = ${invoiceId}::uuid FOR UPDATE`;

  const invoice = await tx.invoice.findFirst({
    where: { id: invoiceId, ...visibleInvoices(membership) },
  });
  if (!invoice) throw new NotFound();
  if (invoice.status !== 'draft') throw new NotADraft();
};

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
        querystring: pageQuery,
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
      const { search, page } = request.query;
      const membership = await requireMember(
        db,
        request,
        request.params.businessId,
      );

      const where = {
        ...visibleInvoices(membership),
        ...(search && {
          client: { name: { contains: search, mode: 'insensitive' } },
        }),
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
        data: { ...toData(body), businessId, createdById: member.userId },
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
        await lockDraft(tx, member, invoiceId);
        await check(tx, member, body);

        await tx.invoiceLine.deleteMany({ where: { invoiceId } });
        return tx.invoice.update({
          where: { id: invoiceId },
          data: toData(body),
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
        await lockDraft(tx, member, invoiceId);
        await tx.invoice.delete({ where: { id: invoiceId } });
      });

      return reply.code(204).send(null);
    },
  );

  done();
};
