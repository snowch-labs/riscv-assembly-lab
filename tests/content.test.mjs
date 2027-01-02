import {address, arrived, join} from '../src/programs.mjs';
// SPDX-License-Identifier: MIT
// The rules for lesson text that a machine can check. It needs no runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {COURSE, PROJECT_STEPS, numbered} from '../content/course.mjs';
import {EXIT, WRITE} from '../content/system.mjs';
import {answerTo, missed, solved} from '../src/answer.mjs';
import {ATTEMPTS} from './attempts.mjs';
import {runTrials, trials, verdict} from '../src/check.mjs';

const units = [...COURSE.chapters.flatMap(chapter => [...chapter.lessons.filter(unit => !unit.ready), chapter.task, chapter.practice, chapter.second, chapter.extra].filter(Boolean)), {title: 'Playground', program: COURSE.playground.blank}, ...PROJECT_STEPS, ...COURSE.playground.challenges];
// Every piece of text in a lesson: [where, text]. Programs and patterns are not text.
const SKIP = new Set(['svg', 'program', 'blank', 'change', 'code', 'output', 'source', 'message', 'out', 'mistake', 'folder', 'id', 'file', 'from', 'register', 'registers', 'phase', 'action', 'answer', 'value', 'expect', 'regs', 'name', 'key', 'kind', 'number', 'set', 'holds', 'memory']);
function* texts(item, where) {
  if (typeof item === 'string') yield [where, item];
  else if (Array.isArray(item)) for (const [i, part] of item.entries()) yield* texts(part, `${where}[${i}]`);
  else if (item && typeof item === 'object') for (const [key, part] of Object.entries(item)) if (!SKIP.has(key)) yield* texts(part, `${where}.${key}`);
}
const all = [...texts({...COURSE, repository: 0}, 'course')];
// The files of every chapter, as [name, source].
const content = new URL('../content/', import.meta.url), files = fs.readdirSync(content, {recursive: true}).filter(name => name.endsWith('.mjs') && !['course.mjs', 'system.mjs'].includes(name)).map(name => [name, fs.readFileSync(new URL(name, content), 'utf8')]);

test('inline code names one thing and never starts a sentence', () => {
  assert.ok(all.length > 200);
  for (const [where, text] of all) {
    assert.equal(text.split('`').length % 2, 1, `${where}: a backtick is missing`);
    const alone = /^`[^`]+`$/.test(text);
    for (const [, code] of text.matchAll(/`([^`]+)`/g)) assert.ok(!/[ =()[\]{}|]/.test(code), `${where}: ${code}`);
    const marked = text.replace(/`[^`]+`/g, '\u0001');
    assert.ok(!/\u0001[.,;:]/.test(marked), `${where}: punctuation after code: ${text}`);
    if (!alone) assert.ok(!/(^|[.!?:]\s)\u0001/.test(marked), `${where}: starts with code: ${text}`);
    for (const sentence of marked.split(/(?<=[.!?])\s/)) assert.ok((sentence.match(/\u0001/g) ?? []).length <= 2, `${where}: more than two: ${sentence}`);
  }
});

test('sentences are short, with no dashes for punctuation', () => {
  for (const [where, text] of all) {
    assert.ok(!/[\u2013\u2014;]| - /.test(text), `${where}: ${text}`);
    for (const sentence of text.split(/(?<=[.!?:])\s/)) assert.ok(sentence.split(/\s+/).length <= 26, `${where}: ${sentence.split(/\s+/).length} words: ${sentence}`);
  }
});

test('no part of a lesson is given twice, so none is lost', () => {
  // In JavaScript the last of two equal names wins without a word.
  for (const [name, source] of files) {
    for (const [item] of source.matchAll(/\{(?:value|phase|name): [^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g)) {
      const keys = [...item.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`/g, '0').replace(/^\{|\{[^{}]*\}/g, ' ').matchAll(/(\w+):/g)].map(found => found[1]);
      assert.equal(new Set(keys).size, keys.length, `${name}: ${keys}: ${item.slice(0, 80)}`);
    }
  }
});

