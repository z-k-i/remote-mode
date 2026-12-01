import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { startGallery } from './gallery.mjs';

const usage = `node preview.mjs files [--share] [--minutes 120] [--cloudflared PATH] -- FILE ...
node preview.mjs app --share [--minutes 120] [--cloudflared PATH] -- http://127.0.0.1:PORT/route
The app's entire origin must be suitable for sharing. Stop with Ctrl+C or wait for expiry.`;

async function run() {
  const { positionals: [mode, ...inputs], values } = parseArgs({
    allowPositionals: true,
    options: { share: { type: 'boolean' }, minutes: { type: 'string', default: '120' },
      cloudflared: { type: 'string' }, help: { type: 'boolean' } },
  });
  if (values.help) return console.log(usage);
  const minutes = Number(values.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) throw Error('Choose 1 to 1440 minutes.');
  let origin, route, gallery, tunnel, timer, stopping = false;
  async function stop(code = 0) {
    if (stopping) return;
    stopping = true;
    clearTimeout(timer);
    tunnel?.kill();
    await gallery?.close();
    process.exitCode = code;
  }
  if (mode === 'files') {
    gallery = await startGallery(inputs);
    ({ origin, route } = gallery);
  } else if (mode === 'app' && values.share && inputs.length === 1) {
    const url = new URL(inputs[0]);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.username || url.password) {
      throw Error('Supply the dedicated local HTTP app on 127.0.0.1 with an explicit port.');
    }
    origin = url.origin;
    route = url.pathname + url.search + url.hash;
    const probe = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    await probe.body?.cancel();
    if (probe.status >= 400 && ![401,403].includes(probe.status)) throw Error('App route returned HTTP ' + probe.status);
  } else throw Error(usage);

  const expiresAt = new Date(Date.now() + minutes * 60_000).toISOString();
  const info = fields => console.log(JSON.stringify({ ...fields, expiresAt, pid: process.pid }));
  timer = setTimeout(() => { void stop(); }, minutes * 60_000);
  process.once('SIGINT', () => { void stop(); });
  process.once('SIGTERM', () => { void stop(); });
  info({ localUrl: origin + route });
  if (!values.share) return;
  tunnel = spawn(values.cloudflared || 'cloudflared', ['tunnel','--no-autoupdate','--url',origin], {
    stdio: ['ignore','pipe','pipe'], windowsHide: true,
  });
  let announced = false;
  const reportLine = line => {
    const host = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i);
    if (host && !announced) {
      announced = true;
      info({ candidateUrl: host[0] + route, tunnelPid: tunnel.pid });
    }
    process.stderr.write(line + '\n');
  };
  for (const stream of [tunnel.stdout, tunnel.stderr]) createInterface({ input: stream }).on('line', reportLine);
  tunnel.on('error', error => { console.error(error.message); void stop(1); });
  tunnel.on('exit', () => { if (!stopping) { console.error('Temporary tunnel stopped.'); void stop(1); } });
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
