import createError from '@fastify/error';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  approvers,
  requireMember,
  writers,
} from '../business/require-member.ts';
import type { Database } from '../database.ts';
import { commonErrors, errorResponse } from '../errors.ts';
import { lockInvoice } from './access.ts';
import { cancelInvoice, changeStatus, sendInvoice } from './actions.ts';
import { invoiceResponse, toResponse } from './response.ts';

const InvoiceChanged = createError(
  'INVOICE_CHANGED',
  'Somebody has changed this invoice in the meantime',
  409,
);

const params = z.object({ businessId: z.uuid(), invoiceId: z.uuid() });

const response = { 200: invoiceResponse, ...commonErrors, 409: errorResponse };

// What can happen to an invoice:
//   draft → pending → sent → paid
//   pending → draft, if it is returned
//   sent or paid → cancelled
export const invoiceActionRoutes: FastifyPluginCallbackZod<{
  db: Database;
}> = (app, { db }, done) => {
  app.post('/submit', { schema: { params, response } }, async (request) => {
    const { businessId, invoiceId } = request.params;
    const member = await requireMember(db, request, businessId, writers);

    const invoice = await db.$transaction(async (tx) => {
      const draft = await lockInvoice(tx, member, invoiceId, ['draft']);
      return changeStatus(tx, draft, member.userId, 'pending', 'submitted');
    });

    return toResponse(invoice);
  });

  // Approvers use it to ask for changes, editors to correct a mistake.
  app.post(
    '/return',
    {
      schema: {
        params,
        body: z.object({
          comment: z.string().trim().min(1).max(1000).nullable(),
        }),
        response,
      },
    },
    async (request) => {
      const { businessId, invoiceId } = request.params;
      const { comment } = request.body;
      const member = await requireMember(db, request, businessId, writers);

      const invoice = await db.$transaction(async (tx) => {
        const pending = await lockInvoice(tx, member, invoiceId, ['pending']);
        return changeStatus(
          tx,
          pending,
          member.userId,
          'draft',
          'returned',
          comment,
        );
      });

      return toResponse(invoice);
    },
  );

  // The version makes sure that people send exactly what they have seen.
  app.post(
    '/send',
    {
      schema: {
        params,
        body: z.object({ version: z.number().int() }),
        response,
      },
    },
    async (request) => {
      const { businessId, invoiceId } = request.params;
      const member = await requireMember(db, request, businessId, approvers);

      const invoice = await db.$transaction(async (tx) => {
        const draft = await lockInvoice(tx, member, invoiceId, [
          'draft',
          'pending',
        ]);
        if (draft.version !== request.body.version) throw new InvoiceChanged();
        return sendInvoice(tx, draft, member.userId);
      });

      return toResponse(invoice);
    },
  );

  app.put(
    '/payment',
    {
      schema: { params, body: z.object({ isPaid: z.boolean() }), response },
    },
    async (request) => {
      const { businessId, invoiceId } = request.params;
      const { isPaid } = request.body;
      const member = await requireMember(db, request, businessId, approvers);

      const invoice = await db.$transaction(async (tx) => {
        const sent = await lockInvoice(tx, member, invoiceId, [
          isPaid ? 'sent' : 'paid',
        ]);
        return changeStatus(
          tx,
          sent,
          member.userId,
          isPaid ? 'paid' : 'sent',
          isPaid ? 'paid' : 'unpaid',
        );
      });

      return toResponse(invoice);
    },
  );

  app.post('/cancel', { schema: { params, response } }, async (request) => {
    const { businessId, invoiceId } = request.params;
    const member = await requireMember(db, request, businessId, approvers);

    const invoice = await db.$transaction(async (tx) => {
      const sent = await lockInvoice(tx, member, invoiceId, ['sent', 'paid']);
      return cancelInvoice(tx, sent, member.userId);
    });

    return toResponse(invoice);
  });

  done();
};
