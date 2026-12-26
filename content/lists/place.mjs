// SPDX-License-Identifier: MIT
import {PLACES} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (name, values, lines) => asm`
.data
${name}:
    .dword ${values}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'place',
  title: 'Find a number by its place',
  objective: 'Work out the address of any number in a list.',
  intro: [
    'Sometimes a program needs only one number of a list, and a register says which one. The first number is at place 0, the next one at place 1, and so on. So in this lesson a place is a position in the list, counted from 0, and not an address.',
    PLACES,
    'The number before the brackets cannot be a register. So this program works out the address. Line 10 turns the place into a distance in bytes, line 11 adds the distance to the address of the list, and line 12 loads.',
  ],
  program: program('list', '5, 9, 4, 7', `    la t0, list
    li t1, 2
    slli t2, t1, 3
    add t2, t0, t2
    ld t3, 0(t2)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  memory: true,
  whole: true,
  question: {
    line: 12,
    text: 'The register `t1` holds the place 2. Which number does line 12 load?',
    choices: [
      {value: 'A', label: 'The 9',
        mistake: 'The first number of a list is at place 1',
        head: 'You chose A, but line 12 loads the 4.',
        text: 'The first number is at place 0, because its distance from the start is 0. So the 9 is at place 1 and the 4 is at place 2.'},
      {value: 'B', label: 'The 4', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first number is at place 0, because its distance from the start is 0. So the 9 is at place 1 and the 4 is at place 2.'},
      {value: 'C', label: 'Part of the 5 and part of the 9',
        mistake: 'The place is used as a distance in bytes',
        head: 'You chose C, but line 12 loads the 4.',
        text: 'That would happen if the program added the 2 itself to the address. Line 10 first turns the 2 into 16, and 16 bytes are two whole numbers.'},
    ],
    none: {head: 'Line 12 loads the 4, as in B.', text: 'The first number is at place 0, because its distance from the start is 0. So the 9 is at place 1 and the 4 is at place 2.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step five times. Look at `t2` after line 10 and again after line 11. What does `t2` hold each time?',
  why: [
    'A shift to the left by one bit makes a number twice as large. So a shift by 3 bits makes a number 8 times as large, and line 10 turned the place 2 into 16. That is the distance in bytes.',
    'Line 11 added the distance to the address of the list, and then `t2` pointed to the 4. The register `t0` still holds the address of the list, ready for another place.',
    'The places begin at 0 in most programming languages too. The place is how many numbers you have to pass to get there, and to reach the first one you pass none.',
  ],
  tries: ['Change the 2 in line 9 to 0 and run the program. Then change the 0 to 4. The list has no place 4, so what does the program load?'],
  takeaway: 'The address of a number is the address of the list plus 8 times its place. The first place is 0.',
  fix: {
    goal: ['A shop has four prices in a list. The register `t1` says which price is wanted, and the first one is at place 0. Now `t1` holds 3, so `t3` should hold the last price, 9. Instead `t3` holds a number that is not in the list.'],
    program: program('prices', '6, 5, 2, 9', `    la t0, prices
    li t1, 3
    add t2, t0, t1
    ld t3, 0(t2)`),
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t3: 9},
    again: [
      {name: 'first', register: 't1', from: 3, to: 0, expect: {t3: 6}},
      {name: 'second', register: 't1', from: 3, to: 1, expect: {t3: 5}},
      {name: 'prices', set: {prices: [40, 41, 42, 43]}, expect: {t3: 43}},
      {name: 'moved', address: 0x40000, expect: {t3: 9}},
    ],
    hints: [
      {phase: 'crash', text: 'The program loaded from an address where it has no memory. Step to the `ld` and look at the register in brackets. Is the address of the list still part of that number?'},
      {phase: 'registers', source: String.raw`\bslli\s+(?!t1\b)\w+\s*,\s*t1\s*,\s*3\b[^]*\badd\s+\w+\s*,\s*(?:t0\s*,\s*t1|t1\s*,\s*t0)\b`, regs: {t3: '5497558138880'}, text: 'The shift makes the right distance, but the `add` still adds the 3 from `t1` to the address. Which register holds the distance in bytes?'},
      {phase: 'registers', regs: {t3: '5497558138880'}, text: 'The `add` adds only 3 to the address of the list, so `t2` points into the first row. How many bytes is the price at place 3 away from the start?'},
      {phase: 'registers', regs: {t3: 2}, text: 'You got the price at place 2. The first price is at place 0, so the last one is at place 3. Look at the number in `t1` again.'},
      {phase: 'registers', regs: {t3: 5}, text: 'You got the price at place 1. How many bytes is the price at place 3 away from the start?'},
      {phase: 'registers', regs: {t3: 6}, text: 'You got the price at place 0. The place in `t1` has to be part of the address too.'},
      {phase: 'registers', regs: {t3: 0}, text: 'The program loads from an address after the list, or loads nothing. Compare the address in `t2` with the rows of the Memory table.'},
      {phase: 'registers', source: String.raw`\bslli\b.*,\s*(?!3\b)\w+\s*$|\bslli\b.*,\s*(?!3\b)\w+\s*\n`, text: 'The shift does not make 8 times the place yet. One bit makes a number twice as large. How many bits make a number 8 times as large?'},
      {phase: 'registers', source: String.raw`\bslli\s+t[02]\s*,\s*t[02]\b`, text: 'The shift changes the address of the list as well. Only the place has to become 8 times as large. Which line should do that?'},
      {phase: 'again', fails: ['first', 'second'], text: 'The price at place 3 is right. But the page also asked for places 0 and 1, and `t3` did not follow. Work out the distance from the number in `t1` each time.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 9 is right for this list only. The page tried other prices and other places, and `t3` did not follow. Let the program load the price.'},
    ],
    general: 'Work out how many bytes the wanted price is away from the start of the list. Add that distance to the address in `t0` and then load.',
    solution: {change: [['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t2']],
      why: 'A shift by 3 bits makes the place 8 times as large, and that is the distance in bytes from the address of the list.'},
    pass: 'The program finds the price at any place. The page also asked for places 0 and 1, and tried other prices.',
  },
};
