import fs from 'node:fs';
import path from 'node:path';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');

/**
 * Auditor Agent: Selects an open issue.
 */
export async function audit() {
  log('AUDITOR', 'START', 'Scanning for issues...');
  
  if (!fs.existsSync(ISSUES_PATH)) {
    log('AUDITOR', 'ERROR', 'issues.json not found');
    return null;
  }

  const issues = JSON.parse(fs.readFileSync(ISSUES_PATH, 'utf8'));
  const openIssue = issues.find(i => i.status === 'open');

  if (!openIssue) {
    log('AUDITOR', 'COMPLETE', 'No open issues found');
    return null;
  }

  log('AUDITOR', 'SELECT', `Selected issue #${openIssue.id}: ${openIssue.description}`);
  return openIssue;
}
