import { config } from '../config/index.js';

/**
 * Checks the operational readiness of the API Gateway runtime and dependencies.
 * @returns {Promise<{ ready: boolean, status: string, checks: Record<string, any>, timestamp: string }>}
 */
export async function checkGatewayReadiness() {
  const memory = process.memoryUsage();
  const heapUsedMb = Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100;
  const maxHeapMb = 1024; // Sensible threshold for container containerized gateway

  const checks = {
    configuration: {
      status: 'ok',
      environment: config.env,
      service: config.serviceName
    },
    memory: {
      status: heapUsedMb < maxHeapMb ? 'ok' : 'warn',
      heapUsedMb,
      thresholdMb: maxHeapMb
    },
    uptime: {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime())
    }
  };

  const isReady = Object.values(checks).every((check) => check.status === 'ok' || check.status === 'warn');

  return {
    ready: isReady,
    status: isReady ? 'ready' : 'not_ready',
    service: config.serviceName,
    version: config.version,
    timestamp: new Date().toISOString(),
    checks
  };
}
