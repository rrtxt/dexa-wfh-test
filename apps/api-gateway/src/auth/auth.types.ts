import type { AuthUser } from "@app/contracts";

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser,
    refreshTokens: false
  }
}
