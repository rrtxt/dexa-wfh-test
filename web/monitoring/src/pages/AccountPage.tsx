import { Link } from 'react-router';
import { PageHeader, useAuth } from '@wfh/shared';

export function AccountPage() {
  const { user } = useAuth();
  return (
    <div className="narrow">
      <PageHeader title="Account" />
      <dl className="details">
        <dt>Email</dt>
        <dd>{user?.email}</dd>
        <dt>Role</dt>
        <dd>HR admin</dd>
      </dl>
      <div className="section">
        <h2>Password</h2>
        <p className="muted">Change the password you use to sign in.</p>
        <Link to="/change-password" className="btn btn-secondary">Change password</Link>
      </div>
    </div>
  );
}
