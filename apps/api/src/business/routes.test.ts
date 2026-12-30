import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app.ts';
import { createSession } from '../auth/sessions.ts';
import { createDatabase } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

const details = {
  name: 'Mustermann Design',
  street: 'Musterstraße 1',
  postalCode: '10115',
  city: 'Berlin',
  taxNumber: '12/345/67890',
  vatId: null,
  isSmallBusiness: true,
  iban: 'DE89 3704 0044 0532 0130 00',
  bic: null,
  paymentTermDays: 14,
  contactName: 'Erika Mustermann',
  contactEmail: 'erika@example.com',
  contactPhone: null,
};

describe('businesses', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp(db);
  });

  afterAll(async () => {
    await app.close();
    await db.$disconnect();
  });

  // Creates the user directly, because these tests are not about the login.
  const newUser = async () => {
    const user = await db.user.create({
      data: {
        email: `${randomUUID()}@example.com`,
        passwordHash: 'not-a-real-hash',
        name: 'Erika Mustermann',
      },
    });
    return { id: user.id, session: await createSession(db, user.id) };
  };

  const send = (
    session: string,
    method: 'GET' | 'POST' | 'PUT',
    path = '',
    payload?: object,
  ) =>
    app.inject({
      method,
      url: `/api/businesses${path}`,
      cookies: { session },
      ...(payload && { payload }),
    });

  const createBusiness = async (session: string) =>
    (await send(session, 'POST', '', details)).json<{ id: string }>();

  it('makes the creator the owner and adds a department', async () => {
    const { id: userId, session } = await newUser();

    const response = await send(session, 'POST', '', details);

    expect(response.statusCode).toBe(201);
    const business = response.json<{ id: string }>();
    expect(business).toMatchObject({
      name: details.name,
      role: 'owner',
      iban: 'DE89370400440532013000',
    });
    const saved = await db.business.findUniqueOrThrow({
      where: { id: business.id },
      include: { memberships: true, departments: true },
    });
    expect(saved.memberships).toMatchObject([{ userId, role: 'owner' }]);
    expect(saved.departments).toMatchObject([{ name: 'Allgemein' }]);
  });

  it.each([
    ['TAX_ID_MISSING', { taxNumber: null, vatId: null }],
    ['INVALID_IBAN', { iban: 'DE89370400440532013001' }],
  ])('answers %s when the details are wrong', async (code, change) => {
    const { session } = await newUser();

    const response = await send(session, 'POST', '', { ...details, ...change });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code });
  });

  it('lists only the own businesses', async () => {
    const erika = await newUser();
    const max = await newUser();
    const { id } = await createBusiness(erika.session);
    await createBusiness(max.session);

    const response = await send(erika.session, 'GET');

    expect(response.json()).toEqual([
      { id, name: details.name, role: 'owner' },
    ]);
  });

  it('hides a business from strangers', async () => {
    const { id } = await createBusiness((await newUser()).session);
    const { session } = await newUser();

    const read = await send(session, 'GET', `/${id}`);
    const change = await send(session, 'PUT', `/${id}`, details);
    const missing = await send(session, 'GET', `/${randomUUID()}`);

    expect(read.statusCode).toBe(404);
    expect(change.statusCode).toBe(404);
    expect(read.json()).toEqual(missing.json());
  });

  it.each<[Role, number]>([
    ['owner', 200],
    ['approver', 403],
    ['editor', 403],
    ['viewer', 403],
  ])('answers an %s who changes the details with %i', async (role, status) => {
    const { id: businessId } = await createBusiness((await newUser()).session);
    const { id: userId, session } = await newUser();
    await db.membership.create({ data: { userId, businessId, role } });

    const response = await send(session, 'PUT', `/${businessId}`, {
      ...details,
      city: 'Hamburg',
    });

    expect(response.statusCode).toBe(status);
    const business = (await send(session, 'GET', `/${businessId}`)).json<{
      city: string;
    }>();
    expect(business.city).toBe(status === 200 ? 'Hamburg' : 'Berlin');
  });

  it('is closed to visitors', async () => {
    expect((await send('', 'GET')).statusCode).toBe(401);
    expect((await send('', 'POST', '', details)).statusCode).toBe(401);
  });
});
