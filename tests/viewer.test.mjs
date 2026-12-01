import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../remote-mode/scripts/preview.mjs', import.meta.url));

test('remote gallery opens only the selected files, plays ranges and serves original downloads', { timeout: 12000 }, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'remote-mode-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const samples = {
    'poster.png': 'image fixture', 'reel.mp4': '0123456789', 'plan.pdf': 'pdf fixture',
    'brief.md': '# Heading\n<untrusted>', 'check.json': '{"ready":true}',
    'bundle.zip': 'ZIP', 'design.html': '<script>1</script>', 'empty.txt': '',
  };
  for (const [name, bytes] of Object.entries(samples)) await writeFile(join(dir, name), bytes);
  await writeFile(join(dir, 'unselected.txt'), 'private');
  const child = spawn(process.execPath, [cli, 'files', '--', ...Object.keys(samples).map(n => join(dir, n))]);
  const ended = once(child, 'exit');
  t.after(async () => { if (child.exitCode === null && child.signalCode === null) child.kill(); await ended; });
  const output = createInterface({ input: child.stdout });
  const [line] = await Promise.race([once(output, 'line'), ended.then(([code]) => { throw Error('CLI exited ' + code); })]);
  const { localUrl } = JSON.parse(line);
  const page = await (await fetch(localUrl)).text();
  for (const tag of ['<video', 'playsinline', '<img', 'plan.pdf', '&lt;untrusted&gt;', '&quot;ready&quot;', 'Download']) assert.ok(page.includes(tag), tag);
  assert.ok(!page.includes(dir) && !page.includes('unselected'));
  for (const path of ['/', '/unselected.txt', '/0/download', '../../unselected.txt']) {
    assert.equal((await fetch(new URL(path, localUrl))).status, 404);
  }
  const clip = new URL('1/open', localUrl);
  for (const [range, payload] of [['0-1','01'], ['7-','789'], ['-2','89']]) {
    const response = await fetch(clip, { headers: { Range: 'bytes=' + range } });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('content-type'), 'video/mp4');
    assert.equal(await response.text(), payload);
  }
  assert.equal((await fetch(clip, { headers: { Range: 'bytes=55-' } })).status, 416);
  assert.equal((await fetch(clip, { method: 'HEAD' })).headers.get('content-length'), '10');
  assert.equal((await fetch(localUrl, { method: 'POST' })).status, 405);
  await writeFile(join(dir, 'check.json'), '{"changed":true}');
  for (const [i, [name, bytes]] of Object.entries(samples).entries()) {
    const response = await fetch(new URL(i + '/download', localUrl));
    assert.equal(await response.text(), bytes, name);
    assert.match(response.headers.get('content-disposition'), /^attachment/);
  }
  for (const i of [5,6]) assert.equal((await fetch(new URL(i + '/open', localUrl))).status, 404);
});
