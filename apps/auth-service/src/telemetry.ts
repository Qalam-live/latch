// telemetry.ts
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

const otlpEndpoint =
  process.env.OTLP_ENDPOINT || 'http://localhost:4318/v1/traces';

export const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: otlpEndpoint }),
  instrumentations: [getNodeAutoInstrumentations()],
});

export const getOtlpEndpoint = () => otlpEndpoint;
