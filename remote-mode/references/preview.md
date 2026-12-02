# Share files and apps in Remote mode

Use a native output or an existing authorized share first when it meets the request. Follow the [hosting choice in the skill](../SKILL.md#choose-a-web-host) for a new link, including native hosting for compatible static websites. When Cloudflare Quick Tunnel is selected, use this helper with Node 20+ and a local cloudflared executable. Resolve `scripts/preview.mjs` relative to the installed skill. Run the helper and send the user the verified link.

## Selected files

Pass individual paths after `--`. The helper serves snapshots of exactly those files, including filenames, on a random unlisted path. Anyone with the complete public URL can open them. For unpublished or private material, use the audience agreed with the user.

```powershell
node "$skillDir/scripts/preview.mjs" files --share --minutes 120 --cloudflared "$cloudflared" -- "$clip" "$pdf" "$notes"
```

For local checks omit `--share` and `--cloudflared`. The gallery supports image zoom through Open, native video and audio controls, PDF opening in the browser, wrapped text previews, and original downloads. If the receiving device cannot play the codec, make a compatible viewing copy (e.g. H.264/AAC MP4) and include the original when requested. For a document the browser cannot display, include a rendered PDF or page images alongside the original. Large text excerpts are labeled. Treat HTML and SVG as downloads.

## A running app

Identify the requested checkout and route. Run a dedicated project preview with only the intended build and backend. A tunnel exposes the **whole HTTP origin**, even if the shared link points to one route. Keep private/admin tools and source directories outside a public demo and preserve real authentication. Check API URLs, media URLs and redirects from the receiving device. If the public hostname needs allowlisting, allow that specific hostname.

```powershell
node "$skillDir/scripts/preview.mjs" app --share --minutes 120 --cloudflared "$cloudflared" -- "http://127.0.0.1:4173/dashboard"
```

The loopback URL is the tunnel's internal origin. Use an existing authenticated preview or deployment for audiences or features the temporary tunnel cannot support. For a lasting deployment, use the project's requested host. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

## Start, verify and stop

- Find `cloudflared` on PATH, in the project's existing tools, or at a known local installation. Omit `--cloudflared` when the executable is on PATH. Use the environment's network approval mechanism where required.
- Keep a live shell session or launch a hidden background process. On Windows quote **each path containing spaces** when supplying a single argument string to `Start-Process`. Capture stdout and stderr in separate per-run files outside any served directory. The helper prints JSON with the local URL, expiry, process ID and then a **candidateUrl**. A printed hostname is only a candidate.
- From a network-capable client, open the full candidate URL at the viewport of the receiving device. Use a mobile viewport if the device is unknown. Allow a short retry for tunnel registration. For files, check the gallery and a real download (size or hash), and test a byte-range request and playback for video. For apps, verify the intended rendered route and a real data request or action. If account access is required, verify the gate and report separately what you could check inside.
- Give the checked HTTPS link in chat. For temporary links state the expiry in the user's time zone and that the host and processes must stay running. The helper ends the tunnel at expiry (default two hours); it leaves a separately started app under its original owner's control. For earlier closure, interrupt the helper; if it was detached on Windows, verify and stop that run's tunnel and helper PIDs. Stop a separately launched app only if it was dedicated to this request.
