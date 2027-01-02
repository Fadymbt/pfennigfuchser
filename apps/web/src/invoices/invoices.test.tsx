import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import type { Invoice } from './invoices';

const invoice: Invoice = {
  id: 'i1',
  type: 'invoice',
  status: 'draft',
  isOverdue: false,
  number: null,
  issueDate: null,
  dueDate: null,
  createdAt: '2027-01-02T12:00:00.000Z',
  client: { id: 'c1', name: 'Bäckerei Schmidt' },
  department: { id: 'd1', name: 'General' },
  netCents: 12_825,
  vat: [{ rate: 'standard', netCents: 12_825, vatCents: 2437 }],
  vatCents: 2437,
  grossCents: 15_262,
  version: 1,
  seller: { isSmallBusiness: false },
  buyer: {
    name: 'Bäckerei Schmidt',
    street: 'Hauptstraße 5',
    postalCode: '50667',
    city: 'Köln',
  },
  cancels: null,
  cancelledBy: null,
  events: [
    {
      id: 'e1',
      action: 'created',
      comment: null,
      createdAt: '2027-01-02T12:00:00.000Z',
      userName: 'Erika',
    },
  ],
  clientId: 'c1',
  departmentId: 'd1',
  serviceStart: '2027-01-02',
  serviceEnd: null,
  paymentTermDays: 14,
  note: null,
  lines: [
    {
      description: 'Webdesign',
      quantityThousandths: 1500,
      unit: 'hour',
      unitPriceCents: 8550,
      vatRate: 'standard',
    },
  ],
};

const sentInvoice = {
  status: 'sent',
  number: 'RE-2027-0001',
  issueDate: '2027-01-02',
  dueDate: '2027-01-16',
} satisfies Partial<Invoice>;

const product = {
  id: 'p1',
  name: 'Fachbuch',
  unit: 'piece',
  unitPriceCents: 2000,
  vatRate: 'reduced',
};

let business: object;
let stored: Invoice;
let change: Partial<Invoice>; // what the API changes in its next answer
let isTooLate: boolean;
let clients: object[];
let departments: object[];
const sent = vi.fn<(request: string, body?: unknown) => void>();

const answer = (path: string, options?: RequestInit) => {
  if (path === '/api/auth/me') {
    return Response.json({ id: 'u1', name: 'Erika', locale: 'en' });
  }
  if (path === '/api/businesses/b1') return Response.json(business);

  const request = path.replace('/api/businesses/b1', '');
  if (options?.method) {
    sent(
      `${options.method} ${request}`,
      options.body && JSON.parse(options.body as string),
    );
    if (isTooLate) {
      return Response.json({ code: 'WRONG_STATUS' }, { status: 409 });
    }
    stored = { ...stored, ...change };
    return Response.json(stored);
  }
  const page = { found: 1, pageCount: 1 };
  if (request.startsWith('/clients')) {
    return Response.json({ ...page, clients });
  }
  if (request.startsWith('/products')) {
    return Response.json({ ...page, products: [product] });
  }
  if (request === '/invoices/departments') return Response.json(departments);
  return Response.json(
    request.startsWith('/invoices?') ? { ...page, invoices: [stored] } : stored,
  );
};

