// Mirrors the response shapes in libs/contracts. Kept by hand so the web apps build without the backend.

export type Role = 'EMPLOYEE' | 'ADMIN';

export interface AuthUser {
  id: number;
  employeeId: number | null;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface TokenPair {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

export interface LoginResponse extends TokenPair {
  user: AuthUser;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Employee {
  id: number;
  nip: string;
  fullname: string;
  email: string;
  phone: string | null;
  position: string;
  department: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeSummary {
  id: number;
  nip: string;
  fullname: string;
  department: string;
}

export interface Attendance {
  id: number;
  employeeId: number;
  /** Working day in the server's timezone, YYYY-MM-DD. */
  workDate: string;
  /** Server time of the check-in, ISO 8601 UTC. */
  attendAt: string;
  photoKey: string;
  createdAt: string;
  /** Signed link, valid for 15 minutes. */
  photoUrl: string;
}

export interface AttendanceWithEmployee extends Attendance {
  employee: EmployeeSummary | null;
}
