// SPDX-License-Identifier: MIT
import {EIGHT_BYTES} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (name, value, lines) => asm`
.data
${name}:
    .dword ${value}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'byte-order',
  title: 'See the order of the bytes',
  objective: 'Find one byte of a number that has 8 bytes.',
  intro: [
    'A number of 64 bits takes 8 bytes in memory, and each byte has an address of its own. Which byte stands first?',
    EIGHT_BYTES,
    'The number on line 3 shows its bytes well, because two hexadecimal digits are one byte. Line 9 loads the byte at the first address, and line 10 the byte at the last one.',
  ],
  program: program('number', '0x1122334455667788', `    la t0, number
    lbu t1, 0(t0)
    lbu t2, 7(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2'],
  hex: true,
  memory: {number: 'hex', visits: 'hex'},
  whole: true,
  question: {
    line: 9,
    text: 'What does `t1` hold when line 9 has run?',
    choices: [
      {value: 'A', label: '0x11',
        mistake: 'The bytes stand in memory in the order in which people write them',
        head: 'You chose A, but `t1` holds 0x88.',
        text: 'The first address holds the byte that is worth least. People write this byte last, on the right.'},
      {value: 'B', label: '0x88', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first address holds the byte that is worth least. People write this byte last, on the right.'},
      {value: 'C', label: '0x8',
        mistake: 'A byte is one hexadecimal digit',
        head: 'You chose C, but `t1` holds 0x88.',
        text: 'One hexadecimal digit is only 4 bits, so a byte has two of them. The first address holds the two digits on the right.'},
    ],
    none: {head: 'The register `t1` holds 0x88, as in B.', text: 'The first address holds the byte that is worth least. People write this byte last, on the right.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step three times. Then read the Memory table from the top to the bottom, and compare the table with the number on line 3.',
  why: [
    'The table begins with 0x88 and ends with 0x11. So the byte that is worth least has the lowest address. This order is called little-endian, because the little end comes first.',
    'An `ld` puts the 8 bytes back in the right order. So you do not see the order as long as a program loads and stores whole numbers. You see the order when a program loads single bytes of a longer number.',
    'Most computers and phones use this order today. In some files and on networks the byte that is worth most comes first.',
  ],
  tries: ['Change the number in line 3 to 1. Which row of the Memory table holds the 1? Decide first, then run the program.'],
  takeaway: 'The first byte of a number in memory is the byte that is worth least.',
  fix: {
    goal: ['Is a number odd? The rightmost bit of an odd number is 1. The number 1000001 is odd, so `t2` should hold 1 at the end. Instead `t2` holds 0.'],
    program: program('visits', '1000001', `    la t1, visits
    lbu t2, 7(t1)
    andi t2, t2, 1`),
    registers: ['t1', 't2'],
    expect: {t2: 1},
    again: [
      {name: 'even', set: {visits: [1000000]}, expect: {t2: 0}},
      {name: 'large', set: {visits: ['72057594037927936']}, expect: {t2: 0}},
      {name: 'odd', set: {visits: [77]}, expect: {t2: 1}},
      {name: 'moved', address: 0x40000, expect: {t2: 1}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the number when the line runs?'},
      {phase: 'registers', source: String.raw`\blbu?\s+\w+\s*,\s*7\(t1\)`, regs: {t2: 0}, text: 'The `lbu` loads the byte at the last address. The rightmost bit belongs to the byte that is worth least. At which address does that byte stand?'},
      {phase: 'registers', source: String.raw`\blbu?\s+\w+\s*,\s*[1-6]\(t1\)`, text: 'The program loads a byte from the middle of the number. The rightmost bit belongs to the byte that is worth least. Is that byte the first or the last in memory?'},
      {phase: 'registers', source: String.raw`\blbu?\s+\w+\s*,\s*(?:[89]|\d\d+)\(t1\)`, text: 'The program loads a byte from after the number. The number has 8 bytes, so their distances go from 0 to 7.'},
      {phase: 'registers', regs: {t2: 65}, text: 'Now `t2` holds the right byte, but all 8 bits of the byte. Keep only the rightmost bit, with the `andi` that was there.'},
      {phase: 'registers', regs: {t2: 1000001}, text: 'Now `t2` holds the whole number. Keep only the rightmost bit, with the `andi` that was there.'},
      {phase: 'again', source: String.raw`^(?![^]*\bvisits\s*:)`, text: 'The page puts other numbers at `visits` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', source: String.raw`\blbu?\s+\w+\s*,\s*(?:[89]|\d\d+)\(t1\)`, text: 'The program loads a byte from after the number, and that byte is odd only by chance. The number has 8 bytes, so their distances go from 0 to 7.'},
      {phase: 'again', text: 'The answer is right for 1000001, but not for every number. The page also tried even numbers, and there `t2` should be 0. Look at the rightmost bit of the number itself.'},
    ],
    general: 'Load the byte that is worth least from `visits` and keep only its rightmost bit. That bit is 1 for an odd number and 0 for an even one.',
    solution: {change: [['7(t1)', '0(t1)']],
      why: 'The byte that is worth least stands at the first address, and the rightmost bit of the number is in that byte.'},
    pass: 'The program now tells odd numbers from even ones. The page also tried a very large even number.',
  },
};
