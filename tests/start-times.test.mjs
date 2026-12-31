// SPDX-License-Identifier: MIT
// The start times in the Code runner panel, with a stand-in runtime and a clock that the
// tests move. The code runner is the shared one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {machineBackend} from '../src/shell/backends.mjs';
import {CodeRunner} from '../src/shell/code-runner.mjs';
import {machine} from '../src/machine.mjs';
import {middle, seconds, startTimes} from '../src/start-times.mjs';

const store = () => { const kept = new Map(); return {getItem: name => kept.get(name) ?? null, setItem: (name, text) => { kept.set(name, String(text)); }}; };
const HERE = {storage: true, keep: true, kept: {files: 27}}, NOT_HERE = {...HERE, kept: {files: 0}};

// One opening of a page. `takes` is how long the machine needs to start, and `asks` is what the runtime says it has.
function open(tab, {version = 'v1', takes = 900, asks = HERE, storage = () => tab} = {}) {
  let clock = 0, times;
  const now = () => clock, frame = {
    retry: async () => {}, onEvent: () => () => {},
    call: async name => { if (name === 'start') clock += takes; return name === 'hello' ? {features: ['assembly', 'interrupt', 'memory'], ...asks} : name === 'usage' ? {total: {files: 28}} : {}; },
  };
  const runner = new CodeRunner({now, later: () => 0, cancel() {}, makeWorker: machineBackend(() => machine(async () => frame, times))});
  runner.configure('', {});
  times = startTimes({runner, version, storage, now});
  const run = (outcome = 'done', lasts = 400) => new Promise(done => runner.execute({}, '', {type: 'run', task: async () => { clock += lasts; return outcome; }}, reply => { if (!reply.stage) setImmediate(done); }));
  const start = () => new Promise(done => { runner.addEventListener('change', () => { if (!runner.busy) done(); }); runner.start(); });
  return {run, start, stop: () => runner.release(), said: () => times.said};
}
const openings = async (tab, list, more) => { for (const takes of list) await open(tab, {takes, ...more}).run(); };

test('five openings give the middle of both times, and a sixth pushes the first one out', async () => {
  const tab = store();
  await openings(tab, [900, 3000, 700, 1000]);
  assert.deepEqual(open(tab).said(), {count: 4, of: 5});
  await openings(tab, [800]);
  assert.deepEqual(open(tab).said(), {count: 5, of: 5, ready: 900, result: 1300});
  await openings(tab, [2000]);
  assert.deepEqual(open(tab).said(), {count: 5, of: 5, ready: 1000, result: 1400});
  assert.equal(middle([5, 1, 4, 2, 10]), 4);
});
test('only the first run of a page counts, and only when it started the machine', async () => {
  const tab = store(), none = {count: 0, of: 5};
  const panel = open(tab); await panel.start(); await panel.run();
  assert.deepEqual(panel.said(), none, 'started from the panel');
  const early = open(tab), started = early.start(); await early.run(); await started;
  assert.deepEqual(early.said(), none, 'Run while the panel starts it');
  const broken = open(tab); await broken.run('build-failed'); await broken.run();
  assert.deepEqual(broken.said(), none, 'the first program did not build');
  const twice = open(tab); await twice.run(); await twice.run(); twice.stop(); await twice.run();
  assert.deepEqual(twice.said(), {count: 1, of: 5}, 'a second run and a second start');
});
test('an opening that had to download does not count', async () => {
  const tab = store();
  await openings(tab, [9000], {asks: NOT_HERE}); await openings(tab, [9000], {asks: {...HERE, kept: {files: 26}}});
  assert.deepEqual(open(tab).said(), {count: 0, of: 5});
  // Where nothing is kept, the runtime cannot tell. Then the first opening in this tab is left out.
  for (const asks of [{...NOT_HERE, storage: false}, {...NOT_HERE, keep: false}]) {
    const other = store();
    await openings(other, [9000, 900], {asks});
    assert.deepEqual(open(other).said(), {count: 1, of: 5});
  }
});
test('another version of the runtime starts from nothing', async () => {
  const tab = store();
  await openings(tab, [1, 2, 3, 4, 5]);
  assert.deepEqual(open(tab, {version: 'v2'}).said(), {count: 0, of: 5});
  assert.equal(open(tab).said().count, 5);
});
test('without storage there is nothing to show, and programs run', async () => {
  for (const storage of [() => { throw Error('refused'); }, () => ({getItem: () => null, setItem() { throw Error('full'); }})]) {
    const page = open(null, {storage});
    assert.equal(page.said(), null);
    await page.run();
    assert.equal(page.said(), null);
  }
});
test('a time over a limit never shows as the limit', () => {
  assert.deepEqual([870, 2000, 2004, 2960].map(seconds), ['0.9 s', '2.0 s', '2.1 s', '3.0 s']);
});