test('a phone shows every program line whole', () => {
  // A lesson with no program to change (23.1) shows its program too.
  for (const unit of [...units, ...COURSE.chapters.flatMap(chapter => chapter.lessons.filter(item => item.ready))]) for (const program of [unit.program, unit.fix?.program].filter(Boolean)) {
    assert.ok(program.endsWith('\n') && !program.includes('\t'));
    for (const line of program.split('\n')) assert.ok(line.length <= 33, `${unit.title}: ${line}`);
  }
});

test('every lesson has all its parts', () => {
  for (const chapter of COURSE.chapters) for (const lesson of chapter.lessons.filter(unit => !unit.ready)) {
    const {question, fix} = lesson, where = lesson.key;
    for (const part of ['title', 'objective', 'intro', 'program', 'action', 'question', 'run', 'why', 'tries', 'takeaway', 'fix']) assert.ok(lesson[part]?.length ?? lesson[part], `${where}: ${part}`);
    // One flow in every lesson: Run marks the guess in step 2, and Step shows why in step 3.
    // A lesson without Step (noStep) has Run alone.
    assert.deepEqual([lesson.action, lesson.stepIn, Boolean(lesson.follow), Boolean(lesson.stepOnly)], lesson.noStep ? ['run', undefined, false, false] : ['run', 'why', true, false], `${where}: Run in step 2 and Step in step 3`);
    // Run stops at a line that the program has, and the question is about that moment.
    if (lesson.runTo?.line) assert.ok(lesson.program.split('\n')[lesson.runTo.line - 1]?.trim() && !['end', 'crash', 'build'].includes(question.until) && (!question.line || question.line === lesson.runTo.line), `${where}: runTo`);
    // Until lesson 1.7 a program has lines that a later lesson explains. The lesson marks its own.
    assert.equal(Boolean(lesson.focus?.length), lesson.number.startsWith('1.'), `${where}: focus`);
    for (const {program, focus} of [lesson, lesson.fix]) for (const line of focus ?? []) assert.ok(program.split('\n')[line - 1]?.trim(), `${where}: line ${line} is empty`);
    // The mark goes when the program runs or changes, and the text above the program stays.
    assert.doesNotMatch(JSON.stringify(lesson.intro), /marked line/, `${where}: the text speaks of a mark that goes`);
    assert.ok(lesson.intro.filter(item => !item.picture).length + Boolean(lesson.note) <= 2, `${where}: more than two short things to read before the question`);
    assert.ok(lesson.output || lesson.registers.length, `${where}: nothing to watch`);
    assert.ok(lesson.registers.length <= 4, `${where}: more registers than fit in a row on a phone`);
    assert.equal(question.choices.filter(choice => choice.right).length, 1, where);
    for (const choice of question.choices) assert.ok(choice.head.startsWith(`You chose ${choice.value[0].toLowerCase()}${choice.value.slice(1)}`) || choice.head.startsWith(`You chose ${choice.value}`), `${where}: ${choice.head}`);
    // What a choice shows must not give the answer away.
    for (const choice of question.choices) {
      const shows = choice.output ?? choice.label ?? choice.value;
      assert.ok(choice.output !== undefined || choice.label || /^Line \d+$/.test(choice.value), `${where}: ${choice.value} shows nothing`);
      assert.ok(shows.length < 75 && choice.head && choice.text && shows !== choice.text, `${where}: ${shows}`);
    }
    // Each wrong answer is a mistake that people really make.
    for (const choice of question.choices) assert.equal(Boolean(choice.mistake), !choice.right, `${where}: ${choice.value}`);
    assert.notEqual(fix.program, lesson.program);
    assert.ok(fix.general && fix.pass && fix.hints.length);
    // A program with functions shows both sides of each call, so it may be a little longer. So does a program of several files.
    // A program of threads may have one line more: its `.balign` keeps the data of an atomic instruction aligned.
    assert.ok(lesson.program.split('\n').length <= (['functions', 'working-with-c', 'whole-programs', 'caches', 'fractions', 'address-translation'].includes(chapter.folder) ? 26 : chapter.folder === 'bare-metal' ? 28 : chapter.folder === 'interrupts' ? 37 : chapter.folder === 'pico' ? 88 : chapter.folder === 'pico-led' ? 60 : ['vectors', 'threads'].includes(chapter.folder) ? 22 : 21), `${where}: too long`);
    // The example must not be the answer: that can be copied without a thought.
    for (const change of ATTEMPTS[lesson.key].right) assert.notEqual(change.reduce((text, [from, to]) => text.replace(from, () => to), fix.program), lesson.program, `${where}: the example mends it`);
  }
});

