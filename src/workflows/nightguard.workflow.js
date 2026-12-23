import { AgentWorkflowRunner, FileWorkflowRunStore, defineWorkflow, toolStep, inputStep, outputStep } from '@future-agi/omega-core';
import { audit } from '../agents/auditor.js';
import { fix } from '../agents/fixer.js';
import { gatekeep } from '../agents/gatekeeper.js';
import { log } from '../lib/logger.js';
import path from 'node:path';

const workflowStore = new FileWorkflowRunStore(path.resolve(process.cwd(), 'state/workflow'));

/**
 * NightGuard Deterministic Workflow Definition
 */
export async function runNightGuardWorkflow() {
  const workflow = defineWorkflow({
    id: 'nightguard-deterministic-v1',
    name: 'NightGuard Deterministic Repair',
    steps: {
      input: inputStep(),
      audit: toolStep({ name: 'audit', run: audit }),
      fix: toolStep({ name: 'fix', run: fix }),
      gatekeep: toolStep({ name: 'gatekeep', run: gatekeep }),
      output: outputStep()
    },
    graph: [
      { from: 'input', to: 'audit' },
      { from: 'audit', to: 'fix' },
      { from: 'fix', to: 'gatekeep' },
      { from: 'gatekeep', to: 'output' }
    ]
  });

  const runner = new AgentWorkflowRunner({
    store: workflowStore
  });

  log('WORKFLOW', 'START', 'Starting NightGuard deterministic workflow');

  try {
    const result = await runner.run(workflow, {});
    log('WORKFLOW', 'COMPLETE', `Workflow finished`);
    return result;
  } catch (error) {
    log('WORKFLOW', 'ERROR', `Workflow crashed: ${error.message}`);
    throw error;
  }
}
