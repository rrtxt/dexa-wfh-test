import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { RequireAuth, useAuth } from './auth';
import { LoginPage } from './LoginPage';
import { adminUser, employeeUser, mockApi, renderPage } from '../../test/render';

const Protected = () => <RequireAuth><p>Secret page</p></RequireAuth>;

describe('RequireAuth', () => {
  it('sends a signed-out visitor to the login page', async () => {
    mockApi({});
    renderPage(<Protected />, { path: '/' });
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('shows the page once the stored session is confirmed', async () => {
    mockApi({ 'GET /auth/me': { body: employeeUser } });
    renderPage(<Protected />, { path: '/', user: employeeUser });
    expect(await screen.findByText('Secret page')).toBeInTheDocument();
  });

  it('sends a user who still has the HR-issued password to change it first', async () => {
    const fresh = { ...employeeUser, mustChangePassword: true };
    mockApi({ 'GET /auth/me': { body: fresh } });
    renderPage(<Protected />, { path: '/', user: fresh });
    expect(await screen.findByText('Change password page')).toBeInTheDocument();
  });

  it('signs out when the stored session cannot be renewed (revoked or deactivated)', async () => {
    mockApi({
      'GET /auth/me': { status: 401, body: { message: 'Unauthorized' } },
      'POST /auth/refresh': { status: 401, body: { message: 'Refresh token reused' } },
    });
    renderPage(<Protected />, { path: '/', user: employeeUser });
    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(localStorage.getItem('test.session')).toBeNull();
  });

  it('renews an expired access token on load and keeps the user signed in', async () => {
    mockApi({
      'GET /auth/me': ({ headers }) =>
        headers.Authorization === 'Bearer fresh' ? { body: employeeUser } : { status: 401, body: { message: 'Unauthorized' } },
      'POST /auth/refresh': { body: { accessToken: 'fresh', refreshToken: 'fresh-refresh', expiresIn: 900 } },
    });
    renderPage(<Protected />, { path: '/', user: employeeUser });

    expect(await screen.findByText('Secret page')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('test.session')!)).toMatchObject({ accessToken: 'fresh', refreshToken: 'fresh-refresh' });
  });

  it('signs out when another tab signs out', async () => {
    mockApi({ 'GET /auth/me': { body: employeeUser } });
    renderPage(<Protected />, { path: '/', user: employeeUser });
    await screen.findByText('Secret page');

    act(() => {
      localStorage.removeItem('test.session');
      window.dispatchEvent(new StorageEvent('storage', { key: 'test.session' }));
    });

    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });
});

describe('logout', () => {
  function SignOut() {
    const { logout } = useAuth();
    return <button onClick={logout}>Sign out</button>;
  }

  it('revokes the refresh token of this device and clears the session', async () => {
    const { calls } = mockApi({ 'GET /auth/me': { body: employeeUser }, 'POST /auth/logout': { status: 204 } });
    renderPage(<RequireAuth><SignOut /></RequireAuth>, { path: '/', user: employeeUser });

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(calls.find((c) => c.path === '/auth/logout')?.body).toEqual({ refreshToken: 'test-refresh' });
    expect(localStorage.getItem('test.session')).toBeNull();
  });
});

describe('LoginPage', () => {
  it('refuses an account of the other role without storing its token', async () => {
    const { calls } = mockApi({
      'POST /auth/login': { body: { accessToken: 't', refreshToken: 'r', expiresIn: 900, user: adminUser } },
      'POST /auth/logout': { status: 204 },
    });
    renderPage(<LoginPage appName="WFH Attendance" tagline="" />, { path: '/signin', role: 'EMPLOYEE' });

    await userEvent.type(screen.getByLabelText('Email'), 'hr@company.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong app');
    expect(localStorage.getItem('test.session')).toBeNull();
    // The refused account's refresh token is revoked rather than left usable.
    expect(calls.find((c) => c.path === '/auth/logout')?.body).toEqual({ refreshToken: 'r' });
  });
});
