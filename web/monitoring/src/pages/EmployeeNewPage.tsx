import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, PageHeader } from '@wfh/shared';
import { EmployeeForm } from '../components/EmployeeForm';
import { CredentialsPanel } from '../components/CredentialsPanel';
import { useCreateEmployee } from '../queries';
import type { CreatedEmployee } from '../queries';

export function EmployeeNewPage() {
  const navigate = useNavigate();
  const create = useCreateEmployee();
  const [created, setCreated] = useState<CreatedEmployee | null>(null);

  if (created) {
    return (
      <div className="narrow">
        <PageHeader title="Employee added" description={`${created.employee.fullname} (${created.employee.nip}) can now sign in to WFH Attendance.`} />
        <CredentialsPanel credentials={created.credentials} />
        <div className="row section-actions">
          <Link to={`/employees/${created.employee.id}`} className="btn btn-secondary">View employee</Link>
          <Button onClick={() => { create.reset(); setCreated(null); }}>Add another</Button>
          <Link to="/employees" className="btn btn-ghost">Back to employees</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="narrow-wide">
      <PageHeader title="Add employee" description="Creates the employee record and their sign-in account." />
      <EmployeeForm
        mode="create"
        submitLabel="Add employee"
        onCancel={() => navigate('/employees')}
        onSubmit={async ({ password, phone, ...values }) => {
          setCreated(await create.mutateAsync({ ...values, phone: phone || undefined, password: password || undefined }));
        }}
      />
    </div>
  );
}
