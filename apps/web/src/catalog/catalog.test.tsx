import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import { centsToInput, formatCents, inputToCents } from '@/lib/format';

const product = {
  id: 'p1',
  name: 'Webdesign',
  unit: 'hour',
  unitPriceCents: 8550,
  vatRate: 'standard',
  isArchived: false,
};

let business: object;
let isMissing: boolean;
const requests = vi.fn<(request: string, body?: unknown) => void>();

const answer = (path: string, options?: RequestInit) => {
  if (path === '/api/auth/me') {
    return Response.json({ id: 'u1', name: 'Erika', locale: 'en' });
  }
  if (path === '/api/businesses') return Response.json([business]);
  if (path === '/api/businesses/b1') return Response.json(business);

  const request = path.replace('/api/businesses/b1', '');
  if (options?.method) {
    requests(
      `${options.method} ${request}`,
      JSON.parse(options.body as string),
    );
    return Response.json({});
  }
  requests(request);
  if (isMissing) return Response.json({ code: 'NOT_FOUND' }, { status: 404 });
  if (request === '/products/p1') return Response.json(product);
  const entries = request.includes('search=x') ? [] : [product];
  return Response.json({
    found: entries.length,
    pageCount: 1,
    products: entries,
    clients: [],
  });
};

const open = (path: string) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/en/app/b1${path}`]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const click = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
};

const type = async (label: string, text: string) => {
  const field = await screen.findByLabelText(label);
  await userEvent.clear(field);
  await userEvent.type(field, text);
};

const priceLabel = 'Price per unit in euros, without VAT';

describe('clients and products', () => {
  beforeEach(() => {
    business = {
      id: 'b1',
      name: 'Mustermann Design',
      role: 'editor',
      isSmallBusiness: false,
      isSuspended: false,
    };
    isMissing = false;
    requests.mockClear();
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

  it('adds a client', async () => {
    open('/clients');

    await userEvent.click(
      await screen.findByRole('link', { name: 'Add client' }),
    );
    await type('Company or person', 'Bäckerei Schmidt');
    await type('Street and number', 'Hauptstraße 5');
    await type('Postal code', '50667');
    await type('City', 'Köln');
    await click('Save');

    expect(await screen.findByRole('searchbox')).toBeTruthy();
    expect(requests).toHaveBeenCalledWith('POST /clients', {
      name: 'Bäckerei Schmidt',
      street: 'Hauptstraße 5',
      postalCode: '50667',
      city: 'Köln',
      email: null,
      vatId: null,
      buyerReference: null,
    });
  });

  it('changes the price of a product', async () => {
    open('/products');
    expect(await screen.findByText('€85.50 / hour · 19% VAT')).toBeTruthy();

    await userEvent.click(screen.getByRole('link', { name: 'Webdesign' }));
    await type(priceLabel, '90,5');
    await click('Save changes');

    expect((await screen.findByRole('status')).textContent).toBe(
      'Your changes are saved.',
    );
    const { id, ...rest } = product;
    expect(requests).toHaveBeenCalledWith(`PUT /products/${id}`, {
      ...rest,
      unitPriceCents: 9050,
    });
  });

  it('archives a product', async () => {
    open('/products/p1');

    await click('Archive');

    const { id, ...rest } = product;
    expect(requests).toHaveBeenCalledWith(`PUT /products/${id}`, {
      ...rest,
      isArchived: true,
    });
  });

  it('searches and keeps the search when the archive opens', async () => {
    open('/products');

    await userEvent.type(await screen.findByRole('searchbox'), 'x');
    await click('Search');
    expect(
      await screen.findByText('Nothing matches your search.'),
    ).toBeTruthy();
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'Archived');

    expect(requests).toHaveBeenLastCalledWith(
      '/products?search=x&page=1&archived=true&pageSize=20',
    );
  });

  it('shows no VAT to a small business', async () => {
    business = { ...business, isSmallBusiness: true };
    open('/products');
    expect(await screen.findByText('€85.50 / hour')).toBeTruthy();

    await userEvent.click(screen.getByRole('link', { name: 'Webdesign' }));
    await screen.findByLabelText(priceLabel);
    expect(screen.queryByLabelText('VAT')).toBeNull();
    await click('Save changes');

    expect(requests).toHaveBeenCalledWith(
      'PUT /products/p1',
      expect.objectContaining({ vatRate: 'standard' }),
    );
  });

  it.each([{ role: 'viewer' }, { isSuspended: true }])(
    'can only be read with %o',
    async (change) => {
      business = { ...business, ...change };
      open('/products');

      await userEvent.click(
        await screen.findByRole('link', { name: 'Webdesign' }),
      );
      const price = await screen.findByLabelText(priceLabel);
      expect(price.matches(':disabled')).toBe(true);
      expect(screen.queryByRole('link', { name: 'Add product' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
    },
  );

  it('shows "not found" for an entry of another business', async () => {
    isMissing = true;
    open('/clients/c1');

    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy();
  });
});

describe('prices', () => {
  it.each([
    ['85', 8500],
    ['85,5', 8550],
    [' 85.50 ', 8550],
    ['1,15', 115],
    ['9999999,99', 999_999_999],
  ])('reads %s', (input, cents) => {
    expect(inputToCents(input)).toBe(cents);
  });

  it('writes them in both languages', () => {
    expect(centsToInput(123_450, 'de')).toBe('1234,50');
    expect(centsToInput(123_450, 'en')).toBe('1234.50');
    expect(formatCents(123_450, 'de')).toBe('1.234,50\u00a0€');
    expect(formatCents(123_450, 'en')).toBe('€1,234.50');
  });
});
