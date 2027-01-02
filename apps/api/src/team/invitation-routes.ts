import createError from '@fastify/error';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireUser } from '../auth/require-user.ts';
import { hashToken } from '../auth/tokens.ts';
import { Suspended } from '../business/require-member.ts';
import type { Database } from '../database.ts';
import { errorResponse } from '../errors.ts';
import { role } from '../schemas.ts';

const InvitationInvalid = createError(
  'INVITATION_INVALID',
  'This invitation has expired or was already used',
  404,
);
const OtherEmail = createError(
  'INVITATION_FOR_OTHER_EMAIL',
  'This invitation is for a different email address',
  403,
);

// The token is in the body and not in the address, because addresses end up in
// the server logs.
const body = z.object({ token: z.string().max(100) });

export const invitationRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  const findInvitation = async (token: string) => {
    const invitation = await db.invitation.findUnique({
      where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
      include: { business: true },
    });
    if (!invitation) throw new InvitationInvalid();

    return invitation;
  };

  // Works without a login, so people see who invites them before they sign up.
  app.post(
    '/preview',
    {
      schema: {
        body,
        response: {
          200: z.object({ businessName: z.string(), email: z.string(), role }),
          404: errorResponse,
        },
      },
    },
    async (request) => {
      const { business, email, role } = await findInvitation(
        request.body.token,
      );

      return { businessName: business.name, email, role };
    },
  );

  app.post(
    '/accept',
    {
      schema: {
        body,
        response: {
          200: z.object({ businessId: z.uuid() }),
          401: errorResponse,
          403: errorResponse,
          404: errorResponse,
        },
      },
    },
    async (request) => {
      const user = await requireUser(db, request);
      const { id, businessId, business, email, role, departmentIds } =
        await findInvitation(request.body.token);
      if (user.email !== email) throw new OtherEmail();
      if (business.suspendedAt) throw new Suspended();

      await db.$transaction(async (tx) => {
        // Only one of two requests at the same moment can delete the row.
        const { count } = await tx.invitation.deleteMany({ where: { id } });
        if (count === 0) throw new InvitationInvalid();

        await tx.membership.create({
          data: { userId: user.id, businessId, role },
        });
        await tx.departmentMember.createMany({
          data: departmentIds.map((departmentId) => ({
            departmentId,
            userId: user.id,
            businessId,
          })),
        });
      });

      return { businessId };
    },
  );

  done();
};
