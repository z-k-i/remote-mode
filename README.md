![Remote mode. A terminal sends a preview to a phone, drawn with text characters.](docs/assets/remote-mode-banner.png)

Open files and live app previews from another device while Codex or Claude Code runs on your host. Remote mode delivers results in chat, in a downloadable file gallery, or through an HTTPS link.

- **“Show me the result.”** Images, Markdown, and short JSON can appear directly in chat.
- **“Send me the video and PDF.”** A mobile gallery can play the video, open the PDF, and download the originals.
- **“Host the app.”** Get an HTTPS preview of the requested app route that works off the host’s network.

For static websites, Remote mode uses ChatGPT Sites in Codex or a compatible publishing tool in another coding agent when available. For a preview that needs your local server, or when native hosting can’t serve the static site, Remote mode uses your saved fallback host. It can ask and save your choice if you haven’t set one. You can choose the host for any request. Cloudflare Quick Tunnel is an option for temporary previews.

Say **“remote mode off”** or **“back at my PC”** to end the preference. Each chat has its own setting. Ask to **“close the preview”** to shut down an existing link early.

## Install

Copy the [remote-mode directory](remote-mode/) into `~/.codex/skills` for Codex or `~/.claude/skills` for Claude Code. Keep each installation’s `hosting-default.md` if you are upgrading.

Send `$remote-mode` in Codex or `/remote-mode` in Claude Code. For automatic activation on supported remote signals, configure the [startup hook](remote-mode/references/startup.md). Codex mobile sessions use the manual command when the app doesn’t expose a remote signal.

## How sharing works

The gallery uses Node.js 20 or newer with built-in modules. It copies the selected files into a temporary directory and serves those snapshots. Images, video, and audio use browser controls. PDFs open in the device’s viewer. Large text files show a labeled excerpt, and every file has a full download.

To use Cloudflare Quick Tunnel, install [cloudflared](https://developers.cloudflare.com/tunnel/downloads/) on the host. A Quick Tunnel gives the gallery or app a public HTTPS address. Anyone with the complete gallery link can access the selected files. An app tunnel exposes every route served by the chosen port, subject to the app’s authentication. Use a dedicated preview for the intended audience.

Quick Tunnel links last two hours by default and depend on the host staying awake and online. The agent verifies the HTTPS URL before sharing it. The [preview guide](remote-mode/references/preview.md) covers duration, access, and stopping the tunnel.

## Try the gallery locally

From the repository root, run:

```sh
node remote-mode/scripts/preview.mjs files -- "demo/Six-second sweep.mp4" "demo/Sweep still.png" "demo/Remote mode check.pdf" "demo/Viewer check.json" "demo/Read me.md"
```

Open the printed `localUrl` on the host. To open the samples from another device, add `--share` before `--`, then open the full `candidateUrl` once the tunnel is reachable. Ctrl+C stops the helper.

Run the hook and gallery tests with `node --test`.

## License

[MIT](LICENSE)

<p align="right">
  <a href="https://github.com/z-k-i"><img src="docs/assets/z-k-i.png" alt="z-k-i" width="96"></a>
</p>