const open = (path: string) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/en/app/b1/invoices${path}`]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const click = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
};

const total = () =>
  screen.getByText('Total', { selector: 'dt' }).nextSibling?.textContent;

describe('invoices', () => {
  beforeEach(() => {
    business = {
      id: 'b1',
      name: 'Mustermann Design',
      role: 'editor',
      isSmallBusiness: false,
      isSuspended: false,
      paymentTermDays: 30,
    };
    stored = invoice;
    change = {};
    isTooLate = false;
    clients = [invoice.client];
    departments = [invoice.department];
    sent.mockClear();
    vi.stubGlobal(
      'fetch',
      vi.fn((path: string, options?: RequestInit) =>
        Promise.resolve(answer(path, options)),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('writes a draft with a product and shows the totals at once', async () => {
    open('');
    await userEvent.click(
      await screen.findByRole('link', { name: 'New invoice' }),
    );

    await userEvent.selectOptions(
      await screen.findByLabelText('Client'),
      'Bäckerei Schmidt',
    );
    expect(screen.queryByLabelText('Department')).toBeNull();
    await userEvent.type(screen.getByLabelText('Description'), 'Webdesign');
    await userEvent.clear(screen.getByLabelText('Quantity'));
    await userEvent.type(screen.getByLabelText('Quantity'), '1,5');
    await userEvent.type(screen.getByLabelText('Price without VAT'), '85.50');
    expect(total()).toBe('€152.62');
    await click('Add product');
    expect(total()).toBe('€174.02');
    await click('Save draft');

    expect(
      await screen.findByRole('heading', {
        name: 'Draft for Bäckerei Schmidt',
      }),
    ).toBeTruthy();
    expect(sent).toHaveBeenCalledExactlyOnceWith('POST /invoices', {
      clientId: 'c1',
      departmentId: 'd1',
      serviceStart: new Date().toLocaleDateString('sv-SE'),
      serviceEnd: null,
      paymentTermDays: 30,
      note: null,
      lines: [
        ...invoice.lines,
        {
          description: 'Fachbuch',
          quantityThousandths: 1000,
          unit: 'piece',
          unitPriceCents: 2000,
          vatRate: 'reduced',
        },
      ],
    });
  });

  it('removes a line and moves the focus', async () => {
    open('/i1');

    await click('Add product');
    await click('Remove item 1');

    expect(screen.getByLabelText('Description')).toHaveProperty(
      'value',
      'Fachbuch',
    );
    expect(document.activeElement?.textContent).toBe('Add empty item');
    // The last line has to stay.
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
  });

  it('hides the "saved" message after a new change', async () => {
    open('/i1');

    await click('Save draft');
    expect(await screen.findByRole('status')).toBeTruthy();
    await click('Add empty item');

    expect(screen.queryByRole('status')).toBeNull();
  });

  it('asks for the department if there are several', async () => {
    departments.push({ id: 'd2', name: 'Sales' });
    open('/i1');

    await userEvent.selectOptions(
      await screen.findByLabelText('Department'),
      'Sales',
    );
    await click('Save draft');

    expect(sent).toHaveBeenCalledWith(
      'PUT /invoices/i1',
      expect.objectContaining({ departmentId: 'd2' }),
    );
  });

  it('asks before it deletes a draft', async () => {
    open('/i1');

    await click('Delete draft');
    expect(sent).not.toHaveBeenCalled();
    await click('Delete draft');

    expect(sent).toHaveBeenCalledWith('DELETE /invoices/i1', undefined);
    expect(
      await screen.findByRole('heading', { name: 'Invoices' }),
    ).toBeTruthy();
  });

  it('shows no VAT to a small business', async () => {
    business = { ...business, isSmallBusiness: true };
    open('/i1');

    await screen.findByLabelText('Client');
    expect(screen.queryByLabelText('VAT')).toBeNull();
    expect(total()).toBe('€128.25');
  });

  it('leads to the clients if there are none', async () => {
    clients = [];
    open('/new');

    expect(
      await screen.findByRole('link', { name: 'Add client' }),
    ).toBeTruthy();
  });

  it.each([
    ['viewers', { role: 'viewer' }, {}],
    ['editors after sending', {}, sentInvoice],
  ])('can only be read by %s', async (_, role, status) => {
    business = { ...business, ...role };
    stored = { ...invoice, ...status };
    open('/i1');

    expect(await screen.findByText('Webdesign')).toBeTruthy();
    expect(total()).toBe('€152.62');
    expect(screen.queryByLabelText('Client')).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: /^(Save|Add|Remove|Delete|Send|Submit|Mark|Cancel)/,
      }),
    ).toBeNull();
  });

  it('lets an editor submit, but not send', async () => {
    change = { status: 'pending' };
    open('/i1');

    await click('Submit for approval');

    expect(sent).toHaveBeenCalledWith('POST /invoices/i1/submit', undefined);
    expect(await screen.findByText('Waiting for approval')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Send invoice' })).toBeNull();
  });

  it('sends exactly the version that was saved', async () => {
    business = { ...business, role: 'approver' };
    change = { version: 2 };
    open('/i1');

    await userEvent.type(
      await screen.findByLabelText(/^Note for the client/),
      'Thank you',
    );
    const button = screen.getByRole('button', { name: 'Send invoice' });
    expect(button).toHaveProperty('disabled', true);
    await click('Save draft');
    await screen.findByText('Your changes are saved.');
    await click('Send invoice');
    expect(sent).toHaveBeenCalledTimes(1);

    change = sentInvoice;
    await click('Send invoice');

    expect(sent).toHaveBeenLastCalledWith('POST /invoices/i1/send', {
      version: 2,
    });
    expect(
      await screen.findByRole('heading', { name: 'Invoice RE-2027-0001' }),
    ).toBeTruthy();
  });

  it('returns an invoice with a comment', async () => {
    business = { ...business, role: 'approver' };
    stored = { ...invoice, status: 'pending' };
    change = { status: 'draft' };
    open('/i1');

    await userEvent.type(
      await screen.findByLabelText(/^What should be changed/),
      'Wrong price',
    );
    await click('Back to draft');

    expect(sent).toHaveBeenCalledWith('POST /invoices/i1/return', {
      comment: 'Wrong price',
    });
    expect(await screen.findByLabelText('Client')).toBeTruthy();
  });

  it('marks as paid, and cancels only after a question', async () => {
    business = { ...business, role: 'approver' };
    stored = { ...invoice, ...sentInvoice };
    change = { status: 'paid' };
    open('/i1');

    await click('Mark as paid');
    expect(sent).toHaveBeenCalledWith('PUT /invoices/i1/payment', {
      isPaid: true,
    });
    await screen.findByRole('button', { name: 'Mark as not paid' });

    change = {
      status: 'cancelled',
      cancelledBy: { id: 'i2', number: 'RE-2027-0002' },
    };
    await click('Cancel invoice');
    expect(sent).toHaveBeenCalledTimes(1);
    await click('Cancel invoice');

    expect(sent).toHaveBeenLastCalledWith(
      'POST /invoices/i1/cancel',
      undefined,
    );
    const link = await screen.findByRole('link', { name: 'RE-2027-0002' });
    expect(link.getAttribute('href')).toBe('/en/app/b1/invoices/i2');
    expect(screen.queryByRole('button', { name: /^(Mark|Cancel)/ })).toBeNull();
  });

  it('explains it if somebody else was faster', async () => {
    business = { ...business, role: 'approver' };
    stored = { ...invoice, ...sentInvoice };
    isTooLate = true;
    open('/i1');

    await click('Mark as paid');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'the status of the invoice has changed',
    );
  });

  it('filters by status and keeps the filter in the address', async () => {
    stored = { ...invoice, ...sentInvoice, isOverdue: true };
    open('?status=overdue');

    expect(
      await screen.findByRole('link', {
        name: 'RE-2027-0001, Bäckerei Schmidt',
      }),
    ).toBeTruthy();
    expect(screen.getByLabelText('Status')).toHaveProperty('value', 'overdue');
    expect(fetch).toHaveBeenCalledWith(
      '/api/businesses/b1/invoices?search=&page=1&status=overdue',
      undefined,
    );

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Paid');

    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        '/api/businesses/b1/invoices?search=&page=1&status=paid',
        undefined,
      );
    });
  });
});
