import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');

/**
 * Gatekeeper Agent: Runs tests and validates fix.
 */
export async function gatekeep(issue, backupPath) {
  log('GATEKEEPER', 'START', `Validating fix for #${issue.id}`);

  try {
    // Run tests in sandbox-app
    execSync('npm test', { cwd: path.resolve(process.cwd(), 'sandbox-app') });
    
    // If pass
    const issues = JSON.parse(fs.readFileSync(ISSUES_PATH, 'utf8'));
    const index = issues.findIndex(i => i.id === issue.id);
    issues[index].status = 'fixed';
    fs.writeFileSync(ISSUES_PATH, JSON.stringify(issues, null, 2));

    log('GATEKEEPER', 'PASSED', `Fix #${issue.id} verified.`);
    return { outcome: 'PASSED' };
  } catch (error) {
    // If fail
    fs.copyFileSync(backupPath, path.resolve(process.cwd(), issue.file));
    log('GATEKEEPER', 'ROLLED_BACK', `Tests failed for #${issue.id}. Restored from backup.`);
    return { outcome: 'ROLLED_BACK', reason: error.message };
  }
}
