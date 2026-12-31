// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';

export default {
  id: 'thirty-two-bits',
  title: 'What changes on the board',
  objective: 'Say what a register of the Pico 2 holds after a sum that does not fit in 32 bits, and find the LED and the button.',
  intro: [
    'The Pico 2 has two RISC-V cores, smaller than the processor so far: each register holds 32 bits, not 64.',
    'The page runs your program on a model of the board. Nothing turns a board off, so a program for it ends in a loop that jumps to itself.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 2000000000
    li t1, 2000000000
    add t2, t0, t1
stop:
    j stop
`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  question: {
    line: 6, until: 'end',
    text: 'Line 6 adds two billion and two billion. What does `t2` hold when the program has come to its loop?',
    choices: [
      {value: 'A', label: '-294967296', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The sum is 0xee6b2800 in 32 bits. Its top bit is 1, so as a signed number those bits mean -294967296.'},
      {value: 'B', label: '4000000000',
        mistake: 'A register holds 64 bits, as on the machine with Linux',
        head: 'You chose B, but `t2` holds -294967296.',
        text: 'A register of the Pico 2 holds only 32 bits. The sum fits in them, but its top bit is 1, so the number is negative.'},
      {value: 'C', label: '2147483647',
        mistake: 'A sum that is too large stops at the largest number',
        head: 'You chose C, but `t2` holds -294967296.',
        text: 'An `add` never stops at the largest number. It keeps the low 32 bits of the sum, and their top bit makes the number negative.'},
    ],
    none: {head: 'The register `t2` holds -294967296, as in A.', text: 'The sum is 0xee6b2800 in 32 bits, and its top bit makes it negative.'},
  },
  run: 'Choose Run. The page stops the program at its loop, and the registers show what it did.',
  follow: 'Choose Step until line 6 has run. Watch the bits of `t2` under its number.',
  why: [
    'Line 6 adds two billion and two billion. The sum, four billion, is 0xee6b2800 in 32 bits. That is all that `t2` can hold.',
    'Bit 31 is the top bit of a register on this board, and it is 1. So as a signed number, those bits mean four billion less two to the power 32.',
    'Line 8 jumps to itself, so the program goes round there for ever. The page sees that the loop changes nothing, and stops the program there.',
    {head: 'Loads and stores of 32 bits'},
    'A register is 4 bytes on this board, so `lw` and `sw` move a whole register. The board has no instructions that load or store 8 bytes at all.',
    {head: 'The LED and the button are bits'},
    'On the board, the LED and the button are bits at fixed addresses. A load or a store there reaches them, as with any word in memory.',
    'The LED is bit 25 of the output bits. Three addresses change those bits, each with a store of a mask. The button is bit 15 of the input bits.',
    {table: {head: ['Address', 'What a load or a store there does'], rows: [
      ['0xd0000004', 'A load gives the input bits. Bit 15 is the button: 1 while it is free, 0 while it is held.'],
      ['0xd0000018', 'A store sets the output bits that are 1 in the mask. Bit 25 switches the LED on.'],
      ['0xd0000020', 'A store clears the output bits that are 1 in the mask. Bit 25 switches the LED off.'],
      ['0xd0000028', 'A store flips the output bits that are 1 in the mask. Bit 25 switches the LED over.'],
    ]}},
    'All four addresses are in a part of the chip called SIO, which starts at 0xd0000000. A program may keep that address in a register, and reach the others past it.',
    {head: 'A given set-up'},
    'Before the LED or the button works, the chip needs its pins set up. Each program that uses them does that in a second file, called `setup.s` here.',
    'You call `setup` first, and leave it as it is. The rest of the chapter is loops, masks and interrupts that you know already.',
  ],
  tries: ['Change both numbers to 1000000000, and run the program again. What does `t2` hold now, and why does it fit?'],
  takeaway: 'A register of the Pico 2 holds 32 bits, and bit 31 is the sign. The LED is bit 25 of the output bits, and the button is bit 15 of the inputs.',
  fix: {
    goal: [
      'The product of `a0` and `a1` needs more than 32 bits. Put its low 32 bits in `a2` as they are, and its high 32 bits in `a3` as an unsigned number.',
      'The page also tries other numbers in the two registers.',
    ],
    program: asm`
.text
.globl _start
_start:
    li a0, 300000
    li a1, 200000
    mul a2, a0, a1
    mul a3, a0, a1
stop:
    j stop
`,
    registers: ['a0', 'a1', 'a2', 'a3'],
    expect: {a2: -129542144, a3: 13},
    again: [
      {name: 'a0', register: 'a0', from: 300000, to: 3000000, expect: {a2: -1295421440, a3: 139}},
      {name: 'a1', register: 'a1', from: 200000, to: 70000, expect: {a2: -474836480, a3: 4}},
      {name: 'large', register: 'a0', from: 300000, to: '3000000000', expect: {a2: 1658683392, a3: 139698}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`^(?![^]*\bmulh(?:u|su)?\s+a3)(?=[^]*\bmul\s+a2)(?=[^]*\bmul\s+a3)`, wrong: ['a3'],
        text: 'The second `mul` makes the same low 32 bits as the first, so `a3` holds the low half too. Which instruction gives the high 32 bits of a product?',
        more: 'Use `mulhu` in place of the second `mul` in the program. It gives the high 32 bits of the product of two unsigned numbers.'},
      {phase: 'registers', wrong: ['a2'], text: 'The register `a2` should hold the low 32 bits of the product. Keep the two `li` lines and the first `mul` as they were.'},
      {phase: 'again', source: String.raw`\bmulh(?:su)?\s+a3`, text: 'With a number of 2 to the power 31 or more, this instruction reads it as negative, so the high bits come out wrong. The goal asks for unsigned numbers.'},
      {phase: 'again', text: 'The registers are right only for the numbers as given. Work them out from `a0` and `a1` with instructions.'},
      {phase: 'endless', text: 'The program never comes to its loop at `stop` that does nothing. Keep the two lines of that loop as the last lines of the program.'},
      {phase: 'crash', text: 'The program stopped at a fault. Keep the loop at `stop` as the last two lines of the program.'},
    ],
    general: 'The instruction `mul` gives the low 32 bits of a product, and `mulhu` gives the high 32 bits.',
    solution: {change: [['    mul a3, a0, a1', '    mulhu a3, a0, a1']], why: 'The instruction `mulhu` gives the high 32 bits, so the two registers now hold all 64 bits of the product.'},
    pass: 'The two registers hold all 64 bits of the product. The page also tried other numbers.',
  },
};
