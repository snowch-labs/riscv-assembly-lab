// SPDX-License-Identifier: MIT
// The project of Part 6. A town votes Yes or No. Two threads count the ballots of the two districts at once,
// and the thread that finishes last asks Linux to write the result. One program goes through all the steps:
// each step begins with the program that passed the step before.
import {asm, ENDING, EXIT, WRITE} from '../system.mjs';

// The ballots as given, and other ballots that the page tries. Thread A counts the first 9, thread B the last 7.
const BALLOTS = 'YNYY-NYNYNNYN-YY';
const OTHER = {fewer: 'NNYN-NYNNYNN-NYN', even: 'YNYN-YNYNYN-YNYN', all: 'YYYYYYYYYYYYYYYY'};
const DATA = `.data
.balign 8  # a multiple of 8
yes: .dword 0
no: .dword 0
done: .dword 0
votes:
    .ascii "YNYY-NYNY"  # north
    .ascii "NNYN-YY"  # south
.section .rodata
yes_wins: .ascii "Yes wins\\n"
no_wins: .ascii "No wins\\n"
tie: .ascii "A tie\\n"
`;
const BOARD = 'board: .ascii "Yes 00, No 00\\n"\n';
const START = `.text
.globl _start
_start:
    # s1: the first ballot
    # s2: how many ballots
`;
const COUNT = `    la t0, votes
    add t0, t0, s1
    li t1, 0  # Yes
    li t2, 0  # No
    li t5, 'Y'
    li t6, 'N'
count:
    beq s2, x0, counted
    lbu t3, 0(t0)
    bne t3, t5, not_yes
    addi t1, t1, 1
not_yes:
    bne t3, t6, next
    addi t2, t2, 1
next:
    addi t0, t0, 1
    addi s2, s2, -1
    j count
counted:
    la t4, yes
    amoadd.d x0, t1, (t4)
    la t4, no
    amoadd.d x0, t2, (t4)
`;
const LAST = fences => `
    # The last counter announces
${fences ? '    fence w, w\n' : ''}    la t4, done
    li t3, 1
    amoadd.d t3, t3, (t4)
    beq t3, x0, finish
${fences ? '    fence r, r\n' : ''}    la t4, yes
    ld t1, 0(t4)
    la t4, no
    ld t2, 0(t4)
`;
const SHOW = `
    # The counts on the board
    la a3, board
    li t5, 10
    divu t6, t1, t5
    addi t6, t6, 48
    sb t6, 4(a3)
    remu t6, t1, t5
    addi t6, t6, 48
    sb t6, 5(a3)
    divu t6, t2, t5
    addi t6, t6, 48
    sb t6, 11(a3)
    remu t6, t2, t5
    addi t6, t6, 48
    sb t6, 12(a3)
    li a0, 1
    mv a1, a3
    li a2, 14
    li a7, ${WRITE}
    ecall
`;
const WINNER = `
    # Who wins
    la a1, yes_wins
    li a2, 9
    blt t2, t1, say
    la a1, no_wins
    li a2, 8
    blt t1, t2, say
    la a1, tie
    li a2, 6
say:
    li a0, 1
    li a7, ${WRITE}
    ecall
finish:
`;

const GIVEN = asm`
${DATA}${BOARD}${START}
    # Your code here


${ENDING}`;
const ONE = `${DATA}${BOARD}${START}${COUNT}
${ENDING}`;
const TWO = `${DATA}${BOARD}${START}${COUNT}${LAST(false)}${WINNER}
${ENDING}`;
const THREE = `${DATA}${BOARD}${START}${COUNT}${LAST(true)}${WINNER}
${ENDING}`;
const FOUR = `${DATA}.data\n${BOARD}${START}${COUNT}${LAST(true)}${SHOW}${WINNER}
${ENDING}`;

