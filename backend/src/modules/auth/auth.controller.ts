import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import {
  API_PREFIX,
  CSRF_HEADER,
  REFRESH_COOKIE,
  THROTTLE,
} from '../../common/constants';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { CsrfGuard } from '../../common/guards/csrf.guard';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AuthService, type AuthSession } from './auth.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

const CsrfHeader = () =>
  ApiHeader({
    name: CSRF_HEADER,
    required: true,
    description: 'Будь-яке непорожнє значення (захист від CSRF)',
    schema: { default: '1' },
  });

@ApiTags('Auth')
@ApiErrors(HttpStatus.TOO_MANY_REQUESTS)
@Controller('auth')
export class AuthController {
  private readonly cookieOptions: CookieOptions;

  constructor(
    private readonly authService: AuthService,
    configService: ConfigService,
  ) {
    this.cookieOptions = {
      httpOnly: true,
      sameSite: 'strict',
      secure: configService.getOrThrow<boolean>('app.cookieSecure'),
      path: `/${API_PREFIX}/auth`,
    };
  }

  @Post('register')
  @Throttle({ default: THROTTLE.credentials })
  @ApiOperation({
    summary: 'Реєстрація нового користувача',
    description: 'Ставить refresh-токен у httpOnly-cookie.',
  })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(res, await this.authService.register(dto));
  }

  @Post('login')
  @Throttle({ default: THROTTLE.credentials })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Вхід у систему',
    description:
      'Повертає access-токен; refresh-токен ставиться в httpOnly-cookie.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(res, await this.authService.login(dto));
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CsrfGuard)
  @Throttle({ default: THROTTLE.refresh })
  @CsrfHeader()
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({
    summary: 'Оновлення токенів за refresh-cookie (ротація)',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      return this.respond(
        res,
        await this.authService.refresh(this.readCookie(req)),
      );
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CsrfGuard)
  @CsrfHeader()
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({
    summary: 'Вихід: відкликає сесію та видаляє refresh-cookie',
  })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiErrors(HttpStatus.FORBIDDEN)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.logout(this.readCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions);
    return result;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Отримати профіль поточного авторизованого користувача',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiErrors(HttpStatus.UNAUTHORIZED)
  getMe(@CurrentUser() user: UserResponseDto) {
    return user;
  }

  private respond(res: Response, session: AuthSession): AuthResponseDto {
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions,
      expires: session.refreshExpiresAt,
    });
    return session.body;
  }

  private readCookie(req: Request): string | undefined {
    const value: unknown = (req.cookies as Record<string, unknown>)?.[
      REFRESH_COOKIE
    ];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }
}
