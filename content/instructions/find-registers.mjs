// SPDX-License-Identifier: MIT
import {REGISTER_BITS} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (words, number, lines) => asm`
.data
code:
    # ${words}
    .word ${number}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'find-registers',
  title: 'Find the registers in the number',
  objective: 'Read which registers an instruction uses.',
  intro: [
    'The number of an instruction has to say which registers to use. Each register has a number of its own, from 0 to 31. The registers `t0` to `t2` have the numbers 5 to 7. The registers `t3` to `t6` have the numbers 28 to 31.',
    'Line 4 has the instruction from line 3 as a number, and your program can load that number.',
    REGISTER_BITS,
  ],
  program: program('add t3, t0, t1', '0x00628e33', `    la t0, code
    lwu t1, 0(t0)
    srli t2, t1, 7
    andi t2, t2, 31`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  memory: {code: 'instructions'},
  whole: true,
  question: {
    line: 12,
    text: 'The instruction puts its sum in the register `t3` here. What does `t2` hold when line 12 has run?',
    choices: [
      {value: 'A', label: '3',
        mistake: 'The digit in the name is the number of the register',
        head: 'You chose A, but `t2` holds 28.',
        text: 'The names with a t are for people. For the processor the registers have the numbers 0 to 31, and `t3` has the number 28.'},
      {value: 'B', label: '28', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The 5 bits hold the number of a register, and `t3` has the number 28.'},
      {value: 'C', label: 'The sum',
        mistake: 'The instruction holds the numbers that it works with',
        head: 'You chose C, but `t2` holds 28.',
        text: 'The `add` on line 3 did not run here. Its number says only which registers to use, and `t3` has the number 28.'},
    ],
    none: {head: 'The register `t2` holds 28, as in B.', text: 'The 5 bits hold the number of a register, and `t3` has the number 28.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step four times. Compare `t1` with `t2` after line 11, and again after line 12.',
  why: [
    'An `add` always keeps its registers at the same places. Bit 0 is the rightmost bit.',
    {table: {head: ['Bits', 'What they say', 'Here'], rows: [['15 to 19', 'first register', '5, `t0`'], ['7 to 11', 'where the sum goes', '28, `t3`']]}},
    'The 5 bits of the second register stand just to the left of the first register.',
    'Line 11 moved bit 7 to the right end. Line 12 kept 5 bits and cleared all the others, because 31 is 11111 in binary.',
    'With 5 bits you can count from 0 to 31, and that is enough for every register. The other bits of the number say that this is an `add` instruction.',
  ],
  tries: ['Change the number on line 4 to 0x00628fb3. In which register does the sum go now? Decide first, then run the program.'],
  takeaway: 'An instruction names a register with 5 bits, always at the same place.',
  fix: {
    goal: ['Which is the second register that the `add` reads? On line 3 the second register is `t1` and its number is 6. So `t2` should hold 6 at the end, but `t2` holds 5.'],
    program: program('add t3, t0, t1', '0x00628e33', `    la t1, code
    lwu t2, 0(t1)
    srli t2, t2, 15
    andi t2, t2, 31`),
    registers: ['t1', 't2'],
    expect: {t2: 6},
    again: [
      {name: 'high', set: {code: {words: [0x01f50533]}}, expect: {t2: 31}},
      {name: 'sub', set: {code: {words: [0x406283b3]}}, expect: {t2: 6}},
      {name: 'mul', set: {code: {words: [0x02628e33]}}, expect: {t2: 6}},
      {name: 'moved', address: 0x40000, expect: {t2: 6}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the instruction when the line runs?'},
      {phase: 'registers', regs: {t2: 5}, text: 'The 5 is the number of `t0` and that is the first register. The 5 bits of the first register begin at bit 15, and the 5 bits of the second register come just after. At which bit does the second register begin?'},
      {phase: 'registers', regs: {t2: 28}, text: 'The 28 is the number of `t3` and there the sum goes. The 5 bits of the second register stand further left.'},
      {phase: 'registers', regs: {t2: 197}, text: 'The program did not cut off the bits further left. The `andi` keeps 5 bits only.'},
      {phase: 'registers', regs: {t2: 6458931}, text: 'Now `t2` holds the whole number. Move the bits that you need to the right end, and clear the others.'},
      {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)`, text: 'The page puts other instructions at `code` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['mul', 'sub'], text: 'Nearly. The page also tried a `sub` and a `mul` here, and both numbers have a 1 further left. Keep exactly the 5 bits of the register.'},
      {phase: 'again', fails: ['mul'], text: 'Nearly. The page also tried a `mul` here, and its number has a 1 just to the left of the register. Keep exactly 5 bits.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 6 is right for this instruction, but not for every instruction that the page tried. Does your program load the number from `code` and keep the 5 bits from bit 20 on?'},
    ],
    general: 'Load the number, and move the bits of the second register to the right end. Then keep 5 bits and clear all the others.',
    solution: {change: [['srli t2, t2, 15', 'srli t2, t2, 20']],
      why: 'The 5 bits of the second register begin at bit 20.'},
    pass: 'Your program finds the second register. The page also tried a register with a high number, and a `sub` and a `mul` instruction.',
  },
};