// What a count should give, and what the last thread should write.
const counts = ballots => ({yes: [...ballots].filter(c => c === 'Y').length, no: [...ballots].filter(c => c === 'N').length});
const winner = ({yes, no}) => yes > no ? 'Yes wins' : no > yes ? 'No wins' : 'A tie';
const two = n => String(n).padStart(2, '0');
const result = (ballots, {out = false, board = false} = {}) => {
  const found = counts(ballots);
  return {memory: {yes: [found.yes], no: [found.no]},
    ...(out && {out: [...board ? [`Yes ${two(found.yes)}, No ${two(found.no)}`] : [], winner(found)].join('\n')})};
};
// Thread A has more ballots, so in the usual orders it is still counting while B adds its counts to memory.
// In these orders one thread runs some instructions and waits, and the other runs to its end first. So each
// place where a thread can be stopped, between a load and a store or before an add, is tried.
const STOP = [0, 1].flatMap(first => Array.from({length: 151}, (_, k) => ({name: `${'AB'[first]} runs ${k}, then ${'BA'[first]} to its end`,
  order: [...Array(k).fill(first), ...Array(1000).fill(1 - first)], turn: 1})));
// The checks of a step: the ballots as given and other ballots, with the threads in many orders.
const checks = (options, names) => ({
  threads: {start: [{regs: {s1: 0, s2: 9}}, {regs: {s1: 9, s2: 7}}]},
  orders: STOP,
  expect: result(BALLOTS, options),
  again: names.map(name => ({name, set: {votes: {bytes: [...OTHER[name]].map(c => c.charCodeAt(0))}}, expect: result(OTHER[name], options)})),
});

// What the page cannot show: a real processor needs fences around the add to `done`.
// Patterns of the program, without its comments. The add to `done` is the atomic instruction on the
// register that `la` gave the address of `done`: amoadd.d, amoswap.d, or lr.d and sc.d.
const LINE = String.raw`[^\n]*\n`, ATOMIC = String.raw`(?:\w+:[ \t]*)?(?:amo\w+|lr|sc)\.d`, LA_DONE = String.raw`\bla[ \t]+(\w+)[ \t]*,[ \t]*done\b`;
const NO_ATOMIC = String.raw`(?:(?![ \t]*${ATOMIC}\b)${LINE})*?`, NO_LOAD = String.raw`(?:(?![ \t]*(?:\w+:[ \t]*)?(?:l[dwhb]u?|amo\w+\.d|lr\.d|sc\.d)\b)${LINE})*?`;
const ON = n => String.raw`[ \t]*${ATOMIC}(?:\.\w+)?[ \t]+[^\n]*\(\s*` + '\\' + n + String.raw`\s*\)`;
const FENCE_W = String.raw`[ \t]*(?:\w+:[ \t]*)?fence(?:[ \t]+[a-z]*w[a-z]*,[ \t]*[a-z]*w[a-z]*)?[ \t]*\n`, FENCE_R = String.raw`[ \t]*(?:\w+:[ \t]*)?fence(?:[ \t]+[a-z]*r[a-z]*,[ \t]*[a-z]*r[a-z]*)?[ \t]*$`;
const NEEDS = [
  {source: [String.raw`${LA_DONE}[^]*?\n${FENCE_W}${NO_ATOMIC}${ON(1)}`, String.raw`\n${FENCE_W}${NO_ATOMIC}[ \t]*${LA_DONE}${LINE}${NO_ATOMIC}${ON(2)}`,
    String.raw`${LA_DONE}${LINE}${NO_ATOMIC}[ \t]*(?:\w+:[ \t]*)?(?:amo\w+|sc)\.d\.(?:aq)?rl[ \t]+[^\n]*\(\s*\3\s*\)`].join('|'),
    text: 'The result is right on this page. A real processor needs a fence with w, w between the adds of the counts and the add to `done` here, or `.rl` on that add.'},
  {source: [String.raw`${LA_DONE}[^]*?\n${ON(1)}${LINE}${NO_LOAD}${FENCE_R}`, String.raw`${LA_DONE}${LINE}${NO_ATOMIC}[ \t]*(?:\w+:[ \t]*)?(?:amo\w+|lr)\.d\.aq(?:rl)?[ \t]+[^\n]*\(\s*\2\s*\)`].join('|'),
    text: 'The last thread should load the counts only after its add to `done` here. A real processor needs a fence with r, r before the loads to keep that order, or `.aq` on that add.'},
];
// On a real processor an atomic instruction traps at an address that is not a multiple of its size. The page runs it
// all the same, so the counts must stand straight after the line that puts them at a multiple of 8.
const ALIGNED = {source: String.raw`\.(?:p2)?align[ \t]+[3-9][ \t]*\n(?:[ \t]*\n)*[ \t]*yes[ \t]*:|\.balign[ \t]+(?:8|16|32|64|128)[ \t]*\n(?:[ \t]*\n)*[ \t]*yes[ \t]*:`,
  text: 'The page runs this, but a real processor may stop at the first `amoadd.d` here, and then Linux ends the program. Keep the `.balign` line straight above the counts.'};

