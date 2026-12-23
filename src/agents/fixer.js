import { execFileSync, execSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const BACKUP_BRANCH_PREFIX = 'fix-';

/**
 * Fixer Agent: Uses Git branches for rollback safety.
 */
export async function fix(issue) {
  const baseBranch = execSync('git branch --show-current', { encoding: 'utf8' }).trim() || 'main';
  const branchName = `${BACKUP_BRANCH_PREFIX}${issue.id}-${Date.now()}`;
  log('FIXER', 'START', `Creating branch ${branchName} from ${baseBranch} for issue #${issue.id}`);

  try {
    // 1. Create isolated repair branch
    execFileSync('git', ['checkout', '-b', branchName]);

    // 2. Invoke Tirion CLI safely with argument array and explicit timeout
    const prompt = `Fix the following issue in ${issue.file}: ${issue.description}`;
    execFileSync('tirion', ['--prompt', prompt], {
      timeout: 30000,
      stdio: 'pipe',
    });

    log('FIXER', 'SUCCESS', `Fix command executed for #${issue.id}`);
    return { success: true, branchName, baseBranch, issue };
  } catch (error) {
    log('FIXER', 'ERROR', `Fix failed for #${issue.id}: ${error.message}`);
    // Roll back to the original branch and delete the failed repair branch
    try {
      execFileSync('git', ['checkout', baseBranch]);
      execFileSync('git', ['branch', '-D', branchName]);
    } catch (rollbackErr) {
      log('FIXER', 'ERROR', `Rollback failed for #${issue.id}: ${rollbackErr.message}`);
    }
    return { success: false, branchName, baseBranch, error: error.message };
  }
}


