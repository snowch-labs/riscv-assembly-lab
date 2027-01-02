// SPDX-License-Identifier: MIT
// The editor, the registers, Output, and Run and Step. It knows nothing about
// lessons, so a page with only a free editor can use it as it is.
//
// mountWorkbench(root, {registers, on}) finds its parts in root by their data-
// names. It calls on.busy(), on.start(), on.edited(), on.stepped(state) and
// on.ended(result, ask). It calls on.buildFailed(source, reply, {line, text}), which
// returns true when the page itself has shown what is wrong. A page with two programs
// changes between them with swap(). `registers` is a list of names, or a function that
// gives them for the program in the editor. With `whole` a step does a whole line, also a
// line that is built as several instructions. With `inspect` the page shows what the
// build lists of each file: 'names', 'relocations', 'parts' or 'segments', or a list of these.
// `runTo()` gives where Run stops, or nothing for a whole run: {line} stops when that line has run,
// {steps} after that many instructions. The program then waits there, and the next Step begins again.
//
// A program of several files (files.mjs) shows each file in a tab. The editor's `value`
// is then the one text of all the files, so the pages read and set the program as before.
import {interrupt, onGone, work as onMachine} from './machine.mjs';
import {REGISTER, isFloat, valueOf, withFloats} from './check.mjs';
import {fractionBits} from './fractions.mjs';
import {follow, jumpsBack} from './loops.mjs';
import {drawVectors, vectorWords} from './vectors.mjs';
import {drawTraps} from './traps.mjs';
import {drawCsrs, trapWords} from './csrs.mjs';
import {pico} from './pico.mjs';
import {about, mountBoard, storeWords} from './board.mjs';
import {drawPages} from './pages.mjs';
import {instructions, size} from './instructions.mjs';
import {drawModel} from './model-view.mjs';
import {changes, places, rows} from './memory.mjs';
import {TRIES, answerTo} from './answer.mjs';
import {PAST, buildHelp, endHelp, filesHelp} from './messages.mjs';
import {join, program, split, where} from './files.mjs';
import {firstStep, letter, lineStep, placeName, runTurns, setUp, waitingValue, withStores} from './threads.mjs';

const PATIENCE = 3000;                    // how long Next round and Leave the loop go on, in milliseconds
const OWN = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', ...Array.from({length: 12}, (_, n) => 's' + n)];
const NAME = Object.fromEntries(Object.entries(REGISTER).reverse().map(([name, number]) => [number, name]));

// Text with `code` in it, as nodes.
export function rich(node, text) {
  node.replaceChildren(...text.split('`').map((part, i) => {
    if (i % 2 === 0) return part;
    const code = document.createElement('code');
    code.textContent = part;
    return code;
  }));
}
// The result of a check and the parts that stand under it: the link to the answer, Try again, the next step.
const withResult = node => { const parts = [node]; for (let next = node.nextElementSibling; next?.matches('[data-answer], p.lesson-again, .project-next'); next = next.nextElementSibling) parts.push(next); return parts; };
// Whether an answer was right, as a heading and its text. What Output should show stands under them, as it is.
export function feedback(node, right, head, text, output) {
  const strong = document.createElement('strong'), words = document.createElement('span');
  rich(strong, head); rich(words, text);
  node.replaceChildren(strong, ' ', words);
  if (output !== undefined) {
    const block = Object.assign(document.createElement('pre'), {className: 'code-block'});
    block.append(Object.assign(document.createElement('code'), {textContent: output}));
    node.append(block);
  }
  node.classList.toggle('is-wrong', !right);
  // A result that stands under the code of several files, beside Run, comes into view after the learner's own
  // check, with what belongs to it, such as the link to the answer.
  requestAnimationFrame(() => {
    if (node.hidden || !node.previousElementSibling?.matches('.file-foot') || !navigator.userActivation?.hasBeenActive) return;
    node.scrollIntoView({block: 'nearest', behavior: 'instant'});
    // The rest of the group comes into view only when all of it fits: an open answer can be taller than the window.
    const last = withResult(node).filter(part => part.checkVisibility() && part.getBoundingClientRect().height).at(-1);
    if (last && last.getBoundingClientRect().bottom - node.getBoundingClientRect().top <= innerHeight) last.scrollIntoView({block: 'nearest', behavior: 'instant'});
  });
}
// A box with a table in it is a stop for the keyboard only when it scrolls.
export function fitBox(box, name) {
  const is = {tabindex: 0, role: 'region', 'aria-label': name}, scrolls = box.scrollWidth > box.clientWidth;
  for (const [key, value] of Object.entries(is)) if (scrolls) box.setAttribute(key, value); else box.removeAttribute(key);
}
// Under the hint, after some wrong tries: a link that shows the answer. It leaves the learner's program alone.
// asked() is called when the learner asks for it. draw() gets the fix, or null, and what has happened so far.
export function mountAnswer(hint, asked) {
  const box = document.createElement('div'), button = document.createElement('button'), line = document.createElement('p'), block = document.createElement('section');
  box.dataset.answer = '';
  Object.assign(button, {type: 'button', className: 'lesson-quiet', textContent: 'Show the answer'});
  line.className = 'lesson-again';
  line.append(button);
  Object.assign(block, {className: 'answer', tabIndex: -1});
  block.setAttribute('aria-label', 'The answer');
  box.append(line, block);
  hint.after(box);
  button.addEventListener('click', () => { asked(); block.focus({preventScroll: true}); block.scrollIntoView({block: 'nearest', behavior: 'instant'}); });
  let drawn;
  const draw = (fix, {misses = 0, shown = false, done = false} = {}) => {
    const wrong = !hint.hidden && hint.classList.contains('is-wrong');
    block.hidden = !fix || !shown;
    line.hidden = !fix || shown || misses < TRIES || done && !wrong;
    box.hidden = block.hidden && line.hidden;
    if (block.hidden || drawn === fix) return;
    drawn = fix;
    const {lead, code} = answerTo(fix), first = document.createElement('p'), lines = document.createElement('pre'), last = document.createElement('p');
    first.textContent = lead;
    Object.assign(lines, {className: 'code-block', tabIndex: 0});
    lines.setAttribute('aria-label', 'The lines of the answer');
    lines.append(Object.assign(document.createElement('code'), {textContent: code}));
    rich(last, fix.solution.why);
    block.replaceChildren(first, lines, last);
  };
  draw(null);
  return {box, draw};
}
export const lookAt = line => line ? `Look at line ${line}.` : 'Look at the whole program.';
const element = (name, className, text = '') => {
  const node = document.createElement(name);
  if (className) node.className = className;
  rich(node, text);
  return node;
};

