import { log } from './lib/logger.js';
import { runNightGuardWorkflow } from './workflows/nightguard.workflow.js';
import fs from 'node:fs';

const CHECK_INTERVAL = parseInt(process.env.CHECK_INTERVAL_MS || '600000', 10);

async function loop() {
  log('MAIN', 'LOOP', 'Starting shift loop with Omega workflow');
  while (true) {
    try {
      await runNightGuardWorkflow();
    } catch (err) {
      log('MAIN', 'ERROR', `Workflow failed: ${err.message}`);
    }
    await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
  }
}

loop().catch(err => {
  log('MAIN', 'CRITICAL', err.message);
  process.exit(1);
});
