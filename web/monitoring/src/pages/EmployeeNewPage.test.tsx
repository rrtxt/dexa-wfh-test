import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmployeeNewPage } from './EmployeeNewPage';
import { adminUser, mockApi, renderPage } from '../../../test/render';

async function fillForm() {
  await userEvent.type(await screen.findByLabelText('NIP'), 'EMP010');
  await userEvent.type(screen.getByLabelText('Full name'), 'Sari Dewi');
  await userEvent.type(screen.getByLabelText('Email'), 'sari@company.com');
  await userEvent.type(screen.getByLabelText('Position'), 'Engineer');
  await userEvent.type(screen.getByLabelText('Department'), 'IT');
}

describe('EmployeeNewPage', () => {
  it('shows the generated sign-in once after creating an employee', async () => {
    const { calls } = mockApi({
      'GET /auth/me': { body: adminUser },
      'POST /employees': ({ body }) => ({
        status: 201,
        body: {
          employee: { id: 10, fullname: 'Sari Dewi', nip: 'EMP010', ...(body as object) },
          credentials: { email: 'sari@company.com', password: 'gen-Pa55word' },
        },
      }),
    });
    renderPage(<EmployeeNewPage />, { path: '/employees/new', user: adminUser });

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Add employee' }));

    expect(await screen.findByTestId('initial-password')).toHaveTextContent('gen-Pa55word');
    expect(screen.getByText(/shown only once/)).toBeInTheDocument();
    // Empty optional fields are left out, so the server generates the password.
    const sent = calls.find((c) => c.method === 'POST')?.body as Record<string, unknown>;
    expect(sent).toEqual({ nip: 'EMP010', fullname: 'Sari Dewi', email: 'sari@company.com', position: 'Engineer', department: 'IT' });
  });

  it('checks required fields before calling the API', async () => {
    const { calls } = mockApi({ 'GET /auth/me': { body: adminUser } });
    renderPage(<EmployeeNewPage />, { path: '/employees/new', user: adminUser });

    await userEvent.click(await screen.findByRole('button', { name: 'Add employee' }));

    expect(await screen.findByText('Enter the NIP')).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('explains a duplicate NIP or email', async () => {
    mockApi({
      'GET /auth/me': { body: adminUser },
      'POST /employees': { status: 409, body: { statusCode: 409, message: 'NIP or email already exists' } },
    });
    renderPage(<EmployeeNewPage />, { path: '/employees/new', user: adminUser });

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Add employee' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Another employee already has this NIP or email.');
  });
});
