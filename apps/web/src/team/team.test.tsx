import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import type { Role } from '@/business/business';
import type { Department } from './team';

const erika = { id: 'u1', name: 'Erika', email: 'erika@example.com' };

let user: typeof erika | undefined;
let role: Role;
let departments: Department[];
let failure: string | undefined;
const sent = vi.fn<(request: string, body: unknown) => void>();

const answer = (path: string, options?: RequestInit) => {
  if (path === '/api/auth/me') {
    return user
      ? Response.json({ ...user, locale: 'en' })
      : Response.json({ code: 'NOT_LOGGED_IN' }, { status: 401 });
  }
  if (path === '/api/invitations/preview') {
    return failure
      ? Response.json({ code: failure }, { status: 404 })
      : Response.json({
          businessName: 'Mustermann Design',
          email: erika.email,
          role: 'editor',
        });
  }
  if (options?.method) {
    const body = options.body
      ? (JSON.parse(options.body as string) as unknown)
      : undefined;
    sent(`${options.method} ${path}`, body);
    if (failure) return Response.json({ code: failure }, { status: 409 });
    return Response.json({ token: 'secret', businessId: 'b1' });
  }
  if (path === '/api/businesses/b1/team') {
    return Response.json({
      members: [
        { ...erika, userId: 'u1', role: 'owner', departmentIds: [] },
        {
          userId: 'u2',
          name: 'Max',
          email: 'max@example.com',
          role: 'editor',
          departmentIds: ['d1'],
        },
      ],
      invitations: [],
      departments,
    });
  }
  const business = { id: 'b1', name: 'Mustermann Design', role };
  return Response.json(path === '/api/businesses' ? [business] : business);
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

beforeEach(() => {
  user = erika;
  role = 'owner';
  departments = [{ id: 'd1', name: 'General', isArchived: false }];
  failure = undefined;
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

describe('team page', () => {
  it('creates an invitation link without asking for the only department', async () => {
    open('/en/app/b1/team');

    await userEvent.type(await screen.findByLabelText('Email'), 'a@b.de');
    expect(screen.queryByRole('checkbox')).toBeNull();
    await click('Create invitation link');

    const link =
      await screen.findByLabelText<HTMLInputElement>('Link for a@b.de');
    expect(link.value).toBe(`${window.location.origin}/invite/secret`);
    expect(sent).toHaveBeenCalledExactlyOnceWith(
      'POST /api/businesses/b1/team/invitations',
      { email: 'a@b.de', role: 'editor', departmentIds: ['d1'] },
    );
  });

  it('changes the role and the departments of a member', async () => {
    departments.push({ id: 'd2', name: 'Sales', isArchived: false });
    open('/en/app/b1/team');

    await click('Edit Max');
    const [select] = screen.getAllByLabelText('Role');
    const [sales] = screen.getAllByLabelText('Sales');
    if (!select || !sales) throw new Error('The form is not open');
    await userEvent.selectOptions(select, 'approver');
    await userEvent.click(sales);
    await click('Save changes');

    expect(sent).toHaveBeenCalledExactlyOnceWith(
      'PUT /api/businesses/b1/team/members/u2',
      { role: 'approver', departmentIds: ['d1', 'd2'] },
    );
  });

  it('asks before it removes a member', async () => {
    open('/en/app/b1/team');

    await click('Edit Max');
    await click('Remove from the team');
    expect(sent).not.toHaveBeenCalled();
    await click('Remove from the team');

    expect(sent).toHaveBeenCalledExactlyOnceWith(
      'DELETE /api/businesses/b1/team/members/u2',
      undefined,
    );
  });

  it('leads from a department to its members', async () => {
    departments.push({ id: 'd2', name: 'Sales', isArchived: false });
    open('/en/app/b1/departments');

    expect(
      await screen.findByRole('link', { name: '2 members in General' }),
    ).toBeTruthy();
    await userEvent.click(
      screen.getByRole('link', { name: '1 member in Sales' }),
    );

    // Max is not in Sales, but owners belong to every department.
    const filter = await screen.findByLabelText<HTMLSelectElement>(
      'Show the members of',
    );
    expect(filter.value).toBe('d2');
    expect(screen.queryByRole('button', { name: 'Edit Max' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit Erika' })).toBeTruthy();

    await userEvent.selectOptions(filter, 'All departments');
    expect(screen.getByRole('button', { name: 'Edit Max' })).toBeTruthy();
  });

  it('explains why the last department must stay', async () => {
    failure = 'LAST_DEPARTMENT';
    open('/en/app/b1/departments');

    await click('Archive General');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'at least one active department',
    );
  });

  it('is only for owners, but everybody can leave', async () => {
    role = 'viewer';
    open('/en/app/b1/team');

    await click('Leave this business');
    expect(screen.queryByRole('link', { name: 'Team' })).toBeNull();
    await click('Leave this business');

    expect(sent).toHaveBeenCalledExactlyOnceWith(
      'DELETE /api/businesses/b1/team/members/u1',
      undefined,
    );
  });
});

describe('invitation page', () => {
  it('lets the invited person join', async () => {
    open('/en/invite/secret');

    await click('Join the team');

    expect(sent).toHaveBeenCalledExactlyOnceWith(
      'POST /api/invitations/accept',
      { token: 'secret' },
    );
    expect(await screen.findByRole('navigation')).toBeTruthy();
  });

  it('leads to the sign-up with the invited email', async () => {
    user = undefined;
    open('/en/invite/secret');

    await userEvent.click(await screen.findByRole('link', { name: 'Sign up' }));

    const email = await screen.findByLabelText<HTMLInputElement>('Email');
    expect(email.value).toBe(erika.email);
  });

  it('does not let another account join', async () => {
    user = { ...erika, email: 'other@example.com' };
    open('/en/invite/secret');

    expect(await screen.findByText(/Please log out first/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Join the team' })).toBeNull();
  });

  it('explains that a link is no longer valid', async () => {
    failure = 'INVITATION_INVALID';
    open('/en/invite/secret');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'has expired or was already used',
    );
  });
});
