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
    origin: 'http://localhost:4200',
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Skip-Loader', // Header personalizado para controlar loaders en el frontend
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Prefijo global para versionado de API
  app.setGlobalPrefix('api/v1');

  // Validación global con transformación automática y valores por defecto
  app.useGlobalPipes(new ValidationPipe({ 
    // Rechazar propiedades no permitidas
    whitelist: true, 
    forbidNonWhitelisted: true,
    // Transformar automáticamente tipos primitivos
    transform: true,
    // Aplicar valores por defecto de los DTOs
    transformOptions: {
      enableImplicitConversion: true,
    },
    // Mensajes de error detallados
    disableErrorMessages: false,
    // Fallar rápidamente en el primer error
    stopAtFirstError: false,
  }));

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
