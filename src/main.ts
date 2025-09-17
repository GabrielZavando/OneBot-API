import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
// TODO: Recrear filtros e interceptores en core/
// import { AllExceptionsFilter } from './core/filters/http-exception.filter';
// import { LoggingInterceptor } from './core/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS para desarrollo: permitir el frontend en http://localhost:4200
  app.enableCors({
    origin: ['http://localhost:4200'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Prefijo global para versionado de API
  app.setGlobalPrefix('api/v1');

  // Endurecer validación: rechazar propiedades no permitidas (temporalmente deshabilitado)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false, transform: true }));

  // Filtro global de excepciones y logging
  // TODO: Recrear filtros e interceptores
  // app.useGlobalFilters(new AllExceptionsFilter());
  // app.useGlobalInterceptors(new LoggingInterceptor());

  // Swagger/OpenAPI
  const config = new DocumentBuilder()
    .setTitle('NestAuth API')
    .setDescription('API de autenticación y módulos base')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/v1/docs', app, document);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
