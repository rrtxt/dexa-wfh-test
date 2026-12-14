import { AuthUser } from '@app/contracts';
import {Policy } from '@nestjs/authorization'

@Policy()
export class RolePolicy{
  AdminOnly(user: AuthUser | null) {return user?.role === 'ADMIN'}
  EmployeeOnly(user: AuthUser | null) {return user?.role === 'EMPLOYEE'}
}
