import { calculateTotals } from '@pfennigfuchser/einvoice';
import type { Transaction } from '../database.ts';
import type { InvoiceStatus } from '../generated/prisma/client.ts';
import { addDays, today } from './days.ts';
import {
  calculateContent,
  storedContent,
  type InvoiceWithDetails,
  withDetails,
} from './response.ts';

/**
 * Gives the next number, such as RE-2027-0001. The row stays locked until the
 * transaction ends, so others wait, and a failed transaction leaves no gap.
 */
const nextNumber = async (
  tx: Transaction,
  businessId: string,
  issueDate: string,
) => {
  const year = Number(issueDate.slice(0, 4));
  const [sequence] = await tx.$queryRaw<{ last_value: number }[]>`
    INSERT INTO number_sequences (business_id, year, last_value)
    VALUES (${businessId}::uuid, ${year}, 1)
    ON CONFLICT (business_id, year)
    DO UPDATE SET last_value = number_sequences.last_value + 1
    RETURNING last_value`;
  if (!sequence) throw new Error('The number sequence returned no row');

  return `RE-${year.toString()}-${sequence.last_value.toString().padStart(4, '0')}`;
};

/** Changes the status and adds a row to the history. */
export const changeStatus = (
  tx: Transaction,
  { id }: { id: string },
  userId: string,
  status: InvoiceStatus,
  action: 'submitted' | 'returned' | 'paid' | 'unpaid' | 'cancelled',
  comment: string | null = null,
) =>
  tx.invoice.update({
    where: { id },
    data: {
      status,
      ...(action === 'paid' && { paidAt: new Date() }),
      ...(action === 'unpaid' && { paidAt: null }),
      events: { create: { action, userId, comment } },
    },
    include: withDetails,
  });

/** Gives the invoice its number and freezes it. */
export const sendInvoice = async (
  tx: Transaction,
  invoice: InvoiceWithDetails,
  userId: string,
) => {
  const issueDate = today();

  return tx.invoice.update({
    where: { id: invoice.id },
    data: {
      ...calculateContent(invoice),
      status: 'sent',
      number: await nextNumber(tx, invoice.businessId, issueDate),
      issueDate: new Date(issueDate),
      dueDate: new Date(addDays(issueDate, invoice.paymentTermDays)),
      sentAt: new Date(),
      events: { create: { action: 'sent', userId } },
    },
    include: withDetails,
  });
};

const negate = (invoice: InvoiceWithDetails) => {
  const { isSmallBusiness } = storedContent(invoice).seller;
  const lines = invoice.lines.map(
    ({ description, quantityThousandths, unit, unitPriceCents, vatRate }) => ({
      description,
      quantityThousandths: -quantityThousandths,
      unit,
      unitPriceCents,
      vatRate,
    }),
  );

  return {
    ...calculateTotals(lines, isSmallBusiness),
    lines: { create: lines.map((line, position) => ({ ...line, position })) },
  };
};

/**
 * A sent invoice is never deleted. Instead, a second document with its own
 * number and negative amounts cancels it ("Stornorechnung").
 */
export const cancelInvoice = async (
  tx: Transaction,
  invoice: InvoiceWithDetails,
  userId: string,
) => {
  const { businessId, clientId, departmentId } = invoice;
  // The names and addresses of the original, even if they changed since.
  const { seller, buyer } = storedContent(invoice);
  const issueDate = today();

  const { lines, ...totals } = negate(invoice);
  const cancellation = await tx.invoice.create({
    data: {
      type: 'cancellation',
      businessId,
      clientId,
      departmentId,
      createdById: userId,
      cancelsInvoiceId: invoice.id,
      serviceStart: invoice.serviceStart,
      serviceEnd: invoice.serviceEnd,
      paymentTermDays: 0,
      lines,
    },
  });
  // Only now, because the database refuses new lines after sending.
  await tx.invoice.update({
    where: { id: cancellation.id },
    data: {
      ...totals,
      seller,
      buyer,
      status: 'sent',
      number: await nextNumber(tx, businessId, issueDate),
      issueDate: new Date(issueDate),
      sentAt: new Date(),
      events: { create: { action: 'sent', userId } },
    },
  });

  return changeStatus(tx, invoice, userId, 'cancelled', 'cancelled');
};
