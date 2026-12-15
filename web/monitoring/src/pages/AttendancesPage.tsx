import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button, ErrorNotice, Field, formatTime, formatWorkDate, PageHeader, Pagination, PhotoModal, refetchIfOld, Thumb } from '@wfh/shared';
import type { AttendanceWithEmployee } from '@wfh/shared';
import { EmployeePicker } from '../components/EmployeePicker';
import { useAttendances } from '../queries';

export function AttendancesPage() {
  const [params, setParams] = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const employeeId = Number(params.get('employeeId')) || undefined;
  const page = Number(params.get('page') ?? 1) || 1;

  const attendances = useAttendances({ from: from || undefined, to: to || undefined, employeeId, page });
  const [viewing, setViewing] = useState<AttendanceWithEmployee | null>(null);

  function update(next: Record<string, string | undefined>) {
    const merged: Record<string, string | undefined> = { from, to, employeeId: employeeId?.toString(), page: undefined, ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter((e): e is [string, string] => !!e[1] && !(e[0] === 'page' && e[1] === '1'))));
  }

  const items = attendances.data?.items ?? [];
  const filtered = !!(from || to || employeeId);
  const nameOf = (a: AttendanceWithEmployee) => a.employee?.fullname ?? `Employee ${a.employeeId}`;

  return (
    <>
      <PageHeader title="Attendance" description="Check-ins submitted by employees. View only." />

      <div className="filters">
        <EmployeePicker value={employeeId} onChange={(id) => update({ employeeId: id?.toString() })} />
        <Field label="From" type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} />
        <Field label="To" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} />
        {filtered && <Button variant="ghost" onClick={() => setParams({})}>Clear filters</Button>}
      </div>

      {attendances.isError && <ErrorNotice error={attendances.error} />}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>NIP</th>
              <th>Name</th>
              <th>Department</th>
              <th>Photo</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                <td>{formatWorkDate(a.workDate)}</td>
                <td className="mono">{formatTime(a.attendAt)}</td>
                <td className="mono">{a.employee?.nip ?? '-'}</td>
                <td>
                  <Link to={`/employees/${a.employeeId}`} className="cell-title">{nameOf(a)}</Link>
                </td>
                <td>{a.employee?.department ?? '-'}</td>
                <td>
                  <Thumb url={a.photoUrl} alt={`photo of ${nameOf(a)}, ${formatWorkDate(a.workDate)}`} onOpen={() => setViewing(a)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {attendances.isPending && <p className="empty">Loading</p>}
        {attendances.isSuccess && items.length === 0 && (
          <p className="empty">{filtered ? 'No check-ins match these filters.' : 'No check-ins yet.'}</p>
        )}
      </div>

      {attendances.data && attendances.data.total > 0 && (
        <Pagination
          page={attendances.data.page}
          limit={attendances.data.limit}
          total={attendances.data.total}
          onChange={(p) => update({ page: String(p) })}
        />
      )}

      <PhotoModal
        url={viewing ? (items.find((a) => a.id === viewing.id)?.photoUrl ?? viewing.photoUrl) : null}
        title={viewing ? `${nameOf(viewing)}, ${formatWorkDate(viewing.workDate)} ${formatTime(viewing.attendAt)}` : ''}
        onClose={() => setViewing(null)}
        onExpired={() => refetchIfOld(attendances)}
      />
    </>
  );
}
