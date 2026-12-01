import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdtemp, open, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { once } from 'node:events';

const mediaTypes = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', mp4: 'video/mp4', m4v: 'video/mp4',
  mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4',
  ogg: 'audio/ogg', wav: 'audio/wav', pdf: 'application/pdf',
};
const textTypes = new Set(['txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'yaml', 'yml', 'log']);
const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = text => text.replace(/[&<>"']/g, char => escaped[char]);
const textLimit = 32 * 1024;

async function readExcerpt(path, size, ext) {
  const file = await open(path, 'r');
  try {
    const buffer = Buffer.alloc(Math.min(size, textLimit));
    const { bytesRead } = await file.read(buffer);
    const text = buffer.subarray(0, bytesRead).toString('utf8').replace(/^\uFEFF/, '');
    if (ext === 'json' && size <= textLimit) {
      try { return JSON.stringify(JSON.parse(text), null, 2); } catch { /* Display the original text. */ }
    }
    return text;
  } finally { await file.close(); }
}

function sizeLabel(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function card(file, i) {
  const name = escapeHtml(file.name);
  const url = i + '/open';
  let preview = '';
  if (file.type.startsWith('image/')) preview = `<a href="${url}"><img loading="lazy" alt="${name}" src="${url}"></a>`;
  if (file.type.startsWith('video/')) preview = `<video aria-label="${name}" playsinline controls preload="metadata" src="${url}"></video>`;
  if (file.type.startsWith('audio/')) preview = `<audio aria-label="${name}" controls preload="metadata" src="${url}"></audio>`;
  if (file.excerpt !== undefined) {
    preview = '<pre>' + escapeHtml(file.excerpt) + '</pre>';
    if (file.size > textLimit) preview += '<p>Showing the first 32 KB.</p>';
  }
  const actions = (file.openable ? `<a href="${url}">Open ${escapeHtml(file.ext.toUpperCase())}</a>` : '')
    + `<a href="${i}/download" download>Download</a>`;
  return `<article><h2>${name}</h2><p>${sizeLabel(file.size)}</p>${preview}<div class="actions">${actions}</div></article>`;
}

function galleryPage(files) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>Remote mode files</title><style>
*{box-sizing:border-box}body{margin:0;background:#f9f9f6;color:#202321;font:16px/1.5 Inter,system-ui,sans-serif}
main{max-width:46rem;margin:auto;padding:1.25rem}h1{margin:.5rem 0;font-size:2rem;letter-spacing:-.04em}
article{padding:1.25rem 0 1.5rem;border-top:1px solid #aeb1a9}h2{font-size:1.15rem;margin:0;overflow-wrap:anywhere}
p{margin:.2rem 0 .8rem;color:#50554e}img,video{display:block;max-height:64vh;max-width:100%;margin:.75rem 0;border-radius:.4rem}
audio{width:100%}pre{background:#eceee8;border-radius:.4rem;padding:1rem;white-space:pre-wrap;overflow-wrap:anywhere;max-height:50vh;overflow:auto;font-size:.9rem}
.actions{display:flex;flex-wrap:wrap;gap:.65rem}.actions a{display:inline-flex;align-items:center;min-height:44px;padding:.5rem .85rem;border:1px solid currentColor;border-radius:.4rem;color:inherit;text-decoration:none;font-weight:600}
a:focus-visible{outline:3px solid #3580c4;outline-offset:2px}
@media(prefers-color-scheme:dark){body{background:#151815;color:#f6f7f2}p{color:#bdc3b8}pre{background:#292e28}article{border-color:#50554e}}
</style></head><body><main><h1>Remote mode files</h1>${files.map(card).join('')}</main></body></html>`;
}

function rangeFor(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || !size) return;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end) return { start, end };
}

function serveFile(req, res, file, download) {
  const encoded = encodeURIComponent(file.name).replace(/'/g, '%27');
  res.setHeader('Content-Disposition', (download ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encoded);
  res.setHeader('Content-Type', file.type);
  res.setHeader('Accept-Ranges', 'bytes');
  let range;
  if (req.headers.range && req.method === 'GET') {
    range = rangeFor(req.headers.range, file.size);
    if (!range) return res.writeHead(416, { 'Content-Range': 'bytes */' + file.size }).end();
    res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${file.size}`);
  }
  res.setHeader('Content-Length', range ? range.end - range.start + 1 : file.size);
  res.writeHead(range ? 206 : 200);
  if (req.method === 'HEAD' || !file.size) return res.end();
  pipeline(createReadStream(file.path, range), res).catch(() => res.destroy());
}

export async function startGallery(paths) {
  if (!paths.length) throw Error('Select at least one file.');
  const temp = await mkdtemp(join(tmpdir(), 'remote-gallery-'));
  const cleanup = () => rm(temp, { recursive: true, force: true, maxRetries: 3 });
  let server;
  try {
    const prefix = '/' + randomBytes(24).toString('base64url') + '/';
    const files = [];
    for (const source of paths) {
      if (!(await lstat(source)).isFile()) throw Error('Select individual regular files: ' + source);
      const name = basename(source);
      const ext = extname(name).slice(1).toLowerCase();
      const dest = join(temp, String(files.length));
      await copyFile(source, dest);
      const { size } = await stat(dest);
      const isText = textTypes.has(ext);
      const type = Object.hasOwn(mediaTypes, ext) ? mediaTypes[ext] : undefined;
      files.push({ name, ext, path: dest, size, openable: Boolean(type || isText),
        type: type || (isText ? 'text/plain; charset=utf-8' : 'application/octet-stream'),
        excerpt: isText ? await readExcerpt(dest, size, ext) : undefined });
    }
    const html = galleryPage(files);
    server = createServer((req, res) => {
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      const path = req.url.split('?')[0];
      if (!path.startsWith(prefix)) return res.writeHead(404).end();
      if (path === prefix) {
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
        return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html) }).end(html);
      }
      const route = /^(\d+)\/(open|download)$/.exec(path.slice(prefix.length));
      const file = route && files[Number(route[1])];
      if (!file || (route[2] === 'open' && !file.openable)) return res.writeHead(404).end();
      serveFile(req, res, file, route[2] === 'download');
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    return { origin, route: prefix, async close() {
      const closed = new Promise(resolve => server.close(resolve));
      server.closeAllConnections();
      await closed;
      await cleanup();
    } };
  } catch (error) {
    server?.close();
    await cleanup();
    throw error;
  }
}
