---
name: remote-mode
description: Deliver files and app previews to users working from another device. Use when a trusted startup hook detects a remote session or the user says they are working remotely or asks to turn Remote mode on.
---

# Remote mode

Activate on a positive Remote mode hook signal, an explicit request, or the user's statement that they are working from another device. Acknowledge once in the user's language. Treat the mode as a standing instruction for subsequent turns, including "show me", "send it" and "host it".

"Remote mode off" or "back at my PC" turns it off for this chat. An explicit off remains in effect through later hook signals until the user explicitly turns it back on. Carry the active or explicitly disabled state into continuation summaries. New chats make their own decision. Activation alone starts no server and shares no files.

## Deliver the work

- **Images.** Return actual image content through an available chat image-output tool. In Codex with code mode, `image((await tools.view_image({path})).image_url)` can emit a local image. A local Markdown link only identifies the host file. If the client can't show the result, use a file preview or gallery.
- **Markdown, JSON and text.** Put readable Markdown or fenced JSON directly in the reply. Label excerpts of long files and deliver the full original when requested. For slides, PDFs and spreadsheets, show useful pages, slides or cells inline when possible.
- **Video, audio and original files.** Use a native playable result, actual downloadable attachment or access-controlled viewer if the current tools support it. Confirm the tool returns a user-facing asset of that type. If needed, the [file gallery](references/preview.md) plays common media, opens PDFs, shows text, and downloads any selected file. Still frames can accompany a video. Keep the playable original available when playback is requested.
- **Apps.** For "host it" or "let me try it", deliver a clickable off-network HTTPS URL for the exact app and route. Reuse a current, authorized preview that meets the request. To create a new preview, choose the host using the steps below and share the intended build's dedicated origin. A machine path, loopback, LAN address or screenshot alone cannot deliver an interactive app from another city.

## Choose a web host

Use these steps when an authorized share needs a new off-network web link.

1. Follow the hosting choice the user made for this request.
2. For a static website, use the agent's native hosting when it supports the build and the intended audience. In Codex, use the Sites plugin. In other coding agents, look for an enabled publishing tool that accepts the existing site or its build output and returns a shareable HTTPS URL. Follow the tool's publishing workflow without asking the user to choose a provider. A static site can be plain HTML, CSS and JavaScript or a framework's static export. Browser interactions and calls to already hosted APIs can work if the required routes, assets and API calls work from the deployed URL. Use the requested build and its deployable files. Apply this step before a saved tunnel default.
3. Use the fallback below for a static site if native hosting is unavailable or cannot deliver the required access, routes or lifetime. Also use it for a live preview that must reach the host's running server, local data or other local runtime. Keep the live preview tied to the requested checkout and backend.

For the fallback, check available user memory, the active chat, and the optional `hosting-default.md` beside this skill. Apply a confirmed default that fits the request without asking. If you find only an unconfirmed preference, ask whether to use it. Otherwise, or if the user declines it, ask which host they want and recommend a suitable option. Cloudflare Quick Tunnel is an option for temporary previews. If the user already declined Cloudflare, recommend a different suitable host. Use the confirmed or delegated choice and offer to save it as the fallback default.

When the user asks to remember a default, save it through the available preference mechanism. A personal installation can store the provider name in `hosting-default.md` beside `SKILL.md`. Use the [Cloudflare preview instructions](references/preview.md) when Cloudflare Quick Tunnel is selected.

## Audience and handoff

Prefer native chat delivery or an existing private route for private work. An ordinary request to host a demo permits a temporary preview of that demo. If a public file link or exposure of private app data would widen the audience, identify exactly what anyone with the link could access and get agreement, unless already authorized. Keep existing authentication and the requested target intact.

Open the final HTTPS route and check the actual content at the target device’s width. Use a mobile viewport when the device is a phone or unknown. For files, check the original download and relevant media controls. For apps, check identifying content and an interaction, including the APIs it uses. Report the link, what it opens, and any expiry or dependency on the host staying awake. If verification stops at a login screen or the public link fails, say exactly what was checked and deliver any available inline content.
