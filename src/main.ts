import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const logger = new Logger('Server');

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('PORT');

  const origins = config
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((origin) => origin.trim());

  app.enableCors({
    origin: origins,
  });

  await app.listen(port, () => {
    logger.log(`Server listening and running on port: ${port}`);
  });
}
await bootstrap();
