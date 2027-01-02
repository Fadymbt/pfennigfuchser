import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createUser } from '../../test/users.ts';
import { buildApp } from '../app.ts';
import { createDatabase } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

const line = {
  description: 'Webdesign',
  quantityThousandths: 1500,
  unit: 'hour',
  unitPriceCents: 8550,
  vatRate: 'standard',
};

type Invoice = { id: string };

describe('invoice drafts', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let owner: string;
  let businessId: string;
  let sales: string;
  let support: string;
  let clientId: string;
  let body: object;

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
        isSmallBusiness: false,
        paymentTermDays: 14,
        contactName: 'Erika Mustermann',
        contactEmail: 'erika@example.com',
        memberships: { create: { userId, role: 'owner' } },
        departments: { create: [{ name: 'Sales' }, { name: 'Support' }] },
        clients: {
          create: {
            name: 'Bäckerei Schmidt',
            street: 'Hauptstraße 5',
            postalCode: '50667',
            city: 'Köln',
          },
        },
      },
      include: { departments: { orderBy: { name: 'asc' } }, clients: true },
    });

  beforeEach(async () => {
    const user = await createUser(db);
    owner = user.session;
    const business = await createBusiness(user.id);
    businessId = business.id;
    sales = business.departments[0]?.id ?? '';
    support = business.departments[1]?.id ?? '';
    clientId = business.clients[0]?.id ?? '';
    body = {
      clientId,
      departmentId: sales,
      serviceStart: '2027-01-02',
      serviceEnd: null,
      paymentTermDays: 14,
      note: null,
      lines: [line, { ...line, description: 'Book', vatRate: 'reduced' }],
    };
  });

  const send = (
    session: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path = '',
    payload?: object,
  ) =>
    app.inject({
      method,
      url: `/api/businesses/${businessId}/invoices${path}`,
      cookies: { session },
      ...(payload && { payload }),
    });

  const create = async (change = {}) =>
    (await send(owner, 'POST', '', { ...body, ...change })).json<Invoice>();

  const addMember = async (role: Role, departmentId = sales) => {
    const { id: userId, session } = await createUser(db);
    await db.membership.create({ data: { userId, businessId, role } });
    await db.departmentMember.create({
      data: { userId, businessId, departmentId },
    });
    return session;
  };

  it('creates a draft and calculates the totals', async () => {
    const created = await send(owner, 'POST', '', body);

    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({
      ...body,
      status: 'draft',
      client: { name: 'Bäckerei Schmidt' },
      department: { name: 'Sales' },
      netCents: 25_650,
      grossCents: 25_650 + 2437 + 898,
    });
    const { id } = created.json<Invoice>();
    expect((await send(owner, 'GET', `/${id}`)).json()).toEqual(created.json());
  });

  it('charges no VAT for a small business', async () => {
    await db.business.update({
      where: { id: businessId },
      data: { isSmallBusiness: true },
    });

    expect(await create()).toMatchObject({
      netCents: 25_650,
      grossCents: 25_650,
    });
  });

  it('replaces the lines and keeps their order', async () => {
    const { id } = await create();
    const lines = ['C', 'A', 'B'].map((description) => ({
      ...line,
      description,
    }));
    const change = { ...body, lines, serviceEnd: '2027-01-31', note: 'Thanks' };

    const response = await send(owner, 'PUT', `/${id}`, change);

    expect(response.statusCode).toBe(200);
    expect((await send(owner, 'GET', `/${id}`)).json()).toMatchObject(change);
  });

  it('deletes a draft', async () => {
    const { id } = await create();

    expect((await send(owner, 'DELETE', `/${id}`)).statusCode).toBe(204);
    expect((await send(owner, 'GET', `/${id}`)).statusCode).toBe(404);
  });

  it.each(['pending', 'sent', 'paid', 'cancelled'] as const)(
    'neither changes nor deletes a %s invoice',
    async (status) => {
      const { id } = await create();
      await db.invoice.update({ where: { id }, data: { status } });

      for (const response of [
        await send(owner, 'PUT', `/${id}`, body),
        await send(owner, 'DELETE', `/${id}`),
      ]) {
        expect(response.json()).toMatchObject({
          statusCode: 409,
          code: 'WRONG_STATUS',
        });
      }
    },
  );

  it('checks the values', async () => {
    const other = await createBusiness((await createUser(db)).id);
    const expensive = {
      ...line,
      quantityThousandths: 99_999_999,
      unitPriceCents: 999_999_999,
    };
    const codes = [];

    for (const change of [
      { clientId: other.clients[0]?.id },
      { departmentId: other.departments[0]?.id },
      { serviceEnd: '2027-01-01' },
      { lines: [expensive] },
      { lines: [] },
      { lines: [{ ...line, quantityThousandths: 1.5 }] },
    ]) {
      const response = await send(owner, 'POST', '', { ...body, ...change });
      expect(response.statusCode).toBe(400);
      codes.push(response.json<{ code: string }>().code);
    }

    expect(codes).toEqual([
      'UNKNOWN_CLIENT',
      'UNKNOWN_DEPARTMENT',
      'WRONG_SERVICE_PERIOD',
      'TOTAL_TOO_HIGH',
      'FST_ERR_VALIDATION',
      'FST_ERR_VALIDATION',
    ]);
  });

  it('shows members only the invoices of their departments', async () => {
    const { id } = await create();
    const colleague = await addMember('editor', sales);
    const outsider = await addMember('approver', support);

    expect((await send(colleague, 'GET')).json()).toMatchObject({
      found: 1,
      invoices: [{ id }],
    });
    expect((await send(outsider, 'GET')).json()).toMatchObject({
      found: 0,
      invoices: [],
    });
    for (const response of [
      await send(outsider, 'GET', `/${id}`),
      await send(outsider, 'PUT', `/${id}`, { ...body, departmentId: support }),
      await send(outsider, 'DELETE', `/${id}`),
    ]) {
      expect(response.statusCode).toBe(404);
    }
    expect((await send(outsider, 'POST', '', body)).json()).toMatchObject({
      code: 'UNKNOWN_DEPARTMENT',
    });
  });

  it('offers only the own departments that are not archived', async () => {
    const colleague = await addMember('editor', sales);
    const names = async (session: string) =>
      (await send(session, 'GET', '/departments'))
        .json<{ name: string }[]>()
        .map(({ name }) => name);

    expect(await names(owner)).toEqual(['Sales', 'Support']);
    expect(await names(colleague)).toEqual(['Sales']);
    await db.department.update({
      where: { id: sales },
      data: { archivedAt: new Date() },
    });
    expect(await names(owner)).toEqual(['Support']);
  });

  it('lets viewers read, but not write', async () => {
    const { id } = await create();
    const viewer = await addMember('viewer');

    expect((await send(viewer, 'GET', `/${id}`)).statusCode).toBe(200);
    for (const response of [
      await send(viewer, 'POST', '', body),
      await send(viewer, 'PUT', `/${id}`, body),
      await send(viewer, 'DELETE', `/${id}`),
    ]) {
      expect(response.statusCode).toBe(403);
    }
  });

  it('hides invoices from other businesses', async () => {
    const { id } = await create();
    const stranger = await createUser(db);
    const other = await createBusiness(stranger.id);

    expect((await send(stranger.session, 'GET', `/${id}`)).statusCode).toBe(
      404,
    );
    businessId = other.id;
    for (const response of [
      await send(stranger.session, 'GET', `/${id}`),
      await send(stranger.session, 'DELETE', `/${id}`),
      await send(stranger.session, 'GET', `/${randomUUID()}`),
    ]) {
      expect(response.statusCode).toBe(404);
    }
  });

  it('finds invoices by client, with the newest first', async () => {
    const { id: first } = await create();
    const { id: second } = await create();
    const ids = async (query: string) =>
      (await send(owner, 'GET', query))
        .json<{ invoices: Invoice[] }>()
        .invoices.map(({ id }) => id);

    expect(await ids('?search=schmidt')).toEqual([second, first]);
    expect(await ids('?search=meier')).toEqual([]);
  });
});
