import fs from 'node:fs';
import path from 'node:path';

const STATE_DIR = path.resolve(process.cwd(), 'state');
const CHECKPOINT_FILE = path.join(STATE_DIR, 'checkpoint.json');
const TEMP_FILE = path.join(STATE_DIR, 'checkpoint.json.tmp');

function ensureStateDirectory() {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
}

export function loadState() {
  try {
    if (fs.existsSync(CHECKPOINT_FILE)) {
      const data = fs.readFileSync(CHECKPOINT_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load state:', error);
  }
  return { activeJob: null, jobs: {} };
}

export function saveState(state) {
  ensureStateDirectory();
  const data = JSON.stringify(state, null, 2);
  fs.writeFileSync(TEMP_FILE, data, 'utf8');
  fs.renameSync(TEMP_FILE, CHECKPOINT_FILE);
}

/**
 * Initializes a new job in the state.
 */
export function startJob(jobId, issue) {
  const state = loadState();
  state.activeJob = {
    id: jobId,
    issue,
    stage: 'START',
    data: {}
  };
  state.jobs[jobId] = { issue, stages: [] };
  saveState(state);
}

/**
 * Updates the current stage of the active job.
 */
export function updateStage(stage, data = {}) {
  const state = loadState();
  if (!state.activeJob) return;
  
  state.activeJob.stage = stage;
  state.activeJob.data = { ...state.activeJob.data, ...data };
  
  state.jobs[state.activeJob.id].stages.push({ stage, timestamp: new Date().toISOString() });
  saveState(state);
}

/**
 * Marks the active job as complete and clears active state.
 */
export function markComplete(result) {
  const state = loadState();
  if (state.activeJob) {
    state.jobs[state.activeJob.id].completed = true;
    state.jobs[state.activeJob.id].result = result;
    state.jobs[state.activeJob.id].finishedAt = new Date().toISOString();
    state.activeJob = null;
    saveState(state);
  }
}

export default {
  loadState,
  saveState,
  startJob,
  updateStage,
  markComplete
};
