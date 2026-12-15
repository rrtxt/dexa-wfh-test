import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Attendance } from '@wfh/shared';
import { CheckInPage } from './CheckInPage';
import { employeeUser, mockApi, renderPage } from '../../../test/render';

// jsdom cannot decode images; the real resizing is a canvas round-trip.
vi.mock('../photo', () => ({
  compressFile: async (f: Blob) => f,
  captureFrame: async () => new Blob(['frame'], { type: 'image/jpeg' }),
}));

const record: Attendance = {
  id: 1, employeeId: 7, workDate: '2026-12-15', attendAt: '2026-12-15T01:05:00.000Z',
  photoKey: 'k', createdAt: '2026-12-15T01:05:00.000Z', photoUrl: 'http://localhost:3000/files?sig=1',
};
const page = (items: Attendance[]) => ({ items, total: items.length, page: 1, limit: 1 });

function setup(routes: Parameters<typeof mockApi>[0]) {
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:preview', revokeObjectURL: () => {} }));
  const api = mockApi({
    'GET /auth/me': { body: employeeUser },
    'GET /employees/me': { body: { fullname: 'Budi Santoso' } },
    ...routes,
  });
  renderPage(<CheckInPage />, { path: '/', user: employeeUser });
  return api;
}

async function uploadPhoto() {
  const input = await screen.findByTestId('photo-file');
  await userEvent.upload(input as HTMLInputElement, new File(['img'], 'me.jpg', { type: 'image/jpeg' }));
}

describe('CheckInPage', () => {
  it('shows the check-in time when the employee has already checked in today', async () => {
    setup({ 'GET /attendances/me': { body: page([record]) } });

    expect(await screen.findByRole('heading', { name: 'Checked in' })).toBeInTheDocument();
    // 01:05 UTC is 08:05 in Asia/Jakarta.
    expect(screen.getByText('08:05')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit check-in' })).not.toBeInTheDocument();
  });

  it('falls back to uploading a photo without a camera, then submits it', async () => {
    let checkedIn = false;
    const { calls } = setup({
      'GET /attendances/me': () => ({ body: page(checkedIn ? [record] : []) }),
      'POST /attendances': () => { checkedIn = true; return { status: 201, body: record }; },
    });

    expect(await screen.findByText('No camera available. Upload a photo instead.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit check-in' })).toBeDisabled();

    await uploadPhoto();
    await userEvent.click(screen.getByRole('button', { name: 'Submit check-in' }));

    expect(await screen.findByRole('heading', { name: 'Checked in' })).toBeInTheDocument();
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toBeInstanceOf(FormData);
    expect((post?.body as FormData).get('photo')).toBeInstanceOf(Blob);
  });

  it('explains a 409 as already checked in', async () => {
    setup({
      'GET /attendances/me': { body: page([]) },
      'POST /attendances': { status: 409, body: { statusCode: 409, message: 'Already checked in today' } },
    });

    await uploadPhoto();
    await userEvent.click(await screen.findByRole('button', { name: 'Submit check-in' }));

    expect(await screen.findByText('You have already checked in today.')).toBeInTheDocument();
  });
});
