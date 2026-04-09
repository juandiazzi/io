import { Registry, Counter, Histogram, collectDefaultMetrics } from 'prom-client';

export const metricsRegistry = new Registry();

collectDefaultMetrics({ register: metricsRegistry });

export const processingTotal = new Counter({
  name: 'card_processing_total',
  help: 'Total card processing attempts',
  labelNames: ['result'],
  registers: [metricsRegistry],
});

export const dlqTotal = new Counter({
  name: 'card_dlq_total',
  help: 'Total events sent to DLQ',
  registers: [metricsRegistry],
});

export const processingDuration = new Histogram({
  name: 'card_processing_duration_seconds',
  help: 'Card processing duration in seconds',
  labelNames: ['result'],
  buckets: [0.1, 0.2, 0.3, 0.5, 1, 2, 5],
  registers: [metricsRegistry],
});

export const retryAttemptsTotal = new Counter({
  name: 'card_retry_attempts_total',
  help: 'Total retry attempts across all requests',
  registers: [metricsRegistry],
});