// Hints that steps 2 to 4 share. The lines of step 1 may break too, and the usual words for a crash would be untrue.
const LATER = [
  {phase: 'endless', source: String.raw`\bli\s+a7\s*,\s*(?!${WRITE}\b|${EXIT}\b)\d+`, text: `The program did not end. Before the \`ecall\` of the write, \`a7\` should hold ${WRITE}, which asks for a write.`},
  {phase: 'endless', text: 'The program did not end. Step each thread, and look for a loop or a branch that sends it back for ever.'},
  {phase: 'crash', text: 'A thread broke off. Step it to the line where it stopped. At a load or a store, look at the address in its register. A thread that runs past the last line breaks off too.'},
];
const COUNTS = 'The memory at `yes` and `no` should hold 8 and 6. The lines that count the votes should stay as they were after step 1.';
const RIGHT = {yes: [8], no: [6]};
// The first run is right, so the general text of a step would find nothing wrong.
const OTHERS = 'Your program is right for these ballots. The page also put other ballots at `votes` here, and then it was wrong. Which line is right for these ballots only?';

export default {
  id: 'election-night',
  part: 5,
  title: 'Election night',
  objective: 'Count the ballots of a town with two threads at once, and let the last thread ask Linux to write the result.',
  intro: [
    'A town votes Yes or No on a new bridge. Each ballot is one letter: Y for Yes, N for No, and a dash for a blank ballot.',
    'Two threads count the ballots of the north and the south district at the same time, as two counters in one hall. When the last of them has finished, it asks Linux to write the result.',
    'You build one program in four steps, with what you learned in Part 6. After each step you run the program, and the page checks it with the threads in many orders. The project is optional. Your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program counts both districts at once, and loses no vote in any order of turns. The thread that finishes last writes the counts and the winner.',
    table: {head: ['Ballots', 'North', 'South', 'Town'], rows: [['Yes', '5', '3', '8'], ['No', '3', '3', '6'], ['Blank', '1', '1', '2']]},
  },
  // The Memory table has room for four labels. The texts show in Output.
  memory: {yes: 'numbers', no: 'numbers', done: 'numbers', votes: 'letters', yes_wins: false, no_wins: false, tie: false, board: false},
  steps: [{
    id: 'count',
    title: 'Count the votes',
    registers: ['s1', 's2', 't1', 't2'],
    goal: [
      'Both threads run the same program, and each of them counts one district. Thread A counts the first 9 ballots at `votes` here, and thread B the last 7.',
      {list: [
        'Each thread starts with the number of its first ballot in `s1` and the number of its ballots in `s2`',
        'Count the Y and the N ballots of the thread. Then add the two counts to `yes` and `no` in memory. A blank ballot counts for neither',
        'Then `yes` should hold 8 and `no` 6. The page also tries other ballots, and the threads in many orders',
      ]},
    ],
    help: [
      'Lesson {load-byte} loads one byte. Lesson {amo-add} adds to a number in memory in one step, which no other thread can split.',
      'Count in two registers of the thread first. After the loop, add each count to memory once.',
    ],
    outline: ['the address of votes, plus s1', 'two counts that start at 0', 'a loop that runs s2 times', 'load one ballot, and add 1 to the count of its letter', 'after the loop: add the Yes count to yes in memory, in one step', 'the same for the No count and no'],
    program: GIVEN,
    ...checks({}, ['fewer', 'even']),
    needs: [ALIGNED],
    hints: [
      {phase: 'endless', text: 'The program did not end. Each thread should leave its loop after its own ballots. Step one thread, and watch the register that counts them or holds their address.'},
      {phase: 'crash', text: 'A thread broke off. Step it to the line where it stopped. At a load or a store, look at the address in its register. A thread that runs past the last line breaks off too.'},
      {phase: 'memory', holds: {yes: [0], no: [0]}, source: String.raw`^(?![^]*\b(?:amo\w+|sc)\.d\b)`, text: 'Nothing is in `yes` or `no` at the end. Does each thread add its two counts to the memory at those labels?'},
      {phase: 'memory', holds: {yes: [0], no: [0]}, text: 'Nothing is in `yes` or `no` at the end, so the counts stayed at 0. Step one thread through its loop, and watch the byte that it loads and what it compares.'},
      {phase: 'memory', holds: {no: [0]}, text: 'Nothing is in `no` at the end. Step one thread, and watch its No count grow, and the address in the register of the add to `no` here.'},
      {phase: 'memory', holds: {yes: [0]}, text: 'Nothing is in `yes` at the end. Step one thread, and watch its Yes count grow, and the address in the register of the add to `yes` here.'},
      {phase: 'memory', holds: {yes: [6], no: [8]}, text: 'The two counts are the wrong way round. Add the Y ballots to `yes` and the N ballots to `no` in memory.'},
      {phase: 'memory', holds: {yes: [16], no: [12]}, text: 'Each vote was counted twice. Does each thread count only its own ballots, and add each count to memory once?'},
      {phase: 'memory', holds: {yes: [16]}, text: 'The memory at `yes` holds 16, but only 8 ballots are a Y. Step one thread through its loop, and watch when its Yes count grows.'},
      {phase: 'memory', holds: {yes: [10]}, text: 'The memory at `yes` holds 10, but only 8 ballots are a Y. Step one thread, and watch its Yes count from its first value, and what it adds to `yes` here.'},
      {phase: 'memory', holds: {no: [8]}, text: 'The memory at `no` holds 8, but only 6 ballots are an N. Step one thread, and watch its No count from its first value, and what it adds to `no` here.'},
      {phase: 'memory', source: String.raw`^(?![^]*\b(?:amo\w+|sc)\.d\b)[^]*\bsd\b`, text: 'The counts are too small, because some votes got lost. A plain store of one thread can write over the count that the other thread stored in memory.',
        more: 'Let one `amoadd.d` line add a count to memory, in place of a load, an add and a store.'},
      {phase: 'memory', text: 'The counts are not right. Step one thread through its loop, and watch the byte that it loads and the counts that grow.'},
      {phase: 'again', text: OTHERS},
      {phase: 'turns', text: 'Some votes got lost, but only in some orders of turns. The other thread can come between a load and a store of a count in memory.',
        more: 'Let one `amoadd.d` line add a count to memory, in place of a load, an add and a store.'},
    ],
    general: 'After this step `yes` should hold 8 and `no` 6. Step each thread through its loop, and watch its counts and the memory.',
    answer: ONE,
    why: 'Each thread counts its own ballots in registers, and an `amoadd.d` adds each count to memory in one step that the other thread cannot split.',
    pass: 'Both districts are counted, and no vote got lost in any order of turns.',
  }, {
    id: 'announce',
    title: 'The last thread writes the result',
    registers: ['t1', 't2', 't3', 'a1'],
    goal: [
      'Only the thread that finishes last may write the result, because only then are all votes in memory. The memory at `done` here can count the threads that have finished.',
      {list: [
        'After its counts, each thread adds 1 to `done` in one step, and gets the number that was there before',
        'The thread that gets 1 is the last one. It loads both counts, and writes one of the texts in `.rodata` here',
        'Each text ends with a new line. With it, the three texts take 9, 8 and 6 bytes',
        'The page also tries ballots where No wins, and ballots with a tie',
      ]},
      'Output should show:', {code: 'Yes wins'},
    ],
    help: [
      'Lesson {amo-add} shows that the first register of an `amoadd.d` gets the number that was in memory before.',
      'Lesson {system-call} asks Linux to write a text. The thread that gets 0 back from `done` writes nothing, and goes on to the three lines at the end. They end only that thread, and the program ends with the last thread.',
    ],
    outline: ['1 in a register', 'add it to done in one step, and keep the old number', 'if the old number is 0, go past the write', 'load yes and no', 'choose the text, and its number of bytes', 'write it with a system call'],
    ...checks({out: true}, ['fewer', 'even']),
    needs: [ALIGNED],
    hints: [
      ...LATER,
      {phase: 'output', out: '^$', text: `Output is empty, so no write reached it. Does the thread that gets 1 back from \`done\` here reach the \`ecall\` of the write? There \`a0\` should hold 1, and \`a7\` should hold ${WRITE}.`},
      {phase: 'output', out: '^(Yes wins|No wins|A tie)\\n(Yes wins|No wins|A tie)$', text: 'Output shows a result twice, so both threads wrote. Only the thread that gets 1 back from `done` should write.'},
      {phase: 'output', out: '^A tie$', holds: RIGHT, text: 'Output shows A tie, but the counts are 8 and 6. Only the thread that gets 1 back from `done` here should write, after it loads both counts. Then look at the branches.'},
      {phase: 'output', out: '^No wins$', holds: RIGHT, text: 'Output shows No wins, but `yes` holds more votes than `no` here. Look at the branches that choose the text, and at the registers that they compare.'},
      {phase: 'output', holds: RIGHT, text: 'Output does not show the result. Does `a1` hold the address of a text for the write, and `a2` its number of bytes?'},
      {phase: 'output', text: `Output does not show the result. ${COUNTS}`},
      {phase: 'memory', text: `Output is right, but the counts are not. ${COUNTS}`},
      {phase: 'again', holds: RIGHT, text: 'The result is right for these ballots only. The page also tried ballots where No wins, and a tie. Do the branches compare both counts, and does `a2` fit each text?'},
      {phase: 'again', text: OTHERS},
      {phase: 'turns', source: String.raw`^(?![^]*${LA_DONE})`, text: 'The result is right in one order of turns, but not in another. A thread cannot see in its own registers that it finishes last. The number at `done` here can tell it.',
        more: 'Let one `amoadd.d` line add 1 to `done` and give back the old number. Only the thread that gets 1 should write.'},
      {phase: 'turns', source: String.raw`^(?![^]*${LA_DONE}[^]*?\n${ON(1)})`, text: 'The result is right in one order of turns, but not in another. Two threads can load the same number from `done` before either of them stores.',
        more: 'Let one `amoadd.d` line add 1 to `done` and give back the old number. Only the thread that gets 1 should write.'},
      {phase: 'turns', source: String.raw`${LA_DONE}[^]*?\n${ON(1)}[^]*?\bla[ \t]+(\w+)[ \t]*,[ \t]*(?:yes|no)\b${LINE}${NO_LOAD}${ON(2)}`, text: 'The result is right in one order of turns, but not in another. Each thread should add both counts to memory before its add to `done` here.'},
      {phase: 'turns', source: String.raw`\bla[ \t]+(\w+)[ \t]*,[ \t]*(?:yes|no)\b${LINE}${NO_ATOMIC}[ \t]*(?:\w+:[ \t]*)?l[dw][ \t]+[^\n]*\(\s*\1\s*\)[^]*?${LA_DONE}`, text: 'The result is right in one order of turns, but not in another. The last thread should load both counts only after its add to `done` here.'},
      {phase: 'turns', source: String.raw`${LA_DONE}[^]*?\n${ON(1)}(?![^]*\bla[ \t]+\w+[ \t]*,[ \t]*(?:yes|no)\b)`, text: 'The result is right in one order of turns, but not in another. After its add to `done` here, the last thread should load both counts from memory.'},
      {phase: 'turns', text: 'The result is right in one order of turns, but not in another. Step the threads in turns, and watch where one thread comes between two lines of the other.'},
    ],
    general: 'Output should show the result once. Step each thread past its add to `done` here, and watch the number that it gets back. Output should show exactly this:',
    answer: TWO,
    why: 'The `amoadd.d` gives each thread the old number at `done` here, so exactly one thread gets 1, and only that thread writes.',
    pass: 'Exactly one thread wrote the result, in every order of turns.',
  }, {
    id: 'real-order',
    title: 'Keep the order on a real processor',
    registers: ['t1', 't2', 't3', 'a1'],
    goal: [
      'This page runs both threads on one processor, one line at a time. A real computer may run each thread on a processor of its own. Then a thread may see the changes of another thread in another order.',
      {list: [
        'The adds to both counts should reach memory before the add to `done` here',
        'The last thread should load the counts only after its add to `done`',
        'Output and memory stay as they were',
      ]},
      'Output should show:', {code: 'Yes wins'},
    ],
    help: [
      'Lesson {flag} keeps two stores in order with a fence, and two loads with another fence.',
      'An `amoadd.d` loads and stores. So a fence with w, w keeps the stores of the adds in order, and one with r, r keeps the loads.',
    ],
    outline: ['before the add to done: a fence for the stores', 'after the branch past the write: a fence for the loads', 'run again: nothing else changes'],
    ...checks({out: true}, ['fewer', 'even']),
    needs: [ALIGNED, ...NEEDS],
    hints: [
      ...LATER,
      {phase: 'output', text: 'Output does not show the result as it did after step 2. Undo your last change, and add only the two fences.'},
      {phase: 'memory', text: `Output is right, but the counts are not. ${COUNTS}`},
      {phase: 'again', text: OTHERS},
      {phase: 'turns', text: 'The result is right in one order of turns, but not in another. Did a line move past the add to `done` here?'},
    ],
    general: 'Output and memory should stay as they were after step 2. Undo your last change, and add only the two fences. Output should show exactly this:',
    answer: THREE,
    why: 'A fence with w, w lets the counts reach memory before the add to `done` here, and one with r, r keeps the loads after it.',
    pass: 'The order is kept on a real processor too. The page runs the threads one line at a time, so it shows the same result as before.',
  }, {
    id: 'board',
    title: 'Show the counts on the board',
    registers: ['t1', 't2', 'a3', 't6'],
    goal: [
      'The town hall wants to see the counts too. The text at `board` here has two places for each count, and the last thread puts the digits there. Then it writes the board, before the winner.',
      {list: [
        'The digit 0 has the number 48, and each next digit is 1 more',
        'The page also tries other ballots, with counts of 10 and more',
        'An `amoadd.d` needs an address that is a multiple of 8. So the line with `.balign` stays straight above the counts',
      ]},
      'Output should show:', {code: 'Yes 08, No 06\nYes wins'},
    ],
    help: [
      'Lesson {divide} gives the tens of a number, and what is left over. Lesson {change-letter} stores one byte.',
      'Lesson {read-only} shows what Linux does when a program stores where it may only read, and lesson {page-rights} shows the bit that a store needs. Where may a program change its data?',
    ],
    outline: ['the board where the program may change it', 'the Yes count divided by 10, and what is left over', 'each of them plus 48, stored at board + 4 and board + 5', 'the same for the No count, at board + 11 and board + 12', 'write the 14 bytes of the board, before the winner'],
    ...checks({out: true, board: true}, ['fewer', 'even', 'all']),
    needs: [ALIGNED, ...NEEDS],
    hints: [
      {phase: 'crash', source: String.raw`\.section\s+\.rodata\b(?:(?!\n\s*(?:\.section\s+)?\.data\b)[^])*\n\s*board\s*:`, text: 'Linux ended the program at a store to the board. The board stands in `.rodata` here, which a program may only read. Where may a program change its data?',
        more: 'Put a line with `.data` above the line of the board, so that the program may change it.'},
      ...LATER,
      {phase: 'output', out: '^$', text: `Output is empty, so no write reached it. Does the thread that gets 1 back from \`done\` here reach the \`ecall\` of each write? There \`a0\` should hold 1, and \`a7\` should hold ${WRITE}.`},
      {phase: 'output', out: '^Yes 00, No 00\\n', source: String.raw`^(?![^]*\bsb\b)`, text: 'The board shows 00 twice, because no line stores a digit yet. Store each digit at its place in the board before the write.'},
      {phase: 'output', out: '^Yes wins\\nYes 08, No 06$', text: 'The two lines are the wrong way round. Write the board before the winner.'},
      {phase: 'output', out: '(?:^|\\n)Yes [^\\n]*, No [^]*\\nYes [^\\n]*, No ', text: 'Output shows the board twice, so both threads wrote. Only the thread that gets 1 back from `done` here should write.'},
      {phase: 'output', out: '^(?:Yes wins|No wins|A tie)$', text: `Output shows the winner, but not the board. Does the last thread write the 14 bytes of the board with a system call of its own, before the winner? At that system call, \`a0\` should hold 1, and \`a7\` ${WRITE}.`},
      {phase: 'output', out: '^(?!Yes 08, No 06\\n)Yes [^\\n]*, No [^\\n]*\\n', holds: RIGHT, text: 'The board does not show 08 and 06. Step the last thread through the lines that fill it, and watch its counts and each byte that it stores.'},
      {phase: 'output', out: '^Yes 08, No 06\\n(?!(?:Yes wins|No wins|A tie)$)[^]+(?:Yes wins|No wins|A tie)$', text: 'The board is right, but more bytes than the board come after it. The write of the board should take its 14 bytes.'},
      {phase: 'output', out: '^Yes 08, No 06(?:\\n|$)', text: 'The board is right, but the line after it does not show the winner. Look at the registers that the write of the winner gets.'},
      {phase: 'output', holds: RIGHT, text: 'Output does not show the board and the winner. Step the last thread, and watch each byte that it stores and Output after each write.'},
      {phase: 'output', text: `Output does not show the board and the winner. ${COUNTS}`},
      {phase: 'memory', text: `Output is right, but the counts are not. ${COUNTS}`},
      {phase: 'again', source: String.raw`^(?![^]*\bdivu\b)`, text: 'The board is right for these ballots only. The page also tried counts of 10 and more. The tens of a count are the count divided by 10.'},
      ...[['all'], ['fewer', 'all']].map(fails => ({phase: 'again', fails, text: 'The board is right for these ballots, but not for counts of 10 or more. The tens of a count are the count divided by 10, and the ones are what is left.'})),
      {phase: 'again', text: OTHERS},
    ],
    general: 'Step the last thread through the lines that fill the board, and watch the digits that it stores. Output should show exactly this:',
    answer: FOUR,
    why: 'The board stands in `.data` here, where the program may change it, and each digit is 48 more than the tens or what is left.',
    pass: 'The town has its result. Two threads counted at once, and Linux wrote what the last thread asked for.',
  }].map((step, i, all) => ({...step, program: step.program ?? all[i - 1].answer})),
};
