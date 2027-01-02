import fs from 'node:fs';
// node plans/pico-part/tools/c-on-model.mjs O2 O0, from the repository's root, with blink-O2.s and blink-O0.s in D.
const D = process.env.D ?? '.work/ctest';
const R = process.cwd();
const {open} = await import(R + '/tests/runtime.mjs');
const {pico, trial} = await import(R + '/src/pico.mjs');
const {program} = await import(R + '/src/files.mjs');
const {SETUP_LED} = await import(R + '/content/pico/setup.mjs');
const {uf2} = await import(R + '/src/uf2.mjs');
const real = await open(R + '/.work/release6'), board = pico().over((name, data) => real[name](data));
for (const level of process.argv.slice(2)) {
  const c = fs.readFileSync(D + `/blink-${level}.s`, 'utf8');
  const main = '#file main.s\n.text\n.globl _start\n_start:\n    call setup\n    call blink\nstop:\n    j stop\n';
  const source = main + `#file blink.s\n${c}` + SETUP_LED;
  const built = await board('build', program(source, 'pico2'));
  console.log(level, 'build ok:', built.ok, built.ok ? '' : built.out);
  if (!built.ok) continue;
  const t0 = Date.now(), r = trial(built.image, {}, 40_000_000);
  console.log(level, 'model:', JSON.stringify({led: r.board.led, changes: r.board.changes, gap: r.board.gap, end: r.end}), `${Date.now() - t0} ms`);
  const file = uf2(built.image);
  if (file.bytes || file.data || file instanceof Uint8Array) fs.writeFileSync(D + `/blink-c-${level}.uf2`, file.bytes ?? file.data ?? file);
  console.log(level, 'uf2 keys:', Object.keys(file).join(','));
}
process.exit(0);
