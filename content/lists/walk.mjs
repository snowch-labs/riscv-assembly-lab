// SPDX-License-Identifier: MIT
import {WALK} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

// A load that does not read the number at the address in the register.
const AWAY = String.raw`\bld\s+t3\s*,\s*[1-9]\d*\(`, AWAY_TEXT = 'The number before the brackets is a distance in bytes. So the `ld` does not load the number that `t0` points to. Which distance reaches that number itself?';

export default {
  id: 'walk',
  title: 'Walk along a list',
  objective: 'Add up a whole list with a loop.',
  intro: [
    'A longer list needs a loop. One register holds an address, and in every round the program adds 8 to that address. Then the same `ld` loads the next number each time.',
    'In this program `t0` holds the address. The register `t1` counts how many numbers are left, and `t2` holds the total. Lines 12 to 16 are the loop.',
    WALK,
  ],
  program: asm`
.data
list:
    .dword 4, 7, 2

.text
.globl _start
_start:
    la t0, list
    li t1, 3
    li t2, 0
loop:
    ld t3, 0(t0)
    add t2, t2, t3
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  memory: true,
  whole: true,
  question: {
    line: 14,
    until: 'end',
    text: 'Line 14 moves the address on in every round. To what does `t0` point when the program ends?',
    choices: [
      {value: 'A', label: 'The first number, the 4',
        mistake: 'The register keeps the address that la put there',
        head: 'You chose A, but `t0` points to the place after the list.',
        text: 'Line 14 changes `t0` itself. There were three rounds, so the address is 3 times 8 bytes further on. The list ends before that address.'},
      {value: 'B', label: 'The last number, the 2',
        mistake: 'The address stops at the last number, because that was the last one loaded',
        head: 'You chose B, but `t0` points to the place after the list.',
        text: 'The last round loads the 2 with line 12. Then line 14 still runs and moves the address on once more.'},
      {value: 'C', label: 'The place straight after the 2', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The last round loads the 2 with line 12. Then line 14 still runs and moves the address on once more.'},
    ],
    none: {head: 'The register points to the place straight after the 2, as in C.', text: 'The last round loads the 2 with line 12. Then line 14 still runs and moves the address on once more.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step until line 12 is next. Then choose Next round until the program ends. Watch where `t0` points in the Memory table.',
  why: [
    'In each round `t0` pointed one row lower in the Memory table. At the end no row named `t0` any more, because the address was one place too far.',
    'That is no fault here. The address may stand after the list as long as nothing loads from there. The count in `t1` ended the loop in time.',
    'What if the loop did go round once more? The `ld` would get whatever stands after the list. The system does not notice, because that memory belongs to the program too.',
  ],
  tries: ['Put a fourth number in line 3, and change nothing else. Does the program add your new number? Which other line has to change?'],
  takeaway: 'To go through a list, load, use the number, and then add 8 to the address. The count says when to stop, because memory does not.',
  fix: {
    goal: ['A shop sold 12, 30 and 8 books on three days. The total in `t2` should be 50, but the program gives 138. The number at `price` is not part of the list.'],
    program: asm`
.data
sold:
    .dword 12, 30, 8
price:
    .dword 100

.text
.globl _start
_start:
    la t0, sold
    li t1, 3
    li t2, 0

loop:
    addi t0, t0, 8
    ld t3, 0(t0)
    add t2, t2, t3
    addi t1, t1, -1
    bne t1, x0, loop

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t2: 50},
    again: [
      {name: 'numbers', set: {sold: [5, -1, 20]}, expect: {t2: 24}},
      {name: 'price', set: {price: [7]}, expect: {t2: 50}},
      {name: 'days', register: 't1', from: 3, to: 2, expect: {t2: 42}},
      {name: 'moved', address: 0x40000, expect: {t2: 50}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. The count in `t1` has to go down by 1 in each round, and `t1` has to start with 3.'},
      {phase: 'crash', source: String.raw`^(?![^]*\bt1\s*,\s*t1\s*,\s*-)`, text: 'The loop went round until the address in `t0` had left the memory of the program. The count in `t1` has to go down by 1 in each round, so that the loop ends in time.'},
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Step through the first rounds and look at the address in `t0` before each `ld` runs.'},
      {phase: 'registers', source: AWAY, regs: {t2: 138}, text: AWAY_TEXT},
      {phase: 'registers', source: AWAY, regs: {t2: 38}, text: AWAY_TEXT},
      {phase: 'registers', regs: {t2: 138}, text: 'The total has the 100 in it, and the 12 is missing. Step to the first `ld` and look at the Memory table. To which number does `t0` point then?'},
      {phase: 'registers', regs: {t2: 38}, text: 'The 100 is gone from the total, but the 12 is still missing. The first `ld` runs when `t0` already points to the 30. What has to happen first in a round?'},
      {phase: 'registers', regs: {t2: 36}, text: 'The program adds the 12 three times. The address in `t0` has to move on by 8 in each round.'},
      {phase: 'registers', source: String.raw`\bloop:(?:(?!\bld\b)[^])*\badd\s+t2\b[^]*\bld\b`, regs: {t2: 42}, text: 'The 8 of the last day is missing. In each round the `add` runs before the `ld` does. So the program adds the number from the round before, and never adds the last number.'},
      {phase: 'registers', regs: {t2: 42}, text: 'The 8 of the last day is missing. The list has three numbers, so the loop needs three rounds.'},
      {phase: 'registers', regs: {t2: 150}, text: 'All three days are in the total, but the 100 is in it too. The loop goes round once too often. How many numbers does the list have?'},
      {phase: 'registers', regs: {t2: 8}, text: 'The total holds only the last number. Does the total start again in each round?'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing was added to the total. Step through one round and watch `t2` and `t3` in turn.'},
      {phase: 'again', source: String.raw`^(?![^]*\bt1\s*,\s*3\b)`, fails: ['days'], text: 'The total is right. But the page also checks your program with another number of days, and it puts that number in `t1` in place of the 3. So `t1` has to start with 3, the number of days.'},
      {phase: 'again', fails: ['days'], text: 'The total is right for three days. The page also tried a count of 2 in `t1` and the loop did not follow. Let `t1` count the rounds.'},
      {phase: 'again', fails: ['price'], text: 'The price is still part of the total. The page put another number at `price` and the total changed. The loop should never load that number.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The total 50 is right for these three days only. The page put other numbers in the list, and your total did not follow. Let the loop load each number.'},
    ],
    general: 'Step through the first round and watch where `t0` points when the `ld` runs. The loop should load the 12 first and the 8 last.',
    solution: {change: [['    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n']],
      why: 'Each round now loads the number first and then moves the address on, so the loop begins with the 12 and never reaches the price.'},
    pass: 'The loop now adds each day once and leaves the price alone. The page also tried other numbers, and only two days.',
  },
};
