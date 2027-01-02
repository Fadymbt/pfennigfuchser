import createError from '@fastify/error';
import { NotFound } from '../business/require-member.ts';
import type { Transaction } from '../database.ts';
import type {
  InvoiceStatus,
  Membership,
  Prisma,
} from '../generated/prisma/client.ts';
import { withDetails } from './response.ts';

const WrongStatus = createError(
  'WRONG_STATUS',
  'This is not possible in the current status of the invoice',
  409,
);

// Owners see all departments, everybody else only their own.
export const visibleDepartments = ({ businessId, userId, role }: Membership) =>
  ({
    businessId,
    ...(role !== 'owner' && { members: { some: { userId } } }),
  }) satisfies Prisma.DepartmentWhereInput;

export const visibleInvoices = (membership: Membership) =>
  ({
    businessId: membership.businessId,
    department: visibleDepartments(membership),
  }) satisfies Prisma.InvoiceWhereInput;

/** Locks the invoice until the transaction ends, so two people cannot do
 * different things with it at the same moment. */
export const lockInvoice = async (
  tx: Transaction,
  membership: Membership,
  invoiceId: string,
  allowed: InvoiceStatus[],
) => {
  await tx.$queryRaw`SELECT id FROM invoices WHERE id = ${invoiceId}::uuid FOR UPDATE`;

  const invoice = await tx.invoice.findFirst({
    where: { id: invoiceId, ...visibleInvoices(membership) },
    include: withDetails,
  });
  if (!invoice) throw new NotFound();
  if (invoice.type === 'cancellation' || !allowed.includes(invoice.status)) {
    throw new WrongStatus();
  }

  return invoice;
};
