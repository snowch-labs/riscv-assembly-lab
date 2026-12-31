// SPDX-License-Identifier: MIT
// The Model panel: what the model processor (model.mjs) made of the instructions that ran. The rows
// are the instructions that really ran, in order. The cycles are the model's, and the panel says so.
import {MISS, STAGE_NAMES} from './model.mjs';
import {instructions} from './instructions.mjs';

// More rows than this make a grid that nobody reads. The numbers above it are still there.
export const ROWS = 60;
const plural = (count, one, more = one + 's') => `${count} ${count === 1 ? one : more}`;

// Chapter 12 shows each branch and its guesses, not a grid of cycles. A branch that ran more often shows its first
// COLUMNS times.
export const COLUMNS = 40;
// The rule of each lesson of Chapter 12, in one sentence.
export const RULES = {
  backwards: 'The model guesses that a branch back to an earlier line jumps, and that a branch forward does not.',
  last: 'The model guesses that each branch does what it did the last time.',
  counter: 'The model keeps a count from 0 to 3 for each branch. A jump counts up and no jump counts down, and from 2 up the model guesses that the branch jumps.',
};

// Chapter 13: the cache in one sentence or two, for each kind of cache.
export const CACHES = {
  1: `The cache of the model has 4 lines of 32 bytes. Each 32 bytes of memory can use one line: line 0, 1, 2, 3, and then 0 again. A miss copies its 32 bytes into that line, in place of what was there, and waits ${MISS} cycles.`,
  2: `The cache of the model has the same 4 lines of 32 bytes, as 2 sets of 2 places. Each 32 bytes of memory can use one set: set 0, 1, and then 0 again. A miss copies its 32 bytes into an empty place of that set, or else over the line used longest ago, and waits ${MISS} cycles.`,
};
// A memory table of more rows than this is cut. The numbers above it are still there.
export const MEMORY_ROWS = 32;

// The sentences above the grid, also for a test.
export function sentences({instructions: count, cycles, waits, jumps, lost, wrongGuesses, branches, rule, memory}, cut) {
  const guessed = rule && rule !== 'never';
  if (memory) {
    const {loads, misses, hits} = memory, all = loads.length;
    const missed = !misses ? 'None missed the cache.' : `${misses === all ? all > 1 ? 'Every one' : 'It' : misses} missed the cache and waited ${MISS} cycles${misses > 1 ? ` each: ${plural(MISS * misses, 'cycle')} in all` : ''}.`;
    const found = !hits ? '' : hits === all ? `${all > 1 ? 'Every one' : 'It'} found its number in the cache.` : `${hits} found ${hits === 1 ? 'its number' : 'their numbers'} in the cache.`;
    return [`${plural(count, 'instruction')} took ${plural(cycles, 'cycle')}.`,
      ...all ? [`${plural(all, 'load')} ran.`, ...misses === all ? [missed] : hits === all ? [found] : [missed, found]] : ['No load ran, so the cache did nothing.'],
      // The guess and the wait for a load still count, and a check can ask about them.
      waits ? `${plural(waits, 'instruction')} needed the number that the load just before ${waits === 1 ? 'it' : 'them'} brought, and waited 1 cycle${waits === 1 ? '' : ' each'} for it.` : 'No instruction needed the number of the load just before it.',
      ...branches.length ? [`The branches ran ${plural(branches.length, 'time')}, and ${plural(wrongGuesses, 'guess', 'guesses')} ${wrongGuesses === 1 ? 'was' : 'were'} wrong.`] : [],
      ...cut ? ['The program ran so many instructions that the model stopped counting.'] : []];
  }
  return [
    `${plural(count, 'instruction')} took ${plural(cycles, 'cycle')}.`,
    ...guessed && !waits ? [] : [waits ? `${plural(waits, 'instruction')} waited for a load, 1 cycle each.` : 'No instruction waited for a load.'],
    ...guessed ? [`The branches ran ${plural(branches.length, 'time')}, and ${plural(wrongGuesses, 'guess', 'guesses')} ${wrongGuesses === 1 ? 'was' : 'were'} wrong.`,
      wrongGuesses ? `Each wrong guess threw away 2 instructions, and cost 2 cycles: ${plural(lost, 'cycle')} in all.` : 'No guess threw anything away.']
      : [jumps ? `${plural(jumps, 'jump')} threw away ${plural(lost, 'instruction')}, and cost ${plural(lost, 'cycle')}.` : 'No jump threw anything away.'],
    ...cut ? ['The program ran so many instructions that the model stopped counting.'] : [],
  ];
}

