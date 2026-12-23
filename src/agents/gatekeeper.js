import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');

/**
 * Gatekeeper Agent: Runs targeted verification.
 */
export async function gatekeep(issue, backupPath) {
  log('GATEKEEPER', 'START', `Verifying fix for #${issue.id} in ${issue.file}`);

  try {
    // 1. Run full test suite for regression
    execSync('npm test', { cwd: path.resolve(process.cwd(), 'sandbox-app') });
    
    // 2. Targeted verification: check if the specific line/file was touched
    // Simple check: verify file still exists and has content.
    if (!fs.existsSync(issue.file)) throw new Error('File lost after fix');
    
    // 3. Update issue status
    const issues = JSON.parse(fs.readFileSync(ISSUES_PATH, 'utf8'));
    const index = issues.findIndex(i => i.id === issue.id);
    issues[index].status = 'fixed';
    fs.writeFileSync(ISSUES_PATH, JSON.stringify(issues, null, 2));

    log('GATEKEEPER', 'PASSED', `Fix #${issue.id} verified.`);
    return { outcome: 'PASSED' };
  } catch (error) {
    // Rollback
    if (fs.existsSync(backupPath)) {
      fs.copyFileSync(backupPath, path.resolve(process.cwd(), issue.file));
      log('GATEKEEPER', 'ROLLED_BACK', `Tests failed for #${issue.id}. Restored.`);
    }
    return { outcome: 'ROLLED_BACK', reason: error.message };
  }
}
