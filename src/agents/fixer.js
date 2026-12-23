import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { log } from '../lib/logger.js';

const BACKUP_BRANCH_PREFIX = 'fix-';
const GIT_CMD = process.env.GIT_PATH || 'git';
const TIRION_CMD = process.env.TIRION_PATH || 'tirion';

function isSafeBranchName(name) {
  return /^[a-zA-Z0-9._/-]+$/.test(name);
}

/**
 * Fixer Agent: Uses Git branches for rollback safety.
 */
export async function fix(issue) {
  const detectedBranch = execFileSync(GIT_CMD, ['branch', '--show-current'], {
    encoding: 'utf8',
    shell: false
  }).trim();
  const baseBranch = isSafeBranchName(detectedBranch) ? detectedBranch : 'main';

  const safeIssueId = String(issue.id).replaceAll(/[^a-zA-Z0-9_-]/g, '');
  const branchName = `${BACKUP_BRANCH_PREFIX}${safeIssueId}-${Date.now()}`;

  log('FIXER', 'START', `Creating branch ${branchName} from ${baseBranch} for issue #${issue.id}`);

  try {
    // 1. Create isolated repair branch
    execFileSync(GIT_CMD, ['checkout', '-b', branchName], { shell: false });

    // 2. Invoke Tirion CLI safely with argument array, shell disabled, and explicit timeout
    const safeFile = path.basename(String(issue.file || ''));
    const prompt = `Fix the following issue in ${safeFile}: ${String(issue.description || '')}`;
    execFileSync(TIRION_CMD, ['--prompt', prompt], {
      timeout: 30000,
      stdio: 'pipe',
      shell: false
    });

    log('FIXER', 'SUCCESS', `Fix command executed for #${issue.id}`);
    return { success: true, branchName, baseBranch, issue };
  } catch (error) {
    log('FIXER', 'ERROR', `Fix failed for #${issue.id}: ${error.message}`);

    // Roll back to the original branch and delete the failed repair branch
    try {
      execFileSync(GIT_CMD, ['checkout', baseBranch], { shell: false });
      execFileSync(GIT_CMD, ['branch', '-D', branchName], { shell: false });
    } catch (rollbackErr) {
      log('FIXER', 'ERROR', `Rollback failed for #${issue.id}: ${rollbackErr.message}`);
    }
    return { success: false, branchName, baseBranch, error: error.message };
  }
}

  
