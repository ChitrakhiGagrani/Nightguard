import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit } from '../src/agents/auditor.js';
import fs from 'node:fs';

test('Auditor: offline mode', async () => {
  process.env = {};
  const issue = await audit();
  assert.ok(issue);
  assert.strictEqual(issue.id, 1);
});

test('Auditor: SonarQube success mapping', async () => {
  process.env = { 
    SONAR_TOKEN: 'secret', 
    SONAR_PROJECT_KEY: 'test-key', 
    SONAR_ORGANIZATION: 'test-org' 
  };

  global.fetch = async (url) => {
    return {
      ok: true,
      json: async () => ({
        paging: { pageIndex: 1, pageSize: 500, total: 1 },
        issues: [{
          key: 'issue-123',
          component: 'proj:file.js',
          line: 10,
          severity: 'MAJOR',
          rule: 'rule-id',
          message: 'test message'
        }]
      })
    };
  };

  const issue = await audit();
  assert.strictEqual(issue.id, 'issue-123');
  assert.strictEqual(issue.description, 'test message');
});

test('Auditor: partial configuration throws', async () => {
  process.env = { SONAR_TOKEN: 'secret' };
  await assert.rejects(audit(), /configuration incomplete/);
});
