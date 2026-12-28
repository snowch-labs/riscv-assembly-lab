// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fraction-register',
  title: 'A register for fractions',
  objective: 'Load a number with a fraction into a register that reads it as one.',
  intro: [
    'A register such as `t1` holds whole numbers only. For a number with a fraction, such as 2.5, the processor has 32 more registers. Their names start with f, as in `ft0` and `fa0` here. The line with `.double` stores 2.5 in 8 bytes.',
    'An `fld` loads 8 bytes into a register for fractions. An `ld` loads the same 8 bytes into a register for whole numbers.',
  ],
  program: asm`
.data
price:
    .double 2.5
.text
.globl _start
_start:
    la t0, price
    ld t1, 0(t0)
    fld ft0, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  hex: true,
  registers: ['t1', 'ft0'],
  memory: {price: 'doubles', twice: 'doubles'},
  question: {
    line: 8,
    until: 8,
    text: 'The `ld` on line 8 loads the 8 bytes of `price` into a register for whole numbers. What does `t1` hold then?',
    choices: [
      {value: 'A', label: '2.5',
        mistake: 'A register holds the number that the data says, fraction and all',
        head: 'You chose A, but `t1` holds a very large whole number.',
        text: 'A register such as `t1` holds whole numbers only. The `ld` copies the 8 bytes as they are, and read as a whole number they are a large one.'},
      {value: 'B', label: '2, the whole part of 2.5',
        mistake: 'Loading a fraction into a register for whole numbers drops the fraction',
        head: 'You chose B, but `t1` holds a very large whole number.',
        text: 'The `ld` works nothing out. It copies the 8 bytes as they are, and read as a whole number they are a large one.'},
      {value: 'C', label: 'A very large whole number', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The register `t1` holds 4612811918334230528. The 8 bytes of 2.5 are a pattern that only a register for fractions reads as 2.5.'},
    ],
    none: {head: 'The register `t1` holds a very large whole number.', text: 'It is 4612811918334230528. The 8 bytes of 2.5 are a pattern that only a register for fractions reads as 2.5.'},
  },
  run: 'Choose Run. Look at `t1` and `ft0` under Registers. Under each number the page shows its 8 bytes in hexadecimal.',
  follow: 'Choose Step to go through the program one line at a time. Watch which register each load fills, and compare their bytes.',
  why: [
    'The `.double` on line 3 stored 2.5 as 8 bytes, which are 0x4004000000000000 in hexadecimal. They are a pattern for 2.5, and not the digits 2 and 5.',
    'The `ld` on line 8 copied those 8 bytes into `t1` as they are. A register for whole numbers reads them as a whole number, and that is 4612811918334230528.',
    'The `fld` on line 9 copied the same 8 bytes into `ft0` as they are. A register for fractions reads them as a number with a fraction, so it shows 2.5.',
    'There are 32 registers for fractions, and each name starts with an f. The page always shows their bytes too.',
  ],
  tries: ['Change 2.5 on line 3 to -2.5. Which of the bytes change in `t1` and `ft0`? Decide first, then run the program.'],
  takeaway: 'A number with a fraction is stored as a pattern of bits. An `fld` loads it into a register for fractions, which reads the pattern as the number.',
  fix: {
    goal: ['This program should store twice the price at `twice` in memory. It loads the price into `t1` and adds that to itself, but that doubles the pattern and not the price.', {list: [
      'The memory at `twice` should hold 14.5, twice the price 7.25',
      'Load the price into a register for fractions, and add there',
    ]}, 'An `fadd.d` adds two registers for fractions. An `fsd` stores one of them, as an `sd` does for whole numbers.'],
    program: asm`
.data
price:
    .double 7.25
twice:
    .double 0
.text
.globl _start
_start:
    la t0, price
    ld t1, 0(t0)
    add t1, t1, t1
    sd t1, 8(t0)

${ENDING}`,
    registers: ['t1', 'ft0', 'ft1'],
    expect: {memory: {twice: {doubles: [14.5]}}},
    again: [{name: 'price', set: {price: {doubles: [3.75]}}, expect: {memory: {twice: {doubles: [7.5]}}}}],
    hints: [
      {phase: 'build', message: 'unrecognized opcode `fadd ', text: 'An `fadd` needs the size of its numbers after a dot. For numbers of 8 bytes write `fadd.d` with the d at the end.'},
      {phase: 'build', message: 'illegal operands', text: 'An instruction for fractions names registers for fractions, such as `ft1` here. The others name registers for whole numbers, such as `t1` here. Look at each register on the lines you changed.'},
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'memory', holds: {twice: {doubles: [7.25]}}, text: 'The memory at `twice` holds the price, and not twice the price. Add the price to itself before the store.'},
      {phase: 'memory', source: String.raw`\bld\s+t1\b`, text: 'The `ld` still loads the price into `t1` as a whole number. There the price is only a pattern of bits. Which load fills a register for fractions?',
        more: 'Load the price with `fld` into `ft1` first. Then add it to itself with `fadd.d` and store it with `fsd` in memory.'},
      {phase: 'memory', source: String.raw`\bsd\s`, text: 'An `sd` stores a register for whole numbers. Which store writes a register for fractions?',
        more: 'Load the price with `fld` into `ft1` first. Then add it to itself with `fadd.d` and store it with `fsd` in memory.'},
      {phase: 'memory', holds: {twice: {doubles: [0]}}, text: 'The memory at `twice` still holds 0. Follow the price with Step: is it loaded, doubled and then stored 8 bytes after the price?'},
      {phase: 'again', text: 'The memory at `twice` is right for 7.25 only. The page put another price in memory, and your program did not follow. Let it load the price and double it.'},
    ],
    general: 'Load the price with `fld` into a register for fractions. Add it to itself with `fadd.d` and store it with `fsd` at the label twice.',
    solution: {change: [['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld ft1, 0(t0)\n    fadd.d ft1, ft1, ft1\n    fsd ft1, 8(t0)']],
      why: 'A register for fractions reads the 8 bytes as 7.25, so its sum is 14.5.'},
    pass: 'The memory at `twice` holds 14.5. The page also put another price in memory, and your program doubled that one too.',
  },
};
