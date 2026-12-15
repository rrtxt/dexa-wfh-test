import { Navigate, Route, Routes } from 'react-router';
import { AppShell, ChangePasswordPage, LoginPage, RequireAuth } from '@wfh/shared';
import { EmployeesPage } from './pages/EmployeesPage';
import { EmployeeNewPage } from './pages/EmployeeNewPage';
import { EmployeeEditPage } from './pages/EmployeeEditPage';
import { AttendancesPage } from './pages/AttendancesPage';
import { AccountPage } from './pages/AccountPage';

const APP_NAME = 'WFH Monitoring';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage appName={APP_NAME} tagline="For HR admins." />} />
      <Route path="/change-password" element={<RequireAuth><ChangePasswordPage /></RequireAuth>} />
      <Route
        element={
          <RequireAuth>
            <AppShell
              appName={APP_NAME}
              nav={[
                { to: '/employees', label: 'Employees' },
                { to: '/attendances', label: 'Attendance' },
                { to: '/account', label: 'Account' },
              ]}
            />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/employees" replace />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="employees/new" element={<EmployeeNewPage />} />
        <Route path="employees/:id" element={<EmployeeEditPage />} />
        <Route path="attendances" element={<AttendancesPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
