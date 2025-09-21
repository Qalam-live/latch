// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app.module';
// import helmet from 'helmet';
// // OpenTelemetry
// import { NodeSDK } from '@opentelemetry/sdk-node';
// import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
// import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
// // Prometheus
// import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
// const sdk = new NodeSDK({
//   traceExporter: new OTLPTraceExporter({
//     url: 'http://localhost:4318/v1/traces', // ARMS endpoint
//   }),
//   instrumentations: [getNodeAutoInstrumentations()],
// });
// sdk.start();
// async function bootstrap() {
//   const app = await NestFactory.create(AppModule, { cors: true });
//   app.use(helmet());
//   app.setGlobalPrefix('v1');
//   // Prometheus metrics endpoint
//   const { PrometheusExporter } = await import(
//     '@opentelemetry/exporter-prometheus'
//   );
//   const prometheusExporter = new PrometheusExporter({ port: 9464 }, () => {
//     console.log('Prometheus metrics server started on port 9464');
//   });
//   await app.listen(process.env.PORT || 3000);
// }
// bootstrap();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from 'helmet';
import { ValidationPipe, Logger } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import axios from 'axios';

import { sdk, getOtlpEndpoint } from './telemetry';
import { register, httpRequestsTotal } from './metrics';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: true,
    logger: WinstonModule.createLogger({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
      ],
    }),
  });

  const logger = new Logger('Bootstrap');

  app.use(helmet());
  app.setGlobalPrefix('v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  // Middleware for Prometheus request counting
  app.use((req, res, next) => {
    res.on('finish', () => {
      httpRequestsTotal
        .labels(req.method, req.path, res.statusCode.toString())
        .inc();
    });
    next();
  });

  // Liveness probe
  app.getHttpAdapter().get('/health/liveness', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Readiness probe
  app.getHttpAdapter().get('/health/readiness', async (req, res) => {
    try {
      await axios.get(getOtlpEndpoint().replace('/v1/traces', '/'));
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unready', otlp: 'unreachable' });
    }
  });

  // Prometheus metrics endpoint
  app.getHttpAdapter().get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  // Check OTLP before starting   // Skip OTLP check during development
  // try {
  //   await axios.get(getOtlpEndpoint().replace('/v1/traces', '/'));
  //   logger.log(`Connected to OTLP endpoint: ${getOtlpEndpoint()}`);
  // } catch (err) {
  //   logger.error(
  //     `Cannot connect to OTLP endpoint at ${getOtlpEndpoint()}`,
  //     err.message,
  //   );
  //   process.exit(1);
  // }

  logger.warn('Skipping OTLP endpoint check in development mode');
  // Start OpenTelemetry
  await sdk.start();

  // Graceful shutdown
  app.enableShutdownHooks();
  const shutdown = async (signal: string) => {
    logger.log(`${signal} received: starting graceful shutdown`);
    const timeout = setTimeout(() => {
      logger.error('Shutdown timed out, forcing exit');
      process.exit(1);
    }, 10000);

    try {
      await sdk.shutdown();
      await app.close();
      clearTimeout(timeout);
      logger.log('Application closed gracefully');
      process.exit(0);
    } catch (e) {
      logger.error('Error during shutdown', e.message);
      process.exit(1);
    }
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`Application running on port ${port}`);
}

bootstrap();
