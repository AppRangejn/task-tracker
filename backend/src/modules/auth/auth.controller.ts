import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { THROTTLE } from '../../common/constants';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { MessageResponseDto } from '../../common/dto/message-response.dto';
import { AuthResponseDto } from './dto/auth-response.dto';

@ApiTags('Auth')
@ApiErrors(HttpStatus.TOO_MANY_REQUESTS)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: THROTTLE.credentials })
  @ApiOperation({ summary: 'Реєстрація нового користувача' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @Throttle({ default: THROTTLE.credentials })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Вхід у систему (отримання access + refresh токенів)',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Оновлення пари токенів за refreshToken' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.UNAUTHORIZED)
  @Throttle({ default: THROTTLE.refresh })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Вихід із системи (видалення refreshToken з Redis)',
  })
  @ApiOkResponse({ type: MessageResponseDto })
  @ApiErrors(HttpStatus.BAD_REQUEST)
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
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
}
