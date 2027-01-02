import createError from '@fastify/error';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireUser } from '../auth/require-user.ts';
import type { Database } from '../database.ts';
import { errorResponse } from '../errors.ts';
import { role } from '../schemas.ts';
import { isValidIban } from './iban.ts';
import { requireMember } from './require-member.ts';

const text = z.string().trim().min(1).max(200);

// People type an IBAN with spaces, but we store it without them.
const compact = z
  .string()
  .overwrite((value) => value.replace(/\s/g, '').toUpperCase());

const businessBody = z.object({
  name: text,
  street: text,
  postalCode: z.string().regex(/^\d{5}$/),
  city: text,
  taxNumber: z
    .string()
    .trim()
    .regex(/^[\d/ ]{10,16}$/)
    .nullable(),
  vatId: compact.regex(/^DE\d{9}$/).nullable(),
  isSmallBusiness: z.boolean(),
  iban: compact.nullable(),
  bic: compact.regex(/^[A-Z]{6}[A-Z\d]{2}([A-Z\d]{3})?$/).nullable(),
  paymentTermDays: z.number().int().min(0).max(365),
  contactName: text,
  contactEmail: z.string().trim().pipe(z.email()),
  contactPhone: text.nullable(),
});

const businessResponse = businessBody.extend({
  id: z.uuid(),
  role,
  isSuspended: z.boolean(),
});

const listResponse = z.array(
  z.object({ id: z.uuid(), name: z.string(), role }),
);

const params = z.object({ businessId: z.uuid() });

const TaxIdMissing = createError(
  'TAX_ID_MISSING',
  'An invoice needs a tax number or a VAT ID',
  400,
);
const InvalidIban = createError('INVALID_IBAN', 'The IBAN is not valid', 400);

const check = ({ taxNumber, vatId, iban }: z.infer<typeof businessBody>) => {
  if (!taxNumber && !vatId) throw new TaxIdMissing();
  if (iban && !isValidIban(iban)) throw new InvalidIban();
};

export const businessRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  app.get(
    '/',
    { schema: { response: { 200: listResponse, 401: errorResponse } } },
    async (request) => {
      const { id: userId } = await requireUser(db, request);

      const memberships = await db.membership.findMany({
        where: { userId },
        include: { business: true },
        orderBy: { business: { name: 'asc' } },
      });

      return memberships.map(({ business, role }) => ({ ...business, role }));
    },
  );

  app.post(
    '/',
    {
      schema: {
        body: businessBody,
        response: { 201: businessResponse, 400: errorResponse },
      },
    },
    async (request, reply) => {
      const user = await requireUser(db, request);
      check(request.body);

      // One nested write is one transaction: a business never exists without
      // an owner and a department.
      const business = await db.business.create({
        data: {
          ...request.body,
          memberships: { create: { userId: user.id, role: 'owner' } },
          departments: {
            create: { name: user.locale === 'de' ? 'Allgemein' : 'General' },
          },
        },
      });

      return reply
        .code(201)
        .send({ ...business, role: 'owner', isSuspended: false });
    },
  );

  app.get(
    '/:businessId',
    {
      schema: {
        params,
        response: { 200: businessResponse, 404: errorResponse },
      },
    },
    async (request) => {
      const { businessId } = request.params;
      const { business, role } = await requireMember(db, request, businessId);

      return { ...business, role, isSuspended: business.suspendedAt !== null };
    },
  );

  app.put(
    '/:businessId',
    {
      schema: {
        params,
        body: businessBody,
        response: {
          200: businessResponse,
          400: errorResponse,
          403: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request) => {
      const { businessId } = request.params;
      const { role } = await requireMember(db, request, businessId, ['owner']);
      check(request.body);

      const business = await db.business.update({
        where: { id: businessId },
        data: request.body,
      });

      return { ...business, role, isSuspended: false };
    },
  );

  done();
};
