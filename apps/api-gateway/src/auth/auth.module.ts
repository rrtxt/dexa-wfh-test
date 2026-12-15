import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { JwtAuth } from "./jwt-auth.provider.js";
import { RolePolicy } from "./role.policy.js";
import { RpcRefreshTokenStore } from "./rpc-refresh-token.store.js";

@Module({ controllers: [AuthController], providers: [JwtAuth, RolePolicy, RpcRefreshTokenStore] })
export class AuthModule {}
