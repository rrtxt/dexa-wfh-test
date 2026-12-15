import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequireAuth } from './auth';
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

  it('signs out when the stored token is rejected (expired or deactivated)', async () => {
    mockApi({ 'GET /auth/me': { status: 401, body: { message: 'Unauthorized' } } });
    renderPage(<Protected />, { path: '/', user: employeeUser });
    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(localStorage.getItem('test.session')).toBeNull();
  });
});

describe('LoginPage', () => {
  it('refuses an account of the other role without storing its token', async () => {
    mockApi({ 'POST /auth/login': { body: { accessToken: 't', expiresIn: 3600, user: adminUser } } });
    renderPage(<LoginPage appName="WFH Attendance" tagline="" />, { path: '/signin', role: 'EMPLOYEE' });

    await userEvent.type(screen.getByLabelText('Email'), 'hr@company.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong app');
    expect(localStorage.getItem('test.session')).toBeNull();
  });
});
