import fs from 'node:fs';
import path from 'node:path';

const REPORT_FILE = path.resolve(process.cwd(), 'MORNING_REPORT.md');

export function updateReport(stats) {
  const content = `# Morning Report - NightGuard Automation

- Total Jobs Processed: ${stats.totalJobs}
- Fixed Count: ${stats.fixed}
- Rolled-Back Count: ${stats.rolledBack}
- Crash/Recovery Events: ${stats.crashes}
- Total Runtime: ${stats.runtime}ms

## Needs Your Review
${stats.needsReview.map(item => `- Issue #${item.id}: ${item.reason}`).join('\n')}
`;

  fs.writeFileSync(REPORT_FILE, content);
}
