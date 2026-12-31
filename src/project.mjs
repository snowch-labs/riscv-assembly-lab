// SPDX-License-Identifier: MIT
// A project at the end of a part: one program that the learner builds in steps. Each step has
// its own goal, hints and check. The editor and the run stand in the step that the learner is
// at, and go with the learner. Without a runtime the page stays as it is: text, all open.
import {available, mountRunner} from './machine.mjs';
import {advice, buildHint, runTrials, verdict} from './check.mjs';
import {missed} from './answer.mjs';
import {forget, key, read, write} from './records.mjs';
import {feedback, fitBox, lookAt, mountAnswer, mountWorkbench} from './workbench.mjs';
import {where} from './files.mjs';
import {size} from './instructions.mjs';
import {modelOf, record as recordRun, summary} from './model.mjs';

const article = document.querySelector('article[data-lesson]');
const $ = name => article.querySelector(`[data-${name}]`);
const {key: id, machine, steps, memory} = JSON.parse($('lesson-data').textContent), last = steps.length - 1;
const code = $('code'), given = code.defaultValue, same = (a, b) => a.trimEnd() === b.trimEnd();
const items = [...article.querySelectorAll('.project-steps>.step')], titles = items.map(item => item.querySelector('.step-title button')), bodies = items.map(item => item.querySelector('.step-body'));

// stage: the step that the learner is at. base: the program with which that step began.
// passed: the program that passed the step, until the learner goes on.
const FIRST = {source: given, stage: 0, base: given, passed: null, done: false, misses: 0, tried: undefined, shown: false};
function workIn(stored) {
  const work = {...FIRST};
  for (const name of ['source', 'base', 'passed', 'tried']) if (typeof stored[name] === 'string') work[name] = stored[name];
  for (const name of ['done', 'shown']) if (stored[name] === true) work[name] = true;
  if (Number.isSafeInteger(stored.misses) && stored.misses > 0) work.misses = stored.misses;
  if (Number.isSafeInteger(stored.stage)) work.stage = Math.min(Math.max(stored.stage, 0), last);
  return work;
}
const record = workIn(read(id));
// Whether this page's work is in the browser's storage.
let stored = Object.keys(read(id)).length > 0;
// The record as this page last read or wrote it. Another tab may have gone further since then, or
// may have started again: then its work counts, and this page takes it in.
let seen = JSON.stringify(read(id));
const far = ({done, stage, passed}) => 100 * done + 2 * stage + (passed !== null);
function news() {
  const now = read(id), text = JSON.stringify(now), cleared = stored && !Object.keys(now).length;
  if (text === seen) return false;
  seen = text;
  if (!cleared && far(workIn(now)) <= far(record)) return false;
  Object.assign(record, workIn(now));
  stored = !cleared;
  return true;
}
const fix = () => steps[record.stage].fix;
const worthKeeping = () => record.stage > 0 || record.done || record.misses > 0 || record.passed !== null || !same(code.value, given);

let bench = null, answer, wait;
const told = new Set();                  // the hints that this page has given

function save(say = false) {
  if (news()) { enter(); return; }
  record.source = code.value;
  if (!worthKeeping() && !stored) return;
  const kept = write(id, record), note = $('storage');
  if (kept) { stored = true; seen = JSON.stringify(read(id)); }
  note.classList.toggle('is-problem', !kept);
  if (!kept) note.textContent = 'This browser does not keep your changes. Copy your program before you leave.';
  else if (say) note.textContent = 'Your changes are kept in this browser.';
}
const unfold = (i, open) => { bodies[i].hidden = !open; titles[i].setAttribute('aria-expanded', String(open)); };
function draw() {
  const {stage, passed, done} = record, onward = passed !== null && stage < last;
  for (const [i, item] of items.entries()) {
    const is = done || i < stage || i === stage && passed !== null;
    item.classList.toggle('is-done', is);
    item.querySelector('.step-result').textContent = is ? 'Done' : '';
    if (i === stage) titles[i].setAttribute('aria-current', 'step'); else titles[i].removeAttribute('aria-current');
  }
  answer.draw(fix(), {...record, done: passed !== null});
  $('reset').hidden = same(code.value, passed ?? record.base);
  $('run').classList.toggle('primary', !onward && !(done && stage === last));
  $('next-step').hidden = !onward;
  $('next-step').textContent = `Go to step ${stage + 2}`;
  $('done').hidden = !(done && stage === last);
}
// The editor and the run go to the step in `record`, and only that step is open.
function enter() {
  bodies[record.stage].append($('project-bench'));
  // A step with registers for fractions gives each box room for 17 digits and their bits.
  $('registers')?.classList.toggle('has-floats', steps[record.stage].registers.some(name => /^f(?:[ast]\d+|\d+)$/.test(name)));
  for (const i of steps.keys()) unfold(i, i === record.stage);
  $('fix-feedback').hidden = true;
  answer.box.hidden = true;
  bench.load(record.source, String(record.stage));
  if (record.passed !== null) { feedback($('fix-feedback'), true, `Step ${record.stage + 1} done.`, fix().pass); $('fix-feedback').hidden = false; }
  draw();
}
function goOn() {
  if (bench.busy || record.passed === null) return;
  if (news()) { enter(); return; }
  // What the learner has typed since the pass goes along. Undo brings back the program that passed.
  Object.assign(record, FIRST, {stage: record.stage + 1, base: record.passed, source: code.value, done: record.done});
  told.clear();
  enter(); save();
  const title = titles[record.stage];
  title.focus({preventScroll: true});
  title.scrollIntoView({block: 'start', behavior: 'instant'});
}
// A step about the model processor (Part 4) goes through a program that ended as it should once more,
// one instruction at a time, to record what ran. The model works out the cycles, and the panel shows them.
async function modelled(result, ask) {
  const rules = steps[record.stage].model;
  if (!rules || result.end?.status === undefined || !bench.build) { bench.model(null); return null; }
  const {ran, cut, ending, next} = await recordRun(ask, bench.build, code.value), found = {model: modelOf(ran, next, rules), cut, ending};
  bench.model(found);
  return found;
}
function miss(source) { Object.assign(record, missed(record, source, record.base)); save(); draw(); }
function startAgain() {
  if (bench.busy) { wait.textContent = 'Wait until the program has ended. Then start again.'; return; }
  if (worthKeeping() && !confirm('Start this project again? This clears your program and the done marks of its steps. The lessons stay as they are.')) return;
  forget(id);
  stored = false;
  seen = JSON.stringify(read(id));
  Object.assign(record, FIRST);
  told.clear();
  bench.forget();
  $('storage').textContent = wait.textContent = '';
  enter();
  const title = article.querySelector('h1');
  title.tabIndex = -1;
  title.focus({preventScroll: true});
  scrollTo(0, 0);
}
const quiet = (words, act) => {
  const node = Object.assign(document.createElement('button'), {type: 'button', className: 'lesson-quiet', textContent: words}), line = document.createElement('p');
  node.addEventListener('click', act);
  line.className = 'lesson-again';
  line.append(node);
  return line;
};

