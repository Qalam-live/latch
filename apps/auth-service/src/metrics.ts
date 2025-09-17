// metrics.ts
import * as promClient from 'prom-client'

export const register = new promClient.Registry()

// Collect default system/process metrics
promClient.collectDefaultMetrics({ register })

// Custom counter for HTTP requests
export const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of incoming HTTP requests',
  labelNames: ['method', 'route', 'status'],
})

register.registerMetric(httpRequestsTotal)
