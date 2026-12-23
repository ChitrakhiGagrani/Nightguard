import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit } from '../src/agents/auditor.js';

test('Auditor: SonarQube authentication failure', async () => {
  process.env = { 
    SONAR_TOKEN: 'invalid', 
    SONAR_PROJECT_KEY: 'test', 
    SONAR_ORGANIZATION: 'test' 
  };
  global.fetch = async () => ({ ok: false, statusText: 'Unauthorized' });
  await assert.rejects(audit(), /SonarQube API error: Unauthorized/);
});

test('Auditor: SonarQube pagination', async () => {
  process.env = { 
    SONAR_TOKEN: 'secret', 
    SONAR_PROJECT_KEY: 'test', 
    SONAR_ORGANIZATION: 'test' 
  };
  let page = 1;
  global.fetch = async (url) => {
    if (page === 1) {
      page++;
      return { ok: true, json: async () => ({ paging: { pageIndex: 1, pageSize: 1, total: 2 }, issues: [{ key: 'p1', component: 'f1', severity: 'MAJOR', rule: 'r', message: 'm' }] }) };
    }
    return { ok: true, json: async () => ({ paging: { pageIndex: 2, pageSize: 1, total: 2 }, issues: [{ key: 'p2', component: 'f2', severity: 'MAJOR', rule: 'r', message: 'm' }] }) };
  };
  const issue = await audit();
  assert.strictEqual(issue.id, 'p1'); // Should pick first available
});
