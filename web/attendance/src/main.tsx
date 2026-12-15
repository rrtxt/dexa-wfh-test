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
          role="EMPLOYEE"
          storageKey="wfh.attendance.session"
          wrongRoleMessage="This is the employee app. HR admins sign in to WFH Monitoring."
          onSignOut={() => queryClient.clear()}
        >
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
