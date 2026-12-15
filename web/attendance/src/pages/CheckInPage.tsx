import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ApiError, Button, ErrorNotice, formatClock, formatLongDate, formatTime, PhotoModal, refetchIfOld, timezoneLabel } from '@wfh/shared';
import type { Attendance } from '@wfh/shared';
import { PhotoCapture } from '../components/PhotoCapture';
import { useCheckIn, useProfile, useTodayAttendance } from '../queries';

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function CheckInPage() {
  const now = useNow();
  const profile = useProfile();
  const today = useTodayAttendance();

  return (
    <div className="checkin">
      <section className="checkin-clock" aria-label="Current time">
        <p className="eyebrow">{profile.data ? `Hello, ${profile.data.fullname}` : 'Today'}</p>
        <p className="clock mono" aria-live="off">{formatClock(now)}</p>
        <p className="clock-date">{formatLongDate(now)}</p>
        <p className="muted small">
          {timezoneLabel()}. The time of your check-in is recorded by the server when you submit.
        </p>
      </section>

      <section className="checkin-panel panel" aria-label="Check in">
        {today.isPending ? (
          <p className="muted">Loading today's status</p>
        ) : today.isError ? (
          <ErrorNotice error={today.error} />
        ) : today.data ? (
          <CheckedIn record={today.data} onExpired={() => refetchIfOld(today)} />
        ) : (
          <CheckInForm />
        )}
      </section>
    </div>
  );
}

function CheckInForm() {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const checkIn = useCheckIn();
  const alreadyIn = checkIn.error instanceof ApiError && checkIn.error.status === 409;

  return (
    <div className="stack">
      <div className="row">
        <h2>Check in</h2>
        <span className="tag tag-muted">Not checked in</span>
      </div>
      <p className="muted">Take a photo of yourself at your workspace as proof that you are working from home.</p>
      <PhotoCapture photo={photo} onChange={(p) => { setPhoto(p); checkIn.reset(); }} disabled={checkIn.isPending} />
      {checkIn.isError && !alreadyIn && <ErrorNotice error={checkIn.error} />}
      {alreadyIn && <ErrorNotice error={new Error('You have already checked in today.')} />}
      <Button className="btn-block" disabled={!photo} busy={checkIn.isPending} onClick={() => photo && checkIn.mutate(photo)}>
        {checkIn.isPending ? 'Submitting' : 'Submit check-in'}
      </Button>
    </div>
  );
}

function CheckedIn({ record, onExpired }: { record: Attendance; onExpired(): void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="stack">
      <div className="row">
        <h2>Checked in</h2>
        <span className="tag tag-solid">Done</span>
      </div>
      <p>
        You checked in today at <strong className="mono">{formatTime(record.attendAt)}</strong>.
      </p>
      <button type="button" className="checkin-photo" onClick={() => setOpen(true)} aria-label="View your check-in photo">
        <img src={record.photoUrl} alt="" onError={onExpired} />
      </button>
      <Link to="/history" className="link-btn">View attendance history</Link>
      <PhotoModal url={open ? record.photoUrl : null} title="Check-in photo" onClose={() => setOpen(false)} onExpired={onExpired} />
    </div>
  );
}