test('hints are for the learner, and never hold the answer', () => {
  for (const unit of units.filter(unit => unit.fix)) if (unit.kind !== 'practice') for (const change of ATTEMPTS[unit.key].right) for (const [, answer] of change) {
    const line = answer.trim().split('\n')[0];
    if (!/\s/.test(line)) continue;
    for (const text of [...unit.fix.hints.flatMap(hint => [hint.text, hint.more ?? '']), unit.fix.general]) assert.ok(!text.replaceAll('`', '').includes(line), `${unit.key}: ${text}`);
  }
});

// The runtime runs threads with no changes of registers, so a program of threads changes numbers in memory only.
test('a program of threads is checked with other numbers in memory only', () => {
  for (const unit of units.filter(unit => unit.fix?.threads)) for (const again of unit.fix.again ?? []) assert.ok(!again.register && !again.lines, `${unit.key}: ${again.name}`);
});

// The page reads a lesson's data as JSON, where a regular expression would become {} and fit every program.
test('a hint names its pattern as text', () => {
  for (const unit of units.filter(unit => unit.fix)) for (const hint of unit.fix.hints) for (const name of ['source', 'message', 'out']) if (hint[name] !== undefined) assert.equal(typeof hint[name], 'string', `${unit.key}: ${name}`);
});

// A learner may have added a line above.
test('a hint names an instruction and not the number of a line', () => {
  // A project's steps too.
  for (const {key: id, fix} of [...COURSE.chapters.flatMap(chapter => [...chapter.lessons.filter(unit => !unit.ready), chapter.task, chapter.practice, chapter.second].filter(Boolean)), ...PROJECT_STEPS]) for (const text of [...fix.hints.flatMap(hint => [hint.text, hint.more ?? '']), fix.general]) assert.ok(!/\blines? \d/i.test(text), `${id}: ${text}`);
});

test('a goal shows what Output should show as a block, and never in a sentence', () => {
  const shows = units.filter(unit => unit.fix?.expect.out);
  assert.ok(shows.length > 1);
  for (const {key, fix} of shows) {
    assert.ok(fix.goal.some(item => item.code === fix.expect.out), key);
    assert.match(fix.general, /exactly this:$/, `${key}: the page shows the block under this text`);
    for (const item of fix.goal) if (typeof item === 'string') assert.ok(!fix.expect.out.split('\n').some(line => item.includes(line)), `${key}: ${item}`);
  }
});

