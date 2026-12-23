import { log } from './lib/logger.js';
import { loadState, startJob, updateStage, markComplete } from './lib/checkpoint.js';
import { audit } from './agents/auditor.js';
import { fix } from './agents/fixer.js';
import { gatekeep } from './agents/gatekeeper.js';
import { updateReport } from './lib/reporter.js';
import fs from 'node:fs';

const CHECK_INTERVAL = parseInt(process.env.CHECK_INTERVAL_MS || '600000', 10);
let stats = { totalJobs: 0, fixed: 0, rolledBack: 0, crashes: 0, runtime: 0, needsReview: [] };

async function runJob() {
  const state = loadState();
  let job = state.activeJob;

  if (!job) {
    const issue = await audit();
    if (!issue) return;
    const jobId = Date.now().toString();
    startJob(jobId, issue);
    job = loadState().activeJob;
  }

  log('MAIN', 'RESUME', `Resuming job ${job.id} from stage ${job.stage}`);

  // Stage: FIX
  if (job.stage === 'START' || job.stage === 'AUDIT') {
    updateStage('FIX');
    const fixResult = await fix(job.issue);
    if (!fixResult.success) {
      updateReport({ ...stats, crashes: stats.crashes + 1, needsReview: [...stats.needsReview, { id: job.issue.id, reason: 'Fix failed' }] });
      return;
    }
    job.data = { ...job.data, backupPath: fixResult.backupPath };
  }

  // Stage: GATEKEEPER
  if (job.stage === 'FIX') {
    updateStage('GATEKEEPER', job.data);
    const gateResult = await gatekeep(job.issue, job.data.backupPath);
    
    if (gateResult.outcome === 'PASSED') {
      stats.fixed++;
    } else {
      stats.rolledBack++;
      stats.needsReview.push({ id: job.issue.id, reason: gateResult.reason });
    }
    markComplete(gateResult.outcome);
    stats.totalJobs++;
    updateReport(stats);
    fs.writeFileSync('./runs/run-summary.json', JSON.stringify(stats, null, 2));
  }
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
if (state.activeJob) {
  stats.crashes++;
  log('MAIN', 'RESUME', `Detected incomplete job ${state.activeJob.id}. Resuming...`);
}

loop().catch(err => {
  log('MAIN', 'CRITICAL', err.message);
  process.exit(1);
});
