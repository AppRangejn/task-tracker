import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>('app.port');
  const corsOrigin = configService.getOrThrow<string>('app.corsOrigin');
  const nodeEnv = configService.getOrThrow<string>('app.nodeEnv');

  // 1. Захист HTTP-заголовків (вимога безпеки ТЗ)
  app.use(helmet());

  // 2. Налаштування CORS тільки для дозволеного фронтенду
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  // 3. Єдиний префікс для всіх маршрутів (/api/...)
  app.setGlobalPrefix('api');

  // 4. Глобальна валідація DTO (відсікає зайві поля і перетворює типи)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 5. Глобальний перехоплювач помилок (аналог app.use(errorHandler) в Express)
  app.useGlobalFilters(new AllExceptionsFilter());

  // 6. Логування HTTP-запитів і часу виконання
  app.useGlobalInterceptors(new LoggingInterceptor());

  // 7. Документація Swagger (вмикаємо для dev/staging, у чистому prod зазвичай ховають)
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Task Tracker API')
      .setDescription('API документація для Task Tracker (Trello/Jira-lite)')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  // 8. Коректне завершення роботи при зупинці контейнера (Docker SIGTERM / Ctrl+C)
  app.enableShutdownHooks();

  await app.listen(port);
  logger.log(`Server is running on http://localhost:${port}/api`);
  if (nodeEnv !== 'production') {
    logger.log(`Swagger docs available at http://localhost:${port}/api/docs`);
  }
}

bootstrap();