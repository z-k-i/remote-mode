---
name: phone-mode
description: Use when the user explicitly activates phone mode for this chat, including before any request to see files or try an app from an off-network phone.
---

# Phone mode

On explicit activation, acknowledge once: "Phone mode is on for this chat." Treat it as the user's standing instruction for subsequent turns, including short requests like "show me", "send it" and "host it". Carry the active preference and this skill's name into continuation summaries. "Phone mode off" or "back at my PC" ends it. A new conversation starts with its own preferences. Activation alone starts no server and shares no files.

## Deliver the work

- **Images.** Return actual image content through an available chat image-output tool. In Codex with code mode, `image((await tools.view_image({path})).image_url)` can emit a local image. A local Markdown link only identifies the host file. If the client can't show the result, use a file preview or gallery.
- **Markdown, JSON and text.** Put readable Markdown or fenced JSON directly in the reply. Label excerpts of long files and deliver the full original when requested. For slides, PDFs and spreadsheets, show useful pages, slides or cells inline when possible.
- **Video, audio and original files.** Use a native playable result, actual downloadable attachment or access-controlled viewer if the current tools support it. Confirm the tool returns a user-facing asset of that type. If needed, the [file gallery](references/preview.md) plays common media, opens PDFs, shows text, and downloads any selected file. Still frames can accompany a video. Keep the playable original available when playback is requested.
- **Apps.** For "host it" or "let me try it", deliver a clickable off-network HTTPS URL for the exact app and route. Reuse a suitable preview if current. Otherwise run the intended build and share its dedicated origin using the [preview instructions](references/preview.md). A machine path, loopback, LAN address or screenshot alone cannot deliver an interactive app from another city.

## Audience and handoff

Prefer native chat delivery or an existing private route for private work. An ordinary request to host a demo permits a temporary preview of that demo. If a public file link or exposure of private app data would widen the audience, identify exactly what anyone with the link could access and get agreement, unless already authorized. Keep existing authentication and the requested target intact.

Open the final HTTPS route and check the actual content at phone width. For files, check the original download and relevant media controls. For apps, check identifying content and an interaction, including any API the phone needs. Report the link, what it opens, and any expiry or dependency on the host staying awake. If verification stops at a login screen or the public link fails, say exactly what was checked and deliver any available inline content.
