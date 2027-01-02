// Serves the hosted C runtime through this origin (curl fetches and caches it), starts it in headless Chromium,
// and runs shell steps in its Linux guest. node run.cjs STEPS.json OUT.json
const fs = require('fs'), http = require('http'), path = require('path'), {execFileSync} = require('child_process');
const {chromium} = require('playwright');
const HOSTED = 'https://snowch-labs.github.io/runtime-linux/v0.2.0-rc.5/', CACHE = path.resolve(process.env.CACHE ?? '.work/cf-cache');
const [stepsFile, outFile] = process.argv.slice(2);
const types = {'.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm'};
let fetched = 0, bytes = 0;
// Only plain names of the runtime's own files are fetched: no `..`, no scheme, no query.
const SAFE = /^(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
function get(name) {
  if (!SAFE.test(name) || name.split('/').includes('..')) return null;
  const file = path.resolve(CACHE, name), url = new URL(name, HOSTED);
  if (!file.startsWith(CACHE + path.sep) || !url.href.startsWith(HOSTED)) return null;
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    try { execFileSync('curl', ['-sf', '--retry', '3', '-o', file, url.href]); } catch { return null; }
    fetched += 1; bytes += fs.statSync(file).size;
  }
  return file;
}
const server = http.createServer((q, r) => {
  const name = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const head = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'};
  if (name === '/blank') { r.writeHead(200, {...head, 'Content-Type': 'text/html'}); return r.end('<!doctype html>'); }
  const file = name.startsWith('/rt/') ? get(name.slice(4)) : null;
  if (!file) return r.writeHead(404).end();
  const size = fs.statSync(file).size, range = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  const type = types[path.extname(file)] || 'application/octet-stream';
  if (range) {
    const start = +range[1], end = range[2] ? +range[2] : size - 1;
    r.writeHead(206, {...head, 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes'});
    return fs.createReadStream(file, {start, end}).pipe(r);
  }
  r.writeHead(200, {...head, 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes'}); fs.createReadStream(file).pipe(r);
});
server.listen(0, '127.0.0.1', async () => {
  const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
  const browser = await chromium.launch();
  const out = {steps: []};
  try {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', e => console.error('pageerror', e.message));
    page.on('console', m => { if (m.type() === 'error') console.error('console', m.text().slice(0, 300)); });
    await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
    out.info = await page.evaluate(async () => {
      const r = await import('/rt/runtime.mjs'), t = performance.now();
      const x = await r.launch(new AbortController().signal, e => { window.failed = String(e); }, {});
      window.guest = x.guest;
      return {restored: x.restored, ready_ms: Math.round(performance.now() - t), isolated: crossOriginIsolated, keys: Object.keys(x)};
    });
    out.info.fetched = fetched; out.info.bytes = bytes;
    console.error(JSON.stringify(out.info));
    for (const s of steps) {
      const before = bytes;
      const r = await page.evaluate(async ([script, input]) => { const t = performance.now(); const r = await guest.run(script, input); return {...r, ms: Math.round(performance.now() - t), failed: window.failed}; }, [s.script, s.input || '']);
      out.steps.push({name: s.name, ...r, downloaded: bytes - before});
      console.error(`${s.name}: status ${r.status} in ${r.ms} ms, downloaded ${bytes - before} bytes`);
      fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
    }
  } finally { await browser.close(); server.close(); }
});
