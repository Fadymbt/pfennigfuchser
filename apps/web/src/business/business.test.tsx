import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import type { Business } from './business';

const user = {
  id: '1',
  email: 'erika@example.com',
  name: 'Erika Mustermann',
  locale: 'en',
};

const details = {
  name: 'Mustermann Design',
  street: 'Musterstraße 1',
  postalCode: '10115',
  city: 'Berlin',
  taxNumber: '12/345/67890',
  vatId: null,
  isSmallBusiness: true,
  iban: null,
  bic: null,
  paymentTermDays: 14,
  contactName: 'Erika Mustermann',
  contactEmail: 'erika@example.com',
  contactPhone: null,
};

// A small copy of the API, with at most one business.
let business: Business | undefined;
let saveError: string | undefined;
const saved = vi.fn<(method: string, body: unknown) => void>();

const answer = (path: string, options?: RequestInit) => {
  if (path === '/api/auth/me') return Response.json(user);

  if (options?.method) {
    const body = JSON.parse(options.body as string) as typeof details;
    saved(options.method, body);
    if (saveError) return Response.json({ code: saveError }, { status: 400 });
    business = { ...body, id: 'b1', role: 'owner', isSuspended: false };
    return Response.json(business);
  }

  if (path === '/api/businesses') {
    return Response.json(business ? [business] : []);
  }
  if (business && path.includes('/invoices?')) {
    return Response.json({ found: 0, pageCount: 1, invoices: [] });
  }
  return business && path === `/api/businesses/${business.id}`
    ? Response.json(business)
    : Response.json({ code: 'NOT_FOUND' }, { status: 404 });
};

const open = (path: string) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const type = async (label: string, text: string) => {
  const field = await screen.findByLabelText(label);
  await userEvent.clear(field);
  await userEvent.type(field, text);
};

describe('business pages', () => {
  beforeEach(() => {
    business = undefined;
    saveError = undefined;
    saved.mockClear();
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

  it('leads a new user from the start page to the new business', async () => {
    open('/en/app');

    await userEvent.click(
      await screen.findByRole('link', { name: 'Add your own business' }),
    );
    await type('Business name', details.name);
    await type('Street and number', details.street);
    await type('Postal code', details.postalCode);
    await type('City', details.city);
    await type('Tax number (optional)', details.taxNumber);
    await userEvent.click(screen.getByLabelText(/^Small business/));
    await userEvent.click(
      screen.getByRole('button', { name: 'Create business' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Invoices' }),
    ).toBeTruthy();
    expect(screen.getByRole('navigation').textContent).toContain(details.name);
    expect(saved).toHaveBeenCalledExactlyOnceWith('POST', details);
  });

  it('opens the only business at once and saves changes', async () => {
    business = { ...details, id: 'b1', role: 'owner', isSuspended: false };
    open('/en/app');

    await userEvent.click(
      await screen.findByRole('link', { name: 'Business details' }),
    );
    await type('City', 'Hamburg');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await screen.findByRole('status')).textContent).toBe(
      'Your changes are saved.',
    );
    expect(saved).toHaveBeenCalledExactlyOnceWith('PUT', {
      ...details,
      city: 'Hamburg',
    });

    await type('City', 'Bremen');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('leads from the open business to a new one', async () => {
    business = { ...details, id: 'b1', role: 'owner', isSuspended: false };
    open('/en/app/b1/settings');

    await userEvent.click(
      await screen.findByRole('button', { name: details.name }),
    );
    const current = await screen.findByRole('menuitem', { name: details.name });
    expect(current.getAttribute('href')).toBe('/en/app/b1');
    expect(current.getAttribute('aria-current')).toBe('true');
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Add your own business' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Add your own business' }),
    ).toBeTruthy();
  });

  it('explains what is wrong', async () => {
    business = { ...details, id: 'b1', role: 'owner', isSuspended: false };
    saveError = 'INVALID_IBAN';
    open('/en/app/b1/settings');

    await type('IBAN (optional)', 'DE00');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'This IBAN is not valid.',
    );
  });

  it('lets other roles read the details, but not change them', async () => {
    business = { ...details, id: 'b1', role: 'viewer', isSuspended: false };
    open('/en/app/b1/settings');

    const city = await screen.findByLabelText('City');

    expect(city.matches(':disabled')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
  });

  it('can only be read while it is suspended', async () => {
    business = { ...details, id: 'b1', role: 'owner', isSuspended: true };
    open('/en/app/b1/settings');

    expect(await screen.findByText(/^This business is suspended/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
  });

  it('shows "not found" for the business of somebody else', async () => {
    open('/en/app/b2/settings');

    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy();
  });
});