function mount() {
  const box = $('fix-feedback');
  // A project for the Pico 2 runs on the model of the board. Run presses the button at the times that the step names.
  bench = mountWorkbench(article, {machine, name: id.split('/').at(-1), presses: () => steps[record.stage].presses, csrs: () => steps[record.stage].csrs ?? [], registers: () => steps[record.stage].registers, memory, vectors: () => fix().vectors ?? [], instructions: () => fix().instructions, threads: () => fix().threads ?? null, closes: true, on: {
    busy() { if (!bench || bench.busy) return; wait.textContent = ''; if (news()) enter(); },
    start() { box.hidden = true; draw(); },
    edited() { save(true); draw(); },
    buildFailed(source, reply, help) {
      // A program of several files names the file of the line. A step that has passed stays done.
      const place = help.file && help.line ? `Look at ${where(help.line, help.file)}.` : lookAt(help.line);
      const head = record.passed !== null ? `Step ${record.stage + 1} is done, but this program does not pass its check.${place ? ` ${place}` : ''}` : place;
      feedback(box, false, head, buildHint(fix(), source, reply) ?? help.text);
      box.hidden = false;
      miss(source);
      return true;
    },
    async ended(result, ask) {
      const found = await modelled(result, ask);
      if (result.ran !== undefined || result.end.stopped) return;
      // A step with a goal on its size counts the bytes of the program that was built.
      const outcome = verdict(fix(), code.value, await runTrials(ask, fix()), found && summary(found.model, found.cut), bench.build?.code && size(bench.build.code));
      // A program that is changed after its step has passed does not take the pass away.
      const head = !outcome.pass ? record.passed !== null ? `Step ${record.stage + 1} is done, but this program does not pass its check.` : 'Not right yet.' : record.stage === last ? 'Your program is right.' : `Step ${record.stage + 1} done.`;
      feedback(box, outcome.pass, head, advice(told, outcome));
      box.hidden = false;
      if (outcome.pass) { record.passed = code.value; if (record.stage === last) { record.done = true; bench.keepFile(); } save(); }
      else if (outcome.phase !== 'stopped') miss(code.value);
      draw();
    },
  }});
  answer = mountAnswer(box, () => { record.shown = true; save(); draw(); });
  wait = Object.assign(document.createElement('p'), {className: 'small'});
  wait.setAttribute('role', 'status');
  article.append(quiet('Start this project again', startAgain), wait);
  for (const [i, button] of titles.entries()) button.addEventListener('click', () => unfold(i, bodies[i].hidden));
  $('next-step').addEventListener('click', goOn);
  $('reset').addEventListener('click', () => {
    if (bench.busy || !confirm(record.passed === null ? 'Bring back your program as it was when this step began?' : 'Bring back your program as it was when it passed?')) return;
    record.source = record.passed ?? record.base;
    enter(); save();
    $('run').focus();
  });
  // Another tab has gone on with this project. A program that runs here ends first.
  addEventListener('storage', event => {
    if (event.key !== key(id) && event.key !== null || bench.busy) return;
    Object.assign(record, workIn(read(id)));
    stored = Object.keys(read(id)).length > 0;
    seen = JSON.stringify(read(id));
    enter();
  });
  // Back can show this page as it was. If its stored work is another one since then, the page starts from that.
  addEventListener('pageshow', event => { if (event.persisted && JSON.stringify(read(id)) !== seen) location.reload(); });
  enter();
}

const canRun = Boolean(await available());
document.documentElement.classList.toggle('can-run', canRun);
if (canRun) { mountRunner(); mount(); } else for (const i of steps.keys()) titles[i].addEventListener('click', () => unfold(i, bodies[i].hidden));
const tables = new ResizeObserver(entries => { for (const {target} of entries) fitBox(target, 'Table'); });
for (const box of document.querySelectorAll('.table-box')) tables.observe(box);
article.dataset.ready = '';
