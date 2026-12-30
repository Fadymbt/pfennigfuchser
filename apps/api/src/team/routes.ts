import createError from '@fastify/error';
import type { FastifyPluginCallbackZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireUser } from '../auth/require-user.ts';
import { createToken, hashToken } from '../auth/tokens.ts';
import { NotFound, requireMember } from '../business/require-member.ts';
import { type Database, isDuplicate } from '../database.ts';
import { errorResponse } from '../errors.ts';
import { email, role } from '../schemas.ts';
import { checkDepartments, checkOwnerLeft, lockTeam } from './rules.ts';

const INVITATION_DAYS = 7;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const departmentName = z.string().trim().min(1).max(100);

const accessBody = z.object({
  role,
  departmentIds: z.array(z.uuid()).max(100),
});

const invitationBody = accessBody.extend({ email });

const departmentResponse = z.object({
  id: z.uuid(),
  name: z.string(),
  isArchived: z.boolean(),
});

const invitationResponse = invitationBody.extend({
  id: z.uuid(),
  expiresAt: z.iso.datetime(),
});

const teamResponse = z.object({
  members: z.array(
    accessBody.extend({
      userId: z.uuid(),
      name: z.string(),
      email: z.string(),
    }),
  ),
  invitations: z.array(invitationResponse),
  departments: z.array(departmentResponse),
});

const params = z.object({ businessId: z.uuid() });
const memberParams = params.extend({ userId: z.uuid() });
const invitationParams = params.extend({ invitationId: z.uuid() });
const departmentParams = params.extend({ departmentId: z.uuid() });

const errors = {
  400: errorResponse,
  401: errorResponse,
  403: errorResponse,
  404: errorResponse,
  409: errorResponse,
};

const AlreadyMember = createError(
  'ALREADY_MEMBER',
  'This person is already in the team',
  409,
);
const DepartmentExists = createError(
  'DEPARTMENT_EXISTS',
  'There is already a department with this name',
  409,
);
const LastDepartment = createError(
  'LAST_DEPARTMENT',
  'A business needs at least one department',
  409,
);

const toDepartment = (department: {
  id: string;
  name: string;
  archivedAt: Date | null;
}) => ({
  id: department.id,
  name: department.name,
  isArchived: department.archivedAt !== null,
});

