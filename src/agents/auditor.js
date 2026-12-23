import fs from 'node:fs';
import path from 'node:path';
import { log } from '../lib/logger.js';

const ISSUES_PATH = path.resolve(process.cwd(), 'sandbox-app/issues.json');

/**
 * Normalizes SonarQube issue data to the internal NightGuard format.
 */
function normalizeSonarIssue(sonarIssue) {
  const component = typeof sonarIssue.component === 'string' ? sonarIssue.component : '';
  const file = component.includes(':') ? component.split(':').pop() : component;
  return {
    id: sonarIssue.key, // Using Sonar key as internal ID
    file,
    line: sonarIssue.line || 0,
    severity: (sonarIssue.severity || 'minor').toLowerCase(),
    rule: sonarIssue.rule,
    description: sonarIssue.message || '',
    status: (sonarIssue.status || 'open').toLowerCase()
  };
}

/**
 * Auditor Agent: Selects an open issue, supports SonarQube Cloud or local fixtures.
 */
export async function audit() {
  const { SONAR_TOKEN, SONAR_PROJECT_KEY, SONAR_ORGANIZATION } = process.env;
  const isConfigured = SONAR_TOKEN && SONAR_PROJECT_KEY && SONAR_ORGANIZATION;
  const isPartiallyConfigured = SONAR_TOKEN || SONAR_PROJECT_KEY || SONAR_ORGANIZATION;

  if (isPartiallyConfigured && !isConfigured) {
    throw new Error('SonarQube configuration incomplete: missing one or more of SONAR_TOKEN, SONAR_PROJECT_KEY, SONAR_ORGANIZATION.');
  }

  if (isConfigured) {
    log('AUDITOR', 'START', 'Fetching issues from SonarQube Cloud...');
    try {
      const allIssues = [];
      let p = 1;
      const projectKey = encodeURIComponent(SONAR_PROJECT_KEY);
      const org = encodeURIComponent(SONAR_ORGANIZATION);
      while (true) {
        const response = await fetch(
          `https://sonarcloud.io/api/issues/search?componentKeys=${projectKey}&organization=${org}&statuses=OPEN&ps=500&p=${p}`,
          {
            headers: { 'Authorization': `Basic ${Buffer.from(SONAR_TOKEN + ':').toString('base64')}` },
            signal: AbortSignal.timeout(10000)
          }
        );
        if (!response.ok) throw new Error(`SonarQube API error: ${response.statusText}`);
        const data = await response.json();
        allIssues.push(...(data.issues || []));
        if (!data.paging || data.paging.pageIndex * data.paging.pageSize >= data.paging.total) break;
        p++;
      }
      const openIssue = allIssues[0];
      if (!openIssue) return null;
      return normalizeSonarIssue(openIssue);
    } catch (err) {
      log('AUDITOR', 'ERROR', `Failed to fetch from SonarQube: ${err.message}`);
      throw err;
    }
  }

  log('AUDITOR', 'START', 'Scanning local issues fixture...');
  if (!fs.existsSync(ISSUES_PATH)) return null;
  const issues = JSON.parse(fs.readFileSync(ISSUES_PATH, 'utf8'));
  return issues.find(i => i.status === 'open') || null;
}
