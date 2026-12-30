import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createUser } from '../../test/users.ts';
import { buildApp } from '../app.ts';
import { createDatabase } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

type User = Awaited<ReturnType<typeof createUser>>;
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

describe('team', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let owner: User;
  let businessId: string;
  let departmentId: string;

  beforeAll(async () => {
    app = await buildApp(db);
  });

  afterAll(async () => {
    await app.close();
    await db.$disconnect();
  });

  const createBusiness = (userId: string) =>
    db.business.create({
      data: {
        name: 'Mustermann Design',
        street: 'Musterstraße 1',
        postalCode: '10115',
        city: 'Berlin',
        isSmallBusiness: true,
        paymentTermDays: 14,
        contactName: 'Erika Mustermann',
        contactEmail: 'erika@example.com',
        memberships: { create: { userId, role: 'owner' } },
        departments: { create: { name: 'Allgemein' } },
      },
      include: { departments: true },
    });

  beforeEach(async () => {
    owner = await createUser(db);
    const business = await createBusiness(owner.id);
    businessId = business.id;
    departmentId = business.departments[0]?.id ?? '';
  });

  const send = (user: User, method: Method, path: string, payload?: object) =>
    app.inject({
      method,
      url: `/api${path}`,
      cookies: { session: user.session },
      ...(payload && { payload }),
    });

  const team = (user: User, method: Method, path = '', payload?: object) =>
    send(user, method, `/businesses/${businessId}/team${path}`, payload);

  const invite = async (email: string, role: Role = 'editor') =>
    (
      await team(owner, 'POST', '/invitations', {
        email,
        role,
        departmentIds: [departmentId],
      })
    ).json<{ id: string; token: string }>();

  const addMember = async (role: Role) => {
    const user = await createUser(db);
    await db.membership.create({ data: { userId: user.id, businessId, role } });
    return user;
  };

  const roleOf = async (userId: string) =>
    (
      await db.membership.findUnique({
        where: { userId_businessId: { userId, businessId } },
      })
    )?.role;

  it('lets an invited person join with the chosen role and department', async () => {
    const guest = await createUser(db);
    const { token } = await invite(guest.email.toUpperCase());

    const preview = await app.inject({
      method: 'POST',
      url: '/api/invitations/preview',
      payload: { token },
    });
    expect(preview.json()).toEqual({
      businessName: 'Mustermann Design',
      email: guest.email,
      role: 'editor',
    });

    const accepted = await send(guest, 'POST', '/invitations/accept', {
      token,
    });
    expect(accepted.json()).toEqual({ businessId });

    const { members, invitations } = (await team(owner, 'GET')).json<{
      members: object[];
      invitations: object[];
    }>();
    expect(invitations).toEqual([]);
    expect(members).toHaveLength(2);
    expect(members).toContainEqual({
      userId: guest.id,
      name: 'Erika Mustermann',
      email: guest.email,
      role: 'editor',
      departmentIds: [departmentId],
    });
  });

  it('accepts an invitation only once', async () => {
    const guest = await createUser(db);
    const { token } = await invite(guest.email);

    const responses = await Promise.all([
      send(guest, 'POST', '/invitations/accept', { token }),
      send(guest, 'POST', '/invitations/accept', { token }),
    ]);

    const codes = responses.map(({ statusCode }) => statusCode).sort();
    expect(codes).toEqual([200, 404]);
  });

  it('refuses the invitation of another person', async () => {
    const { token } = await invite('max@example.com');

    const response = await send(
      await createUser(db),
      'POST',
      '/invitations/accept',
      { token },
    );

    expect(response.statusCode).toBe(403);
  });

  it('refuses expired, withdrawn and replaced invitations', async () => {
    const guest = await createUser(db);
    const accept = async (token: string) =>
      (await send(guest, 'POST', '/invitations/accept', { token })).statusCode;

    const replaced = await invite(guest.email);
    const withdrawn = await invite(guest.email);
    expect(await accept(replaced.token)).toBe(404);

    await team(owner, 'DELETE', `/invitations/${withdrawn.id}`);
    expect(await accept(withdrawn.token)).toBe(404);

    const expired = await invite(guest.email);
    await db.invitation.update({
      where: { id: expired.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await accept(expired.token)).toBe(404);
  });

  it('never stores the token itself', async () => {
    const { id, token } = await invite('max@example.com');

    const invitation = await db.invitation.findUnique({ where: { id } });

    expect(JSON.stringify(invitation)).not.toContain(token);
  });

  it('does not invite somebody who is already in the team', async () => {
    const response = await team(owner, 'POST', '/invitations', {
      email: owner.email,
      role: 'viewer',
      departmentIds: [departmentId],
    });

    expect(response.json()).toMatchObject({ code: 'ALREADY_MEMBER' });
  });

  it.each<[Role | 'stranger', number]>([
    ['approver', 403],
    ['editor', 403],
    ['viewer', 403],
    ['stranger', 404],
  ])('keeps the team closed to the role %s', async (role, status) => {
    const user =
      role === 'stranger' ? await createUser(db) : await addMember(role);
    const access = { role: 'owner', departmentIds: [] };

    const responses = await Promise.all([
      team(user, 'GET'),
      team(user, 'POST', '/invitations', { ...access, email: 'a@example.com' }),
      team(user, 'DELETE', `/invitations/${randomUUID()}`),
      team(user, 'PUT', `/members/${user.id}`, access),
      team(user, 'DELETE', `/members/${owner.id}`),
      team(user, 'POST', '/departments', { name: 'Sales' }),
      team(user, 'PUT', `/departments/${departmentId}`, {
        name: 'Sales',
        isArchived: false,
      }),
    ]);

    expect(responses.map(({ statusCode }) => statusCode)).toEqual(
      responses.map(() => status),
    );
  });

  it('changes the role and the departments of a member', async () => {
    const member = await addMember('viewer');

    const response = await team(owner, 'PUT', `/members/${member.id}`, {
      role: 'approver',
      departmentIds: [departmentId],
    });

    expect(response.statusCode).toBe(204);
    expect(await roleOf(member.id)).toBe('approver');
    expect(
      await db.departmentMember.findMany({ where: { userId: member.id } }),
    ).toEqual([{ departmentId, userId: member.id, businessId }]);
  });

  it('refuses the department of another business', async () => {
    const other = await createBusiness((await createUser(db)).id);
    const foreignId = other.departments[0]?.id;
    const member = await addMember('viewer');

    const response = await team(owner, 'PUT', `/members/${member.id}`, {
      role: 'viewer',
      departmentIds: [foreignId],
    });

    expect(response.json()).toMatchObject({ code: 'UNKNOWN_DEPARTMENT' });
    // The database refuses it too, even if the check above had a bug.
    await expect(
      db.departmentMember.create({
        data: {
          departmentId: foreignId ?? '',
          userId: member.id,
          businessId,
        },
      }),
    ).rejects.toThrow();
  });

  it('needs a department for everyone except owners', async () => {
    const member = await addMember('viewer');
    const change = (role: Role) =>
      team(owner, 'PUT', `/members/${member.id}`, { role, departmentIds: [] });

    expect((await change('editor')).json()).toMatchObject({
      code: 'DEPARTMENT_MISSING',
    });
    expect((await change('owner')).statusCode).toBe(204);
  });

  it('lets members leave', async () => {
    const member = await addMember('viewer');

    const response = await team(member, 'DELETE', `/members/${member.id}`);

    expect(response.statusCode).toBe(204);
    expect(await roleOf(member.id)).toBeUndefined();
  });

  it('keeps the last owner', async () => {
    const leave = await team(owner, 'DELETE', `/members/${owner.id}`);
    const change = await team(owner, 'PUT', `/members/${owner.id}`, {
      role: 'viewer',
      departmentIds: [departmentId],
    });

    expect(leave.json()).toMatchObject({ code: 'LAST_OWNER' });
    expect(change.json()).toMatchObject({ code: 'LAST_OWNER' });
    expect(await roleOf(owner.id)).toBe('owner');
  });

  it('keeps one owner when two remove each other at the same moment', async () => {
    const second = await addMember('owner');

    await Promise.all([
      team(owner, 'DELETE', `/members/${second.id}`),
      team(second, 'DELETE', `/members/${owner.id}`),
    ]);

    const owners = await db.membership.count({
      where: { businessId, role: 'owner' },
    });
    expect(owners).toBe(1);
  });

  it('adds, renames and archives departments', async () => {
    const created = await team(owner, 'POST', '/departments', {
      name: 'Sales',
    });
    const { id } = created.json<{ id: string }>();
    const change = (id: string, name: string, isArchived: boolean) =>
      team(owner, 'PUT', `/departments/${id}`, { name, isArchived });

    expect((await change(id, 'Allgemein', false)).json()).toMatchObject({
      code: 'DEPARTMENT_EXISTS',
    });
    expect((await change(id, 'Vertrieb', true)).statusCode).toBe(204);
    expect(
      (await change(departmentId, 'Allgemein', true)).json(),
    ).toMatchObject({ code: 'LAST_DEPARTMENT' });

    const { departments } = (await team(owner, 'GET')).json<{
      departments: object[];
    }>();
    expect(departments).toEqual([
      { id: departmentId, name: 'Allgemein', isArchived: false },
      { id, name: 'Vertrieb', isArchived: true },
    ]);
  });
});
