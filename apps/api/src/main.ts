import { NestFactory } from '@nestjs/core';
import { Logger, VersioningType } from '@nestjs/common';
import { AppModule } from './app.module';
import { ConfigService } from './core/config/config.service';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    snapshot: true,
    rawBody: true,
  });

  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  app.use(helmet());
  app.use(cookieParser());

  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Request-Id'],
  });

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
    prefix: 'v',
  });

  app.setGlobalPrefix(config.get<string>('API_PREFIX'), {
    exclude: ['health', 'webhooks/(.*)'],
  });

  if (config.isDev) {
    const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
    const docConfig = new DocumentBuilder()
      .setTitle('Reservation App API')
      .setDescription('API de la plateforme de location touristique')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('accessToken')
      .build();
    const document = SwaggerModule.createDocument(app, docConfig);
    SwaggerModule.setup('api/docs', app, document);
    logger.log('Swagger: http://localhost:' + config.get('PORT') + '/api/docs');
  }

  app.getHttpAdapter().get('/health', (_req: any, res: any) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const port = config.get<number>('PORT');
  await app.listen(port);

  logger.log('API démarrée sur http://localhost:' + port + '/api/v1');
  logger.log('Health: http://localhost:' + port + '/health');
}

bootstrap().catch((err) => {
  console.error('Échec au démarrage:', err);
  process.exit(1);
});
