export const AUTH_SERVICE = 'AUTH_SERVICE';
export const EMPLOYEE_SERVICE = 'EMPLOYEE_SERVICE';
export const ATTENDANCE_SERVICE = 'ATTENDANCE_SERVICE';

export const AUTH_PATTERNS = { PING: "auth.ping", CREATE_CREDENTIALS: "auth.create_credentials", FIND_USER: "auth.find_user", VERIFY_CREDENTIALS: "auth.verify_credentials", UPDATE_BY_EMPLOYEE: "auth.update_by_employee", CHANGE_PASSWORD: "auth.change_password" } as const;
export const EMPLOYEE_PATTERNS = { PING: "employee.ping", CREATE: "employee.create", UPDATE: "employee.update", FIND_ALL: "employee.find_all", FIND_ONE: "employee.find_one", FIND_BY_IDS: "employee.find_by_ids", DELETE: "employee.delete", REMOVE: "employee.remove" } as const;
export const ATTENDANCE_PATTERNS = { PING: "attendance.ping", CREATE: "attendance.create", FIND_ALL: "attendance.find_all" } as const;
