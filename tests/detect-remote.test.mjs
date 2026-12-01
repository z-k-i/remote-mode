import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../remote-mode/scripts/detect-remote.mjs', import.meta.url));
const signals = ['REMOTE_MODE_SESSION', 'CLAUDE_CODE_BRIDGE_SESSION_ID', 'CLAUDE_CODE_REMOTE'];

function run(agent, event, variables = {}) {
  const env = { ...process.env };
  for (const name of signals) delete env[name];
  const result = spawnSync(process.execPath, [script, agent], {
    input: JSON.stringify({ hook_event_name: event, source: 'startup' }),
    env: { ...env, ...variables },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput : undefined;
}

test('a marked Codex launch activates Remote mode from SessionStart', () => {
  const output = run('codex', 'SessionStart', { REMOTE_MODE_SESSION: 'remote' });
  assert.equal(output.hookEventName, 'SessionStart');
  assert.match(output.additionalContext, /remote-mode.*SKILL\.md/);
  assert.match(output.additionalContext, /off/);
});

test('Claude sees a connection attached after startup', () => {
  assert.equal(run('claude', 'SessionStart'), undefined);
  const output = run('claude', 'UserPromptSubmit', { CLAUDE_CODE_BRIDGE_SESSION_ID: 'session_example' });
  assert.equal(output.hookEventName, 'UserPromptSubmit');
  assert.match(output.additionalContext, /Remote mode/);
  assert.doesNotMatch(output.additionalContext, /session_example/);
});

test('a Claude cloud session activates and a local launch override wins', () => {
  const cloud = { CLAUDE_CODE_REMOTE: 'true' };
  assert.ok(run('claude', 'SessionStart', cloud));
  assert.equal(run('claude', 'SessionStart', { ...cloud, REMOTE_MODE_SESSION: 'local' }), undefined);
});

test('host signals and inherited Claude variables cannot activate a Codex chat', () => {
  assert.equal(run('codex', 'SessionStart', {
    SSH_CONNECTION: 'example',
    SESSIONNAME: 'RDP-Tcp#1',
    CLAUDE_CODE_REMOTE: 'true',
    CLAUDE_CODE_BRIDGE_SESSION_ID: 'session_example',
  }), undefined);
  assert.equal(run('codex', 'SessionStart'), undefined);
  assert.equal(run('claude', 'SessionStart', { CLAUDE_CODE_REMOTE: 'false' }), undefined);
});
