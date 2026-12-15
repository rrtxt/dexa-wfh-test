import { AUTH_PATTERNS, AUTH_SERVICE, changePasswordSchema, loginScheme} from '@app/contracts'
import type {  AuthUser, ChangePassword, LoginInput  } from "@app/contracts";
import { CurrentUser, Public, TokenService } from "@nestjs/authentication";
import { Body, Controller, Get, HttpCode, Inject, Patch, Post, UnauthorizedException } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from '../common/send-rpc.js';
import { Can } from '@nestjs/authorization';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AUTH_SERVICE) private readonly auth: ClientProxy, private readonly tokens: TokenService) { }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginScheme }) body: LoginInput) {
    const user = await sendRpc<AuthUser|null>(this.auth, AUTH_PATTERNS.VERIFY_CREDENTIALS, body)
    if (!user) throw new UnauthorizedException('Invalid email or password')
    const token = await this.tokens.issue(String(user.id), {method: 'password'})
    return {...token, user}
  }

  @Get('me')
  @Can.Anyone()   // any signed-in user
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Patch('password')
  @HttpCode(204)
  @Can.Anyone()   // every signed-in user changes their own password
  async changePassword(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: ChangePassword) {
    await sendRpc(this.auth, AUTH_PATTERNS.CHANGE_PASSWORD, { userId: user.id, ...body })
  }
}
