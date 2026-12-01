import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiErrors } from '../../common/decorators/api-errors.decorator';
import { HealthResponseDto } from './dto/health-response.dto';
import { HealthService } from './health.service';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Стан сервісу та залежностей (PostgreSQL, Redis)' })
  @ApiOkResponse({ type: HealthResponseDto })
  @ApiErrors(HttpStatus.SERVICE_UNAVAILABLE)
  check() {
    return this.healthService.check();
  }
}
