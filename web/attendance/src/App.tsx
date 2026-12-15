import { Navigate, Route, Routes } from 'react-router';
import { AppShell, ChangePasswordPage, LoginPage, RequireAuth } from '@wfh/shared';
import { CheckInPage } from './pages/CheckInPage';
import { HistoryPage } from './pages/HistoryPage';
import { AccountPage } from './pages/AccountPage';
import { useProfile } from './queries';

const APP_NAME = 'WFH Attendance';

function Shell() {
  const profile = useProfile();
  return (
    <AppShell
      appName={APP_NAME}
      nav={[
        { to: '/', label: 'Check in', end: true },
        { to: '/history', label: 'History' },
        { to: '/account', label: 'Account' },
      ]}
      userLabel={profile.data?.fullname}
    />
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage appName={APP_NAME} tagline="Sign in with the account HR gave you." />} />
      <Route path="/change-password" element={<RequireAuth><ChangePasswordPage /></RequireAuth>} />
      <Route element={<RequireAuth><Shell /></RequireAuth>}>
        <Route index element={<CheckInPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
