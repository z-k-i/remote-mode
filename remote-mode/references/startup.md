# Automatic Remote mode

The hook reads a few environment variables and exits silently whenever it has no positive signal. It uses Node.js and needs no network request, log scan, or second model call. An explicit “Remote mode off” in the chat takes precedence over a later signal.

| Signal | What the hook does |
| --- | --- |
| Claude Code has an active Remote Control connection | Activates on Claude's `CLAUDE_CODE_BRIDGE_SESSION_ID` (v2.1.199+). The prompt hook can pick up a device that connected after startup. |
| Claude Code runs in the cloud | Activates on `CLAUDE_CODE_REMOTE=true` if the skill and hook are available in that environment. |
| A launcher marks this process as remote | Activates in either agent on `REMOTE_MODE_SESSION=remote`. Set it only for a dedicated remote launch. `REMOTE_MODE_SESSION=local` disables hook activation. |
| ChatGPT mobile controls your Codex desktop | The documented Codex hook payload has no device or Remote Control origin field. Send `$remote-mode` once or tell Codex you're using another device. |
| SSH, RDP, a paired device, or a different execution host | These can describe the host, OS session, or available connections. They leave the chat's mode undecided on their own. |

See [Codex hooks](https://learn.chatgpt.com/docs/hooks), [Codex Remote connections](https://learn.chatgpt.com/docs/remote-connections), and [Claude Code environment variables](https://code.claude.com/docs/en/env-vars).

## Codex

Merge this entry into `~/.codex/hooks.json` (or `$CODEX_HOME/hooks.json`). Replace the example path with the absolute path to the installed script. OpenAI's hook review is in **Settings → Hooks** in the desktop app or `/hooks` in the CLI. Review and trust the new entry there.

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "^(startup|resume|clear|fork)$",
        "hooks": [
          {
            "type": "command",
            "command": "node \"C:/Users/you/.codex/skills/remote-mode/scripts/detect-remote.mjs\" codex",
            "timeout": 3
          }
        ]
      }
    ]
  }
}
```

Omit the launcher flag for ordinary shared desktops. For a dedicated terminal on macOS or Linux, launch with `REMOTE_MODE_SESSION=remote codex`. On Windows, set `$env:REMOTE_MODE_SESSION = 'remote'` in a dedicated PowerShell window before running `codex`.

## Claude Code

Merge these entries into `~/.claude/settings.json`. Replace the example path in both commands with the absolute path to the installed script. The same rules work with `claude --remote-control` and with `/remote-control` attached to a running session.

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"/home/you/.claude/skills/remote-mode/scripts/detect-remote.mjs\" claude",
            "timeout": 3
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"/home/you/.claude/skills/remote-mode/scripts/detect-remote.mjs\" claude",
            "timeout": 3
          }
        ]
      }
    ]
  }
}
```
