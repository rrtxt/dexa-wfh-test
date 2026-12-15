import { Link } from 'react-router';
import { ErrorNotice, PageHeader } from '@wfh/shared';
import { useProfile } from '../queries';

export function AccountPage() {
  const profile = useProfile();
  const e = profile.data;

  return (
    <div className="narrow">
      <PageHeader title="Account" description="Your employee details. Ask HR to correct anything here." />
      {profile.isPending && <p className="muted">Loading</p>}
      {profile.isError && <ErrorNotice error={profile.error} />}
      {e && (
        <dl className="details">
          <dt>Name</dt>
          <dd>{e.fullname}</dd>
          <dt>NIP</dt>
          <dd className="mono">{e.nip}</dd>
          <dt>Email</dt>
          <dd>{e.email}</dd>
          <dt>Phone</dt>
          <dd>{e.phone || '-'}</dd>
          <dt>Position</dt>
          <dd>{e.position}</dd>
          <dt>Department</dt>
          <dd>{e.department}</dd>
        </dl>
      )}
      <div className="section">
        <h2>Password</h2>
        <p className="muted">Change the password you use to sign in.</p>
        <Link to="/change-password" className="btn btn-secondary">Change password</Link>
      </div>
    </div>
  );
}
