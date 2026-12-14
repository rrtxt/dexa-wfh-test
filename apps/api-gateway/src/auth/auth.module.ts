import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { JwtAuth } from "./jwt-auth.provider.js";
import { RolePolicy } from "./role.policy.js";

@Module({ controllers: [AuthController], providers: [JwtAuth, RolePolicy] })
export class AuthModule {}
