import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createUser } from '../test/users.ts';
import { buildApp } from './app.ts';
import { createDatabase } from './database.ts';
import type { Role } from './generated/prisma/client.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

const client = {
  name: 'Bäckerei Schmidt GmbH',
  street: 'Hauptstraße 5',
  postalCode: '50667',
  city: 'Köln',
  email: 'rechnung@example.com',
  vatId: 'DE123456789',
  buyerReference: null,
};

const product = {
  name: 'Webdesign',
  unit: 'flatRate',
  unitPriceCents: 8550,
  vatRate: 'standard',
};

type Entry = { id: string; name: string };
type List = Record<'clients' | 'products', Entry[]> & {
  found: number;
  pageCount: number;
};

// Clients and products follow the same rules, so the same tests check both.
describe.each([
  ['clients' as const, client, { ...client, postalCode: '123' }],
  ['products' as const, product, { ...product, unitPriceCents: 85.5 }],
])('%s', (kind, body, wrongBody) => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let owner: string;
  let businessId: string;

  beforeAll(async () => {
    app = await buildApp(db);
  });

  afterAll(() => app.close());

  const createBusiness = async (userId: string) => {
    const { id } = await db.business.create({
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
      },
    });
    return id;
  };

  const send = (
    session: string,
    method: 'GET' | 'POST' | 'PUT',
    path = '',
    payload?: object,
    business = businessId,
  ) =>
    app.inject({
      method,
      url: `/api/businesses/${business}/${kind}${path}`,
      cookies: { session },
      ...(payload && { payload }),
    });

  const create = async (change = {}) =>
    (await send(owner, 'POST', '', { ...body, ...change })).json<Entry>();

  const list = async (query = '') =>
    (await send(owner, 'GET', query)).json<List>();

  const addMember = async (role: Role) => {
    const { id: userId, session } = await createUser(db);
    await db.membership.create({ data: { userId, businessId, role } });
    return session;
  };

  beforeEach(async () => {
    const user = await createUser(db);
    owner = user.session;
    businessId = await createBusiness(user.id);
  });

  it('creates, reads and changes an entry', async () => {
    const created = await send(owner, 'POST', '', body);
    expect(created.statusCode).toBe(201);
    const { id } = created.json<Entry>();
    expect(created.json()).toEqual({ ...body, id, isArchived: false });

    const change = { ...body, name: 'New name', isArchived: false };
    expect((await send(owner, 'PUT', `/${id}`, change)).statusCode).toBe(204);
    expect((await send(owner, 'GET', `/${id}`)).json()).toEqual({
      ...change,
      id,
    });
  });

  it('refuses wrong values', async () => {
    expect((await send(owner, 'POST', '', wrongBody)).statusCode).toBe(400);
  });

  it('searches and sorts by name', async () => {
    await create({ name: 'Zebra' });
    await create({ name: 'Anton' });
    await create({ name: 'Zeppelin' });

    const { [kind]: found } = await list('?search=ZE');

    expect(found.map(({ name }) => name)).toEqual(['Zebra', 'Zeppelin']);
  });

  it('returns long lists in pages', async () => {
    for (let index = 0; index < 21; index += 1) await create();

    expect(await list()).toMatchObject({ found: 21, pageCount: 2 });
    expect((await list('?page=2'))[kind]).toHaveLength(1);
  });

  it('moves archived entries to their own list', async () => {
    const { id } = await create();
    await send(owner, 'PUT', `/${id}`, { ...body, isArchived: true });

    expect((await list())[kind]).toEqual([]);
    expect((await list('?archived=true'))[kind]).toMatchObject([{ id }]);
  });

  it.each([
    ['owner', 201, 204],
    ['approver', 201, 204],
    ['editor', 201, 204],
    ['viewer', 403, 403],
  ] as const)(
    'lets the %s read, and write if allowed',
    async (role, post, put) => {
      const { id } = await create();
      const session = await addMember(role);
      const change = { ...body, isArchived: false };

      expect((await send(session, 'GET')).statusCode).toBe(200);
      expect((await send(session, 'GET', `/${id}`)).statusCode).toBe(200);
      expect((await send(session, 'POST', '', body)).statusCode).toBe(post);
      expect((await send(session, 'PUT', `/${id}`, change)).statusCode).toBe(
        put,
      );
    },
  );

  it('hides entries from other businesses', async () => {
    const { id } = await create();
    const stranger = await createUser(db);
    const other = await createBusiness(stranger.id);
    const change = { ...body, name: 'Stolen', isArchived: true };

    // Without and with a business of their own in the address.
    for (const business of [businessId, other]) {
      const read = await send(
        stranger.session,
        'GET',
        `/${id}`,
        undefined,
        business,
      );
      const write = await send(
        stranger.session,
        'PUT',
        `/${id}`,
        change,
        business,
      );
      expect([read.statusCode, write.statusCode]).toEqual([404, 404]);
    }
    expect((await send(stranger.session, 'GET')).statusCode).toBe(404);
    expect((await list())[kind]).toMatchObject([{ id, name: body.name }]);
    expect((await send(owner, 'GET', `/${randomUUID()}`)).statusCode).toBe(404);
  });
});

afterAll(() => db.$disconnect());
