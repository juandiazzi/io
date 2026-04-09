import { Registry, Counter, collectDefaultMetrics } from 'prom-client';

export const metricsRegistry = new Registry();

collectDefaultMetrics({ register: metricsRegistry });

export const cardRequestsTotal = new Counter({
  name: 'card_requests_total',
  help: 'Total card issue requests received',
  labelNames: ['status'],
  registers: [metricsRegistry],
});
