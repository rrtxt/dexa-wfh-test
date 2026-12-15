import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, ErrorNotice, Modal, Notice, PageHeader, useAuth } from '@wfh/shared';
import type { Employee } from '@wfh/shared';
import { EmployeeForm } from '../components/EmployeeForm';
import { useDeactivateEmployee, useEmployee, useUpdateEmployee } from '../queries';

export function EmployeeEditPage() {
  const id = Number(useParams().id);
  const employee = useEmployee(Number.isInteger(id) && id > 0 ? id : undefined);

  if (employee.isPending) return <p className="muted">Loading</p>;
  if (employee.isError) {
    return (
      <div className="narrow stack">
        <ErrorNotice error={employee.error} />
        <Link to="/employees">Back to employees</Link>
      </div>
    );
  }
  // Keyed so the form resets when another employee is opened.
  return <EditEmployee key={employee.data.id} employee={employee.data} />;
}

function EditEmployee({ employee }: { employee: Employee }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const update = useUpdateEmployee(employee.id);
  const [saved, setSaved] = useState(false);
  // HR's own admin login is linked to an employee record; editing it here could lock them out.
  const isSelf = user?.employeeId === employee.id;

  return (
    <div className="narrow-wide">
      <PageHeader
        title={employee.fullname}
        description={<>NIP <span className="mono">{employee.nip}</span>{employee.isActive ? '' : ' (inactive)'}</>}
        actions={<Link to={`/attendances?employeeId=${employee.id}`} className="btn btn-secondary">View attendance</Link>}
      />

      {saved && <Notice kind="success">Changes saved.</Notice>}

      <EmployeeForm
        key={employee.updatedAt}
        mode="edit"
        submitLabel="Save changes"
        defaultValues={{ ...employee, phone: employee.phone ?? '' }}
        emailLockedReason={isSelf ? 'This record is linked to your own admin account, so its email cannot be changed here.' : undefined}
        onCancel={() => navigate('/employees')}
        onSubmit={async (_values, changed) => {
          setSaved(false);
          await update.mutateAsync(changed);
          setSaved(true);
        }}
      />

      <StatusSection employee={employee} isSelf={isSelf} />
    </div>
  );
}

function StatusSection({ employee, isSelf }: { employee: Employee; isSelf: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const deactivate = useDeactivateEmployee(employee.id);
  const reactivate = useUpdateEmployee(employee.id);

  return (
    <section className="section status-section">
      <h2>Status</h2>
      {employee.isActive ? (
        <>
          <p className="muted">
            Active. Deactivating keeps the record and attendance history, but the employee can no longer sign in.
          </p>
          {isSelf ? (
            <Notice kind="warning">You cannot deactivate your own account.</Notice>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>Deactivate employee</Button>
          )}
        </>
      ) : (
        <>
          <p className="muted">Inactive. The employee cannot sign in. Reactivating restores their sign-in with the same password.</p>
          <Button variant="secondary" busy={reactivate.isPending} onClick={() => reactivate.mutate({ isActive: true })}>
            Reactivate employee
          </Button>
          {reactivate.isError && <ErrorNotice error={reactivate.error} />}
        </>
      )}

      <Modal open={confirming} title="Deactivate employee?" onClose={() => setConfirming(false)}>
        <div className="stack">
          <p>
            <strong>{employee.fullname}</strong> will be signed out and can no longer check in. Their attendance history is kept, and you can reactivate them later.
          </p>
          {deactivate.isError && <ErrorNotice error={deactivate.error} />}
          <div className="row">
            <Button
              busy={deactivate.isPending}
              onClick={() => deactivate.mutate(undefined, { onSuccess: () => setConfirming(false) })}
            >
              Deactivate
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
