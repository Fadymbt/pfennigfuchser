import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createUser } from '../../test/users.ts';
import { buildApp } from '../app.ts';
import { createDatabase } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';
import { sendInvoice } from './actions.ts';
import { addDays } from './days.ts';
import { calculateContent, withDetails } from './response.ts';

const db = createDatabase(process.env.TEST_DATABASE_URL ?? '');

const line = {
  description: 'Webdesign',
  quantityThousandths: 1500,
  unit: 'hour',
  unitPriceCents: 8550,
  vatRate: 'standard',
};

type Reference = { id: string; number: string };

type Invoice = {
  id: string;
  number: string | null;
  status: string;
  cancelledBy: Reference | null;
};

describe('sending invoices', () => {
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

  const act = (
    session: string,
    { id }: { id: string },
    action: 'submit' | 'return' | 'send' | 'cancel',
  ) => {
    const bodies = {
      submit: undefined,
      return: { comment: 'Wrong price' },
      send: { version: 1 },
      cancel: undefined,
    };
    return send(session, 'POST', `/${id}/${action}`, bodies[action]);
  };

  const pay = (session: string, { id }: { id: string }, isPaid = true) =>
    send(session, 'PUT', `/${id}/payment`, { isPaid });

  const sendNew = async () =>
    (await act(owner, await create(), 'send')).json<Invoice>();

  const contentOf = async (id: string) =>
    calculateContent(
      await db.invoice.findUniqueOrThrow({
        where: { id },
        include: withDetails,
      }),
    );

  const today = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Europe/Berlin',
  });
  const year = today.slice(0, 4);

  it('lets an editor submit, and an approver return or send', async () => {
    const editor = await addMember('editor');
    const approver = await addMember('approver');
    const invoice = await create();

    expect((await act(editor, invoice, 'send')).statusCode).toBe(403);
    expect((await act(editor, invoice, 'submit')).json()).toMatchObject({
      status: 'pending',
      number: null,
    });
    expect((await act(approver, invoice, 'return')).json()).toMatchObject({
      status: 'draft',
    });
    await act(editor, invoice, 'submit');
    const sent = await act(approver, invoice, 'send');

    expect(sent.json()).toMatchObject({
      status: 'sent',
      number: `RE-${year}-0001`,
      issueDate: today,
      dueDate: addDays(today, 14),
      isOverdue: false,
      events: [
        { action: 'created', userName: 'Erika Mustermann' },
        { action: 'submitted' },
        { action: 'returned', comment: 'Wrong price' },
        { action: 'submitted' },
        { action: 'sent' },
      ],
    });
  });

  it('gives numbers without gaps, even at the same moment', async () => {
    const drafts = await Promise.all(Array.from({ length: 8 }, () => create()));
    const [twice] = drafts;
    if (!twice) throw new Error('No draft');

    // One invoice is sent twice. The second try must not use up a number.
    const responses = await Promise.all(
      [...drafts, twice].map((draft) => act(owner, draft, 'send')),
    );

    expect(responses.map(({ statusCode }) => statusCode).toSorted()).toEqual([
      ...drafts.map(() => 200),
      409,
    ]);
    const numbers = await db.invoice.findMany({
      where: { businessId },
      orderBy: { number: 'asc' },
    });
    expect(numbers.map(({ number }) => number)).toEqual(
      drafts.map((_, index) => `RE-${year}-000${(index + 1).toString()}`),
    );
  });

  it('does not send a version that the user has not seen', async () => {
    const { id } = await create();
    const changed = await send(owner, 'PUT', `/${id}`, {
      ...body,
      note: 'Changed',
    });

    expect((await act(owner, { id }, 'send')).json()).toMatchObject({
      code: 'INVOICE_CHANGED',
    });
    const { version } = changed.json<{ version: number }>();
    const sent = await send(owner, 'POST', `/${id}/send`, { version });
    expect(sent.json()).toMatchObject({ note: 'Changed', status: 'sent' });
  });

  it('leaves no gap if sending fails', async () => {
    const { id } = await create();
    await expect(
      db.$transaction(async (tx) => {
        const draft = await tx.invoice.findUniqueOrThrow({
          where: { id },
          include: withDetails,
        });
        await sendInvoice(tx, draft, draft.createdById ?? '');
        throw new Error('The server stops here');
      }),
    ).rejects.toThrow('The server stops here');

    expect((await sendNew()).number).toBe(`RE-${year}-0001`);
  });

  it('keeps the content of a sent invoice forever', async () => {
    const sent = await sendNew();
    await db.client.update({
      where: { id: clientId },
      data: { name: 'New name' },
    });
    await db.business.update({
      where: { id: businessId },
      data: { name: 'New name', isSmallBusiness: true },
    });

    expect((await send(owner, 'GET', `/${sent.id}`)).json()).toEqual(sent);
    expect(sent).toMatchObject({
      seller: { name: 'Mustermann Design' },
      buyer: { name: 'Bäckerei Schmidt' },
      vatCents: 2437 + 898,
    });
  });

  it('is also protected by the database', async () => {
    const { id } = await sendNew();
    const where = { id };

    await expect(
      db.invoice.update({ where, data: { note: 'Changed' } }),
    ).rejects.toThrow('A sent invoice cannot be changed');
    await expect(
      db.invoice.update({ where, data: { sentAt: null } }),
    ).rejects.toThrow('A sent invoice cannot be changed');
    for (const change of [
      db.invoiceLine.deleteMany({ where: { invoiceId: id } }),
      db.invoiceLine.updateMany({
        where: { invoiceId: id },
        data: { unitPriceCents: 1 },
      }),
      db.invoiceLine.create({
        data: {
          invoiceId: id,
          position: 9,
          description: 'More',
          quantityThousandths: 1000,
          unit: 'piece',
          unitPriceCents: 1,
          vatRate: 'zero',
        },
      }),
    ]) {
      await expect(change).rejects.toThrow('cannot be changed');
    }
  });

  it('marks an invoice as paid, and back', async () => {
    const sent = await sendNew();

    expect((await pay(owner, sent)).json()).toMatchObject({ status: 'paid' });
    expect((await pay(owner, sent)).statusCode).toBe(409);
    expect((await pay(owner, sent, false)).json()).toMatchObject({
      status: 'sent',
    });
  });

  it('cancels an invoice with a second document', async () => {
    const sent = await sendNew();
    await db.client.update({
      where: { id: clientId },
      data: { name: 'New name' },
    });

    const cancelled = (await act(owner, sent, 'cancel')).json<Invoice>();

    expect(cancelled).toMatchObject({
      status: 'cancelled',
      number: `RE-${year}-0001`,
      grossCents: 28_985,
      cancelledBy: { number: `RE-${year}-0002` },
    });
    const cancellation = (
      await send(owner, 'GET', `/${cancelled.cancelledBy?.id ?? ''}`)
    ).json<Invoice>();
    expect(cancellation).toMatchObject({
      type: 'cancellation',
      cancels: { id: sent.id, number: sent.number },
      netCents: -25_650,
      vatCents: -3335,
      grossCents: -28_985,
      buyer: { name: 'Bäckerei Schmidt' },
      isOverdue: false,
    });
    // Nothing else can happen to either of them.
    for (const response of [
      await act(owner, cancelled, 'cancel'),
      await pay(owner, cancelled),
      await act(owner, cancellation, 'cancel'),
      await pay(owner, cancellation),
    ]) {
      expect(response.json()).toMatchObject({ code: 'WRONG_STATUS' });
    }
  });

  it('finds invoices by status and number', async () => {
    const draft = await create();
    const late = await create({ paymentTermDays: 0 });
    // Sent yesterday: the trigger only allows this before sending.
    await db.invoice.update({
      where: { id: late.id },
      data: {
        ...(await contentOf(late.id)),
        status: 'sent',
        number: 'RE-2020-0001',
        issueDate: new Date('2020-01-01'),
        dueDate: new Date('2020-01-01'),
        sentAt: new Date('2020-01-01'),
      },
    });
    const open = await sendNew();
    const cancelled = (
      await act(owner, await sendNew(), 'cancel')
    ).json<Invoice>();
    const ids = async (query: string) =>
      (await send(owner, 'GET', query))
        .json<{ invoices: Invoice[] }>()
        .invoices.map(({ id }) => id);

    expect(await ids('?status=draft')).toEqual([draft.id]);
    expect(await ids('?status=sent')).toEqual([open.id, late.id]);
    expect(await ids('?status=overdue')).toEqual([late.id]);
    expect(await ids('?status=cancelled')).toEqual([
      cancelled.cancelledBy?.id,
      cancelled.id,
    ]);
    expect(await ids('?search=2020-0001')).toEqual([late.id]);
  });

  it.each(['editor', 'viewer'] as const)(
    'does not let the %s send, pay or cancel',
    async (role) => {
      const session = await addMember(role);
      const draft = await create();
      const sent = await sendNew();

      for (const response of [
        await act(session, draft, 'send'),
        await pay(session, sent),
        await act(session, sent, 'cancel'),
      ]) {
        expect(response.statusCode).toBe(403);
      }
    },
  );

  it('hides the actions from other departments', async () => {
    const outsider = await addMember('approver', support);
    const draft = await create();

    expect((await act(outsider, draft, 'send')).statusCode).toBe(404);
  });
});