export function mountWorkbench(root, {machine, name, buttonPin = () => 0, presses = () => null, registers = [], hex = false, whole = false, closes = false, memory: kinds, instructions: shownForm, inspect: lists, vectors = [], csrs = [], threads: threadsOf = null, traps: showTraps = false, pages = [], focus, fix, runTo, on = {}} = {}) {
  // The machine that the program runs on: 'bare' without Linux, 'pico2' for the model of the Pico 2, or Linux. A page may name it by a function.
  const onMachineOf = () => typeof machine === 'function' ? machine() : machine;
  const part = name => root.querySelector(`[data-${name}]`);
  const ui = {code: part('code'), numbers: part('numbers'), marker: part('marker'), run: part('run'), step: part('step-button'), restart: part('restart'), stop: part('stop'), round: part('round'), leave: part('leave'), rounds: part('rounds'), memory: part('memory'), list: part('instructions'), model: part('model'), vectors: part('vectors'), csrs: part('csrs'),
    board: part('board'), threads: part('threads'), traps: part('traps'), pages: part('pages'), steps: [...root.querySelectorAll('[data-step-button]')], status: part('status'), problem: part('problem'), inspect: part('inspect'), registers: part('registers'), registersBox: part('registers-box'), others: part('others'), box: part('output-box'), output: part('output'), exit: part('exit-value')};
  const outputStays = !ui.box.hidden;
  let busy = false, chosen = null, between = false, built = null, builds = 0, code = [], wanted = [], inspected = null;
  // What belongs to the program in the editor. `ran` is the source that ran last.
  // `rounds` follows the loops of a program that is stepped through.
  let rounds = null, stepping = false, shown = false, next = 0, error = 0, last = null, ran, failed = false;
  // The program whose last run was stopped, or did not end by itself.
  let missed = null, here = '', reported = false, held = null;
  // Run stopped the program where the question looks. It waits there, but Step begins again.
  let paused = false;
  // The vector registers, vl and vtype after the last step, for a page that shows them.
  let lastVectors = null;
  // A program of threads (threads.mjs): what the page runs, and each thread as the last step left it.
  const spec = () => typeof threadsOf === 'function' ? threadsOf() : threadsOf;
  let lanes = null;
  const shownVectors = () => typeof vectors === 'function' ? vectors() : vectors;
  function showVectors(state, before) {
    if (!ui.vectors) return;
    drawVectors(ui.vectors, shownVectors(), state, before);
    // A state before the first vector instruction has none, and the next step compares with nothing.
    lastVectors = state?.vregs ? {vregs: state.vregs, vl: state.vl, vtype: state.vtype} : null;
    fitRounds();
  }
  // The registers of machine mode after the last step, for a page without Linux that shows them.
  let lastCsrs = null;
  const shownCsrs = () => typeof csrs === 'function' ? csrs() : csrs;
  // The words for an address in the program: the line of its instruction, if it has one.
  const lineAt = address => { const found = code.find(item => BigInt(item.address) === address); return found ? lineIn(found.line, found.file) : ''; };
  function showCsrs(state, before) {
    if (!ui.csrs) return;
    drawCsrs(ui.csrs, shownCsrs(), state, before, lineAt);
    if (state?.csrs) lastCsrs = {csrs: state.csrs};
    fitRounds();
  }
  // The model of the Pico 2 runs what the runtime built for it, and the panel "The board" shows it.
  // `buttonPin()` names the pin of the button, when it is not 15.
  const model = pico({button: () => panel?.held(), buttonPin, presses});
  // The card's file is made from the build that passed its check last, not from whatever ran since.
  let passedImage = null;
  const panel = ui.board ? mountBoard(ui.board, {image: () => passedImage, name}) : null;
  // What a step did to the board: the store that it made, and the LED.
  function boardWords(result, before) {
    const board = result.board;
    if (!board) return '';
    const store = board.writes.findLast(write => write.step === board.steps && !write.core) ?? null;
    const words = store ? `${storeWords(store)} ` : '';
    return words + (before && board.led !== before.led ? `The LED is ${board.led ? 'on' : 'off'} now. ` : '');
  }
  let lastBoard = null;
  // The page table of each name that the page shows, from the step before, so that a change is marked.
  let lastPages = null;
  const shownPages = () => typeof pages === 'function' ? pages() : pages;
  // How the processor turns each address into a real one, while the program waits between two instructions.
  async function translations(ask, state) {
    if (!ui.pages || !shownPages().length) return null;
    const all = [];
    for (const name of shownPages()) {
      const register = name in REGISTER, label = inspected?.labels?.find(item => item.name === name);
      const address = register ? state.regs?.[REGISTER[name]] : label?.address;
      if (address === undefined) continue;
      all.push({name, register, found: await ask('translate', {address})});
    }
    return all;
  }
  function showPages(found, state, again = false, ended = false) {
    if (!ui.pages || !shownPages().length) return;
    drawPages(ui.pages, found, state, again ? null : lastPages, ended);
    lastPages = found;
    fitRounds();
  }
  const kept = new Map(), views = [ui.status, ui.problem, ui.registers, ui.others, ui.output, ui.exit, ui.rounds, ui.memory, ui.list, ui.inspect, ui.model, ui.vectors, ui.csrs, ui.threads, ui.traps, ui.pages].filter(Boolean);
  const say = text => { ui.status.classList.toggle('is-stepping', stepping); rich(ui.status, text); };
  // The files of a program that has several, and the one in the editor. `nextFile` and `errorFile`
  // are the files of `next` and `error`, and `faults` the names of the files that have a fault.
  const NATIVE = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  let files = null, at = 0, nextFile, errorFile, faults = new Set();
  const text = () => NATIVE.get.call(ui.code);
  const joined = () => files ? join(files) : text();
  const shownFile = () => files?.[at].name;
  const fileText = file => files && file ? files.find(({name}) => name === file)?.text ?? '' : text();
  const watched = () => typeof registers === 'function' ? registers(joined()) : registers;
  const row = (number, file = shownFile()) => (fileText(file).split('\n')[number - 1] ?? '').replace(/#.*/, '').trim();
  // "line 4", or "line 4 of `main.s`" in a program of several files.
  const lineIn = (line, file) => where(line, files && file);
  const Line = (line, file) => lineIn(line, file).replace('l', 'L');
  const tabs = element('div', 'file-tabs'), note = element('p', 'small file-note'), foot = element('div', 'file-foot');
  foot.append(note);
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Files');
  tabs.hidden = foot.hidden = true;
  // The tabs stand in the bar above the editor, where the name of a single file would be.
  const bar = ui.code.closest('.editor').previousElementSibling;
  if (bar?.classList.contains('bar')) bar.prepend(tabs); else ui.code.closest('.editor').before(tabs);
  // With several files, Reset stands under the editor beside the note, so the tabs stand right under the text
  // above, and the editor does not move when Reset appears.
  const reset = bar?.querySelector('.reset-button');
  // On a task or project page that stands in two columns, the result of a check on several files goes under
  // the code, as in a lesson. What belongs to it goes along: the link to the answer, Try again and the way
  // to the next step. A mark keeps the place where they stand on a narrow screen.
  const wide = matchMedia('(min-width: 48rem)'), result = document.querySelector('[data-fix-feedback]');
  const mark = result && !result.closest('[data-step]') ? document.createComment('result') : null;
  mark && result.before(mark);
  function placeResult() {
    if (!mark) return;
    const group = withResult(result), under = files && wide.matches;
    if (under && result.previousElementSibling !== foot) foot.after(...group);
    else if (!under && result.previousSibling !== mark) mark.after(...group);
  }
  wide.addEventListener('change', placeResult);
  setTimeout(placeResult);
  ui.code.closest('.editor').after(foot);
  const COUNT = ['', 'One file makes', 'Two files make', 'Three files make', 'Four files make', 'Five files make', 'Six files make'];
  function drawTabs() {
    tabs.hidden = foot.hidden = !files;
    if (reset) (files ? foot : bar).append(reset);
    placeResult();
    const panel = ui.code.closest('.editor');
    panel.classList.toggle('file-panel', Boolean(files));
    if (!files) { tabs.replaceChildren(); panel.removeAttribute('role'); panel.removeAttribute('aria-labelledby'); return; }
    const focused = tabs.contains(document.activeElement);
    tabs.replaceChildren(...files.map(({name}, i) => {
      const tab = element('button', 'file-tab'), fault = faults.has(name);
      Object.assign(tab, {type: 'button', id: `file-tab-${i}`, tabIndex: i === at ? 0 : -1});
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(i === at));
      tab.setAttribute('aria-controls', panel.id ||= `${ui.code.id}-panel`);
      tab.append(name);
      if (fault) tab.append(Object.assign(element('span', 'file-fault'), {ariaHidden: 'true'}), element('span', 'visually-hidden', ', has a fault'));
      tab.addEventListener('click', () => choose(i));
      return tab;
    }));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `file-tab-${at}`);
    rich(note, `${COUNT[files.length] ?? `${files.length} files make`} one program. Choose a file to see it and change it.`);
    if (focused) tabs.children[at].focus({preventScroll: true});
  }
  tabs.addEventListener('keydown', event => {
    const to = {ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: files.length - 1}[event.key];
    if (to === undefined) return;
    event.preventDefault();
    choose((to + files.length) % files.length);
    tabs.children[at].focus();
  });
  // Another file comes into the editor.
  function choose(i) {
    if (!files || i === at) return;
    at = i;
    NATIVE.set.call(ui.code, files[at].text);
    ui.code.scrollLeft = 0;
    drawTabs(); drawEditor();
  }
  const show = file => { const i = files?.findIndex(({name}) => name === file) ?? -1; if (i >= 0) choose(i); };
  // The program as one text. The file in view stays in view if the new program has it.
  function setWhole(source) {
    const name = shownFile();
    files = split(source);
    at = Math.max(0, files?.findIndex(item => item.name === name) ?? 0);
    faults = new Set();
    NATIVE.set.call(ui.code, files ? files[at].text : source);
    drawTabs();
  }
  Object.defineProperty(ui.code, 'value', {configurable: true, get: joined, set: setWhole});
  setWhole(text());

  // The marks, the line numbers and the program grow with the text, because a phone can make it
  // larger: a mark stands on line breaks, and the program is as high as the numbers beside it.
  const frame = mark => { const box = element('div', 'marks'); box.setAttribute('aria-hidden', 'true'); mark.textContent = '\n'; mark.replaceWith(box); box.append(mark); return box; };
  // A page that the browser kept from before has its mark in the editor itself.
  if (!ui.marker.closest('.marks')) frame(ui.marker);
  const stand = (mark, line) => mark.parentElement.replaceChildren('\n'.repeat(Math.max(0, line - 1)), mark);
  ui.code.rows = 1;
  // The lines that a lesson asks for, in its program and in the one to mend, are marked until that
  // program has run or been changed. `tried` holds the programs that have run.
  const given = joined(), tried = new Set();
  const looks = [[given, focus], [fix?.program, fix?.focus]].flatMap(([source, lines]) => (lines ?? []).map(line => ({source, line}))).map(({source, line}) => {
    const node = element('div', 'marker is-look');
    ui.marker.parentElement.before(node);
    frame(node);
    stand(node, line);
    return {node, source};
  });
  // Each thread has a mark of its own on the line that it runs next, with its letter.
  const laneMarks = [];
  function drawLaneMarks(line) {
    const at = !line && spec() ? (lanes ?? []).map(lane => lane.live && (!files || lane.file === shownFile()) ? lane.line : 0) : [];
    while (laneMarks.length < at.length) {
      const node = element('div', 'thread-mark');
      node.dataset.letter = letter(laneMarks.length);
      ui.marker.parentElement.before(node);
      frame(node);
      laneMarks.push(node);
    }
    laneMarks.forEach((node, i) => { node.hidden = !at[i]; stand(node, at[i] || 1); });
  }
  function drawEditor() {
    const lines = text().split('\n'), last = lines.length > 1 && lines.at(-1) === '', count = lines.length - (last ? 1 : 0), here = shownFile();
    const mark = next && nextFile === here ? next : 0, line = mark || (error && errorFile === here ? error : 0);
    ui.numbers.textContent = Array.from({length: count}, (_, i) => (i + 1 === mark ? '\u25B8' : '') + (i + 1)).join('\n') + (last ? '\n\n' : '');
    // The end of the text is a line of its own. Without room for it, the text moves up when the
    // cursor goes there, and the numbers and the bar are then beside the wrong lines.
    ui.numbers.style.paddingBottom = ui.code.scrollWidth > ui.code.clientWidth ? '16px' : '';
    ui.marker.hidden = !line;
    ui.marker.classList.toggle('is-error', !mark && Boolean(line));
    for (const {node, source} of looks) node.hidden = Boolean(line) || joined() !== source || tried.has(source) || Boolean(files);
    stand(ui.marker, line);
    drawLaneMarks(line);
    drawLoopButtons();
  }
  // Next round shows for a program with a loop, and Leave the loop while it is in one. The focus
  // does not go away with them.
  function drawLoopButtons() {
    const focused = document.activeElement;
    // A program for the Pico 2 ends in a loop that jumps to itself, where the model stops. That is no loop to go round.
    ui.round.hidden = !ui.step || ui.step.hidden || Boolean(files) || Boolean(spec()) || onMachineOf() === 'pico2' || !jumpsBack(text());
    ui.leave.hidden = ui.restart.hidden || !rounds?.loop;
    if (focused?.hidden && [ui.round, ui.leave].includes(focused)) (ui.round.hidden ? ui.step : ui.round).focus({preventScroll: true});
  }
  // The registers that a loop uses. The table has a column for each.
  const columns = loop => watched().filter(name => !loop?.uses || loop.uses.has(name));
  // What the registers held each time that the first line of a loop was next. The columns are as wide as their numbers, so a wide table scrolls in its box.
  function drawRounds() {
    const loop = rounds?.shown, all = watched(), names = columns(loop);
    // On the Pico 2 the loops are waits, of the set-up or of a blink. Their rounds would only fill the page.
    ui.rounds.hidden = !loop?.rows.length || !names.length || onMachineOf() === 'pico2';
    if (ui.rounds.hidden) return;
    const cell = (scope, text) => { const node = element(scope ? 'th' : 'td', '', text); if (scope) node.scope = scope; return node; };
    const row = cells => { const node = element('tr'); node.append(...cells); return node; };
    const table = element('table'), box = element('div', 'rounds-box'), title = element('h3', '', `Each time line ${loop.line} was next`), before = ui.rounds.querySelector('.rounds-box')?.scrollLeft ?? 0;
    title.id = 'rounds-title';
    table.setAttribute('aria-labelledby', title.id);
    table.append(row(['Round', ...names.map(name => `\`${name}\``)].map(text => cell('col', text))),
      ...loop.rows.map(({number, values}) => row([cell('row', String(number)), ...names.map(name => cell('', values[all.indexOf(name)]))])));
    box.append(table);
    ui.rounds.replaceChildren(title, ...(loop.count > loop.rows.length ? [element('p', 'small', `The last ${loop.rows.length} of ${loop.count} rounds.`)] : []), box);
    box.scrollLeft = before;
    fitRounds();
  }
  // The numbers in memory, for a page that shows them. `regs` are the registers at that moment.
  // Returns the rows.
  function drawMemory(bytes, regs, pointing = null) {
    const before = held;
    // Nothing comes back when the program broke off. The table of its last step stays.
    if (ui.memory && !wanted.length) ui.memory.hidden = true;
    if (!ui.memory || !bytes?.some(Boolean)) return [];
    held = bytes;
    const all = rows(wanted, bytes, before, pointing ?? OWN.map(name => [name, regs[REGISTER[name]]]));
    const cell = (text, name = 'td') => element(name, '', text), line = cells => { const node = element('tr'); node.append(...cells); return node; };
    const table = element('table'), box = element('div', 'rounds-box'), title = element('h3', '', 'Memory');
    title.id = 'memory-title';
    table.setAttribute('aria-labelledby', title.id);
    const letters = all.some(({letter}) => letter !== undefined);
    const heads = ['Address', 'Name', 'Holds', ...letters ? ['Letter'] : [], 'Register pointing here'].map(text => { const node = cell(text, 'th'); node.scope = 'col'; return node; });
    table.append(line(heads), ...all.map(({address, name, value, was, letter = '', here}) => {
      const holds = cell(''), points = cell('');
      // A long number may go on in a second line, so that the table is not too wide for a phone.
      for (const part of String(value).match(/.{1,10}/g)) holds.append(...holds.childNodes.length ? [element('wbr')] : [], part);
      // A line for each register, so that the table is not too wide for a phone.
      for (const {name, at} of here) { const [own, who] = name.split('@'), each = element('div', '', who ? `\`${own}\` of ${who}` : `\`${name}\``); if (at !== address) each.append(element('span', 'small', ` at ${at}`)); points.append(each); }
      // A long name, such as bss_start, may break after its underscore, so that a narrow table keeps every column.
      const named = cell(name && `\`${name}\``);
      for (const code of named.querySelectorAll('code')) code.replaceChildren(...code.textContent.split(/(?<=_)/).flatMap((part, i) => i ? [document.createElement('wbr'), part] : [part]));
      const node = line([cell(String(address)), named, holds, ...letters ? [cell(letter)] : [], points]);
      if (was !== undefined) { holds.append(element('span', 'was', `was ${was}`)); node.className = 'is-changed'; }
      return node;
    }));
    box.append(table);
    ui.memory.replaceChildren(title, box);
    ui.memory.hidden = false;
    fitRounds();
    return all;
  }
  // The instructions of the program that ran, for a page that shows them. The next one has the mark that its line has in the
  // program, and `pc` is its address. A line such as `la` has two rows, and the mark is at the first one that has not run.
  function drawInstructions(pc) {
    if (!ui.list) return;
    // In a project only some steps show the table.
    const form = typeof shownForm === 'function' ? shownForm() : shownForm;
    if (!form) { ui.list.hidden = true; return; }
    const cell = (text, name = 'td') => element(name, '', text), line = cells => { const node = element('tr'); node.append(...cells); return node; };
    const table = element('table'), box = element('div', 'rounds-box'), title = element('h3', '', 'What the processor gets');
    title.id = 'instructions-title';
    table.setAttribute('aria-labelledby', title.id);
    // With 'lines' the table has no address and no number, for a lesson that comes before them.
    const plain = form === 'lines';
    table.append(line((plain ? ['Line', 'Instruction'] : ['Line', 'Address', 'Number', 'Instruction']).map(text => { const node = cell(text, 'th'); node.scope = 'col'; return node; })), ...instructions(code, form === 'distance', plain).map(({address, line: from, file, number, text}) => {
      const is = address === pc, first = cell(''), node = line(plain ? [first, cell(text)] : [first, cell(String(address)), cell(number), cell(text)]);
      if (is) { first.append(Object.assign(element('span'), {ariaHidden: 'true', textContent: '\u25B8'}), element('span', 'visually-hidden', 'Next: ')); node.className = 'is-next'; }
      first.append(String(from));
      if (files) first.append(document.createTextNode(` of ${file}`));
      return node;
    }));
    box.append(table);
    ui.list.replaceChildren(title, box);
    // A page about the size of a program also says how many bytes the instructions take.
    if (form === 'size') ui.list.append(element('p', 'small', `The instructions take ${size(code)} bytes.`));
    ui.list.hidden = false;
    fitRounds();
  }
  // What the build listed of each file, for a page that shows it. Each kind is a table for each file
  // that has something of that kind. The names that the assembler makes itself, such as `.L0`, stay out.
  const LISTS = {
    // The finished program also has names that the linker makes, such as `_edata`. Only those of the files show.
    names: {title: 'Names', of: (item, own) => item.names.filter(({name}) => !/^\.L|^\$/.test(name) && (!own || own.has(name))), head: ['Name', 'Where it is', 'For other files'],
      row: ({name, section, global}) => [`\`${name}\``, section === '*UND*' ? 'in another file' : `in \`${section}\``, section === '*UND*' ? 'needed' : global ? 'given' : 'no']},
    relocations: {title: 'Places to fill in', of: item => item.relocations, head: ['Place', 'Kind', 'Name'],
      row: ({section, offset, type, name}) => [`\`${section}\` + ${offset}`, type.replace(/^R_RISCV_/, ''), /^\.L/.test(name) ? 'the line before' : `\`${name}\``]},
    // A part with no bytes, such as an empty `.bss`, says nothing here.
    parts: {title: 'Parts', of: item => item.parts.filter(({size}) => size > 0), head: ['Part', 'Address', 'Size'],
      row: ({name, address, size}) => [`\`${name}\``, String(address), `${size} bytes`]},
    segments: {title: 'What Linux loads', of: item => item.segments.filter(({type}) => type === 'LOAD'), head: ['Address', 'Size', 'Rights'],
      row: ({address, memorySize, flags}) => [String(address), `${memorySize} bytes`, [flags.includes('r') && 'read', flags.includes('w') && 'write', flags.includes('x') && 'run'].filter(Boolean).join(', ')]},
  };
  const listed = [lists ?? []].flat();
  function drawInspect(reply) {
    if (!ui.inspect) return;
    const all = reply?.objects ? [...reply.objects, ...reply.program ? [reply.program] : []] : [];
    const parts = [], own = new Set((reply?.objects ?? []).flatMap(({names}) => names.filter(({section}) => section !== '*UND*').map(({name}) => name)));
    for (const kind of listed) {
      const {title, of, head, row: cells} = LISTS[kind];
      for (const item of all) {
        const rows = of(item, item === reply.program ? own : null);
        if (!rows?.length) continue;
        const table = element('table'), box = element('div', 'rounds-box'), name = element('h3', '', `${title} in \`${item.name}\``);
        name.id = `inspect-${kind}-${parts.length}`;
        table.setAttribute('aria-labelledby', name.id);
        const line = (values, scope) => { const node = element('tr'); node.append(...values.map(text => { const cell = element(scope ? 'th' : 'td', '', text); if (scope) cell.scope = scope; return cell; })); return node; };
        table.append(line(head, 'col'), ...rows.map(item => line(cells(item))));
        box.append(table);
        parts.push(name, box);
      }
    }
    ui.inspect.replaceChildren(...parts);
    ui.inspect.hidden = !parts.length;
    fitRounds();
  }
  const fitRounds = () => { for (const box of ui.inspect?.querySelectorAll('.rounds-box') ?? []) fitBox(box, box.previousElementSibling.textContent);
    for (const part of [ui.rounds, ui.memory, ui.list, ui.model, ui.vectors, ui.csrs, ui.traps, ui.pages]) { const box = part?.querySelector('.rounds-box'); if (box) fitBox(box, part.querySelector('h3').textContent); } };
  // What came of Next round or Leave the loop. `loop` is where it began, and `begins` the loop
  // whose next round begins now. A program with several loops needs to be told which one.
  function loopWords(far, loop, begins) {
    const which = ({line}) => rounds.several ? `the loop at line ${line}` : 'the loop', left = loop && !loop.inside, wait = PATIENCE / 1000;
    if (stopped) return 'You stopped the program.';
    if (far === 'leave' && !left && rounds.stuck?.count) {
      const {count} = rounds.shown = rounds.stuck;
      return `${which(rounds.shown).replace('t', 'T')} has not ended after ${count === 1 ? '1 round' : `${count} rounds`}, and it may never end.${columns(rounds.shown).length ? ' Look at the table: does a number move towards the end of the loop?' : ''}`;
    }
    if (left && far === 'leave') rounds.shown = loop;
    const words = [left && `${which(loop).replace('t', 'T')} has ended.`, begins && `Round ${begins.count} of ${which(begins)} begins.`].filter(Boolean);
    return words.join(' ') || `No new round has begun after ${wait} seconds. The program may go on for ever.`;
  }
  // `past`: the processor went on past the program, and what it did there is not the learner's.
  function drawRegisters(regs, changed = [], before = null, past = false) {
    if (!ui.registers) return;
    const value = valueOf;
    const names = watched();
    if (ui.registersBox) ui.registersBox.hidden = !names.length;
    ui.registers.replaceChildren(...names.map(name => {
      const cell = element('div', 'register' + (changed.includes(name) ? ' is-changed' : '')), dd = element('dd', '', regs ? value(regs, name) : '\u2013');
      // A register for fractions always shows its bits too.
      if (regs && isFloat(name)) dd.append(element('span', 'hex', fractionBits(regs[REGISTER[name]])));
      else if (hex && regs) dd.append(element('span', 'hex', '0x' + (onMachineOf() === 'pico2' ? BigInt.asUintN(32, regs[REGISTER[name]]) : regs[REGISTER[name]]).toString(16)));
      dd.append(element('span', 'was', changed.includes(name) ? `was ${before ? value(before, name) : 0}` : name === 'x0' ? 'always 0' : ''));
      cell.append(element('dt', '', name), dd);
      return cell;
    }));
    const others = regs ? OWN.filter(name => !names.includes(name) && regs[REGISTER[name]] !== 0n && (!past || new RegExp(`\\b${name}\\b`).test(joined()))) : [];
    ui.others.hidden = !others.length;
    rich(ui.others, 'Also in use: ' + others.map(name => `\`${name}\` holds ${value(regs, name)}`).join(', '));
  }
  function drawOutput(result) {
    ui.box.hidden = !outputStays && !result?.out;
    ui.output.textContent = (result?.out ?? '') + (result?.cut ? '\n(Only the first part is shown.)' : '');
    ui.output.dataset.empty = !result || result.live ? 'Nothing yet.' : 'The program showed nothing.';
  }
  function drawExit(result) { if (ui.exit) ui.exit.textContent = result?.end ? result.end.status ?? 'none' : 'none yet'; }
  const stale = is => root.classList.toggle('is-stale', is);
  function clear() {
    next = error = 0; stepping = shown = failed = false; last = rounds = held = lastVectors = lastCsrs = lanes = lastPages = null; ran = undefined;
    ui.rounds.hidden = true;
    for (const table of [ui.memory, ui.list, ui.inspect, ui.model, ui.vectors, ui.csrs, ui.threads, ui.traps, ui.pages]) if (table) table.hidden = true;
    panel?.clear(); lastBoard = null;
    if (faults.size) { faults = new Set(); drawTabs(); }
    ui.restart.hidden = ui.problem.hidden = true;
    stale(false); drawRegisters(null); drawOutput(null); drawExit(null); drawEditor(); say('');
  }
  // `file` is the file of `line`, in a program of several files. `head` stands in bold before the words.
  function problem(line, words, source, stage, {file, head} = {}) {
    error = line; errorFile = file ?? shownFile();
    if (files && file && line) { faults.add(file); show(file); drawTabs(); }
    const look = files && line ? `Look at ${lineIn(line, errorFile)}.` : lookAt(line);
    const nodes = !words ? [] : head ? [element('p')] : [...line || source ? [element('strong', '', look)] : [], element('p', '', words)];
    if (words && head) nodes[0].append(element('strong', '', head), ' ', element('span', '', words));
    if (source) {
      const details = document.createElement('details'), pre = document.createElement('pre');
      pre.textContent = source.replace(/\/work\//g, '').trim();
      details.append(element('summary', '', stage === 'link' ? "The linker's own words" : "The assembler's own words"), pre);
      nodes.push(details);
    }
    ui.problem.replaceChildren(...nodes);
    ui.problem.hidden = false;
    drawEditor();
  }
  // Another program comes into the editor. This one's results are kept, and come back with it.
  function swap(name, source) {
    kept.set(here, {source: joined(), nextFile, errorFile, faults, nodes: views.map(node => [node, [...node.childNodes], node.hidden]), box: ui.box.hidden, empty: ui.output.dataset.empty,
      stale: root.classList.contains('is-stale'), restart: ui.restart.hidden, builds, rounds, held, stepping, paused, shown, next, error, last, lastVectors, lastCsrs, lastBoard, lanes, lastPages, ran, failed});
    const back = kept.get(here = name);
    ui.code.value = source;
    clear(); paused = false;
    if (!back || back.source !== source) return;
    ({rounds, held, stepping, paused, shown, next, error, last, lastVectors, lastCsrs, lastBoard, lanes, lastPages, ran, failed, nextFile, errorFile, faults} = back);
    if (lastBoard) panel?.draw({board: lastBoard});
    drawTabs();
    for (const [node, nodes, hidden] of back.nodes) { node.replaceChildren(...nodes); node.hidden = hidden; }
    ui.box.hidden = back.box; ui.output.dataset.empty = back.empty; ui.restart.hidden = back.restart;
    stale(back.stale);
    // The machine has gone on to the other program, so this one cannot go on from its line.
    if (stepping && back.builds !== builds) {
      stepping = false; next = 0; ui.restart.hidden = true; lanes = null;
      say(spec() ? 'Step starts this program again from the first line of each thread.' : 'Step starts this program again from its first line.');
    }
    drawEditor();
  }
  function setBusy(is) {
    busy = is;
    for (const button of [ui.run, ...ui.steps, ui.restart, ui.round, ui.leave, ...ui.threads?.querySelectorAll('button') ?? []]) button?.setAttribute('aria-disabled', String(is));
    ui.code.readOnly = is;
    if (!is) {
      // The focus does not go away with Stop. It goes back to what was chosen before it.
      const focused = document.activeElement === ui.stop;
      ui.stop.hidden = true;
      if (focused) [chosen, ui.run, ...ui.steps].find(button => button?.checkVisibility())?.focus({preventScroll: true});
    }
    on.busy?.();
  }

  // The program is not to run, or its build was cut off.
  function halted() {
    next = 0; stepping = false; ui.restart.hidden = true; lanes = null;
    if (shown) stale(true);
    missed = here;
    say('You stopped the program.');
    drawEditor();
    return 'stopped';
  }
  // Returns nothing when the program is built and may run, and otherwise what came instead.
  async function build(ask, stage) {
    if (stopped) return halted();
    if (built === joined()) return;
    built = null;
    stage('Building\u2026', 'compiling');
    const source = joined(), reply = await ask('build', {...program(source, onMachineOf()), ...(listed.length && {inspect: true})});
    stage('Running\u2026', 'running');
    if (reply.ok) { built = source; builds++; code = reply.code; wanted = ui.memory ? places(reply.labels, kinds) : []; held = null; failed = false; inspected = reply; return stopped ? halted() : undefined; }
    if (reply.stage === 'stopped') return halted();
    next = 0; stepping = false; ui.restart.hidden = true;
    if (shown) stale(true);
    failed = true;
    say('The program did not build, so nothing ran.');
    const help = files ? filesHelp(files, reply) : buildHelp(source, reply), told = on.buildFailed?.(source, reply, help);
    if (files) for (const {file, kind} of reply.messages) if (file && kind !== 'warning') faults.add(file);
    problem(help.line, told ? '' : help.text, reply.out, reply.stage, help);
    return 'build-failed';
  }
  // What the program did stays on the page while the lesson checks it.
  function running() { ui.stop.hidden = false; if (!reported) say('Running.'); }
  let stopping, stopped = false;
  async function work(task) {
    if (busy) return;
    chosen = [...ui.steps, ui.restart, ui.round, ui.leave, ...ui.threads?.querySelectorAll('button') ?? []].find(button => button === document.activeElement) ?? ui.run;
    setBusy(true);
    stopped = false;
    // A machine that is ready at once needs no words.
    let waiting = '', long = false;
    reported = false;
    const slow = setTimeout(() => { long = true; if (waiting) say(waiting); else running(); }, 250);
    try {
      await onMachine(async (ask, stage) => {
        if (long) running();
        waiting = '';
        missed = null;
        ui.problem.hidden = true; error = 0;
        on.start?.();
        return task(onMachineOf() === 'pico2' ? model.over(ask) : ask, stage);
      }, (words, phase) => {
        if (phase !== 'starting') return;
        waiting = words;
        if (long) say(words);
      });
    } catch (reason) {
      built = null; stepping = false; missed = here;
      ui.restart.hidden = true; next = 0; drawEditor();
      say(reason.message);
    } finally {
      clearTimeout(slow);
      clearInterval(stopping);
      setBusy(between = false);
    }
  }
  function finished(result) {
    stepping = false; next = 0; ui.restart.hidden = true;
    ran = built;
    if (result.end.stopped || result.end.timeout) missed = here;
    const help = endHelp(result, files ? '' : joined(), onMachineOf());
    drawExit(result);
    if (help) { say(result.end.stopped ? '' : 'The program did not end by itself.'); problem(help.line, help.text, undefined, undefined, {file: result.crash?.file}); return; }
    if (onMachineOf() === 'pico2') say(result.end.running ? result.board.cycles !== result.board.steps ? `The page ran the board for ${about(result.board.cycles / 48e6)} and stopped there. A board would go on.` : `The page ran the first ${result.steps.toLocaleString('en-GB')} instructions and stopped there. A board would go on.`
      : result.board.asleep ? presses()?.length ? `Run pressed the button ${presses().filter(([, held]) => held).length === 1 ? 'once' : `${presses().filter(([, held]) => held).length} times`}, and then core 0 slept in its \`wfi\` with nothing more to come, so the page stopped there. A board would sleep on.` : 'Core 0 sleeps in its `wfi` instruction, and no interrupt can come any more. So the page stopped there, and a board would sleep on.' : 'The program reached its loop that does nothing, so the page stopped it there. A board would stay in that loop.');
    else if (onMachineOf() === 'bare') say(result.end.reset ? 'The program reset the machine.' : result.end.status ? `The program turned the machine off with the code ${result.end.status}.` : 'The program turned the machine off.');
    else say(result.end.status ? `The program ended with exit status ${result.end.status}.` : 'The program ran to its end.');
    drawEditor();
  }
  // How the program ended, for the code runner. Nothing after a step that was not the last.
  const outcome = ({end}) => !end ? undefined : end.stopped ? 'stopped' : end.timeout ? 'timed-out' : end.status === 0 ? 'done' : 'program-failed';
  const run = () => work(async (ask, stage) => {
    paused = false;
    const wrong = await build(ask, stage);
    if (wrong) return wrong;
    held = null;
    const result = withFloats(await ask('run', {limit: 5000, memory: wanted.map(({label, length}) => ({label, length}))}));
    shown = reported = true; tried.add(joined()); stale(false);
    rounds = null; drawRounds(); drawInstructions(); drawInspect(inspected);
    drawRegisters(result.regs, [], null, result.crash?.past); showVectors(result, null); showCsrs(result, null); showPages(null, result, true); panel?.draw(result); lastBoard = result.board ?? null; drawMemory(result.memory?.map(item => item?.bytes), result.regs); drawTraps(ui.traps, null, result); drawOutput(result); finished(result);
    await on.ended?.(result, ask);
    return outcome(result);
  });
  // The bytes of each place that the page shows. The program is between two instructions.
  async function memory(ask) {
    const all = [];
    for (const {address, length} of wanted) all.push((await ask('read', {address, length})).bytes);
    return all;
  }
  // The rest of the line that has just begun. Each instruction of a line has a higher address than
  // the one before it, so a line that jumps back to itself does not hold this up.
  async function lineEnd(ask, state) {
    const all = code.filter(({line, file}) => line === state.ran && file === state.ranFile).map(({address}) => address), changed = new Set(state.changed);
    for (let at = all[0]; state.live && !stopped && all.includes(Number(state.pc)) && Number(state.pc) > at;) {
      at = Number(state.pc);
      state = await ask('step');
      for (const number of state.changed ?? []) changed.add(number);
    }
    return {...state, changed: [...changed]};
  }
  // One Step ran one instruction of a line that the assembler made into several. The words say which one, and
  // what comes next, so that a line is never said to have run when only a part of it has.
  const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  function partOf(result) {
    const rows = whole ? [] : instructions(code, false, true).filter(({line, file}) => line === result.ran && file === result.ranFile);
    if (rows.length < 2) return null;
    const at = result.live ? rows.findIndex(({address}) => address === Number(result.pc)) : -1, i = at > 0 ? at - 1 : rows.length - 1;
    const which = n => ORDINAL[n] ?? `number ${n + 1}`, place = lineIn(result.ran, result.ranFile);
    return {
      ran: `The ${which(i)} of the ${rows.length} instructions of ${place} ran${at > 0 ? '' : `, so all of ${place} has run`}.`,
      next: at > 0 ? `Next is the ${which(at)} instruction of ${place}: \`${rows[at].text}\`` : '',
    };
  }
  // The last lines that every program has (ENDING in content/system.mjs), when `line` is the first of them.
  const ending = (line, file) => closes && ['li a0, 0', 'li a7, 93', 'ecall'].every((words, i) => row(line + i, file) === words);
  // Whether Run has come to the place where it stops: after `steps` instructions, or when `line` has run.
  const reached = (to, result, count) => to.steps ? count >= to.steps :
    result.ran === to.line && (!to.file || result.ranFile === to.file) && (result.line !== to.line || result.file !== result.ranFile);
  // One line, or with `far` as many as it takes until a round begins or the loop is left. With `far` as
  // {line} or {steps}, as many as it takes to get there (runTo).
  const step = (restart = false, far = '') => work(async (asked, stage) => {
    const to = typeof far === 'object' ? far : null;
    // The traps of every instruction that this Step runs, for the panel Traps.
    const trapped = [];
    const ask = async (name, data) => { const reply = await asked(name, data); if (name === 'step' || name === 'end') trapped.push(...reply?.traps ?? []); return reply; };
    const again = restart || !stepping || paused || built !== joined();
    paused = false;
    const wrong = await build(ask, stage);
    if (wrong) return wrong;
    if (stopped) return halted();
    if (again) rounds = follow(code, ({regs}) => watched().map(name => valueOf(regs, name)));
    const before = again ? null : last, changed = new Set(), start = performance.now();
    rounds.mark();
    let result, begins, loop = rounds.loop, first = again, late = false, count = 0;
    // Stop only has to end this loop. The program is then still at its line, with its rounds.
    between = true;
    do {
      const was = first ? null : result?.regs ?? before;
      result = withFloats(await ask('step', {restart: first, ...(to && onMachineOf() === 'pico2' && {run: true})}));
      // There is nowhere to type yet, so a program that reads finds the end of its input.
      if (result.waiting) result = withFloats(await ask('end'));
      if (whole) result = withFloats(await lineEnd(ask, result));
      // The runtime names only the other registers that a step changed. The page finds the ones for fractions.
      if (result.regs?.length > 32) for (let number = 32; number < 64; number += 1) if (result.regs[number] !== (was?.[number] ?? 0n)) changed.add(number);
      if (first) { rounds.start(result); loop = rounds.loop; }
      first = false;
      begins = rounds.step(result);
      for (const number of result.changed ?? []) changed.add(number);
      count += 1;
      // It waits at the start of a round, if one begins at all.
      late = performance.now() - start > PATIENCE * (far === 'leave' && !begins ? 1.1 : 1);
    } while (far && result.live && result.ran && !stopped && (to ? !reached(to, result, count) && count < 5000 :
      !late && !(loop && !loop.inside) && !(begins && far === 'round')));
    between = false;
    if (again) held = null;
    const bytes = result.live && result.regs ? await memory(ask) : null;
    // Before the last lines end the program: Linux keeps its tables only while it lives.
    const found = result.live && result.ran && !stopped ? await translations(ask, result) : null;
    // A lesson that does not teach the ending lets it run. The page keeps what the line before it did.
    const closing = result.live && result.ran && !stopped && ending(result.line, result.file) ? result.line : 0;
    let end = result;
    while (closing && end.live && !stopped) end = await ask('step');
    shown = reported = true; tried.add(joined()); stale(false);
    const names = [...changed].filter(number => !far && !whole || !result.regs || result.regs[number] !== (before?.[number] ?? 0n)).map(number => NAME[number]);
    const vectorsBefore = again ? null : lastVectors, moved = vectorWords(shownVectors(), result, vectorsBefore);
    const csrsBefore = again ? null : lastCsrs;
    if (result.regs) { drawRegisters(result.regs, names, before, result.crash?.past || !result.ran); last = result.regs; showVectors(result, vectorsBefore); }
    showCsrs(result, csrsBefore);
    showPages(found, found ? result : stopped ? {stopped: true} : end, again, Boolean(found) && !end.live);
    const boardBefore = again ? null : lastBoard;
    if (result.board) { panel?.draw(result); lastBoard = result.board; }
    const stored = changes(bytes ? drawMemory(bytes, result.regs) : []) + boardWords(result, boardBefore);
    drawOutput(result);
    if (showTraps) drawTraps(ui.traps, trapped, end);
    const words = far && !to && result.live && result.ran ? loopWords(far, loop, begins) : stopped ? 'You stopped the program.' : '';
    // Run stopped where the question looks.
    const there = Boolean(to && result.live && result.ran && !stopped && reached(to, result, count));
    drawRounds(); drawInstructions(end.live ? Number(end.pc) : undefined); drawInspect(inspected);
    // A line that the assembler made into several instructions says so where Run stopped after it.
    const parts = there && to.line ? code.filter(({line, file}) => line === result.ran && file === result.ranFile).length : 0, made = parts > 1 ? ` It is ${parts} instructions.` : '';
    if (closing && !end.live) {
      const seen = names.filter(name => !row(result.ran, result.ranFile).endsWith('ecall') || watched().includes(name)), these = files ? ` of \`${result.file}\`` : '';
      finished(end);
      say(words ? `${words} Then lines ${closing} to ${closing + 2}${these} ended the program.` : `${(!far && partOf(result)?.ran) || `${Line(result.ran, result.ranFile)} ran.${made}`} ${[...seen.map(name => `Now \`${name}\` holds ${valueOf(result.regs, name)}. `), moved, stored].join('')}Then lines ${closing} to ${closing + 2}${these} ended the program.`);
    } else if (result.live) {
      stepping = true; next = result.line; nextFile = result.file; paused = there;
      ui.restart.hidden = there;
      if (next) show(nextFile);
      drawExit(null); drawEditor();
      // What a request gives back is not something that the line itself says.
      const part = !far && result.ran ? partOf(result) : null;
      const go = part?.next || (next ? `Next is ${lineIn(next, nextFile)}: \`${row(next, nextFile)}\`` : `There is no line after ${lineIn(result.ran, result.ranFile)}.`), asked = row(result.ran, result.ranFile).endsWith('ecall'), seen = names.filter(name => !asked || watched().includes(name));
      // Where Run stopped. The registers show what the program has done so far, so no line takes the credit for all of it.
      const partway = to?.steps && result.line === result.ran && result.file === result.ranFile;
      // A step that took a trap ran no line of its own.
      const stop = there && (result.trap ? `${trapWords(result.trap, lineIn(result.ran, result.ranFile))} The page stopped the program there.` :
        `${partway ? `${count === 1 ? 'The first instruction' : `${count} instructions`} of ${lineIn(result.ran, result.ranFile)}` : Line(result.ran, result.ranFile)} ran, and the page stopped the program there.${made}`);
      say(result.asleep ? (result.asleep === 'button' ? `Core 0 sleeps in its \`wfi\` until an interrupt comes. Only the button could bring one now: change it in the panel, and choose Step again. ${go}`
        : `Core 0 waits here, and no interrupt can wake it. Core 1 goes on by itself, and the panel The board says what it does. ${go}`) : !result.ran ? PAST : stop ? `${stop} Step starts this program again from its first line. ${go}` : words ? `${words} ${go}` :
        result.trap && !far ? `${trapWords(result.trap, lineIn(result.ran, result.ranFile))} ${go}` : `${part?.ran ?? `${Line(result.ran, result.ranFile)} ran.`} ${[...seen.map(name => `Now \`${name}\` holds ${valueOf(result.regs, name)}. `), moved, stored].join('') || (asked ? '' : 'No register changed. ')}` + go);
    } else {
      finished(result);
      if (result.end?.idle && result.board?.asleep) say(`${Line(result.ran, result.ranFile)} ran. Core 0 sleeps there, and no interrupt can wake it, so the page stopped the program there. A board would sleep on.`);
      else if (result.end?.idle) say(`${Line(result.ran, result.ranFile)} ran. It jumps to itself and changes nothing, so the page stopped the program there. A board would stay in that loop.`);
      else if (result.end?.status !== undefined) say(`${Line(result.ran, result.ranFile)} ran, and the program ended${result.end.status ? ` with exit status ${result.end.status}` : ''}.`);
    }
    on.stepped?.({...result, there});
    if (!end.live) await on.ended?.(end, ask);
    return outcome(end);
  });


  // A program of threads. Each Step button runs one line of its own thread. Run runs the lines in the
  // order that the lesson gives, and then lets the threads take turns, a line each, until the end.
  const LANE_START = 'Step starts this program again from the first line of each thread.';
  const nextOf = (lane, k) => !lane.live ? `${letter(k)} has ended` : `${letter(k)} is at ${lineIn(lane.line, lane.file)}`;
  // The registers of each thread, the address that its `lr` reserved and the stores that wait. `ranBy` is the
  // thread that ran last, and `before` each thread as it was before.
  function drawThreads(ranBy, before) {
    if (!ui.threads) return;
    const names = watched(), reserving = /\blr\./.test(joined()), waits = spec()?.stores === 'wait', labels = inspected?.labels ?? [];
    ui.threads.replaceChildren(...lanes.map((lane, k) => {
      const box = element('section', 'thread-box' + (k === ranBy ? ' is-ran' : '')), title = element('h3', '', `Thread ${letter(k)}`), list = element('dl', 'registers' + (hex ? ' has-hex' : ''));
      title.id = `thread-${k}-title`;
      box.tabIndex = -1;
      box.setAttribute('aria-labelledby', title.id);
      title.append(' ', element('span', 'small thread-where', lane.live ? `next: ${lineIn(lane.line, lane.file)}` : lane.end?.status !== undefined ? 'ended' : 'stopped'));
      const was = before?.[k]?.regs;
      list.append(...names.map(name => {
        const value = valueOf(lane.regs, name), old = was ? valueOf(was, name) : '0', changed = (was || k === ranBy) && value !== old;
        const cell = element('div', 'register' + (changed ? ' is-changed' : '')), dd = element('dd', '', value);
        if (hex) dd.append(element('span', 'hex', '0x' + lane.regs[REGISTER[name]].toString(16)));
        dd.append(element('span', 'was', changed ? `was ${old}` : ''));
        cell.append(element('dt', '', name), dd);
        return cell;
      }));
      box.append(title, list);
      if (reserving) box.append(element('p', 'small thread-reserved', lane.reserved === null || lane.reserved === undefined ? 'Reserves nothing' : `Reserves ${placeName(labels, lane.reserved)}`));
      if (waits) {
        const stores = lane.waiting ?? [], head = element('p', 'small thread-stores', stores.length ? 'Stores that wait:' : 'No store waits.'), items = element('ul', 'thread-waiting');
        items.append(...stores.map(({address, bytes}, i) => {
          const item = element('li', '', `${placeName(labels, address)} gets ${waitingValue(bytes)}`), button = element('button', 'lesson-quiet', 'Send to memory');
          button.type = 'button';
          button.append(element('span', 'visually-hidden', `: ${letter(k)}'s store to ${placeName(labels, address).replaceAll('`', '')}`));
          button.setAttribute('aria-disabled', String(busy));
          button.addEventListener('click', () => drain(k, i));
          item.append(' ', button);
          return item;
        }));
        box.append(head, ...stores.length ? [items] : []);
      }
      return box;
    }));
    ui.threads.hidden = false;
    if (ui.registersBox) ui.registersBox.hidden = true;
  }
  // Every thread's own registers that point into memory, for the Memory table.
  const pointing = () => (lanes ?? []).flatMap((lane, k) => lane.live ? OWN.map(name => [`${name}@${letter(k)}`, lane.regs[REGISTER[name]]]) : []);
  // What a step or a run of threads shows. `ranBy` is the thread that ran last, `before` the threads before it.
  async function showLanes(ask, state, {ranBy, before, words = '', there = false, bytes = null, long = false}) {
    let closing = 0;
    const lane = state.threads?.[ranBy];
    if (state.live) bytes = await memory(ask);
    // A lesson that does not teach the ending lets each thread run it at once.
    if (state.live && lane?.live && !stopped && ending(lane.line, lane.file)) {
      closing = lane.line;
      // Its stores that wait reach memory when it ends.
      if (state.threads.filter(item => item.live).length === 1) bytes = withStores(wanted, bytes, lane.waiting);
      for (let i = 0; i < 3 && state.live && state.threads[ranBy].live && !stopped; i++) state = await ask('step', {thread: ranBy});
      if (state.live) bytes = await memory(ask);
    }
    lanes = state.threads ?? lanes;
    shown = reported = true; tried.add(joined()); stale(false);
    drawThreads(ranBy, before);
    const stored = changes(bytes ? drawMemory(bytes, state.regs ?? [], pointing()) : []);
    drawOutput(state); drawInstructions(state.live ? Number(state.pc) : undefined);
    const ends = closing ? ` Then lines ${closing} to ${closing + 2} ended thread ${letter(ranBy)}.` : '';
    // What the line did to the registers of its thread.
    const was = before?.[ranBy]?.regs, now = lanes[ranBy]?.regs, seen = now && words.startsWith('Thread') && !closing ? watched().filter(name => valueOf(now, name) !== (was ? valueOf(was, name) : '0')) : [];
    const told = seen.map(name => ` Now \`${name}\` of ${letter(ranBy)} holds ${valueOf(now, name)}.`).join('');
    if (state.live) {
      stepping = true; paused = there; ui.restart.hidden = there;
      drawExit(null); drawEditor();
      say(`${words}${told}${ends}${stored ? ` ${stored.trim()}` : ''} Next: ${lanes.map(nextOf).join(', ')}.`.trim() + (there ? ` ${LANE_START}` : ''));
    } else {
      finished(state);
      if (state.end?.status !== undefined) say(`${words}${ends} The last thread has ended, and so has the program.`.trim());
    }
    on.stepped?.({...state, there});
    if (!state.live) await on.ended?.(words.startsWith('Thread') ? state : {...state, ran: undefined}, ask);
    // Run of a program that has not ended: a program to fix is checked all the same. The check ran the program
    // again, so the next Step begins again.
    else if (long) {
      await on.ended?.({...state, ran: undefined, end: {steps: true}}, ask);
      paused = true; ui.restart.hidden = true;
      say(`${ui.status.textContent} ${LANE_START}`);
    }
    return outcome(state);
  }
  // A thread starts at a label among the instructions. Without it the threads cannot start, so the page says why.
  function noEntry() {
    const start = setUp(spec()), labels = inspected?.labels ?? [];
    const k = start.findIndex(({entry}) => !labels.some(({name, section}) => name === entry && section === '.text'));
    if (k < 0) return false;
    stepping = false; lanes = null; ui.restart.hidden = true;
    say('The threads did not start.');
    problem(0, `Thread ${letter(k)} starts at the label \`${start[k].entry}\`, but the program has no such label among its instructions. Put the label back, with a colon after it.`);
    return true;
  }
  const stepThread = k => {
    if (!busy && stepping && !paused && built === joined() && lanes && !lanes[k]?.live) { say(`Thread ${letter(k)} has ended. ${lanes.some(lane => lane.live) ? 'Step another thread.' : ''}`.trim()); return; }
    return work(async (ask, stage) => {
      const again = !stepping || paused || built !== joined();
      paused = false;
      const wrong = await build(ask, stage);
      if (wrong) return wrong;
      if (stopped) return halted();
      if (again && noEntry()) return 'build-failed';
      if (again) held = null;
      const before = again ? null : lanes, state = withFloats(await lineStep(ask, code, again ? firstStep(spec(), {thread: k}) : {thread: k}));
      const did = state.ran ? `Thread ${letter(k)} ran ${lineIn(state.ran, state.ranFile)}.` : `Thread ${letter(k)} has ended.`;
      return showLanes(ask, state, {ranBy: k, before, words: did});
    });
  };
  // After Send to memory the focus goes to the first Send to memory left in that thread's box, or to the box.
  const refocus = k => requestAnimationFrame(() => { const box = ui.threads?.children[k]; (box?.querySelector('button') ?? box)?.focus?.({preventScroll: true}); });
  const drain = (k, i) => work(async ask => {
    if (paused) { say(LANE_START); return; }
    if (!stepping || built !== joined()) { say('Step to start the threads again.'); return; }
    const before = lanes, waiting = lanes[k].waiting[i], state = withFloats(await ask('step', {thread: k, drain: i}));
    const done = await showLanes(ask, state, {ranBy: k, before, words: `A store of thread ${letter(k)} to ${placeName(inspected?.labels ?? [], waiting.address)} reached memory.`});
    refocus(k);
    return done;
  });
  // `to`: Run stops after the lesson's turns, where the question looks.
  const runThreads = to => work(async (ask, stage) => {
    paused = false;
    const wrong = await build(ask, stage);
    if (wrong) return wrong;
    if (noEntry()) return 'build-failed';
    held = null;
    const {state, bytes, ending, count} = await runTurns(ask, code, spec(), {to: Boolean(to), read: () => memory(ask), stopped: () => stopped, most: 2000, ms: PATIENCE, labels: inspected?.labels ?? []});
    if (stopped && state?.live) return halted();
    const there = Boolean(to) && state.live, long = !to && state.live;
    return showLanes(ask, withFloats(state), {ranBy: -1, before: null, there, bytes: withStores(wanted, bytes, ending), long,
      words: there ? 'The page ran the threads in the order of this lesson, and stopped the program there.' : long ? `The threads ran ${count} lines, and the program has not ended. A thread may wait for ever.` : ''});
  });
  ui.run.addEventListener('click', () => { const to = runTo?.(); if (spec()) runThreads(to); else if (to) step(true, to); else run(); });
  ui.steps.forEach((button, k) => button.addEventListener('click', () => spec() ? stepThread(k) : step()));
  ui.restart.addEventListener('click', () => {
    if (!spec()) { step(true); return; }
    if (busy) return;
    stepping = paused = false; lanes = null; ui.restart.hidden = true;
    drawEditor(); stale(true);
    say(LANE_START);
    ui.steps[0]?.focus({preventScroll: true});
  });
  ui.round.addEventListener('click', () => step(false, 'round'));
  ui.leave.addEventListener('click', () => step(false, 'leave'));
  // The machine can only stop what it is doing. A stop that comes between two requests is
  // remembered here, and the next one is not sent. It is also asked again until the run is over.
  ui.stop.addEventListener('click', () => { stopped = true; if (!between) interrupt(); clearInterval(stopping); stopping = setInterval(interrupt, 300); });
  ui.code.addEventListener('input', () => {
    if (files) files[at].text = text();
    if (faults.size) { faults = new Set(); drawTabs(); }
    stepping = paused = false; ui.restart.hidden = ui.problem.hidden = true;
    next = error = 0; lanes = null;
    if (shown) { stale(true); say('You have changed the program. Run it to see what it does now.'); }
    drawEditor();
    on.edited?.();
  });
  onGone(() => {
    built = null; builds++;
    if (busy || !stepping) return;
    stepping = false; next = 0; ui.restart.hidden = true; lanes = null;
    say('The code runner has stopped. Step starts this program again from its first line.');
    drawEditor();
    on.busy?.();
  });
  new ResizeObserver(() => { drawEditor(); fitRounds(); }).observe(ui.code.parentElement);
  clear();
  return {
    get busy() { return busy; },
    // Between two instructions of the program in the editor.
    get live() { return stepping && !paused; },
    get ran() { return ran; },
    get failed() { return failed; },
    // The runtime's reply to the last build that worked: the instructions and the labels.
    get build() { return inspected; },
    // What the model processor counted for the program that ran last (model.mjs), or nothing.
    model(found) { if (!ui.model) return; if (found) { drawModel(ui.model, found, code, inspected?.labels ?? []); fitRounds(); } else ui.model.hidden = true; },
    get missed() { return missed; },
    get result() { return ui.box.hidden ? ui.registers ?? ui.status : ui.box; },
    load(source, name = here) { here = name; kept.delete(name); missed = null; tried.delete(source); ui.code.value = source; clear(); },
    swap,
    // The program in the editor passed its check: its build is the one for the card's file.
    keepFile() { if (built === joined() && model.image) passedImage = model.image; },
    forget() { kept.clear(); tried.clear(); missed = null; },
    // Another build went to the runtime, so the program in the editor is built again before it runs.
    rebuild() { built = null; },
  };
}
