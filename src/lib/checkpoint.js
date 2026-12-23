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
  return { jobs: {} };
}

export function saveState(state) {
  ensureStateDirectory();
  const data = JSON.stringify(state, null, 2);
  fs.writeFileSync(TEMP_FILE, data, 'utf8');
  fs.renameSync(TEMP_FILE, CHECKPOINT_FILE);
}

export function updateStep(jobId, step, data = {}) {
  const state = loadState();
  if (!state.jobs[jobId]) {
    state.jobs[jobId] = { steps: [] };
  }
  state.jobs[jobId].steps.push({ step, timestamp: new Date().toISOString(), data });
  saveState(state);
}

export function markComplete(jobId, result) {
  const state = loadState();
  if (state.jobs[jobId]) {
    state.jobs[jobId].completed = true;
    state.jobs[jobId].result = result;
    state.jobs[jobId].finishedAt = new Date().toISOString();
    saveState(state);
  }
}

export default {
  loadState,
  saveState,
  updateStep,
  markComplete
};
