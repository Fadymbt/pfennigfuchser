import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';

let isOperator: boolean;
let isSuspended: boolean;
const requests = vi.fn<(request: string, body?: unknown) => void>();

const answer = (path: string, options?: RequestInit) => {
  if (path === '/api/auth/me') {
    return Response.json({
      id: 'u1',
      name: 'Olivia',
      email: 'olivia@example.com',
      locale: 'en',
      isOperator,
    });
  }
  if (path === '/api/businesses') return Response.json([]);
  if (!isOperator) return Response.json({ code: 'NOT_FOUND' }, { status: 404 });
  if (options?.method === 'PUT') {
    const body = JSON.parse(options.body as string) as {
      isSuspended: boolean;
    };
    requests(`PUT ${path}`, body);
    isSuspended = body.isSuspended;
    return new Response(null, { status: 204 });
  }
  requests(path);
  return Response.json({
    totals: { businesses: 40, suspended: 1, users: 52 },
    found: 40,
    pageCount: 2,
    businesses: [
      {
        id: 'b1',
        name: 'Mustermann Design',
        sentInvoiceCount: 12,
        createdAt: '2026-12-30T12:00:00.000Z',
        isSuspended,
        owners: [{ name: 'Erika', email: 'erika@example.com' }],
        userCount: 3,
      },
    ],
  });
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

const click = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
};

describe('management page', () => {
  beforeEach(() => {
    isOperator = true;
    isSuspended = false;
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

  it('opens from the settings menu for operators', async () => {
    open('/en/app');

    await click('Settings');
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Administration' }),
    );

    expect(await screen.findByText(/^Owner: Erika/)).toBeTruthy();
    expect(
      screen.getByText(/30 Dec 2026 · 3 users · 12 invoices sent$/),
    ).toBeTruthy();
  });

  it('searches and turns the pages', async () => {
    open('/en/manage');

    await userEvent.type(await screen.findByRole('searchbox'), ' muster ');
    await click('Search');
    await click('Next');

    expect(await screen.findByText('Page 2 of 2')).toBeTruthy();
    expect(requests.mock.calls.map(([request]) => request)).toEqual([
      '/api/manage/businesses?search=&page=1',
      '/api/manage/businesses?search=muster&page=1',
      '/api/manage/businesses?search=muster&page=2',
    ]);
  });

  it('asks before it suspends a business', async () => {
    open('/en/manage');

    await click('Suspend Mustermann Design');
    expect(isSuspended).toBe(false);
    await click('Suspend');

    expect(
      await screen.findByRole('button', {
        name: 'Lift suspension of Mustermann Design',
      }),
    ).toBeTruthy();
    expect(requests).toHaveBeenCalledWith(
      'PUT /api/manage/businesses/b1/suspension',
      { isSuspended: true },
    );
  });

  it('does not exist for everybody else', async () => {
    isOperator = false;
    open('/en/manage');

    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy();
    await click('Settings');
    await screen.findByRole('menuitem', { name: 'Log out' });
    expect(
      screen.queryByRole('menuitem', { name: 'Administration' }),
    ).toBeNull();
  });
});
