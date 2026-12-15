/** The API's working-day timezone (APP_TIMEZONE on the server). */
export const APP_TIMEZONE: string = import.meta.env.VITE_APP_TIMEZONE ?? 'Asia/Jakarta';

const LOCALE = 'en-GB';

/** Today's date in the app timezone, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(now);
}

/** "Tue, 15 Dec 2026" for a YYYY-MM-DD date. Read as UTC so the day never shifts. */
export function formatWorkDate(date: string) {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "08:12" in the app timezone. */
export function formatTime(iso: string | Date) {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: APP_TIMEZONE,
  }).format(new Date(iso));
}

/** "08:12:05" in the app timezone, for the live clock. */
export function formatClock(date: Date) {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: APP_TIMEZONE,
  }).format(date);
}

/** "Tuesday, 15 December 2026" in the app timezone. */
export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: APP_TIMEZONE,
  }).format(date);
}

/** Short name of the app timezone, e.g. "GMT+7". */
export function timezoneLabel() {
  const part = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TIMEZONE, timeZoneName: 'short' })
    .formatToParts(new Date())
    .find((p) => p.type === 'timeZoneName');
  return part?.value ?? APP_TIMEZONE;
}
