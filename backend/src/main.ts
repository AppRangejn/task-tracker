import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { API_PREFIX, SWAGGER_PATH } from './common/constants';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();

  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>('app.port');
  await app.listen(port);

  logger.log(`Server is running on http://localhost:${port}/${API_PREFIX}`);
  if (configService.getOrThrow<boolean>('app.swaggerEnabled')) {
    logger.log(
      `Swagger docs available at http://localhost:${port}/${SWAGGER_PATH}`,
    );
  }
}

void bootstrap();
