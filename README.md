# Remote mode for coding agents

Working from another device? Remote mode delivers files and app previews through chat or a link you can open from that device. With the [startup hook](remote-mode/references/startup.md), it turns on automatically when the agent can verify a remote signal. You can also send `$remote-mode` in Codex or `/remote-mode` in Claude Code.

- **“Show me the result.”** Images, Markdown, and short JSON can appear directly in chat.
- **“Send me the video and PDF.”** A mobile gallery can play the video, open the PDF, and download the originals.
- **“Host the app.”** Codex checks the requested screen and gives you an off-network HTTPS preview link.

When a new web link is needed, Codex uses your saved hosting default. If it only remembers an earlier preference, it asks whether you want that host before creating a link. If you decline or have no preference yet, Codex recommends Cloudflare Quick Tunnel for temporary previews or another suitable host if you declined Cloudflare. Once you choose, Codex can save that choice as your default.

Say **“remote mode off”** or **“back at my PC”** to end the preference. Each chat has its own setting. Ask to **“close the preview”** to shut down an existing link early.

## Install

Copy the [remote-mode directory](remote-mode/) into `~/.codex/skills` for Codex or `~/.claude/skills` for Claude Code. Keep each installation's `hosting-default.md` if you are upgrading. Then set up the [startup hook](remote-mode/references/startup.md) for your agent.

## How sharing works

The gallery uses Node.js 20 or newer with built-in modules. It copies the selected files into a temporary directory and serves those snapshots. Images, video, and audio use browser controls. PDFs open in the phone's viewer. Large text files show a labeled excerpt, and every file has a full download.

For temporary public links, install [cloudflared](https://developers.cloudflare.com/tunnel/downloads/) on the host. A Cloudflare Quick Tunnel connects the phone's HTTPS address to the gallery or app running on that computer. Anyone with the complete gallery link can access the selected files. An app tunnel exposes every route served by the chosen port, subject to the app's authentication. Use a dedicated preview for the intended audience.

The default link lasts two hours and depends on the computer staying awake and online. In chat, Codex verifies the public URL before handing it over. The [preview guide](remote-mode/references/preview.md) covers duration, access, and stopping the tunnel.

## Try the gallery locally

From the repository root, run:

```sh
node remote-mode/scripts/preview.mjs files -- "demo/Six-second sweep.mp4" "demo/Sweep still.png" "demo/Phone check.pdf" "demo/Viewer check.json" "demo/Read me.md"
```

Open the printed `localUrl` on that computer. To share those samples with your phone, add `--share` before `--`, then open the full `candidateUrl` once the tunnel is reachable. Ctrl+C stops the helper.

Run the hook and gallery tests with `node --test`.

## License

[MIT](LICENSE)
