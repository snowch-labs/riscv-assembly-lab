// SPDX-License-Identifier: MIT
// Breaks each answer of a chapter in many small ways, checks each broken program as the page does, and writes every
// hint that the page would give, so that a person can read them all.
//   RISCV_RELEASE=DIR node tests/hints.mjs pico OUT
// pico is a word of the pages' keys; OUT is a folder for one file of hints a page. Each line of a file is
// the change, then pass or the phase and the hint, with `usual` where the page has no hint of its own.
import fs from 'node:fs';
import path from 'node:path';
import {COURSE, PROJECT_STEPS} from '../content/course.mjs';
import {buildHint, runTrials, verdict} from '../src/check.mjs';
import {buildHelp, filesHelp} from '../src/messages.mjs';
import {program, split} from '../src/files.mjs';
import {size} from '../src/instructions.mjs';
import {pico} from '../src/pico.mjs';
import {ATTEMPTS} from './attempts.mjs';
import {open} from './runtime.mjs';

const [word = 'pico', out = '.work/hints'] = process.argv.slice(2);
const units = [...COURSE.chapters.flatMap(chapter => [...chapter.lessons.filter(unit => !unit.ready), chapter.task, chapter.practice, chapter.second].filter(Boolean)), ...PROJECT_STEPS]
  .filter(unit => unit.key.includes(word) && unit.fix);
const apply = (source, change) => change.reduce((text, [from, to]) => text.replace(from, () => to), source);

// The small ways to break a program: each line of the main file left out, each register and number and branch
// changed, and each line of `setup.s` left out. Only lines that are instructions change.
function* broken(source) {
  const lines = source.split('\n');
  let file = '';
  for (const [i, line] of lines.entries()) {
    if (line.startsWith('#file ')) { file = line.slice(6); continue; }
    const text = line.replace(/#.*/, '').trim();
    if (!text || text.endsWith(':') || text.startsWith('.')) continue;
    const at = (to, why) => ({name: `${file} line ${i + 1} ${why}: ${text} -> ${to === null ? '(nothing)' : to.replace(/#.*/, '').trim()}`, source: [...lines.slice(0, i), ...to === null ? [] : [to], ...lines.slice(i + 1)].join('\n')});
    yield at(null, 'left out');
    if (file === 'setup.s' || file === 'fifo.s') continue;
    const swaps = [[/\bbeq\b/, 'bne'], [/\bbne\b/, 'beq'], [/\bbltu\b/, 'bgeu'], [/\bsw\b/, 'sb'], [/\blw\b/, 'lbu'], [/\bt0\b/, 't1'], [/\bt1\b/, 't0'], [/\bt2\b/, 't1'], [/\ba0\b/, 'a1'], [/\ba1\b/, 'a2'], [/\ba2\b/, 'a1'], [/\ba3\b/, 'a4'], [/\ba4\b/, 'a3'], [/\bs0\b/, 't0'],
      [/\bmret\b/, 'ret'], [/\bcsrs\b/, 'csrc'], [/\bx0\b/, 't0'], [/0x28\b/, '0x18'], [/0x18\b/, '0x20'], [/0x20\b/, '0x18'], [/0xd0000028\b/, '0xd0000018'], [/0xd0000018\b/, '0xd0000028'], [/0xd0000020\b/, '0xd0000028'],
      [/0x1b8\b/, '0x1bc'], [/0x1bc\b/, '0x1b8'], [/0x1b0\b/, '0x1b8'], [/0x80000007\b/, '7'], [/0x8000000b\b/, '11'], [/1 << 25\b/, '1 << 24'], [/1 << 30\b/, '1 << 31'], [/, 15$/, ', 14'],
      [/\b(\d{3,})\b/, match => String(Number(match) * 10)], [/\b(\d{3,})\b/, match => String(Math.max(1, Math.floor(Number(match) / 10)))], [/, -1$/, ', -2'], [/\b0x880\b/, '0x80'], [/\b0x880\b/, '0x800']];
    for (const [find, to] of swaps) if (find.test(line)) yield at(line.replace(find, to), 'changed');
  }
}

const engine = await open(process.env.RISCV_RELEASE);
fs.mkdirSync(out, {recursive: true});
for (const unit of units) {
  const presses = unit.board?.presses ?? unit.presses ?? null, board = pico({presses: () => presses}).over((name, data) => engine[name](data));
  const ask = unit.machine === 'pico2' ? board : (name, data) => engine[name](data);
  const answers = (ATTEMPTS[unit.key]?.right ?? [unit.fix.solution.change]).map(change => apply(unit.fix.program, change));
  const rows = [];
  for (const [n, answer] of answers.entries()) for (const {name, source} of [{name: '(the answer)', source: answer}, ...broken(answer)]) {
    const built = await ask('build', program(source, unit.machine)), files = split(source);
    let outcome;
    if (!built.ok) outcome = {pass: false, phase: 'build', text: buildHint(unit.fix, source, built) ?? (files ? filesHelp(files, built) : buildHelp(source, built)).text};
    else outcome = verdict(unit.fix, source, await runTrials(ask, unit.fix), undefined, size(built.code));
    rows.push(`answer ${n + 1}\t${name}\t${outcome.pass ? 'PASS' : `${outcome.phase}${outcome.usual ? ' (usual)' : ''}\t${outcome.text}${outcome.more ? ` | more: ${outcome.more}` : ''}`}`);
  }
  fs.writeFileSync(path.join(out, `${unit.key.replaceAll('/', '-')}.tsv`), rows.join('\n') + '\n');
  console.log(unit.key, rows.length);
}
process.exit(0);