// What is recorded and what is modelled, for the panel and a test.
export const notes = (ending, rule = 'never', cache = false) => [...cache
  ? ['Recorded: the address of each load.', 'Modelled: the cache and the cycles, on a model of a simple processor. Real caches are far larger.']
  : rule === 'never'
  ? ['Recorded: the instructions in black, which ran in this order.', 'Modelled: the cycles, and the grey rows after a jump. They come from a model of a simple processor, not from the machine that ran the program.']
  : ['Recorded: the branches, and where each one went every time it ran.', 'Modelled: the guesses and the cycles. They come from a model of a simple processor, not from the machine that ran the program.', 'Real processors remember more, such as the pattern of the last branches, so they guess some branches better than this model.'],
  ...ending ? ['The last three lines, which end the program, are not counted.'] : []].join(' ');

function make(name, className = '', text = '') {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// `found` is {model, cut} from model.mjs, `code` the runtime's list of the program's instructions, and `labels`
// the names that the build gave to addresses.
export function drawModel(part, {model, cut, ending}, code, labels = []) {
  const title = make('h3', '', 'On the model processor'), listed = instructions(code), words = new Map(listed.map(({address, text}) => [address, text])), lines = new Map(listed.map(({address, line}) => [address, line]));
  title.id = 'model-title';
  const note = make('p', 'small', notes(ending, model.rule, Boolean(model.memory)));
  const sum = make('p', 'model-sum');
  sum.append(make('strong', '', sentences(model, cut)[0]), ' ', sentences(model, cut).slice(1).join(' '));
  const rule = model.memory ? CACHES[model.memory.ways] : RULES[model.rule];
  const parts = [title, note, ...rule ? [make('p', 'model-rule', rule)] : [], sum];
  if (model.memory) parts.push(...cacheTables(model.memory, labels));
  else if (RULES[model.rule]) parts.push(...guesses(model, words, title.id, lines));
  else if (model.rows.length && model.rows.length <= ROWS) {
    const table = make('table'), box = make('div', 'rounds-box'), head = make('tr');
    table.setAttribute('aria-labelledby', title.id);
    const corner = make('th', '', 'Instruction');
    corner.scope = 'col';
    head.append(corner, ...Array.from({length: model.cycles}, (_, i) => { const node = make('th', '', String(i + 1)); node.scope = 'col'; return node; }));
    table.append(head);
    for (const row of model.rows) {
      const line = make('tr', row.thrown ? 'is-thrown' : ''), name = make('th', '', words.get(row.address) ?? '\u2013');
      name.scope = 'row';
      if (row.thrown) name.append(make('span', 'visually-hidden', ', thrown away'));
      const at = new Map(row.cells.map(([cycle, stage, waits]) => [cycle, {stage, waits}]));
      line.append(name, ...Array.from({length: model.cycles}, (_, i) => {
        const here = at.get(i + 1), node = make('td', here?.waits ? 'is-wait' : '', here?.stage ?? '');
        if (here?.waits) node.append(make('span', 'visually-hidden', ' waits'));
        return node;
      }));
      table.append(line);
    }
    box.append(table);
    parts.push(box, make('p', 'small model-key', `${Object.entries(STAGE_NAMES).map(([letter, name]) => `${letter} ${name}`).join(', ')}. A letter in a dashed box: the instruction waits in that stage. A grey row: an instruction that the model fetched and threw away. It never ran.`));
  } else if (model.rows.length) parts.push(make('p', 'small', `The program ran too many instructions to draw a row for each. The grid shows at most ${ROWS} rows.`));
  part.replaceChildren(...parts);
  part.hidden = false;
}

// A row for each branch, in the order of the program, its count of wrong guesses next to its name, so that a phone shows it
// without a scroll, and a column for each time it ran: J when it jumped, N when it did not. A wrong guess has a box round it.
function guesses({branches}, words, labelledBy, lines) {
  if (!branches.length) return [make('p', 'small', 'No branch ran, so the model guessed nothing.')];
  const each = new Map();
  for (const branch of branches) each.set(branch.address, [...each.get(branch.address) ?? [], branch]);
  const order = [...each.keys()].sort((a, b) => a - b), most = Math.min(COLUMNS, Math.max(...[...each.values()].map(list => list.length)));
  const table = make('table'), box = make('div', 'rounds-box'), head = make('tr'), cell = (name, text) => { const node = make(name, '', text); if (name === 'th') node.scope = 'col'; return node; };
  table.setAttribute('aria-labelledby', labelledBy);
  head.append(cell('th', 'Branch'), cell('th', 'Wrong'), ...Array.from({length: most}, (_, i) => cell('th', String(i + 1))));
  table.append(head);
  for (const address of order) {
    // The lessons name a branch by its line, so the row says it too.
    const runs = each.get(address), line = make('tr'), name = make('th'), at = lines.get(address);
    if (at) name.append(make('span', 'model-line', `Line ${at}`), ' ');
    name.append(words.get(address) ?? '\u2013');
    name.scope = 'row';
    line.append(name, make('td', '', String(runs.filter(run => run.guess !== run.jumped).length)), ...Array.from({length: most}, (_, i) => {
      const run = runs[i];
      if (!run) return make('td');
      const wrong = run.guess !== run.jumped, node = make('td', wrong ? 'is-wrong' : '', run.jumped ? 'J' : 'N');
      if (wrong) node.append(make('span', 'visually-hidden', ', wrong guess'));
      return node;
    }));
    table.append(line);
  }
  box.append(table);
  const longer = [...each.values()].some(list => list.length > COLUMNS);
  return [box, make('p', 'small model-key', `J: the branch jumped. N: it did not jump. A letter in a box: the model guessed the other way, threw away 2 instructions and lost 2 cycles.${longer ? ` The table shows the first ${COLUMNS} times that each branch ran.` : ''}`)];
}

// Chapter 13. An address by the name before it, such as `nums + 32`, so that it can be found in the program.
function named(address, labels) {
  const near = labels.filter(label => label.address <= address && label.section !== '.text' && !label.name.startsWith('.') && label.name !== '_start').sort((a, b) => b.address - a.address)[0];
  return near ? `${near.name}${address > near.address ? ` + ${address - near.address}` : ''}` : `0x${address.toString(16)}`;
}

// Two tables. The first has a row for each 32 bytes of memory that a load used, with the line (or set) of the cache
// that those bytes can use, and a cell for each 8 bytes: H for a load that found them in the cache, M in a box for a
// load that missed, one letter for each load in the order they ran. The second is the cache when the program ended.
function cacheTables(memory, labels) {
  const {loads, ways, bytes, sets} = memory, place = ways === 1 ? 'Line' : 'Set';
  if (!loads.length) return [];
  const rows = new Map();
  for (const load of loads) {
    const row = rows.get(load.line) ?? {set: load.set, cells: Array.from({length: bytes / 8}, () => [])};
    row.cells[Math.floor((load.at - load.line) / 8)].push(load.hit);
    rows.set(load.line, row);
  }
  const order = [...rows.keys()].sort((a, b) => a - b), shown = order.slice(0, MEMORY_ROWS);
  const cell = (name, text) => { const node = make(name, '', text); if (name === 'th') node.scope = 'col'; return node; };
  const table = make('table', 'cache-memory'), box = make('div', 'rounds-box'), head = make('tr'), caption = make('caption', '', 'Memory, 32 bytes in each row');
  head.append(cell('th', 'Address'), cell('th', place), ...Array.from({length: bytes / 8}, (_, i) => cell('th', `+${8 * i}`)));
  table.append(caption, head);
  for (const start of shown) {
    const {set, cells} = rows.get(start), line = make('tr'), name = make('th');
    name.scope = 'row';
    name.append(named(start, labels), make('span', 'model-line', `0x${start.toString(16)}`));
    line.append(name, make('td', '', String(set)), ...cells.map(hits => {
      const node = make('td');
      for (const hit of hits) {
        // A screen reader says the word, not the letter.
        const mark = make('span', hit ? 'is-hit' : 'is-miss'), letter = make('span', '', hit ? 'H' : 'M');
        letter.setAttribute('aria-hidden', 'true');
        mark.append(letter, make('span', 'visually-hidden', hit ? ' hit' : ' miss'));
        node.append(mark);
      }
      return node;
    }));
    table.append(line);
  }
  box.append(table);
  const held = make('table', 'cache-lines'), now = make('tr'), heldBox = make('div', 'rounds-box');
  held.append(make('caption', '', 'The cache when the program ended'));
  now.append(cell('th', place), ...Array.from({length: ways}, (_, i) => cell('th', ways === 1 ? 'Holds 32 bytes from' : `Place ${i + 1}`)));
  held.append(now);
  memory.lines.forEach((places, set) => {
    const line = make('tr'), name = make('th', '', String(set));
    name.scope = 'row';
    // Oldest first, so that the place that goes next stands first.
    const kept = [...places].reverse();
    line.append(name, ...Array.from({length: ways}, (_, i) => make('td', '', kept[i] === undefined ? 'Empty' : named(kept[i], labels))));
    held.append(line);
  });
  heldBox.append(held);
  return [box, make('p', 'small model-key', `M in a box: a load that missed and waited ${MISS} cycles. H: a load that found its 8 bytes in the cache. Each letter is one load, in the order they ran. ${place}: the ${ways === 1 ? 'line' : 'set'} of the cache that those 32 bytes can use.${order.length > shown.length ? ` The table shows the first ${MEMORY_ROWS} rows.` : ''}`), heldBox, ...ways > 1 ? [make('p', 'small model-key', 'Each place holds 32 bytes from the address in it. Place 1 was used longest ago. In a full set, a miss pushes it out.')] : []];
}
