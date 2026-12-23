import { log } from './lib/logger.js';
import { runNightGuardWorkflow } from './workflows/nightguard.workflow.js';

const CHECK_INTERVAL = Number.parseInt(process.env.CHECK_INTERVAL_MS || '600000', 10);
let isRunning = true;

function handleShutdown(signal) {
  log('MAIN', 'SHUTDOWN', `Received ${signal}. Stopping shift loop cleanly...`);
  isRunning = false;
  process.exit(0);
}

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

async function loop() {
  log('MAIN', 'LOOP', 'Starting shift loop with Omega workflow');
  while (isRunning) {
    try {
      await runNightGuardWorkflow();
    } catch (err) {
      log('MAIN', 'ERROR', `Workflow failed: ${err.message}`);
    }
    if (!isRunning) break;
    await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
  }
}

loop().catch(err => {
  log('MAIN', 'CRITICAL', err.message);
  process.exit(1);
});
