import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Application } from 'express';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { ServerOptions } from 'socket.io';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { API_PREFIX, REFRESH_COOKIE, SWAGGER_PATH } from './common/constants';
import { SWAGGER_DESCRIPTION } from './swagger-description';
import { RejectNullBytesPipe } from './common/pipes/reject-null-bytes.pipe';

class ConfiguredIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly corsOrigin: string[],
  ) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions): unknown {
    return super.createIOServer(port, {
      ...options,
      cors: { origin: this.corsOrigin, credentials: true },
    });
  }
}

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const corsOrigin = configService.getOrThrow<string[]>('app.corsOrigin');

  const express = app.getHttpAdapter().getInstance() as Application;
  express.set('trust proxy', configService.get('app.trustProxy') ?? false);
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: corsOrigin, credentials: true });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new RejectNullBytesPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useWebSocketAdapter(new ConfiguredIoAdapter(app, corsOrigin));

  if (configService.getOrThrow<boolean>('app.swaggerEnabled')) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Task Tracker API')
      .setDescription(SWAGGER_DESCRIPTION)
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth(REFRESH_COOKIE)
      .addTag('Auth', 'Реєстрація, вхід, оновлення токенів, вихід')
      .addTag('Workspaces', 'Робочі простори')
      .addTag('Workspace members', 'Ролі та видалення учасників')
      .addTag('Invitations', 'Запрошення за email (черга листів у Redis)')
      .addTag('Projects', 'Проєкти в межах workspace')
      .addTag('Tasks', 'Задачі: фільтри, пагінація, історія змін')
      .addTag('Comments', 'Коментарі до задач')
      .addTag('Health', 'Стан PostgreSQL і Redis')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(SWAGGER_PATH, app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }
}
