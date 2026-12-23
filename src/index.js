import { log } from './lib/logger.js';
import { loadState, updateStep, markComplete } from './lib/checkpoint.js';
import { audit } from './agents/auditor.js';
import { fix } from './agents/fixer.js';
import { gatekeep } from './agents/gatekeeper.js';
import { updateReport } from './lib/reporter.js';
import fs from 'node:fs';
import path from 'node:path';

const CHECK_INTERVAL = parseInt(process.env.CHECK_INTERVAL_MS || '600000', 10);
let stats = { totalJobs: 0, fixed: 0, rolledBack: 0, crashes: 0, runtime: 0, needsReview: [] };

async function runJob() {
  const state = loadState();
  const jobId = Date.now().toString();
  
  log('MAIN', 'START', `Processing job ${jobId}`);
  
  // Step 1: Audit
  updateStep(jobId, 'AUDIT');
  const issue = await audit();
  if (!issue) return;

  // Step 2: Fix
  updateStep(jobId, 'FIX', { issueId: issue.id });
  const fixResult = await fix(issue);
  if (!fixResult.success) {
    updateReport({ ...stats, crashes: stats.crashes + 1, needsReview: [...stats.needsReview, { id: issue.id, reason: 'Fix failed' }] });
    return;
  }

  // Step 3: Gatekeep
  updateStep(jobId, 'GATEKEEPER', { issueId: issue.id });
  const gateResult = await gatekeep(issue, fixResult.backupPath);
  
  if (gateResult.outcome === 'PASSED') {
    stats.fixed++;
  } else {
    stats.rolledBack++;
    stats.needsReview.push({ id: issue.id, reason: gateResult.reason });
  }

  markComplete(jobId, gateResult.outcome);
  stats.totalJobs++;
  updateReport(stats);
  fs.writeFileSync('./runs/run-summary.json', JSON.stringify(stats, null, 2));
}

function shutdown() {
  log('MAIN', 'SHUTDOWN', 'Shutting down gracefully...');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function loop() {
  log('MAIN', 'LOOP', 'Starting shift loop');
  while (true) {
    await runJob();
    await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
  }
}

// Startup check
const state = loadState();
if (Object.keys(state.jobs).length > 0) {
  stats.crashes++;
  log('MAIN', 'RESUME', 'Detected previous incomplete jobs.');
}

loop().catch(err => {
  log('MAIN', 'CRITICAL', err.message);
  process.exit(1);
});
