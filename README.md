# Phone mode for Codex

Working from your phone while Codex runs on a computer somewhere else? Send `$phone-mode` once in the conversation. When you ask to see a file or try an app, Codex uses a delivery method you can open from your phone.

- **“Show me the result.”** Images, Markdown, and short JSON can appear directly in chat.
- **“Send me the video and PDF.”** A mobile gallery can play the video, open the PDF, and download the originals.
- **“Host the app.”** Codex checks the requested screen and gives you an off-network HTTPS preview link.

Say **“phone mode off”** or **“back at my PC”** to end the preference. Each chat has its own setting. Ask to **“close the preview”** to shut down an existing link early.

## Install

On the computer that runs Codex, ask:

```text
Use $skill-installer to install the phone-mode skill from https://github.com/z-k-i/phone-mode/tree/main/phone-mode
```

For a manual installation, copy the repository's [phone-mode directory](phone-mode/) into your personal Codex skills directory, normally `~/.codex/skills`. The resulting file should be `~/.codex/skills/phone-mode/SKILL.md`. Open a new chat and send `$phone-mode`.

## How sharing works

The gallery uses Node.js 20 or newer with built-in modules. It copies the selected files into a temporary directory and serves those snapshots. Images, video, and audio use browser controls. PDFs open in the phone's viewer. Large text files show a labeled excerpt, and every file has a full download.

For temporary public links, install [cloudflared](https://developers.cloudflare.com/tunnel/downloads/) on the host. A Cloudflare Quick Tunnel connects the phone's HTTPS address to the gallery or app running on that computer. Anyone with the complete gallery link can access the selected files. An app tunnel exposes every route served by the chosen port, subject to the app's authentication. Use a dedicated preview for the intended audience.

The default link lasts two hours and depends on the computer staying awake and online. In chat, Codex verifies the public URL before handing it over. The [preview guide](phone-mode/references/preview.md) covers duration, access, and stopping the tunnel.

## Try the gallery locally

From the repository root, run:

```sh
node phone-mode/scripts/preview.mjs files -- "demo/Six-second sweep.mp4" "demo/Sweep still.png" "demo/Phone check.pdf" "demo/Viewer check.json" "demo/Read me.md"
```

Open the printed `localUrl` on that computer. To share those samples with your phone, add `--share` before `--`, then open the full `candidateUrl` once the tunnel is reachable. Ctrl+C stops the helper.

Run the gallery test with `node --test tests/viewer.test.mjs`.

## License

[MIT](LICENSE)
