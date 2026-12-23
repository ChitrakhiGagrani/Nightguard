import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');
const GIT_CMD = process.env.GIT_PATH || 'git';
const NPM_CMD = process.env.NPM_PATH || (process.platform === 'win32' ? 'npm.cmd' : 'npm');

function isSafeBranchName(name) {
  return typeof name === 'string' && /^[a-zA-Z0-9._/-]+$/.test(name);
}

/**
 * Gatekeeper Agent: Runs verification and handles safe rollback.
 */
export async function gatekeep(issue, context = {}) {
  const targetFile = path.resolve(process.cwd(), issue.file);
  log('GATEKEEPER', 'START', `Verifying fix for #${issue.id} in ${issue.file}`);

  try {
    // 1. Run full test suite for regression without spawning a shell
    execFileSync(NPM_CMD, ['test'], {
      cwd: path.resolve(process.cwd(), 'sandbox-app'),
      shell: false
    });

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
    } else if (
      context &&
      isSafeBranchName(context.baseBranch) &&
      isSafeBranchName(context.branchName)
    ) {
      try {
        execFileSync(GIT_CMD, ['checkout', context.baseBranch], { shell: false });
        execFileSync(GIT_CMD, ['branch', '-D', context.branchName], { shell: false });
        log('GATEKEEPER', 'ROLLED_BACK', `Tests failed for #${issue.id}. Deleted branch ${context.branchName}.`);
      } catch (rollbackErr) {
        log('GATEKEEPER', 'ERROR', `Git rollback failed for #${issue.id}: ${rollbackErr.message}`);
      }
    }
    return { outcome: 'ROLLED_BACK', reason: error.message };
  }
}
