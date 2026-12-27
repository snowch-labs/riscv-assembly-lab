// SPDX-License-Identifier: MIT
// The Model panel: what the model processor (model.mjs) made of the instructions that ran. The rows
// are the instructions that really ran, in order. The cycles are the model's, and the panel says so.
import {STAGE_NAMES} from './model.mjs';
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

// The sentences above the grid, also for a test.
export function sentences({instructions: count, cycles, waits, jumps, lost, wrongGuesses, branches, rule}, cut) {
  const guessed = rule && rule !== 'never';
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
export const notes = (ending, rule = 'never') => [...rule === 'never'
  ? ['Recorded: the instructions in black, which ran in this order.', 'Modelled: the cycles, and the grey rows after a jump. They come from a model of a simple processor, not from the machine that ran the program.']
  : ['Recorded: the branches, and where each one went every time it ran.', 'Modelled: the guesses and the cycles. They come from a model of a simple processor, not from the machine that ran the program.', 'Real processors remember more, such as the pattern of the last branches, so they guess some branches better than this model.'],
  ...ending ? ['The last three lines, which end the program, are not counted.'] : []].join(' ');

function make(name, className = '', text = '') {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// `found` is {model, cut} from model.mjs, and `code` the runtime's list of the program's instructions.
export function drawModel(part, {model, cut, ending}, code) {
  const title = make('h3', '', 'On the model processor'), listed = instructions(code), words = new Map(listed.map(({address, text}) => [address, text])), lines = new Map(listed.map(({address, line}) => [address, line]));
  title.id = 'model-title';
  const note = make('p', 'small', notes(ending, model.rule));
  const sum = make('p', 'model-sum');
  sum.append(make('strong', '', sentences(model, cut)[0]), ' ', sentences(model, cut).slice(1).join(' '));
  const parts = [title, note, ...RULES[model.rule] ? [make('p', 'model-rule', RULES[model.rule])] : [], sum];
  if (RULES[model.rule]) parts.push(...guesses(model, words, title.id, lines));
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
