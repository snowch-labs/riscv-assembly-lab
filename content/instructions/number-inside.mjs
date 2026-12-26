// SPDX-License-Identifier: MIT
import {TOP_BITS} from '../pictures.mjs';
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
  id: 'number-inside',
  title: 'Find the number inside',
  objective: 'See why an `addi` cannot add every number.',
  intro: [
    'The assembler does not take an `addi` with a large number, such as 4097. The number that an `addi` adds is a part of the instruction, so it has to share the 32 bits with everything else.',
    'Line 11 moves the top 12 bits, 20 to 31, to the right end.',
    TOP_BITS,
  ],
  program: program('addi t1, t0, -5', '0xffb28313', `    la t0, code
    lw t1, 0(t0)
    srai t2, t1, 20`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  memory: {code: 'instructions'},
  whole: true,
  question: {
    line: 11,
    text: 'The `addi` on line 3 adds -5. What does `t2` hold when line 11 has run?',
    choices: [
      {value: 'A', label: '5',
        mistake: 'The sign is not part of the bits',
        head: 'You chose A, but `t2` holds -5.',
        text: 'The 12 bits are a signed number, so the sign is in the leftmost bit. An `lw` and an `srai` both keep the sign.'},
      {value: 'B', label: '-5', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The 12 bits are a signed number. An `lw` and an `srai` both keep the sign, so -5 comes out.'},
      {value: 'C', label: '4091',
        mistake: 'The bits in an instruction are never signed',
        head: 'You chose C, but `t2` holds -5.',
        text: 'Without a sign the 12 bits would be 4091. But an `lw` and an `srai` both copy the leftmost bit, so -5 comes out.'},
    ],
    none: {head: 'The register `t2` holds -5, as in B.', text: 'The 12 bits are a signed number. An `lw` and an `srai` both keep the sign, so -5 comes out.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step three times. Compare the first three digits in the Memory table with the last three digits of `t2` in hexadecimal.',
  why: [
    'Three hexadecimal digits are 12 bits. The instruction begins with ffb, and in 12 bits this is -5.',
    'With 12 signed bits you can count from -2048 to 2047. So an `addi` cannot add 3000: no place in the instruction can hold that number.',
    'The distance in an `ld` or an `lw` stands at the same place, so it has the same limits.',
  ],
  tries: ['Change the number on line 4 to 0x7ff28313. Which number does this `addi` add? Decide first, then run the program.'],
  takeaway: 'An `addi` has 12 bits for its number, so the number goes from -2048 to 2047.',
  fix: {
    goal: ['Which number does the `addi` on line 3 add? The answer is -12, so `t3` should hold -12 at the end. Instead `t3` holds 4084.'],
    program: program('addi t3, t1, -12', '0xff430e13', `    la t1, code
    lwu t2, 0(t1)
    srai t3, t2, 20`),
    registers: ['t1', 't2', 't3'],
    expect: {t3: -12},
    again: [
      {name: 'positive', set: {code: {words: [0x06438393]}}, expect: {t3: 100}},
      {name: 'largest', set: {code: {words: [0x7fff8093]}}, expect: {t3: 2047}},
      {name: 'smallest', set: {code: {words: [0x80008f93]}}, expect: {t3: -2048}},
      {name: 'moved', address: 0x40000, expect: {t3: -12}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the instruction when the line runs?'},
      {phase: 'registers', source: String.raw`\blwu\b`, regs: {t3: 4084}, text: 'The sign is lost. An `lwu` fills the rest of the register with zeros, so the `srai` finds a 0 at the left end. Which load of 4 bytes keeps the sign?'},
      {phase: 'registers', regs: {t3: 4084}, text: 'The 12 bits are right, but the sign is lost. At -12 the leftmost of the 12 bits is 1. Something in your program puts zeros to the left of that bit.'},
      {phase: 'registers', regs: {t3: '17592186044404'}, text: 'The load keeps the sign now, but the shift does not. An `srli` puts zeros in the places on the left.'},
      {phase: 'registers', regs: {t3: 12}, text: 'The size is right, but the sign is lost. The `addi` adds -12.'},
      {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)`, text: 'The page puts other instructions at `code` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['largest', 'positive'], text: 'Nearly. The page also tried instructions that add 100 and 2047, and there the answer was wrong. Your program should not treat every number as a negative one.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The -12 is right for this instruction, but not for every instruction that the page tried. Does your program load the number from `code` and shift the top 12 bits to the right end?'},
    ],
    general: 'Load the number with its sign, and move the top 12 bits to the right end. The shift has to keep the sign too.',
    solution: {change: [['lwu t2', 'lw t2']],
      why: 'An `lw` keeps the sign of the 32 bits, and that is also the sign of the number inside.'},
    pass: 'Your program finds the number with its sign. The page also tried 100, 2047 and -2048.',
  },
};
