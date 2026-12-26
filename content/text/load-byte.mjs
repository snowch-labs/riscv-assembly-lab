// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (name, values, lines) => asm`
.data
${name}:
    .byte ${values}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'load-byte',
  title: 'Load one byte',
  objective: 'Load a number that takes only 8 bits.',
  intro: [
    'Many numbers are small. The brightness of a point in a picture goes from 0 to 255, and 8 bits are enough for that. Eight bits are called a byte, and every address in memory belongs to one byte.',
    'The `.byte` on line 3 puts two such numbers in memory. The instruction `lb` is short for load byte. A register has 64 bits, but an `lb` gets only 8 bits from memory.',
  ],
  program: program('light', '90, 200', `    la t0, light
    lb t1, 0(t0)
    lb t2, 1(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: {light: 'bytes'},
  whole: true,
  question: {
    line: 10,
    text: 'What does `t2` hold when line 10 has run?',
    choices: [
      {value: 'A', label: '200',
        mistake: 'A load always brings the number as it is written in the program',
        head: 'You chose A, but `t2` holds -56.',
        text: 'The leftmost bit of the byte 200 is 1. An `lb` copies that bit to the other 56 bits of the register, and then the number is below 0.'},
      {value: 'B', label: '-56', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The leftmost bit of the byte 200 is 1. An `lb` copies that bit to the other 56 bits of the register, and then the number is below 0.'},
      {value: 'C', label: 'A very large number',
        mistake: 'A load always takes 8 bytes, so the bytes after the 200 come along',
        head: 'You chose C, but `t2` holds -56.',
        text: 'An `lb` loads one byte only. The leftmost bit of the byte 200 is 1, and the `lb` copies that bit to the other 56 bits of the register.'},
    ],
    none: {head: 'The register `t2` holds -56, as in B.', text: 'The leftmost bit of the byte 200 is 1. An `lb` copies that bit to the other 56 bits of the register, and then the number is below 0.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step three times. Compare `t1` and `t2` with the two numbers in the Memory table.',
  why: [
    'Memory holds 8 bits, and nothing in memory says if those bits mean 200 or -56. The load decides. An `lb` reads the byte as a signed number, from -128 to 127.',
    'The 90 came through as it is, because its leftmost bit is 0. Then zeros fill the rest of the register, and the number stays the same.',
    'For numbers from 0 to 255 there is `lbu` and the last letter stands for unsigned. An `lbu` always fills the rest of the register with zeros.',
  ],
  tries: ['Change the 200 in line 3 to 127, and then to 128. What does `t2` hold each time? Decide first, then run the program.'],
  takeaway: 'Use `lbu` for a byte that holds 0 to 255. Use `lb` for a byte that can be below 0.',
  fix: {
    goal: ['Two points of a picture stand at `dots` and the first one has the brightness 230. The program makes the first point 10 brighter, so `t3` should hold 240. Instead `t3` holds -16.'],
    program: program('dots', '230, 15', `    la t1, dots
    lb t3, 0(t1)
    addi t3, t3, 10`),
    registers: ['t1', 't3'],
    expect: {t3: 240},
    again: [
      {name: 'bright', set: {dots: {bytes: [200, 255]}}, expect: {t3: 210}},
      {name: 'dark', set: {dots: {bytes: [3, 0]}}, expect: {t3: 13}},
      {name: 'moved', address: 0x40000, expect: {t3: 240}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the points when the line runs?'},
      {phase: 'registers', source: String.raw`\blb\b`, regs: {t3: -16}, text: 'The leftmost bit of the byte 230 is 1, and `lb` copies that 1 to the rest of the register. Which load fills the rest with zeros?'},
      {phase: 'registers', source: String.raw`\blbu\b`, regs: {t3: 230}, text: 'The brightness 230 is right now, but the 10 is missing. The `addi` has to change `t3` too.'},
      {phase: 'registers', regs: {t3: 10}, text: 'Only the 10 is in `t3` at the end. Which register gets the 230?'},
      {phase: 'registers', regs: {t3: 25}, text: 'The program made the second point brighter. The first point is at distance 0.'},
      {phase: 'registers', source: String.raw`\bl[dwh]u?\b`, text: 'Your load takes more than one byte, so the second point came along. A point takes one byte only.'},
      {phase: 'again', source: String.raw`^(?![^]*\bdots\s*:)`, text: 'The page puts other numbers at `dots` to check your program, and that name is gone. Put the name back in front of the numbers.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 240 is right for this point only. The page put other numbers at `dots` and `t3` was not 10 more than the first one. Load the brightness as a number from 0 to 255, and add 10.'},
    ],
    general: 'The byte at `dots` holds a number from 0 to 255. The load has to fill the rest of the register with zeros. Then the `addi` adds 10.',
    solution: {change: [['lb t3', 'lbu t3']],
      why: 'An `lbu` reads the byte as an unsigned number, so the leftmost bit does not make the number negative.'},
    pass: 'The brightness is right now. The page also tried a very bright point and a dark one.',
  },
};
