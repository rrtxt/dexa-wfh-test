import { z } from 'zod'

export const ROLES = ['EMPLOYEE', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

export const authUserSchema = z.object({
  id: z.number().int(),
  employeeId: z.number().int().nullable().meta({ description: 'null for an admin account that is not an employee' }),
  email: z.string().meta({ format: 'email' }),
  role: z.enum(ROLES),
  mustChangePassword: z.boolean().meta({ description: 'true until the user replaces the password HR gave them' }),
}).meta({ id: 'AuthUser' })
export type AuthUser = z.infer<typeof authUserSchema>

export const tokenPairSchema = z.object({
  accessToken: z.string().meta({ description: 'JWT, sent as `Authorization: Bearer <token>`' }),
  expiresIn: z.number().int().meta({ description: 'Seconds until the access token expires', example: 900 }),
  refreshToken: z.string().meta({
    description: 'Opaque and single use: POST it to /auth/refresh for a new pair. Reusing a spent one signs the session out.',
  }),
}).meta({ id: 'TokenPair' })

export const loginResponseSchema = tokenPairSchema.extend({
  user: authUserSchema,
}).meta({ id: 'LoginResponse' })

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(512),
})
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>

/** A RefreshTokenRecord from @nestjs/authentication after JSON over TCP: Dates are ISO strings. */
export interface RefreshTokenRecordDto {
  id: string;
  familyId: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  familyExpiresAt: string;
  usedAt?: string | null;
  claims?: Record<string, unknown> | null;
}

export const loginScheme = z.object({
  email: z.email(),
  password: z.string().min(1).max(200)
})
export type LoginInput = z.infer<typeof loginScheme>

export interface CreateCredentials {
  employeeId: number | null;
  email: string;
  password: string;
  role: Role;
  mustChangePassword?: boolean;
}

export interface UpdateCredentials {
  email?: string;
  isActive?: boolean;
}

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(100),
}).refine((v) => v.newPassword !== v.currentPassword, {
  message: 'New password must be different from the current password',
  path: ['newPassword'],
})
export type ChangePassword = z.infer<typeof changePasswordSchema>

export interface ChangePasswordPayload extends ChangePassword {
  userId: number;
}
