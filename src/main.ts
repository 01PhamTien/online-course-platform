import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Serve static frontend files from /public for quick manual testing
  const publicDir = join(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  // If a built SPA exists at public/frontend, serve it and provide SPA fallback
  const frontendDir = join(publicDir, 'frontend');
  app.use('/frontend', express.static(frontendDir));
  // Register SPA fallback on the underlying Express instance to avoid Nest's overload resolution
  const server: any = app.getHttpAdapter().getInstance();
  // Use a regex route to avoid path-to-regexp parameter parsing errors for wildcard routes
  server.get(/^\/frontend\/.*$/, (req: any, res: any) => {
    res.sendFile(join(frontendDir, 'index.html'));
  });

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));
  
  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Online Course Platform API')
    .setDescription('API for Online Course Platform built with NestJS')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  
  // CORS
  app.enableCors();
  
  const port = process.env.PORT || 3001;
  await app.listen(port);
  
  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
}

bootstrap();