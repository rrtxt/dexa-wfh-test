import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, todayIso } from '@wfh/shared';
import type { Attendance, Employee, Page } from '@wfh/shared';

export function useProfile() {
  return useQuery({ queryKey: ['profile'], queryFn: () => api<Employee>('/employees/me'), staleTime: Infinity });
}

/** Today's check-in, or null. "Today" is the working day in the server's timezone. */
export function useTodayAttendance() {
  const today = todayIso();
  return useQuery({
    queryKey: ['attendance', 'today', today],
    queryFn: async () => {
      const page = await api<Page<Attendance>>('/attendances/me', { query: { from: today, to: today, limit: 1 } });
      return page.items[0] ?? null;
    },
  });
}

export interface HistoryFilter {
  from?: string;
  to?: string;
  page: number;
}

export function useAttendanceHistory({ from, to, page }: HistoryFilter) {
  return useQuery({
    queryKey: ['attendance', 'history', { from, to, page }],
    queryFn: () => api<Page<Attendance>>('/attendances/me', { query: { from, to, page, limit: 10 } }),
    placeholderData: keepPreviousData,
  });
}

export function useCheckIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (photo: Blob) => {
      const form = new FormData();
      form.append('photo', photo, 'checkin.jpg');
      return api<Attendance>('/attendances', { method: 'POST', body: form });
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['attendance'] }),
  });
}
