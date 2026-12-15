import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button, ErrorNotice, Field, formatTime, formatWorkDate, PageHeader, Pagination, PhotoModal, refetchIfOld, Thumb } from '@wfh/shared';
import type { Attendance } from '@wfh/shared';
import { useAttendanceHistory } from '../queries';

export function HistoryPage() {
  // Filters live in the URL so a refresh or a shared link keeps them.
  const [params, setParams] = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const page = Number(params.get('page') ?? 1) || 1;
  const history = useAttendanceHistory({ from: from || undefined, to: to || undefined, page });
  const [viewing, setViewing] = useState<Attendance | null>(null);

  function update(next: Record<string, string>) {
    const merged = { from, to, page: '1', ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter(([k, v]) => v && !(k === 'page' && v === '1'))));
  }

  const items = history.data?.items ?? [];
  return (
    <>
      <PageHeader title="Attendance history" description="Your check-ins, newest first." />

      <div className="filters">
        <Field label="From" type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} />
        <Field label="To" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} />
        {(from || to) && (
          <Button variant="ghost" onClick={() => setParams({})}>
            Clear dates
          </Button>
        )}
      </div>

      {history.isError && <ErrorNotice error={history.error} />}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Check-in time</th>
              <th>Photo</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                <td>{formatWorkDate(a.workDate)}</td>
                <td className="mono">{formatTime(a.attendAt)}</td>
                <td>
                  <Thumb url={a.photoUrl} alt={`photo for ${formatWorkDate(a.workDate)}`} onOpen={() => setViewing(a)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.isPending && <p className="empty">Loading</p>}
        {history.isSuccess && items.length === 0 && (
          <p className="empty">{from || to ? 'No check-ins in this date range.' : 'No check-ins yet.'}</p>
        )}
      </div>

      {history.data && history.data.total > 0 && (
        <Pagination page={history.data.page} limit={history.data.limit} total={history.data.total} onChange={(p) => update({ page: String(p) })} />
      )}

      <PhotoModal
        url={viewing ? (items.find((a) => a.id === viewing.id)?.photoUrl ?? viewing.photoUrl) : null}
        title={viewing ? `Check-in photo, ${formatWorkDate(viewing.workDate)} ${formatTime(viewing.attendAt)}` : ''}
        onClose={() => setViewing(null)}
        onExpired={() => refetchIfOld(history)}
      />
    </>
  );
}
