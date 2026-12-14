import { AUTH_PATTERNS, AUTH_SERVICE, AuthUser } from "@app/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { AuthenticationRegistry, JwtBearerProvider, JwtClaims } from '@nestjs/authentication'
import { registry } from "zod";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";

@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(@Inject(AUTH_SERVICE) private readonly auth: ClientProxy, registry: AuthenticationRegistry) {
    super()
    registry.registerProvider(this, {order: 1})
  }

  protected validate({ sub }: JwtClaims) {
    return sub ? sendRpc< AuthUser | null>(this.auth, AUTH_PATTERNS.FIND_USER, { id: Number(sub) }) : null;
  }

}
