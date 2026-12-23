import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { log } from '../lib/logger.js';

const BACKUP_DIR = path.resolve(process.cwd(), 'state/backups');

/**
 * Fixer Agent: Backs up file and invokes Tirion CLI.
 */
export async function fix(issue) {
  const filePath = path.resolve(process.cwd(), issue.file);
  const backupPath = path.join(BACKUP_DIR, `${path.basename(issue.file)}.bak`);

  log('FIXER', 'START', `Attempting to fix issue #${issue.id}`);

  try {
    // Backup
    fs.copyFileSync(filePath, backupPath);
    log('FIXER', 'BACKUP', `Backup created at ${backupPath}`);

    // Invoke Tirion (CLI)
    const prompt = `Fix the following issue in ${issue.file}: ${issue.description}`;
    // Timeout set to 30s
    execSync(`tirion --prompt "${prompt.replace(/"/g, '\\"')}"`, { timeout: 180000 });
    
    log('FIXER', 'SUCCESS', `Fix command executed for #${issue.id}`);
    return { success: true, backupPath };
  } catch (error) {
    log('FIXER', 'ERROR', `Fix failed for #${issue.id}: ${error.message}`);
    return { success: false, error: error.message };
  }
}
