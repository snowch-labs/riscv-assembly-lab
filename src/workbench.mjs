// SPDX-License-Identifier: MIT
// The editor, the registers, Output, and Run and Step. It knows nothing about
// lessons, so a page with only a free editor can use it as it is.
//
// mountWorkbench(root, {registers, on}) finds its parts in root by their data-
// names. It calls on.start(), on.edited(), on.stepped(state) and on.ended(result),
// and asks on.buildFailed(source, reply) for better words than the usual ones.
import {ask, progress} from './machine.mjs';
import {REGISTER, signed} from './check.mjs';
import {buildHelp, endHelp} from './messages.mjs';

const LINE = 24;                          // the editor's line height in course.css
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
const element = (name, className, text = '') => {
  const node = document.createElement(name);
  if (className) node.className = className;
  rich(node, text);
  return node;
};

export function mountWorkbench(root, {registers = [], on = {}} = {}) {
  const part = name => root.querySelector(`[data-${name}]`);
  const ui = {code: part('code'), numbers: part('numbers'), marker: part('marker'), run: part('run'), step: part('step-button'), restart: part('restart'), stop: part('stop'),
    status: part('status'), problem: part('problem'), registers: part('registers'), others: part('others'), box: part('output-box'), output: part('output'), exit: part('exit-value')};
  const outputStays = !ui.box.hidden;
  let busy = false, built = null, stepping = false, shown = false, next = 0, error = 0, last = null;
  const say = text => rich(ui.status, text);
  const text = () => ui.code.value;
  const row = number => (text().split('\n')[number - 1] ?? '').replace(/#.*/, '').trim();

  function drawEditor() {
    const count = text().replace(/\n$/, '').split('\n').length, line = next || error;
    ui.numbers.textContent = Array.from({length: count}, (_, i) => (i + 1 === next ? '\u25B8' : '') + (i + 1)).join('\n');
    ui.code.style.height = count * LINE + (ui.code.scrollWidth > ui.code.clientWidth ? 16 : 0) + 'px';
    ui.marker.hidden = !line;
    ui.marker.classList.toggle('is-error', !next && Boolean(error));
    ui.marker.style.top = `calc(.6rem + ${(line - 1) * LINE}px)`;
  }
  function drawRegisters(regs, changed = [], before = null) {
    if (!ui.registers) return;
    const value = (from, name) => String(signed(from[REGISTER[name]]));
    ui.registers.replaceChildren(...registers.map(name => {
      const cell = element('div', 'register' + (changed.includes(name) ? ' is-changed' : '')), dd = element('dd', '', regs ? value(regs, name) : '\u2013');
      dd.append(element('span', 'was', changed.includes(name) ? `was ${before ? value(before, name) : 0}` : name === 'x0' ? 'always 0' : ''));
      cell.append(element('dt', '', name), dd);
      return cell;
    }));
    const others = regs ? OWN.filter(name => !registers.includes(name) && regs[REGISTER[name]] !== 0n) : [];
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
    next = error = 0; stepping = shown = false; last = null;
    ui.restart.hidden = ui.problem.hidden = true;
    stale(false); drawRegisters(null); drawOutput(null); drawExit(null); drawEditor(); say('');
  }
  function problem(line, words, source, stage) {
    error = line;
    const nodes = [element('strong', '', line ? `Look at line ${line}.` : 'Look at the whole program.'), element('p', '', words)];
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
  function setBusy(is) {
    busy = is;
    for (const button of [ui.run, ui.step, ui.restart]) button?.setAttribute('aria-disabled', String(is));
    ui.code.readOnly = is;
    if (!is) ui.stop.hidden = true;
  }

  async function build() {
    if (built === text()) return true;
    built = null;
    const source = text(), reply = await ask('build', {source});
    if (reply.ok) { built = source; return true; }
    next = 0; stepping = false; ui.restart.hidden = true;
    if (shown) stale(true);
    if (reply.stage === 'stopped') { say('You stopped it.'); drawEditor(); return false; }
    say('The program did not build, so nothing ran.');
    const help = buildHelp(source, reply), own = on.buildFailed?.(source, reply);
    problem(help.line, own ?? help.text, reply.out, reply.stage);
    return false;
  }
  async function work(task) {
    if (busy) return;
    setBusy(true);
    let ready = false;
    const slow = setTimeout(() => { if (ready) ui.stop.hidden = false; else say('Getting ready\u2026'); }, 600);
    progress.listener = share => { if (!ready) say(`Getting ready\u2026 ${Math.min(99, Math.round(share * 100))}%`); };
    try {
      await ask('start');
      ready = true;
      ui.problem.hidden = true; error = 0;
      on.start?.();
      await task();
    } catch (reason) {
      built = null; stepping = false;
      say(`Something went wrong on this page, not in your program. Load the page again. (${reason.message})`);
    } finally {
      clearTimeout(slow);
      setBusy(false);
    }
  }
  function finished(result) {
    stepping = false; next = 0; ui.restart.hidden = true;
    const help = endHelp(result);
    drawExit(result);
    if (help) { say(result.end.stopped ? '' : 'The program did not end by itself.'); problem(help.line, help.text); return; }
    say(result.end.status ? `The program ended with exit status ${result.end.status}.` : 'The program ran to its end.');
    drawEditor();
  }
  const run = () => work(async () => {
    if (!await build()) return;
    const result = await ask('run', {limit: 5000});
    shown = true; stale(false);
    drawRegisters(result.regs); drawOutput(result); finished(result);
    await on.ended?.(result);
  });
  const step = (restart = false) => work(async () => {
    const again = restart || !stepping || built !== text();
    if (!await build()) return;
    let result = await ask('step', {restart: again});
    // There is nowhere to type yet, so a program that reads finds the end of its input.
    if (result.waiting) result = await ask('end');
    shown = true; stale(false);
    const names = (result.changed ?? []).map(number => NAME[number]);
    if (result.regs) { drawRegisters(result.regs, names, again ? null : last); last = result.regs; }
    drawOutput(result);
    if (result.live) {
      stepping = true; next = result.line;
      ui.restart.hidden = false;
      drawExit(null); drawEditor();
      const seen = names.filter(name => registers.includes(name) || OWN.includes(name));
      say(`Line ${result.ran} ran. ${seen.map(name => `Now \`${name}\` holds ${signed(result.regs[REGISTER[name]])}. `).join('')}` + (next ? `Next is line ${next}: \`${row(next)}\`` : 'There is no line after it.'));
    } else {
      finished(result);
      if (result.end?.status !== undefined) say(`Line ${result.ran} ran, and the program ended${result.end.status ? ` with exit status ${result.end.status}` : ''}.`);
    }
    on.stepped?.(result);
    if (!result.live) await on.ended?.(result);
  });

  ui.run.addEventListener('click', run);
  ui.step?.addEventListener('click', () => step());
  ui.restart.addEventListener('click', () => step(true));
  ui.stop.addEventListener('click', () => ask('stop'));
  ui.code.addEventListener('input', () => {
    stepping = false; ui.restart.hidden = ui.problem.hidden = true;
    next = error = 0;
    if (shown) { stale(true); say('You have changed the program. Run it to see what it does now.'); }
    drawEditor();
    on.edited?.();
  });
  // The first touch starts the machine, so the first run does not wait.
  ui.code.addEventListener('focus', () => { if (document.documentElement.classList.contains('can-run')) ask('start').catch(() => {}); }, {once: true});
  new ResizeObserver(drawEditor).observe(ui.code.parentElement);
  clear();
  return {
    get busy() { return busy; },
    load(source) { ui.code.value = source; clear(); },
    // Adds a sentence to what the status line says.
    add(text) { ui.status.append(' ' + text); },
  };
}
