import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@wfh/shared';
import type { AttendanceWithEmployee, Employee, Page } from '@wfh/shared';

export interface EmployeeInput {
  nip: string;
  fullname: string;
  email: string;
  phone?: string;
  position: string;
  department: string;
}

export interface CreatedEmployee {
  employee: Employee;
  credentials: { email: string; password: string };
}

export function useEmployees({ search, page, limit = 10 }: { search?: string; page: number; limit?: number }) {
  return useQuery({
    queryKey: ['employees', 'list', { search, page, limit }],
    queryFn: () => api<Page<Employee>>('/employees', { query: { search, page, limit } }),
    placeholderData: keepPreviousData,
  });
}

export function useEmployee(id: number | undefined) {
  return useQuery({
    queryKey: ['employees', 'one', id],
    queryFn: () => api<Employee>(`/employees/${id}`),
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: EmployeeInput & { password?: string }) => api<CreatedEmployee>('/employees', { method: 'POST', body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useUpdateEmployee(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<EmployeeInput> & { isActive?: boolean }) =>
      api<Employee>(`/employees/${id}`, { method: 'PATCH', body: changes }),
    onSuccess: (employee) => {
      client.setQueryData(['employees', 'one', id], employee);
      // Names and departments also show on the attendance list.
      client.invalidateQueries({ queryKey: ['employees', 'list'] });
      client.invalidateQueries({ queryKey: ['attendances'] });
    },
  });
}

export function useDeactivateEmployee(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ message: string }>(`/employees/${id}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export interface AttendanceFilter {
  from?: string;
  to?: string;
  employeeId?: number;
  page: number;
}

export function useAttendances({ from, to, employeeId, page }: AttendanceFilter) {
  return useQuery({
    queryKey: ['attendances', { from, to, employeeId, page }],
    queryFn: () =>
      api<Page<AttendanceWithEmployee>>('/attendances', { query: { from, to, employeeId, page, limit: 20 } }),
    placeholderData: keepPreviousData,
  });
}

export function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}