export const teamRoutes: FastifyPluginCallbackZod<{ db: Database }> = (
  app,
  { db },
  done,
) => {
  app.get(
    '/',
    { schema: { params, response: { 200: teamResponse, ...errors } } },
    async (request) => {
      const { businessId } = request.params;
      await requireMember(db, request, businessId, ['owner']);

      const [members, invitations, departments] = await Promise.all([
        db.membership.findMany({
          where: { businessId },
          include: { user: true, departments: true },
          orderBy: { user: { name: 'asc' } },
        }),
        db.invitation.findMany({
          where: { businessId },
          orderBy: { email: 'asc' },
        }),
        db.department.findMany({
          where: { businessId },
          orderBy: { name: 'asc' },
        }),
      ]);

      return {
        members: members.map(({ userId, role, user, departments }) => ({
          userId,
          role,
          name: user.name,
          email: user.email,
          departmentIds: departments.map(({ departmentId }) => departmentId),
        })),
        invitations: invitations.map((invitation) => ({
          ...invitation,
          expiresAt: invitation.expiresAt.toISOString(),
        })),
        departments: departments.map(toDepartment),
      };
    },
  );

  app.post(
    '/invitations',
    {
      schema: {
        params,
        body: invitationBody,
        response: {
          201: invitationResponse.extend({ token: z.string() }),
          ...errors,
        },
      },
    },
    async (request, reply) => {
      const { businessId } = request.params;
      const { email, role } = request.body;
      await requireMember(db, request, businessId, ['owner']);

      const isMember = await db.membership.count({
        where: { businessId, user: { email } },
      });
      if (isMember) throw new AlreadyMember();

      const departmentIds = await checkDepartments(
        db,
        businessId,
        request.body,
      );
      const token = createToken();
      const values = {
        role,
        departmentIds,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + INVITATION_DAYS * DAY_IN_MS),
      };

      // Inviting somebody again replaces the old link.
      const invitation = await db.invitation.upsert({
        where: { businessId_email: { businessId, email } },
        create: { ...values, businessId, email },
        update: values,
      });

      // Only this answer contains the token. The database has just its hash.
      return reply.code(201).send({
        ...invitation,
        token,
        expiresAt: invitation.expiresAt.toISOString(),
      });
    },
  );

  app.delete(
    '/invitations/:invitationId',
    {
      schema: {
        params: invitationParams,
        response: { 204: z.null(), ...errors },
      },
    },
    async (request, reply) => {
      const { businessId, invitationId } = request.params;
      await requireMember(db, request, businessId, ['owner']);

      const { count } = await db.invitation.deleteMany({
        where: { id: invitationId, businessId },
      });
      if (count === 0) throw new NotFound();

      return reply.code(204).send(null);
    },
  );

  app.put(
    '/members/:userId',
    {
      schema: {
        params: memberParams,
        body: accessBody,
        response: { 204: z.null(), ...errors },
      },
    },
    async (request, reply) => {
      const { businessId, userId } = request.params;
      const { role } = request.body;
      await requireMember(db, request, businessId, ['owner']);

      await db.$transaction(async (tx) => {
        await lockTeam(tx, businessId);
        const ids = await checkDepartments(tx, businessId, request.body);

        const { count } = await tx.membership.updateMany({
          where: { businessId, userId },
          data: { role },
        });
        if (count === 0) throw new NotFound();
        await checkOwnerLeft(tx, businessId);

        await tx.departmentMember.deleteMany({ where: { businessId, userId } });
        await tx.departmentMember.createMany({
          data: ids.map((departmentId) => ({
            departmentId,
            userId,
            businessId,
          })),
        });
      });

      return reply.code(204).send(null);
    },
  );

  // Owners can remove everybody, and everybody can leave.
  app.delete(
    '/members/:userId',
    {
      schema: { params: memberParams, response: { 204: z.null(), ...errors } },
    },
    async (request, reply) => {
      const { businessId, userId } = request.params;
      const user = await requireUser(db, request);
      const isLeaving = user.id === userId;
      await requireMember(
        db,
        request,
        businessId,
        isLeaving ? undefined : ['owner'],
      );

      await db.$transaction(async (tx) => {
        await lockTeam(tx, businessId);
        const { count } = await tx.membership.deleteMany({
          where: { businessId, userId },
        });
        if (count === 0) throw new NotFound();
        await checkOwnerLeft(tx, businessId);
      });

      return reply.code(204).send(null);
    },
  );

  app.post(
    '/departments',
    {
      schema: {
        params,
        body: z.object({ name: departmentName }),
        response: { 201: departmentResponse, ...errors },
      },
    },
    async (request, reply) => {
      const { businessId } = request.params;
      await requireMember(db, request, businessId, ['owner']);

      const department = await db.department
        .create({ data: { businessId, name: request.body.name } })
        .catch((error: unknown) => {
          throw isDuplicate(error) ? new DepartmentExists() : error;
        });

      return reply.code(201).send(toDepartment(department));
    },
  );

  // Departments are archived and never deleted, because old invoices keep
  // belonging to them.
  app.put(
    '/departments/:departmentId',
    {
      schema: {
        params: departmentParams,
        body: z.object({ name: departmentName, isArchived: z.boolean() }),
        response: { 204: z.null(), ...errors },
      },
    },
    async (request, reply) => {
      const { businessId, departmentId } = request.params;
      const { name, isArchived } = request.body;
      await requireMember(db, request, businessId, ['owner']);

      await db
        .$transaction(async (tx) => {
          await lockTeam(tx, businessId);
          const { count } = await tx.department.updateMany({
            where: { id: departmentId, businessId },
            data: { name, archivedAt: isArchived ? new Date() : null },
          });
          if (count === 0) throw new NotFound();

          const active = await tx.department.count({
            where: { businessId, archivedAt: null },
          });
          if (active === 0) throw new LastDepartment();
        })
        .catch((error: unknown) => {
          throw isDuplicate(error) ? new DepartmentExists() : error;
        });

      return reply.code(204).send(null);
    },
  );

  done();
};
