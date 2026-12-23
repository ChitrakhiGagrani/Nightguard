import fs from 'node:fs';
import path from 'node:path';

const RUNS_DIR = path.resolve(process.cwd(), 'runs');
const LOG_FILE = path.join(RUNS_DIR, 'night-shift.log');

/**
 * Ensures that the runs directory exists.
 */
function ensureRunsDirectory() {
  if (!fs.existsSync(RUNS_DIR)) {
    fs.mkdirSync(RUNS_DIR, { recursive: true });
  }
}

/**
 * Writes clean timestamped log entries to both console and runs/night-shift.log.
 * @param {string} agent - Name of the agent
 * @param {string|number} step - Current step name or identifier
 * @param {string} message - Detail log message
 * @returns {string} Formatted log entry
 */
export function log(agent = 'SYSTEM', step = 'INIT', message = '') {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] [${agent}] [${step}] ${message}`;

  console.log(logLine);

  try {
    ensureRunsDirectory();
    fs.appendFileSync(LOG_FILE, `${logLine}\n`, 'utf8');
  } catch (error) {
    console.error(`Failed to append log to ${LOG_FILE}:`, error);
  }

  return logLine;
}

export default {
  log
};
