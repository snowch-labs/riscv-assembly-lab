// SPDX-License-Identifier: MIT
// The Model panel: what the model processor (model.mjs) made of the instructions that ran. The rows
// are the instructions that really ran, in order. The cycles are the model's, and the panel says so.
import {GUESS_NAMES, STAGE_NAMES} from './model.mjs';
import {instructions} from './instructions.mjs';

// More rows than this make a grid that nobody reads. The numbers above it are still there.
export const ROWS = 60;
const plural = (count, one, more = one + 's') => `${count} ${count === 1 ? one : more}`;

// The sentences above the grid, also for a test.
export function sentences({instructions: count, cycles, waits, jumps, lost}, cut) {
  return [
    `${plural(count, 'instruction')} took ${plural(cycles, 'cycle')}.`,
    waits ? `${plural(waits, 'instruction')} waited for a load, 1 cycle each.` : 'No instruction waited for a load.',
    jumps ? `${plural(jumps, 'jump')} threw away ${plural(lost, 'instruction')}, and cost ${plural(lost, 'cycle')}.` : 'No jump threw anything away.',
    ...cut ? ['The program ran so many instructions that the model stopped counting.'] : [],
  ];
}

// The sentences of a lesson about guessing, also for a test. They count wrong guesses, not jumps.
export function guessSentences({instructions: count, cycles, waits, guesses, wrong}, cut) {
  return [
    `${plural(count, 'instruction')} took ${plural(cycles, 'cycle')}.`,
    guesses ? `The processor guessed ${plural(guesses, 'time')} where a branch or jump would go, and was wrong ${plural(wrong, 'time')}${wrong ? ', 2 cycles each' : ''}.` : 'No branch or jump ran, so the processor had nothing to guess.',
    ...waits ? [`${plural(waits, 'instruction')} waited for a load, 1 cycle each.`] : [],
    ...cut ? ['The program ran so many instructions that the model stopped counting.'] : [],
  ];
}

// What is recorded and what is modelled, in a lesson about guessing.
export const guessNotes = ending => ['Recorded: the instructions that ran, and where each branch went.', 'Modelled: the guesses and the cycles. They come from a model of a simple processor, not from the machine that ran the program.', 'Real processors also remember the pattern of the last branches, so they guess some branches better than this model.',
  ...ending ? ['The last three lines, which end the program, are not counted.'] : []].join(' ');

// What is recorded and what is modelled, for the panel and a test.
export const notes = ending => ['Recorded: the instructions in black, which ran in this order.', 'Modelled: the cycles, and the grey rows after a jump. They come from a model of a simple processor, not from the machine that ran the program.',
  ...ending ? ['The last three lines, which end the program, are not counted.'] : []].join(' ');

function make(name, className = '', text = '') {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// A lesson about guessing shows each branch: what it did each time it ran, and where the guess was wrong.
// J: it jumped. N: it did not. One block for each branch, so that the letters wrap on a narrow screen.
function drawBranches(model, words) {
  const rule = make('p', 'model-rule');
  rule.append(make('strong', '', 'The rule: '), `${GUESS_NAMES[model.guess]}.`);
  if (!model.branches.length) return [rule];
  const list = make('ul', 'model-branches');
  for (const {address, times} of model.branches) {
    const item = make('li'), head = make('p', 'model-branch'), wrong = times.filter(time => time.wrong).length, letters = make('span', 'model-times');
    const {text, line} = words.get(address) ?? {text: '\u2013'};
    head.append(...line ? [make('span', 'model-line', `Line ${line}`), ' '] : [], make('code', '', text), ' ', make('span', 'model-count', `${plural(wrong, 'wrong guess', 'wrong guesses')} of ${times.length}`));
    letters.append(...times.map(({jumped, wrong}) => {
      const node = make('span', wrong ? 'model-time is-wrong' : 'model-time'), letter = make('span', '', jumped ? 'J' : 'N');
      letter.setAttribute('aria-hidden', 'true');
      node.append(letter, make('span', 'visually-hidden', `${jumped ? 'jumped' : 'did not jump'}${wrong ? ', guessed wrong' : ''},`));
      return node;
    }));
    item.append(head, letters);
    list.append(item);
  }
  return [rule, list, make('p', 'small model-key', 'J: the branch jumped. N: it did not jump. A letter in a dashed box: the processor guessed wrong, and threw away 2 instructions.')];
}

// `found` is {model, cut, ending, rules} from model.mjs, and `code` the runtime's list of the program's instructions.
// `rules` is the lesson's `model` field. A lesson that names a guessing rule shows the branches, not the grid.
export function drawModel(part, {model, cut, ending, rules}, code) {
  const title = make('h3', '', 'On the model processor'), words = new Map(instructions(code).map(({address, text, line}) => [address, {text, line}]));
  title.id = 'model-title';
  if (rules?.guess) {
    const sum = make('p', 'model-sum'), said = guessSentences(model, cut);
    sum.append(make('strong', '', said[0]), ' ', said.slice(1).join(' '));
    part.replaceChildren(title, make('p', 'small', guessNotes(ending)), sum, ...drawBranches(model, words));
    part.hidden = false;
    return;
  }
  const note = make('p', 'small', notes(ending));
  const sum = make('p', 'model-sum');
  sum.append(make('strong', '', sentences(model, cut)[0]), ' ', sentences(model, cut).slice(1).join(' '));
  const parts = [title, note, sum];
  if (model.rows.length && model.rows.length <= ROWS) {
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
