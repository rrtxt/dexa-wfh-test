import { AUTH_PATTERNS, AUTH_SERVICE, authUserSchema, changePasswordSchema, loginResponseSchema, loginScheme, refreshTokenSchema, tokenPairSchema } from '@app/contracts'
import type { AuthUser, ChangePassword, LoginInput, RefreshTokenInput } from "@app/contracts";
import { CurrentUser, Public, TokenService } from "@nestjs/authentication";
import { Body, Controller, Get, HttpCode, Inject, Patch, Post, UnauthorizedException } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from '../common/send-rpc.js';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '../common/api-errors.decorator.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AUTH_SERVICE) private readonly auth: ClientProxy, private readonly tokens: TokenService) { }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiOkResponse({ standardSchema: loginResponseSchema })
  @ApiErrors(400, 401)
  async login(@Body({ schema: loginScheme }) body: LoginInput) {
    const user = await sendRpc<AuthUser | null>(this.auth, AUTH_PATTERNS.VERIFY_CREDENTIALS, body)
    if (!user) throw new UnauthorizedException('Invalid email or password')
    const token = await this.tokens.issue(String(user.id), { method: 'password' })
    return { ...token, user }
  }

  @Public()   // the access token has usually expired by the time the client refreshes
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Exchange a refresh token for a new token pair',
    description: 'Each refresh token works once. Presenting a spent one revokes the whole sign-in: both holders must log in again.',
  })
  @ApiOkResponse({ standardSchema: tokenPairSchema })
  @ApiErrors(400, 401)
  refresh(@Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenInput) {
    return this.tokens.refresh(refreshToken)
  }

  @Public()   // logging out must work with an expired access token too
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Log out this device', description: 'Revokes the refresh token. Unknown tokens get the same 204.' })
  @ApiNoContentResponse({ description: 'Logged out' })
  @ApiErrors(400)
  async logout(@Body({ schema: refreshTokenSchema }) { refreshToken }: RefreshTokenInput) {
    await this.tokens.revoke(refreshToken)
  }

  @Get('me')
  @Can.Anyone()   // any signed-in user
  @ApiBearerAuth()
  @ApiOperation({ summary: 'The signed-in user' })
  @ApiOkResponse({ standardSchema: authUserSchema })
  @ApiErrors(401)
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Patch('password')
  @HttpCode(204)
  @Can.Anyone()   // every signed-in user changes their own password
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change your own password' })
  @ApiNoContentResponse({ description: 'Password changed; mustChangePassword is now false' })
  @ApiErrors(400, 401)
  async changePassword(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: ChangePassword) {
    await sendRpc(this.auth, AUTH_PATTERNS.CHANGE_PASSWORD, { userId: user.id, ...body })
  }
}
