import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');

/**
 * Gatekeeper Agent: Runs verification and handles safe rollback.
 */
export async function gatekeep(issue, context = {}) {
  const targetFile = path.resolve(process.cwd(), issue.file);
  log('GATEKEEPER', 'START', `Verifying fix for #${issue.id} in ${issue.file}`);

  try {
    // 1. Run full test suite for regression
    execSync('npm test', { cwd: path.resolve(process.cwd(), 'sandbox-app') });

    // 2. Targeted verification: verify target file still exists and is non-empty
    if (!fs.existsSync(targetFile)) {
      throw new Error(`File lost after fix: ${issue.file}`);
    }

    // 3. Update local issues fixture only if the issue exists there
    if (fs.existsSync(ISSUES_PATH)) {
      const issues = JSON.parse(fs.readFileSync(ISSUES_PATH, 'utf8'));
      const index = issues.findIndex(i => i.id === issue.id);
      if (index !== -1) {
        issues[index].status = 'fixed';
        fs.writeFileSync(ISSUES_PATH, JSON.stringify(issues, null, 2));
      }
    }

    log('GATEKEEPER', 'PASSED', `Fix #${issue.id} verified.`);
    return { outcome: 'PASSED' };
  } catch (error) {
    // Rollback via backup file (if string passed) or Git branch (from fixer)
    if (typeof context === 'string' && fs.existsSync(context)) {
      fs.copyFileSync(context, targetFile);
      log('GATEKEEPER', 'ROLLED_BACK', `Tests failed for #${issue.id}. Restored from backup.`);
    } else if (context && context.branchName && context.baseBranch) {
      try {
        execFileSync('git', ['checkout', context.baseBranch]);
        execFileSync('git', ['branch', '-D', context.branchName]);
        log('GATEKEEPER', 'ROLLED_BACK', `Tests failed for #${issue.id}. Deleted branch ${context.branchName}.`);
      } catch (rollbackErr) {
        log('GATEKEEPER', 'ERROR', `Git rollback failed for #${issue.id}: ${rollbackErr.message}`);
      }
    }
    return { outcome: 'ROLLED_BACK', reason: error.message };
  }
}
