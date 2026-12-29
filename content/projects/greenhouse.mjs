// SPDX-License-Identifier: MIT
// The project of Part 4, "How a processor gets fast". One loop reads a log of temperatures and
// counts three things. Each step asks the model processor of src/model.mjs about one of the three
// chapters: a load that waits, a branch that is guessed wrong, and two lists that share the cache.
// README.md in content/ says what a project holds.
import {asm, ENDING} from '../system.mjs';

const DATA = room => `.data
.balign 128
inside:
    .dword 19, 21, 24, 27
    .dword 28, 26, 23, 20
${room}outside:
    .dword 14, 18, 24, 30
    .dword 31, 24, 21, 17
`;
const SAME = '.balign 128\n';
const START = `.text
.globl _start
_start:
    la t0, inside
    li t1, 8
    li s1, 0
`;
const GIVEN = asm`
${DATA(SAME)}${START}
    # Your code here


${ENDING}`;
const WARM = '    li t5, 24\n    li s2, 0\n';
const OUTSIDE = '    li s3, 0\n';
const loop = (body, setup = '') => `${START}${setup}loop:
${body}    addi t1, t1, -1
    bne t1, x0, loop
`;
const ADD = `    ld t2, 0(t0)
    addi t0, t0, 8
    add s1, s1, t2
`;
const COUNT = `    slt t3, t5, t2
    add s2, s2, t3
`;
const both = far => `    ld t2, 0(t0)
    ld t4, ${far}(t0)
    addi t0, t0, 8
    add s1, s1, t2
${COUNT}    slt t3, t4, t2
    add s3, s3, t3
`;
const whole = (room, text) => `${DATA(room)}${text}
${ENDING}`;
const ONE = whole(SAME, loop(ADD));
const TWO = whole(SAME, loop(ADD + COUNT, WARM));
const THREE = whole(SAME, loop(both(128), WARM + OUTSIDE));
const FOUR = whole('', loop(both(64), WARM + OUTSIDE));

// The readings that the page puts in memory in place of the log, to test the lines that load them.
const COLD = [10, 30, 12, 29, 25, 11, 26, 13];
// Until step 4 the 64 bytes after `inside` are room, so the page fills them too: a loop of 16 rounds fails.
const PADDED = [...COLD, 99, 99, 99, 99, 99, 99, 99, 99];
const ENDLESS = 'The loop never ends. Does `t1` go down by 1 in each round, and does the branch at the end go back only while `t1` is not 0?';
const CRASH = 'The program broke off at a load. Does `t0` move on by 8 bytes in each round, and does the loop end after 8 rounds?';
const OTHERS = 'Your program is right for this log. The page also put other readings in memory, and then a count was wrong. Does the loop load each of the 8 readings once, and count with registers, not typed numbers?';
// Two branches or more: one of them stands inside the loop.
const BRANCH = String.raw`(?:\n\s*(?:\w+:\s*)?(?:b[a-z]+|j)\s[^]*){2}`;
const GUESSED = {phase: 'model', source: BRANCH, wrong: ['wrongGuesses'], text: 'The counts are right, but the model guessed wrong too often. A branch inside the loop goes one way for some hours and the other way for the rest. Count with `slt` in its place.',
  more: 'An `slt` puts 1 in its first register when its second register holds the smaller number, and 0 when not. Add that register to the count.'};
const WAITS = {phase: 'model', wrong: ['waits'], text: 'The numbers are right, but the model waits. An instruction uses a number that the `ld` just before it loaded. Put another line between the two, one that does not need that number.',
  more: 'Move a line that does not need the loaded number, so that it stands between the `ld` and the first line that uses that number.'};

// The readings of the log, as given. A hint that speaks of them fits only while they are there.
const kept = room => ({phase: 'registers', source: String.raw`^(?![^]*\.balign\s+128\s+inside:\s+\.dword\s+19,\s*21,\s*24,\s*27\s+\.dword\s+28,\s*26,\s*23,\s*20\s[^]*${room}outside:\s+\.dword\s+14,\s*18,\s*24,\s*30\s+\.dword\s+31,\s*24,\s*21,\s*17\s)`,
  text: 'The data is no longer as given: a line of the lists `inside` or `outside` has changed. Bring it back, and change only the instructions.'});
