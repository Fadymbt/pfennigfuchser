import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createUser } from '../../test/users.ts';
import { buildApp } from '../app.ts';
import { createDatabase } from '../database.ts';
import { setOperator } from './operators.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

type User = Awaited<ReturnType<typeof createUser>>;

const details = {
  street: 'Musterstraße 1',
  postalCode: '10115',
  city: 'Berlin',
  taxNumber: '12/345/67890',
  vatId: null,
  isSmallBusiness: true,
  iban: 'DE89370400440532013000',
  bic: null,
  paymentTermDays: 14,
  contactName: 'Contact Person',
  contactEmail: 'contact@example.com',
  contactPhone: null,
};

describe('management', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let operator: User;
  let owner: User;
  let name: string;
  let businessId: string;

  const send = (
    user: User,
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    payload?: object,
  ) =>
    app.inject({
      method,
      url: `/api${path}`,
      cookies: { session: user.session },
      ...(payload && { payload }),
    });

  const suspend = (user: User, isSuspended: boolean, id = businessId) =>
    send(user, 'PUT', `/manage/businesses/${id}/suspension`, { isSuspended });

  beforeAll(async () => {
    app = await buildApp(db);
    operator = await createUser(db);
    await setOperator(db, operator.email, true);
  });

  afterAll(async () => {
    await app.close();
    await db.$disconnect();
  });

  beforeEach(async () => {
    owner = await createUser(db);
    name = `Business ${randomUUID()}`;
    const response = await send(owner, 'POST', '/businesses', {
      ...details,
      name,
    });
    businessId = response.json<{ id: string }>().id;
  });

  it('shows only what an operator needs', async () => {
    const response = await send(
      operator,
      'GET',
      `/manage/businesses?search=${name.toUpperCase()}`,
    );

    expect(response.json()).toEqual({
      totals: {
        businesses: expect.any(Number) as number,
        suspended: expect.any(Number) as number,
        users: expect.any(Number) as number,
      },
      found: 1,
      pageCount: 1,
      businesses: [
        {
          id: businessId,
          name,
          createdAt: expect.any(String) as string,
          isSuspended: false,
          owners: [{ name: 'Erika Mustermann', email: owner.email }],
          userCount: 1,
          sentInvoiceCount: 0,
        },
      ],
    });
  });

  it('finds a business by the email of its owner', async () => {
    const response = await send(
      operator,
      'GET',
      `/manage/businesses?search=${owner.email}`,
    );

    expect(response.json()).toMatchObject({ businesses: [{ name }] });
  });

  it('shows the newest businesses first, in pages', async () => {
    await db.business.createMany({
      data: Array.from({ length: 21 }, (_, index) => ({
        ...details,
        name: `${name} ${index.toString()}`,
        createdAt: new Date(2100, 0, index + 1),
      })),
    });
    const names = async (page: number) => {
      const response = await send(
        operator,
        'GET',
        `/manage/businesses?search=${name}&page=${page.toString()}`,
      );
      return response
        .json<{ businesses: { name: string }[] }>()
        .businesses.map((business) => business.name);
    };

    const first = await names(1);
    expect(first).toHaveLength(20);
    expect(first[0]).toBe(`${name} 20`);
    expect(await names(2)).toEqual([`${name} 0`, name]);
  });

  it('does not exist for everybody else', async () => {
    expect((await send(owner, 'GET', '/manage/businesses')).statusCode).toBe(
      404,
    );
    expect((await suspend(owner, false)).statusCode).toBe(404);
    expect(
      (await app.inject({ url: '/api/manage/businesses' })).statusCode,
    ).toBe(401);
  });

  it('gives operators no access to the business itself', async () => {
    const response = await send(operator, 'GET', `/businesses/${businessId}`);

    expect(response.statusCode).toBe(404);
  });

  it('lets a suspended business read, but not change anything', async () => {
    const invited = await createUser(db);
    const invitation = await send(
      owner,
      'POST',
      `/businesses/${businessId}/team/invitations`,
      { email: invited.email, role: 'owner', departmentIds: [] },
    );
    const { token } = invitation.json<{ token: string }>();
    const rename = () =>
      send(owner, 'PUT', `/businesses/${businessId}`, { ...details, name });

    expect((await suspend(operator, true)).statusCode).toBe(204);

    expect(
      (await send(owner, 'GET', `/businesses/${businessId}`)).json(),
    ).toMatchObject({ name, isSuspended: true });
    expect((await rename()).json()).toMatchObject({
      statusCode: 403,
      code: 'BUSINESS_SUSPENDED',
    });
    expect(
      (
        await send(
          owner,
          'POST',
          `/businesses/${businessId}/team/departments`,
          {
            name: 'Sales',
          },
        )
      ).statusCode,
    ).toBe(403);
    expect(
      (await send(invited, 'POST', '/invitations/accept', { token })).json(),
    ).toMatchObject({ code: 'BUSINESS_SUSPENDED' });

    await suspend(operator, false);
    expect((await rename()).statusCode).toBe(200);
  });

  it('answers "not found" for a business that does not exist', async () => {
    expect((await suspend(operator, true, randomUUID())).statusCode).toBe(404);
  });

  it('gives and takes the access only by command', async () => {
    const user = await createUser(db);
    const isOperator = async () =>
      (await send(user, 'GET', '/auth/me')).json<{ isOperator: boolean }>()
        .isOperator;

    expect(await setOperator(db, user.email.toUpperCase(), true)).toBe(true);
    expect(await isOperator()).toBe(true);
    await setOperator(db, user.email, false);
    expect(await isOperator()).toBe(false);
    expect(await setOperator(db, 'nobody@example.com', true)).toBe(false);

    const response = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-up',
      payload: {
        name: 'Eve',
        email: `${randomUUID()}@example.com`,
        password: 'correct horse battery',
        isOperator: true,
      },
    });
    expect(response.json()).toMatchObject({ isOperator: false });
  });
});
