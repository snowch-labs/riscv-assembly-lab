// SPDX-License-Identifier: MIT
// What the published pages may hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {build} from '../build.mjs';
import {plan} from '../src/home.mjs';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'riscv-site-test-'));
build(out);
const files = fs.readdirSync(out, {recursive: true, withFileTypes: true}).filter(item => item.isFile()).map(item => path.join(item.parentPath, item.name));
test.after(() => fs.rmSync(out, {recursive: true, force: true}));

test('no runtime is named, and no runtime file is in the site or the repository', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'runtime.json'))), {runtimes: []});
  const root = new URL('..', import.meta.url).pathname;
  const kept = fs.readdirSync(root, {recursive: true}).filter(name => !/^(out|\.work|\.git|node_modules)(\/|$)/.test(name));
  for (const name of [...files, ...kept]) assert.ok(!/\.(wasm|gz|iso|bin|elf|o)$|(^|\/)(worker|engine|vm|rvemu)\.mjs$/.test(name), name);
});
test('every page says that programs cannot run yet, and asks nothing of other sites', () => {
  const pages = files.filter(name => name.endsWith('.html'));
  assert.equal(pages.length, 12);
  for (const name of pages) {
    const text = fs.readFileSync(name, 'utf8');
    if (!name.includes('on-linux')) assert.match(text, /[Pp]rograms cannot run here yet/, name);
    for (const [, address] of text.matchAll(/(?:src|<link[^>]*href)="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(address), address);
    if (!/chapter-1\/index|on-linux/.test(name)) assert.equal(text.split('Use trusted code only. Keep secrets out').length, 2, name);
    assert.ok(!/ style="|<style|onclick=/.test(text), name);
  }
});
test('the card starts the course, continues it, and knows the end', () => {
  assert.deepEqual(plan([false, false]), {state: 'start', next: 0, count: 0});
  assert.deepEqual(plan([true, false, true, false]), {state: 'continue', next: 1, count: 2});
  assert.deepEqual(plan([true, true]), {state: 'finished', next: null, count: 2});
});
