import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app';
import { setLanguage } from '@/i18n';

const user = {
  id: '1',
  email: 'erika@example.com',
  name: 'Erika',
  locale: 'en',
};

const json = (status: number, body: object) => Response.json(body, { status });

// Stands in for the API. Each test sets the answers it needs.
const answers = new Map<string, () => Response>();

const open = (path: string) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const logIn = async () => {
  await userEvent.type(await screen.findByLabelText('Email'), user.email);
  await userEvent.type(screen.getByLabelText('Password'), 'my long password');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
};

const choose = async (role: 'menuitem' | 'menuitemradio', name: string) => {
  await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
  await userEvent.click(await screen.findByRole(role, { name }));
};

describe('app', () => {
  beforeEach(() => {
    setLanguage('en');
    answers.clear();
    answers.set('/api/auth/me', () => json(401, { code: 'NOT_LOGGED_IN' }));
    answers.set('/api/businesses', () => json(200, []));
    vi.stubGlobal(
      'fetch',
      vi.fn((path: string) =>
        Promise.resolve(answers.get(path)?.() ?? json(404, {})),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the app name as the main heading', async () => {
    open('/');

    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Pfennigfuchser');
  });

  it('sends visitors to the login page', async () => {
    open('/app');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
  });

  it('opens the app after a login and closes it after a logout', async () => {
    answers.set('/api/auth/login', () => json(200, user));
    answers.set('/api/auth/logout', () => new Response(null, { status: 204 }));
    open('/login');

    await logIn();
    expect(
      await screen.findByRole('heading', { name: 'Welcome, Erika' }),
    ).toBeTruthy();

    await choose('menuitem', 'Log out');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy();
  });

  it('says so when the password is wrong', async () => {
    answers.set('/api/auth/login', () =>
      json(401, { code: 'INVALID_CREDENTIALS' }),
    );
    open('/login');

    await logIn();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('The email or the password is wrong.');
  });

  it.each(['/', '/login', '/sign-up'])(
    'takes logged-in users from %s to the app',
    async (path) => {
      answers.set('/api/auth/me', () => json(200, user));
      open(path);

      expect(
        await screen.findByRole('heading', { name: 'Welcome, Erika' }),
      ).toBeTruthy();
    },
  );

  it('opens the shared page after the login', async () => {
    answers.set('/api/auth/login', () => json(200, user));
    open('/app/some/page?tab=2');

    await logIn();

    // No such page exists yet, so arriving there shows "not found".
    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy();
  });

  it('ignores a link that leads to another website', async () => {
    answers.set('/api/auth/me', () => json(200, user));
    open('/login?next=//evil.example');

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Erika' }),
    ).toBeTruthy();
  });

  it('says so when a page does not exist', async () => {
    open('/no-such-page');

    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy();
  });

  it('switches to German and saves the choice in the account', async () => {
    answers.set('/api/auth/me', () => json(200, user));
    open('/app');
    await screen.findByRole('heading', { name: 'Welcome, Erika' });
    answers.set('/api/auth/me', () => json(200, { ...user, locale: 'de' }));

    await choose('menuitemradio', 'Deutsch');

    expect(
      await screen.findByRole('heading', { name: 'Willkommen, Erika' }),
    ).toBeTruthy();
    expect(document.documentElement.lang).toBe('de');
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/auth/me',
      expect.objectContaining({ method: 'PATCH', body: '{"locale":"de"}' }),
    );
  });

  it('uses the language of the account after the login', async () => {
    answers.set('/api/auth/login', () => json(200, { ...user, locale: 'de' }));
    open('/login');

    await logIn();

    expect(
      await screen.findByRole('heading', { name: 'Willkommen, Erika' }),
    ).toBeTruthy();
  });

  it.each([
    ['/de', 'Rechnungen für Selbstständige'],
    ['/en', 'Invoices for freelancers'],
  ])('opens %s in the language of the address', async (path, slogan) => {
    open(path);

    expect(await screen.findByText(slogan, { exact: false })).toBeTruthy();
  });

  it('lets visitors change the language', async () => {
    open('/en/login');
    await screen.findByRole('heading', { name: 'Log in' });

    await choose('menuitemradio', 'Deutsch');

    expect(
      await screen.findByRole('heading', { name: 'Anmelden' }),
    ).toBeTruthy();
  });

  it('switches to dark mode and remembers it', async () => {
    open('/en');

    await choose('menuitemradio', 'Dark');

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it("opens a colleague's link in the language of the own account", async () => {
    answers.set('/api/auth/me', () => json(200, user));
    open('/de/app');

    expect(
      await screen.findByRole('heading', { name: 'Welcome, Erika' }),
    ).toBeTruthy();
  });
});
