// SPDX-License-Identifier: MIT
// node serve.mjs [--port N] [--runtime DIR]: builds the site and serves it on this
// computer. With --runtime the pages can run programs: DIR holds a runtime's files,
// outside this repository. The pages are the same either way.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {build} from './build.mjs';

const {values: {port, runtime}} = parseArgs({options: {port: {type: 'string', default: '8347'}, runtime: {type: 'string'}}});
const types = {'.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8'};
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'riscv-site-'));
build(site);
process.on('exit', () => fs.rmSync(site, {recursive: true, force: true}));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));

http.createServer((request, response) => {
  const send = (type, body) => response.writeHead(200, {'content-type': type, 'content-length': body.length, 'cache-control': 'no-cache'}).end(body);
  const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (runtime && name === '/runtime.json') return send(types['.json'], Buffer.from('{"runtimes": [{"runtime_url": "/runtime/"}]}'));
  const outside = runtime && name.startsWith('/runtime/'), root = path.resolve(outside ? runtime : site);
  let file = path.join(root, outside ? name.slice('/runtime'.length) : name);
  if (file.endsWith('/')) file += 'index.html';
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end('Not found');
  if (fs.statSync(file).isDirectory()) return response.writeHead(301, {location: name + '/'}).end();
  send(types[path.extname(file)] ?? 'application/octet-stream', fs.readFileSync(file));
}).listen(Number(port), '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/${runtime ? '' : ' (no runtime: programs cannot run)'}`));
