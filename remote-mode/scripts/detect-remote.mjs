import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const agent = process.argv[2];
const mode = process.env.REMOTE_MODE_SESSION;
const claudeRemote = agent === 'claude' && (
  Boolean(process.env.CLAUDE_CODE_BRIDGE_SESSION_ID?.trim()) ||
  process.env.CLAUDE_CODE_REMOTE === 'true'
);

if (mode === 'local' || (mode !== 'remote' && !claudeRemote)) process.exit(0);

const allowedEvents = {
  codex: ['SessionStart'],
  claude: ['SessionStart', 'UserPromptSubmit'],
};
let event;
try {
  event = JSON.parse(readFileSync(0, 'utf8'))?.hook_event_name;
} catch {
  process.exit(0);
}
if (!allowedEvents[agent]?.includes(event)) process.exit(0);

const skill = fileURLToPath(new URL('../SKILL.md', import.meta.url)).replaceAll('\\', '/');
console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: event,
    additionalContext: `Remote mode has a positive session signal. Read "${skill}" and apply Remote mode for this chat unless the user turned it off or asked for local delivery. Follow the user's latest explicit mode preference. Loading the skill alone starts no server and shares no files.`,
  },
}));