test('every program to mend has an answer to show, with one sentence on why', () => {
  for (const {key, fix} of units.filter(unit => unit.fix)) {
    let text = fix.program;
    for (const [from, to] of fix.solution.change) { assert.equal(text.split(from).length, 2, `${key}: ${from}`); text = text.replace(from, () => to); }
    assert.equal(solved(fix), text);
    assert.equal(fix.solution.why.match(/[.!?](\s|$)/g).length, 1, `${key}: ${fix.solution.why}`);
    const {lead, code} = answerTo(fix);
    for (const line of code.split('\n')) assert.ok(line.length <= 33, `${key}: ${line}`);
    assert.equal(/Other programs can pass too/.test(lead), Boolean(fix.whole) || /# (Your code|Write your program) here/.test(fix.program), key);
  }
});

test('an answer uses only instructions that the learner has met', () => {
  const ops = source => [...source.matchAll(/^\s+([a-z][\w.]*)\s/gm)].map(found => found[1]);
  // What a page shows before its answer: the programs, and instructions named in the text.
  // Hints do not count: not every learner sees them. More practice is optional, so later pages do not count on it.
  const shown = unit => [...ops([unit.program ?? '', unit.fix?.program ?? ''].join('\n')), ...[...texts({...unit, fix: {...unit.fix, solution: 0, pass: 0, hints: 0}}, '')].flatMap(([, text]) => [...text.matchAll(/`([a-z][\w.]*)`/g)].map(found => found[1]))];
  const met = new Set(), check = (unit, known) => {
    for (const op of ops(solved(unit.fix))) assert.ok(known.has(op), `${unit.key}: ${op} is new`);
  };
  for (const chapter of COURSE.chapters) {
    for (const unit of [...chapter.lessons.filter(unit => !unit.ready), chapter.task].filter(Boolean)) { for (const op of shown(unit)) met.add(op); check(unit, met); }
    for (const unit of [chapter.practice, chapter.second].filter(Boolean)) check(unit, new Set([...met, ...shown(unit)]));
    // A project needs only what its part and the parts before have shown: checked at the last written chapter of its part.
    const written = part => COURSE.plan[part].chapters.filter(({folder}) => COURSE.chapters.some(item => item.folder === folder)).at(-1)?.folder;
    for (const project of COURSE.projects) if (written(project.part) === chapter.folder) for (const step of project.steps) check(step, met);
    // The challenges need only Chapter 1.
    if (chapter.number === 1) for (const unit of COURSE.playground.challenges) check(unit, new Set([...met, ...shown(unit)]));
  }
});

test('the answer says where its lines go', () => {
  const to = (...change) => answerTo({program: 'a\nb\nc\nd\ne\n', solution: {change}});
  assert.deepEqual(to(['b', 'B']), {lead: 'In the program you were given, line 2 should be:', code: 'B'});
  assert.deepEqual(to(['b\nc', 'c\nb']), {lead: 'In the program you were given, lines 2 and 3 should be:', code: 'c\nb'});
  assert.deepEqual(to(['b', 'B'], ['d', 'D']), {lead: 'In the program you were given, lines 2 to 4 should be:', code: 'B\nc\nD'});
  assert.deepEqual(to(['b', 'b\nx']), {lead: 'In the program you were given, this line goes after line 2:', code: 'x'});
  assert.deepEqual(to(['b', 'x\ny']), {lead: 'In the program you were given, these lines go in place of line 2:', code: 'x\ny'});
});

test('only a changed program that is wrong counts as a try', () => {
  const given = 'a\n';
  let work = {};
  const run = source => work = missed(work, source, given);
  assert.equal(run('a').misses, 0);
  assert.equal(run('b').misses, 1);
  assert.equal(run('b\n').misses, 1);
  assert.equal(run('c').misses, 2);
  // Back to the program as given: that is a change too.
  assert.equal(run('a').misses, 3);
});

test("the system's numbers are in one place", () => {
  for (const [name, source] of files) assert.ok(!new RegExp(`a7, (${WRITE}|${EXIT})\\b`).test(source), name);
});

test('numbers follow the order, and saved work does not depend on it', () => {
  const keys = units.map(unit => unit.key).filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
  for (const chapter of COURSE.chapters) assert.ok(!/\d/.test(chapter.folder), `${chapter.folder}: a folder with a number in it goes wrong when a chapter moves or is split`);
  for (const chapter of COURSE.chapters) for (const [i, lesson] of chapter.lessons.entries()) {
    assert.equal(lesson.number, `${chapter.number}.${i + 1}`);
    assert.ok(!/\d/.test(lesson.id), `${lesson.id}: a name with a number in it goes wrong when lessons move`);
  }
  // Text names a lesson as {name}. A number that somebody typed would stay behind.
  for (const [name, source] of files) assert.ok(!/[Ll]essons? \d/.test(source), name);
});

test('no two lessons have the same name, and each chapter has a task of its own', () => {
  const lesson = id => ({id, intro: ['See lesson {add}.']}), chapter = (number, ...names) => ({number, folder: `chapter-${number}`, lessons: names.map(lesson), task: lesson('task')});
  const make = (...chapters) => numbered({playground: {challenges: []}, chapters}).chapters;
  assert.throws(() => make(chapter(1, 'add'), chapter(2, 'loop', 'add')), /Two lessons are called add: 1\.1 and 2\.2/);
  assert.throws(() => make(chapter(1, 'add', 'task')), /Two pages of chapter 1 are called task/);
  const [one, two] = make(chapter(1, 'add'), chapter(2, 'loop'));
  assert.deepEqual([one.task.key, two.task.key, two.task.intro[0]], ['chapter-1/task', 'chapter-2/task', 'See lesson 1.1.']);
  assert.deepEqual(units.filter(unit => unit.fix).map(unit => unit.key).sort(), Object.keys(ATTEMPTS).sort(), 'every program to mend has its attempts, and none is left over');
});

test('programs from a file join the learner\'s own programs in the playground, and none is lost', () => {
  const program = (id, name, source, more) => ({id, name, source, ...more}), text = (programs, done = [], open = null) => JSON.stringify({open, programs, done});
  const here = text([program('a', 'Mine', '1'), program('b', 'Count', '2', {challenge: 'count'})], ['count'], 'a');
  const inFile = text([program('a', 'Mine', '9'), program('x', 'Other', '1'), program('y', 'Count', '3', {challenge: 'count'}), program('z', 5, '4')], ['count', 'sum'], 'y');
  const joined = JSON.parse(join(here, inFile));
  assert.deepEqual(joined.programs.map(({name, source}) => [name, source]), [['Mine', '1'], ['Count', '2'], ['Mine (2)', '9'], ['Count (2)', '3']]);
  assert.equal(new Set(joined.programs.map(({id}) => id)).size, 4);
  assert.deepEqual(joined.programs.map(({challenge}) => challenge), [undefined, 'count', undefined, undefined]);
  assert.deepEqual([joined.open, joined.done], ['a', ['count', 'sum']]);
  assert.equal(JSON.parse(join('{"programs":[null,{"id":"a"}]}', inFile)).programs.length, 5);
  // The same file a second time changes nothing, and neither does a damaged one.
  assert.equal(join(JSON.stringify(joined), inFile), JSON.stringify(joined));
  for (const bad of ['', '{', '{}', 'null']) assert.equal(join(here, bad), here);
});

test('Manuals: every entry is whole, and knows each instruction that the course uses', async () => {
  const {CALLS, REFERENCE, lines, trial} = await import('../content/manuals.mjs'), {callReference} = await import('../src/shell/manuals.mjs');
  callReference(REFERENCE);
  const flat = text => text.replace(/^ +/gm, '');
  for (const call of CALLS) {
    const {id, what, note = '', example, find} = call;
    assert.ok(find.test(example), `${id}: the example shows it`);
    if (id !== 'ecall' && id !== 'mret') assert.ok(flat(trial(call)).includes(flat(example)), `${id}: the program that the tests run holds the example`);
    for (const text of [what, note]) assert.ok(text.split(/(?<=[.:])\s/).every(line => line.split(' ').length <= 20), `${id}: ${text}`);
  }
  const known = new Set(CALLS.map(({id}) => id));
  for (const unit of [...COURSE.chapters.flatMap(chapter => [...chapter.lessons.filter(unit => !unit.ready), chapter.task, chapter.practice, chapter.second].filter(Boolean)), ...PROJECT_STEPS, ...COURSE.playground.challenges])
    for (const [, word] of `${unit.program ?? ''}\n${unit.fix.program}\n${solved(unit.fix)}`.matchAll(/^\s*(?:\w+:[ \t]*)?(\.?[a-z][a-z0-9.]*)(?=\s|$)/gm))
      assert.ok(known.has(word), `${unit.key ?? unit.id}: ${word} is not in content/manuals.mjs`);
  // Every lesson lists what its own program uses.
  for (const unit of COURSE.chapters.flatMap(chapter => chapter.lessons.filter(unit => !unit.ready))) assert.deepEqual(REFERENCE.lessons[unit.key], CALLS.filter(({find}) => find.test(lines(unit))).map(({id}) => id), unit.key);
});

test('a program goes to the playground with the part of the lesson that it stands in', () => {
  const link = {getAttribute: () => '../../playground/'}, source = 'li t0, 1 # 50% & "mine"\n', way = fixing => arrived('#' + address(link, 'first-programs/add', source, fixing).split('#')[1]);
  assert.deepEqual(way(false), {from: 'first-programs/add', source});
  assert.deepEqual(way(true), {from: 'first-programs/add', source, part: 'fix'});
  assert.equal(arrived(''), null);
});

test('the words about a run name the table of instructions only where the page has it', () => {
  for (const unit of COURSE.chapters.flatMap(chapter => chapter.lessons.filter(unit => !unit.ready))) {
    if (/number of each instruction/.test(unit.run ?? '')) assert.ok(unit.instructions, unit.id);
  }
});

// On a real processor an atomic instruction at an address that is not a multiple of its size traps, and Linux
// ends the program. The emulator runs it, so only the source can show it. Each label that an `la` puts in the
// address register of an atomic instruction must follow a `.balign` of its size, with whole numbers between.
// When another instruction makes that address, such as an `addi`, every label of the data must be so.
// It checks where the labels stand, not a number that an instruction adds to them.
function misaligned(source) {
  const sizes = new Map();
  for (const [, , width, register] of source.matchAll(/^\s*(?:\w+:\s*)?(amo\w+|lr|sc)\.([wd])\b[^\n#]*\(\s*(\w+)\s*\)/gm)) sizes.set(register, Math.max(sizes.get(register) ?? 0, width === 'd' ? 8 : 4));
  const BYTES = {'.byte': 1, '.half': 2, '.word': 4, '.dword': 8}, at = new Map();
  let offset = null, data = false;
  for (const line of source.split('\n').map(text => text.replace(/#.*/, '').trim())) {
    if (/^\.(data|text|rodata|bss|section)\b/.test(line)) { offset = null; data = !/^\.(text|section\s+\.text)\b/.test(line); continue; }
    const [, label, rest = ''] = /^(?:(\w+):)?\s*(.*)$/.exec(line);
    if (label && data) at.set(label, offset && {...offset});
    const [, directive, args = ''] = /^(\.\w+)\s*(.*)$/.exec(rest) ?? [];
    if (!directive || offset === null && directive !== '.balign') continue;
    if (directive === '.balign') offset = {align: Number(args), bytes: 0};
    else if (BYTES[directive]) offset.bytes += BYTES[directive] * args.split(',').length;
    else if (directive === '.zero' || directive === '.space') offset.bytes += Number(args);
    else offset = null;
  }
  const wrong = (label, size) => { const place = at.get(label); return !place || place.align % size !== 0 || place.bytes % size !== 0; };
  const loaded = [...source.matchAll(/\bla\s+(\w+)\s*,\s*(\w+)/g)];
  const found = loaded.filter(([, register, label]) => sizes.has(register) && wrong(label, sizes.get(register))).map(([, , label]) => label);
  const made = Math.max(0, ...[...sizes].filter(([register]) => !loaded.some(([, name]) => name === register)).map(([, size]) => size));
  return [...new Set([...found, ...(made ? [...at.keys()].filter(label => wrong(label, made)) : [])])];
}

test('the data of an atomic instruction stands at an address that is a multiple of its size', async () => {
  assert.deepEqual(misaligned('.data\ncount: .dword 0\n.text\n    la t0, count\n    amoadd.d t1, t1, (t0)\n'), ['count']);
  assert.deepEqual(misaligned('.data\n.balign 8\nlock: .word 0\ncount: .dword 0\n.text\n    la t0, count\n    amoadd.d t1, t1, (t0)\n'), ['count']);
  assert.deepEqual(misaligned('.data\n.balign 8\nlock: .dword 0\ncount: .dword 0, 0\n.text\n    la t0, count\n    lr.d t1, (t0)\n'), []);
  assert.deepEqual(misaligned('.data\n.balign 4\ncount: .word 0\n.text\n    la t0, count\n    amoswap.w.aq t1, t1, (t0)\n'), []);
  assert.deepEqual(misaligned('.data\n.balign 8\nnew: .word 1\ndone: .dword 0\n.text\n    la t0, new\n    addi t2, t0, 4\n    amoswap.d.rl x0, t1, (t2)\n'), ['done']);
  assert.deepEqual(misaligned('.data\n.balign 8\na: .word 0\ncount: .dword 0\nb: .word 0\n.text\n    la t0, count\n    amoadd.d t1, t1, (t0)\n'), ['count']);
  assert.deepEqual(misaligned('.data\n.balign 8\ncount: .dword 0\nflag: .word 0\n.text\n    la t0, count\n    amoadd.d t1, t1, (t0)\n'), []);
  assert.deepEqual(misaligned('.data\n.balign 8\nnew: .dword 1\ndone: .dword 0\n.text\n    la t0, new\n    addi t2, t0, 8\n    amoswap.d.rl x0, t1, (t2)\n'), []);
  const {CALLS, trial} = await import('../content/manuals.mjs'), {ENDING} = await import('../content/system.mjs');
  const apply = (source, change) => change.reduce((text, [from, to]) => text.replace(from, () => to), source);
  const programs = [...CALLS.map(call => [call.id, trial(call)])];
  for (const unit of units.filter(unit => unit.fix || unit.program)) {
    const known = ATTEMPTS[unit.key] ?? {tries: [], right: []};
    if (unit.program) programs.push([unit.key ?? unit.title, unit.program], ...(known.tries ?? []).map(({change}) => [`${unit.key}, a try`, apply(unit.program, change)]));
    if (unit.fix) programs.push([unit.key, unit.fix.program], [`${unit.key}, the answer`, solved(unit.fix)], ...(known.right ?? []).map(change => [`${unit.key}, a right attempt`, apply(unit.fix.program, change)]));
  }
  assert.ok(programs.filter(([, source]) => /\b(amo\w+|lr|sc)\.[wd]\b/.test(source)).length > 30);
  for (const [where, source] of programs) assert.deepEqual(misaligned(source.replace(ENDING, '')), [], where);
});

// A Stop during the check of a program of threads ends any trial, and the trials after it never run.
test('a check that was stopped says so, wherever it stopped', async () => {
  const fix = COURSE.projects.find(project => project.steps.some(step => step.fix.threads)).steps[0].fix, all = trials(fix).trials.length;
  const done = {end: {status: 0}, regs: [], memory: []}, stopped = {end: {stopped: true}};
  let asked = 0;
  const ask = async (name, {trials: list}) => { asked++; return list.map((_, i) => asked === 1 && i === 1 ? stopped : done); };
  const results = await runTrials(ask, fix);
  assert.equal(asked, 1, 'the orders are not asked for after a Stop');
  assert.equal(verdict(fix, fix.program, results).phase, 'stopped');
  assert.equal(verdict(fix, fix.program, [...Array(all - 1).fill(done), stopped]).phase, 'stopped');
  assert.equal(verdict(fix, fix.program, Array(all - 3).fill(done)).phase, 'stopped');
});

test('chapter 9 shows no recorded compiler output and says it runs no C compiler (CDG-203)', () => {
  const chapter = COURSE.chapters.find(item => item.folder === 'working-with-c');
  const pages = [...chapter.lessons, chapter.task, chapter.practice];
  assert.equal(pages.length, 5);
  for (const page of pages) {
    const words = JSON.stringify(page);
    assert.doesNotMatch(words, /Recorded|clang 18|compiled/i, `${page.key}: the page offers the lines as a compiler's output`);
    assert.ok(words.includes('This page runs no C compiler.'), `${page.key}: the page does not say it runs no C compiler`);
  }
  for (const [name, source] of files.filter(([name]) => name.startsWith('working-with-c'))) assert.doesNotMatch(source, /Recorded|clang 18|compiled/i, name);
});