const KEPT = kept(String.raw`\.balign\s+128\s+`);
// The page fills the room after `inside` too. A loop of more than 8 rounds reads it.
const AGAIN = [{...KEPT, phase: 'again'}, {phase: 'again', source: String.raw`\bli\s+t1\s*,\s*(?!8\b)-?\d`, text: 'Nearly. The page also filled the memory after the 8 readings of `inside` and your loop read it too. Does the loop run 8 rounds, one for each reading?'}];
const SUM = {phase: 'registers', wrong: ['s1'], text: 'The sum in `s1` is no longer 188. Keep the lines of step 1 as they were, and put the new lines after the `add` that sums.'};
// An instruction can put 0 in a register in more ways than `li`. Then the page's own words say what is wrong.
const zeroed = names => names.map(name => ({phase: 'start', source: String.raw`^(?![^]*\bli\s+${name}\s*,\s*0\b)`, text: `Nearly. Your program is right only when a register holds 0 when it starts. Put 0 in \`${name}\` yourself, before the loop.`}));
const LIMIT = [
  {phase: 'again', fails: ['limit'], text: 'Nearly. The page also tried the limit 20 in `t5` and then the count was wrong. Compare each reading with the limit in `t5` and not with a typed 24.'},
  {phase: 'again', source: String.raw`\bli\s+t5\s*,\s*(?!24\b)-?\d`, text: 'Nearly. The page also put other readings in memory, and one of them is 25. Then the warm hours were wrong. Is the limit in `t5` still 24?'},
];
const ONCE = {phase: 'model', text: 'The counts are right, but the model guessed wrong more than once. Only the branch at the end of the loop should be guessed wrong, in the last round.'};
// The hints for the three counts, in steps 3 and 4.
const REPORT = [
  {phase: 'registers', wrong: ['s1', 's2'], text: 'The sum or the warm hours are no longer right. Let the lines of steps 1 and 2 do their work first, and put the new lines after the addition to `s2` in the loop.'},
  {phase: 'registers', regs: {s3: 0}, text: 'At the end `s3` holds 0. Does a line in the loop add the result of the comparison to `s3` in each round?'},
  {phase: 'registers', regs: {s3: 8}, text: 'At the end `s3` holds 8, so every hour counted. Does the new `ld` reach the reading outside at the same hour?'},
  {phase: 'registers', regs: {s3: 6}, text: 'At the end `s3` holds 6 and it should hold 5. In the third hour both readings are 24, and that hour should not count. Count only when inside is above outside.'},
  {phase: 'registers', regs: {s3: 2}, source: String.raw`\bslt\s+\w+\s*,\s*t2\s*,\s*t4\b`, text: 'At the end `s3` holds 2, the hours warmer outside. An `slt` gives 1 when its second register is smaller than its third. Which register should stand second?'},
  {phase: 'registers', regs: {s3: 3}, text: 'At the end `s3` holds 3 and it should hold 5. Does the `slt` before the addition to `s3` compare the two readings of the hour?'},
];
const ANY_HOUR = {phase: 'registers', text: 'At the end `s3` should hold 5. Use the Next round button and compare `t2` and `t4` in each round.'};

