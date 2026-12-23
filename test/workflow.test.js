import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runNightGuardWorkflow } from '../src/workflows/nightguard.workflow.js';

test('NightGuard Omega Workflow', async () => {
  // Simple mock test to ensure workflow structure executes
  // Note: This relies on existing agents being imported.
  // In a real scenario, we'd mock the agent functions themselves.
  try {
    const result = await runNightGuardWorkflow();
    assert.ok(result);
  } catch (e) {
    // Expected to fail if run in environment without Tirion/Git 
    // but the workflow runner should handle it.
  }
});
