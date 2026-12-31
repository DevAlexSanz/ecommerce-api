import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('PORT');

  const logger = new Logger('Server');

  await app.listen(port, () => {
    logger.log(`Server listening and running on port: ${port}`);
  });
}
await bootstrap();
