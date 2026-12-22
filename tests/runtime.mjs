// SPDX-License-Identifier: MIT
// Opens the real runtime in Node, from a folder outside this repository.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function open(folder) {
  const at = name => path.join(path.resolve(folder), name);
  globalThis.require = createRequire(import.meta.url);
  globalThis.__dirname = path.resolve(folder);
  const read = name => new Uint8Array(fs.readFileSync(at(name)));
  const {Engine} = await import(pathToFileURL(at('engine.mjs')));
  const {default: factory} = await import(pathToFileURL(at('rvemu.mjs')));
  const engine = new Engine({factory, options: {}, info: JSON.parse(fs.readFileSync(at('machine.json'))),
    wasm: async () => read('rvemu.wasm'), packed: async () => read('machine.gz')});
  await engine.start();
  return engine;
}
