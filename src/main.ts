import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as dotenv from 'dotenv';
import { AppModule } from './app.module';
import { AppLoggerService } from './common/logger/app-logger.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

dotenv.config();

async function bootstrap() {
  const logger = new AppLoggerService();

  const app = await NestFactory.create(AppModule, { logger });

  app.useGlobalFilters(new AllExceptionsFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Knowledge Hub API')
    .setDescription('REST API for the Knowledge Hub platform')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('doc', app, document);

  const port = process.env.PORT ?? 4000;
  const server = await app.listen(port);

  async function gracefulShutdown(exitCode: number): Promise<void> {
    logger.error('Initiating graceful shutdown...', 'Process');
    server.close(() => {
      logger.error('HTTP server closed.', 'Process');
    });
    await app.close();
    process.exit(exitCode);
  }

  process.on('uncaughtException', (error: Error) => {
    logger.error(`uncaughtException: ${error.message}`, error.stack, 'Process');
    void gracefulShutdown(1);
  });

  process.on('unhandledRejection', (reason: unknown) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    const stack = reason instanceof Error ? reason.stack : undefined;
    logger.error(`unhandledRejection: ${message}`, stack, 'Process');
    void gracefulShutdown(1);
  });
}
bootstrap();
