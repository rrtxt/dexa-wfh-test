import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, createQueryClient } from '@wfh/shared';
import '@wfh/shared/styles.css';
import './app.css';
import { App } from './App';

const queryClient = createQueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider
          role="ADMIN"
          storageKey="wfh.monitoring.session"
          wrongRoleMessage="This app is for HR admins. Employees check in with WFH Attendance."
          onSignOut={() => queryClient.clear()}
        >
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
