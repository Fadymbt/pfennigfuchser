import { calculateTotals } from '@pfennigfuchser/einvoice';
import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.ts';
import { priceCents, unit, vatRate } from '../schemas.ts';
import { toDay, today } from './days.ts';

const lineBody = z.object({
  description: z.string().trim().min(1).max(1000),
  quantityThousandths: z.number().int().min(1).max(99_999_999),
  unit,
  unitPriceCents: priceCents,
  vatRate,
});

export const invoiceBody = z.object({
  clientId: z.uuid(),
  departmentId: z.uuid(),
  serviceStart: z.iso.date(),
  serviceEnd: z.iso.date().nullable(),
  paymentTermDays: z.number().int().min(0).max(365),
  note: z.string().trim().min(1).max(2000).nullable(),
  lines: z.array(lineBody).min(1).max(200),
});

const address = z.object({
  name: z.string(),
  street: z.string(),
  postalCode: z.string(),
  city: z.string(),
  country: z.string(),
  vatId: z.string().nullable(),
});

const seller = address.extend({
  taxNumber: z.string().nullable(),
  isSmallBusiness: z.boolean(),
  iban: z.string().nullable(),
  bic: z.string().nullable(),
  contactName: z.string(),
  contactEmail: z.string(),
  contactPhone: z.string().nullable(),
});

const buyer = address.extend({
  email: z.string().nullable(),
  buyerReference: z.string().nullable(),
});

const totals = z.object({
  netCents: z.number(),
  vat: z.array(
    z.object({ rate: vatRate, netCents: z.number(), vatCents: z.number() }),
  ),
  vatCents: z.number(),
  grossCents: z.number(),
});

const reference = z.object({ id: z.uuid(), number: z.string().nullable() });

export const invoiceSummary = z.object({
  id: z.uuid(),
  type: z.enum(['invoice', 'cancellation']),
  status: z.enum(['draft', 'pending', 'sent', 'paid', 'cancelled']),
  isOverdue: z.boolean(),
  number: z.string().nullable(),
  createdAt: z.date(),
  issueDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  client: z.object({ id: z.uuid(), name: z.string() }),
  department: z.object({ id: z.uuid(), name: z.string() }),
  grossCents: z.number(),
});

export const invoiceResponse = z.object({
  ...invoiceBody.shape,
  // A cancellation has negative quantities.
  lines: z.array(lineBody.extend({ quantityThousandths: z.number().int() })),
  ...invoiceSummary.shape,
  ...totals.shape,
  seller,
  buyer,
  version: z.number(),
  cancels: reference.nullable(),
  cancelledBy: reference.nullable(),
  events: z.array(
    z.object({
      id: z.uuid(),
      action: z.enum([
        'created',
        'submitted',
        'returned',
        'sent',
        'paid',
        'unpaid',
        'cancelled',
      ]),
      comment: z.string().nullable(),
      createdAt: z.date(),
      userName: z.string().nullable(),
    }),
  ),
});

export const withDetails = {
  client: true,
  department: { select: { id: true, name: true } },
  business: true,
  lines: { orderBy: { position: 'asc' } },
  cancels: { select: { id: true, number: true } },
  cancelledBy: { select: { id: true, number: true } },
  events: {
    orderBy: { createdAt: 'asc' },
    include: { user: { select: { name: true } } },
  },
} satisfies Prisma.InvoiceInclude;

export type InvoiceWithDetails = Prisma.InvoiceGetPayload<{
  include: typeof withDetails;
}>;

/** What a draft shows now, and what a sent invoice keeps forever. */
export const calculateContent = ({
  lines,
  business,
  client,
}: InvoiceWithDetails) => ({
  ...calculateTotals(lines, business.isSmallBusiness),
  seller: seller.parse(business),
  buyer: buyer.parse(client),
});

export const storedContent = ({
  netCents,
  vat,
  vatCents,
  grossCents,
  ...invoice
}: InvoiceWithDetails) => ({
  ...totals.parse({ netCents, vat, vatCents, grossCents }),
  seller: seller.parse(invoice.seller),
  buyer: buyer.parse(invoice.buyer),
});

export const toResponse = (invoice: InvoiceWithDetails) => {
  const content = invoice.sentAt
    ? storedContent(invoice)
    : calculateContent(invoice);
  const dueDate = invoice.dueDate && toDay(invoice.dueDate);

  return {
    ...invoice,
    ...content,
    client: { id: invoice.clientId, name: content.buyer.name },
    serviceStart: toDay(invoice.serviceStart),
    serviceEnd: invoice.serviceEnd && toDay(invoice.serviceEnd),
    issueDate: invoice.issueDate && toDay(invoice.issueDate),
    dueDate,
    // Calculated and not stored, so no job has to run every night.
    isOverdue:
      invoice.status === 'sent' && dueDate !== null && dueDate < today(),
    events: invoice.events.map(({ user, ...event }) => ({
      ...event,
      userName: user?.name ?? null,
    })),
  };
};
