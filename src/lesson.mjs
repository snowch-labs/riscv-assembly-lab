// SPDX-License-Identifier: MIT
// One lesson: the guess, what happened, and the program to fix. The workbench runs
// the programs. The page works as text when there is no runtime.
import {address, ask} from './machine.mjs';
import {buildHint, trials, verdict} from './check.mjs';
import {read, write} from './records.mjs';
import {mountWorkbench, rich} from './workbench.mjs';

const article = document.querySelector('article[data-lesson]');
const $ = name => article.querySelector(`[data-${name}]`);
const {id, question, fix, registers} = JSON.parse($('lesson-data').textContent);
// A chapter task has no question: it is only a program to complete.
const lesson = Boolean(question);
const code = $('code'), given = {example: code.defaultValue, fix: fix.program};
const saved = read(id), record = {mode: lesson ? 'example' : 'fix', choice: '', answered: false, done: false};
for (const name of ['example', 'fix', 'choice']) if (typeof saved[name] === 'string') record[name] = saved[name];
for (const name of ['answered', 'done']) if (saved[name] === true) record[name] = true;
if (saved.mode === 'fix') record.mode = 'fix';

const canRun = Boolean(await address());
if (lesson && !canRun) record.mode = 'example';
document.documentElement.classList.toggle('can-run', canRun);

const fixing = () => record.mode === 'fix';
const same = (a, b) => a.trimEnd() === b.trimEnd();
const asGiven = () => !fixing() && same(code.value, given.example);

function save(told = false) {
  record[record.mode] = code.value;
  if (!write(id, record)) $('storage').textContent = 'This browser does not keep your changes. Copy your program before you leave.';
  else if (told) $('storage').textContent = 'Your changes are kept in this browser.';
}
function feedback(node, right, head, text) {
  const strong = document.createElement('strong'), words = document.createElement('span');
  rich(strong, head); rich(words, text);
  node.replaceChildren(strong, ' ', words);
  node.classList.toggle('is-wrong', !right);
}

function draw() {
  article.dataset.mode = record.mode;
  $('reset').hidden = same(code.value, given[record.mode]);
  $('reset').textContent = fixing() ? 'Reset this program' : 'Reset example';
  $('done').hidden = !record.done;
  $('run').textContent = fixing() ? 'Run and check' : 'Run';
  if (!lesson) return;
  for (const input of $('choices').querySelectorAll('input')) input.checked = input.value === record.choice;
  const choice = question.choices.find(item => item.value === record.choice), told = choice ?? question.none, waiting = canRun && !record.answered;
  feedback($('guess-feedback'), !choice || choice.right, told.head, told.text);
  $('wait').hidden = !waiting;
  $('explain').hidden = waiting;
  // While fixing, the goal is beside the program, and the example's parts are away.
  $('goal').hidden = $('fix-back').hidden = !fixing();
  for (const name of ['intro', 'fix-goal', 'fix-open', 'how', 'note']) if ($(name)) $(name).hidden = fixing();
}
function answered() {
  if (record.answered) return;
  record.answered = true;
  save(); draw();
  bench.add('The answer is below, in What happened.');
}
function open(mode) {
  if (bench.busy) return;
  save();
  record.mode = mode;
  bench.load(record[mode] ?? given[mode]);
  $('fix-feedback').hidden = true;
  save(); draw();
  $('code-card').focus({preventScroll: true});
  $('code-card').scrollIntoView({block: 'start'});
}

const bench = mountWorkbench(article, {registers, on: {
  start() { $('fix-feedback').hidden = true; },
  edited() { $('fix-feedback').hidden = true; save(true); draw(); },
  buildFailed: (source, reply) => fixing() ? buildHint(fix, source, reply) : undefined,
  stepped({ran, line}) {
    // A line can take more than one step. The answer comes when all of it has run.
    if (asGiven() && (!question.line || (ran === question.line && line !== ran))) answered();
  },
  async ended(result) {
    if (fixing()) {
      if (result.ran !== undefined || result.end.stopped) return;
      const outcome = verdict(fix, code.value, await ask('trials', trials(fix)));
      feedback($('fix-feedback'), outcome.pass, outcome.pass ? (lesson ? 'Fixed.' : 'That is right.') : 'Not right yet.', outcome.text);
      $('fix-feedback').hidden = false;
      if (outcome.pass) { record.done = true; save(); }
      draw();
    } else if (asGiven()) { if (result.end.status === 0) answered(); }
    else if (!record.answered) bench.add('The question is about the program as it was given. Reset example brings it back.');
  },
}});

$('reset').addEventListener('click', () => {
  if (bench.busy || !confirm('Put the program back as it was, and lose your changes?')) return;
  bench.load(given[record.mode]);
  $('fix-feedback').hidden = true;
  save(); draw();
  code.focus();
});
if (lesson) {
  $('goal').append(...[...$('fix-goal').childNodes].map(node => node.cloneNode(true)));
  $('choices').addEventListener('change', event => { record.choice = event.target.value; save(); draw(); });
  $('fix-open').addEventListener('click', () => open('fix'));
  $('fix-back').addEventListener('click', () => open('example'));
}
if (record[record.mode] !== undefined || fixing()) bench.load(record[record.mode] ?? given[record.mode]);
draw();
article.dataset.ready = '';