export default {
  id: 'fast-greenhouse',
  part: 3,
  title: 'A fast greenhouse report',
  objective: 'Write one loop over a log of temperatures that waits for nothing, guesses well and keeps its numbers in the cache.',
  intro: [
    'A greenhouse logs the temperature inside and outside once an hour. A small processor in the greenhouse reads the log and reports on it. In this project you write that report, with what you learned in Part 4.',
    'You build one program in four steps. Each step makes the report do more, and asks the model processor of Part 4 to run it fast. The project is optional, and your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program reads 8 hours of the log in one loop. It counts three things, and on the model processor it waits for no load, guesses one branch wrong and misses the cache 4 times.',
    table: {head: ['Register', 'What it holds', 'For this log'], rows: [['`s1`', 'The sum of the readings inside', '188'], ['`s2`', 'The hours above 24 degrees inside', '3'], ['`s3`', 'The hours warmer inside than outside', '5']]},
  },
  steps: [{
    id: 'sum-inside',
    title: 'Add up the day',
    model: true,
    registers: ['t0', 't1', 't2', 's1'],
    goal: [
      'The list `inside` holds 8 readings of 8 bytes, one for each hour. The program already puts its address in `t0` and the number of rounds in `t1` for you.',
      {list: ['Write a loop that adds the 8 readings to `s1`', 'Let `t1` count the rounds down to 0, with the branch at the end of the loop', 'On the model processor, no instruction should wait for a load']},
      'For this log `s1` should end with 188.',
    ],
    help: [
      'Lesson {wait-load} shows why an instruction waits when it uses a number that was loaded just before it.',
      'Lesson {jump-cost} shows a loop with its branch at the end. Run your program first, and read the grid under the registers.',
    ],
    outline: ['the label loop', 'load the reading at t0 into t2', 'move t0 on by 8 bytes', 'add t2 to s1', 'take 1 from t1', 'if t1 is not 0, go back to loop'],
    program: GIVEN,
    expect: {s1: 188, model: {waits: {atMost: 0}}},
    again: [{name: 'readings', set: {inside: PADDED}, expect: {s1: 156}}],
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'crash', text: CRASH},
      KEPT,
      {phase: 'registers', regs: {s1: 0}, text: 'At the end `s1` holds 0. Under the comment, does a loop load each reading into `t2` and add it to the sum?'},
      {phase: 'registers', regs: {s1: 19}, text: 'At the end `s1` holds 19, the first reading only. After the `add` the program should go back for the next reading, 8 bytes further on.'},
      {phase: 'registers', regs: {s1: 152}, text: 'At the end `s1` holds 152, the first reading 8 times. In each round the `ld` should load from an address 8 bytes further on.'},
      {phase: 'registers', regs: {s1: 168}, text: 'At the end `s1` holds 168, so one reading is missing. Use the Next round button: the loop should run 8 times, once for each reading.'},
      {phase: 'registers', text: 'At the end `s1` should hold 188, the sum of the 8 readings. Use the Next round button, and watch `t2` and `s1` in each round.'},
      ...zeroed(['s1']),
      ...AGAIN,
      {phase: 'again', text: OTHERS},
      WAITS,
    ],
    general: 'At the end `s1` should hold 188. Use the Next round button and see what changes in each round.',
    answer: ONE,
    why: 'The `addi` stands between the `ld` and the addition that uses its number, so nothing waits.',
    pass: 'The sum is right, and no instruction waits. The grid shows each `ld` with a line after it that does not need its number.',
  }, {
    id: 'warm-hours',
    title: 'Count the warm hours',
    model: {guess: 'counter'},
    registers: ['t2', 't3', 't5', 's2'],
    goal: [
      'Plants suffer above 24 degrees. Count the hours when the reading inside was above 24, in the same loop.',
      {list: ['Put the limit 24 in `t5` and 0 in `s2` before the loop', 'In each round, add 1 to `s2` when the reading is above the limit', 'Keep the sum in `s1`', 'At most 1 guess should be wrong on the model processor, at the end of the loop']},
      'For this log `s2` should end with 3. A reading of 24 itself does not count.',
    ],
    help: [
      'Lesson {data-branch} shows why a branch on the readings is guessed wrong so often.',
      'The task of Chapter 12 counts the numbers above a limit with no branch at all. It uses `slt` from lesson {compare}.',
    ],
    outline: ['before the loop: 24 in t5, 0 in s2', 'in the loop: set t3 to 1 if t5 is less than t2', 'add t3 to s2'],
    expect: {s1: 188, s2: 3, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'limit', register: 't5', from: 24, to: 20, expect: {s1: 188, s2: 6}},
      {name: 'readings', set: {inside: PADDED}, expect: {s1: 156, s2: 4}},
    ],
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'crash', text: CRASH},
      KEPT,
      SUM,
      {phase: 'registers', regs: {s2: 0}, text: 'The sum is right, but `s2` holds 0 at the end. Does a line in the loop add the result of the comparison to `s2` in each round?'},
      {phase: 'registers', regs: {s2: 4}, source: String.raw`\bslt\s+\w+\s*,\s*t2\s*,\s*t5\b`, text: 'At the end `s2` holds 4, the hours below 24. An `slt` gives 1 when its second register is smaller than its third. Which register should stand second?'},
      {phase: 'registers', regs: {s2: 4}, text: 'At the end `s2` holds 4 and it should hold 3. Only the readings above 24 count, and they are 27, 28 and 26.'},
      {phase: 'registers', regs: {s2: 5}, text: 'At the end `s2` holds 5, the hours of 24 and below. Count the hours above the limit.'},
      {phase: 'registers', regs: {s2: 8}, text: 'At the end `s2` holds 8, so every hour was counted. Is the limit 24 in `t5` before the loop, and does the loop add the result of a comparison?'},
      {phase: 'registers', text: 'At the end `s2` should hold 3: the readings 27, 28 and 26. Use the Next round button and watch `t3` and `s2` in each round.'},
      ...zeroed(['s1', 's2']),
      ...AGAIN,
      ...LIMIT,
      {phase: 'again', text: OTHERS},
      GUESSED,
      ONCE,
    ],
    general: 'At the end `s1` should hold 188 and `s2` should hold 3. Use the Next round button and watch `s2` in each round.',
    answer: TWO,
    why: 'The `slt` gives 1 for a warm hour and 0 for the others, so adding its result to `s2` counts without a branch to guess.',
    pass: 'The count is right, and only the last round is guessed wrong. The loop has no branch inside it that the model could guess wrong.',
  }, {
    id: 'outside',
    title: 'Compare with outside',
    model: {cache: true},
    registers: ['t2', 't4', 't3', 's3'],
    goal: [
      'Is the greenhouse warmer than the air outside it? The list `outside` holds the 8 readings outside, at the same hours. It starts 128 bytes after the list `inside` starts.',
      {list: ['Put 0 in `s3` before the loop', 'In each round, load the reading outside into `t4`', 'Add 1 to `s3` when the reading inside is above the reading outside', 'Keep the other two counts, and still at most 1 wrong guess']},
      'For this log `s3` should end with 5.',
    ],
    help: [
      'A load can reach 128 bytes past the address in a register, as in lesson {same-lines}.',
      'The same `slt` as in step 2 compares the two readings. Only its registers change.',
    ],
    outline: ['before the loop: 0 in s3', 'in the loop: load the number 128 bytes past t0 into t4', 'set t3 to 1 if t4 is less than t2', 'add t3 to s3'],
    expect: {s1: 188, s2: 3, s3: 5, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'outside', set: {outside: [20, 20, 20, 20, 20, 20, 20, 20]}, expect: {s1: 188, s2: 3, s3: 6}},
      {name: 'readings', set: {inside: PADDED}, expect: {s1: 156, s2: 4, s3: 2}},
    ],
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'crash', text: CRASH},
      KEPT,
      ...REPORT,
      ANY_HOUR,
      ...zeroed(['s1', 's2', 's3']),
      ...AGAIN,
      ...LIMIT,
      {phase: 'again', fails: ['outside'], text: 'Nearly. The page also put other readings in the list `outside` and then `s3` was wrong. Load each reading outside from memory, in the round of its hour.'},
      {phase: 'again', text: OTHERS},
      GUESSED,
      ONCE,
    ],
    general: 'At the end `s3` should hold 5, and the other two counts as before. Use the Next round button and compare `t2` and `t4` in each round.',
    answer: THREE,
    why: 'The second `ld` reaches the reading outside at the same hour, 128 bytes on, and the `slt` gives 1 when it is lower.',
    pass: 'The report is right. But look at the memory table: each load missed the cache, all 16 of them. The next step is about that.',
  }, {
    id: 'share-cache',
    title: 'Keep both lists in the cache',
    model: {cache: true},
    registers: ['t2', 't4', 's2', 's3'],
    goal: [
      'In step 3 every load missed. The two lists start 128 bytes apart, so the same hour of both lists uses the same line of the cache.',
      {list: ['Change the data, so that the two lists use other lines of the cache', 'At most 4 loads should miss on the model processor', 'No instruction should wait for a load, and at most 1 guess should be wrong', 'All three counts stay as they are']},
    ],
    help: [
      'Lesson {same-lines} moves a list so that it no longer shares the lines of another one. The 64 bytes of `inside` fill only two lines of the cache.',
      'If `outside` moves, the `ld` that loads it has to reach it at its new place.',
    ],
    outline: ['let outside follow straight after inside', 'load the reading outside from 64 bytes past t0', 'keep a line between each ld and the first line that uses its number'],
    expect: {s1: 188, s2: 3, s3: 5, model: {misses: {atMost: 4}, waits: {atMost: 0}, wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'outside', set: {outside: [20, 20, 20, 20, 20, 20, 20, 20]}, expect: {s1: 188, s2: 3, s3: 6}},
      {name: 'readings', set: {inside: COLD}, expect: {s1: 156, s2: 4, s3: 2}},
      {name: 'moved', address: 0x40000, expect: {s1: 188, s2: 3, s3: 5}},
    ],
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'crash', text: CRASH},
      {phase: 'registers', source: String.raw`^(?![^]*\.balign\s+128\s+inside:)`, text: 'The line with `.balign` and 128 no longer stands straight above the label `inside` here. So the lists may stand at other addresses. Put it back there, and move the list `outside` instead.'},
      kept(''),
      {phase: 'registers', regs: {s1: 188, s2: 3, s3: 8}, source: String.raw`^(?![^]*\.balign\s+128\s+outside:)`, text: 'At the end `s3` holds 8, so every hour counted. Did the list `outside` move? The `ld` that loads it must reach it at its new place.'},
      {phase: 'registers', regs: {s1: 188, s2: 3}, source: String.raw`^(?![^]*\.balign\s+128\s+outside:)(?=[^]*\bld\s+\w+\s*,\s*128\s*\()`, text: 'The list `outside` stands at a new place now, but an `ld` still reaches 128 bytes on. Let it reach the reading of the same hour at the new place.'},
      ...REPORT,
      {phase: 'registers', regs: {s1: 188, s2: 3}, source: String.raw`^(?![^]*\.balign\s+128\s+outside:)`, text: 'The count in `s3` is wrong. The list `outside` stands at a new place now: does its `ld` still reach the reading of the same hour?'},
      ANY_HOUR,
      ...zeroed(['s1', 's2', 's3']),
      ...LIMIT,
      {phase: 'again', fails: ['outside'], text: 'Nearly. The page also put other readings in the list `outside` and then `s3` was wrong. Does the `ld` for that list reach it, and not the memory after `inside` instead?'},
      {phase: 'again', text: OTHERS},
      {phase: 'model', model: {misses: 16}, text: 'The counts are right, but all 16 loads still miss. The 32 bytes of `inside` and of `outside` at the same hours use the same line of the cache. They push each other out.',
        more: 'Let the 64 bytes of `outside` start where the 64 bytes of `inside` end, or 32 or 64 bytes later. Then the two lists use other lines of the cache.'},
      {phase: 'model', source: String.raw`^(?![^]*\.balign\s+128\s+inside:)`, wrong: ['misses'], text: 'The counts are right, but too many loads miss. The line with `.balign` and 128 no longer stands straight above the label `inside` here. So that list may not start where the first line of the cache starts. Put it back there.'},
      {phase: 'model', wrong: ['misses'], text: 'The counts are right, but more than 4 loads miss. The 16 readings fill 4 lines of the cache, so each 32 bytes should be copied into the cache only once. Look at the column Line in the memory table.'},
      GUESSED,
      {...ONCE, wrong: ['wrongGuesses']},
      WAITS,
    ],
    general: 'The counts should stay 188, 3 and 5. Step through the loop and see where each `ld` loads from.',
    answer: FOUR,
    why: 'Without the second `.balign` the list `outside` follows straight on and uses the other two lines of the cache, so each line is copied once.',
    pass: 'Only 4 loads miss now, one for each line of the cache. Your loop waits for no load and guesses only its last round wrong. That is the whole of Part 4 in one program.',
  }].map((step, i, all) => ({...step, program: step.program ?? all[i - 1].answer})),
};
