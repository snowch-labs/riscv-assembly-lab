// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'how-many',
  title: 'How many at once',
  objective: 'Ask the processor for a number of places in a vector register, and see how many it gives.',
  intro: [
    'A vector register holds several numbers side by side, each in a place of its own. There are 32 of them, from `v0` to `v31` here. Line 1 lets the assembler take vector instructions.',
    'A `vsetvli` asks for a number of places, here the 5 in `a0` for numbers of 8 bytes. It puts in `t0` how many places the processor will use.',
  ],
  program: asm`
.option arch, +v  # use vectors
.text
.globl _start
_start:
    li a0, 5
    vsetvli t0, a0, e64

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['a0', 't0'],
  vectors: ['v1'],
  question: {
    line: 6,
    until: 6,
    text: 'The program asks for 5 places for numbers of 8 bytes. What does `t0` hold after the `vsetvli` on line 6?',
    choices: [
      {value: 'A', label: '5, all that it asked for',
        mistake: 'A vector register takes as many numbers as the program asks for',
        head: 'You chose A, but `t0` holds 2.',
        text: 'A vector register of this processor has 16 bytes, so it holds 2 numbers of 8 bytes. The `vsetvli` gives back as many as fit, and no more.'},
      {value: 'B', label: '2', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'A vector register of this processor has 16 bytes, room for 2 numbers of 8 bytes. So the `vsetvli` gives back 2, the most that fit.'},
      {value: 'C', label: '16, the bytes in a vector register',
        mistake: 'The answer counts bytes, not numbers',
        head: 'You chose C, but `t0` holds 2.',
        text: 'The `vsetvli` counts numbers and not bytes. The 16 bytes of a vector register hold 2 numbers of 8 bytes.'},
    ],
    none: {head: 'The register `t0` holds 2.', text: 'A vector register of this processor has 16 bytes, room for 2 numbers of 8 bytes. So the `vsetvli` gives back 2, the most that fit.'},
  },
  run: 'Choose Run. Look at `t0` under Registers, and at the line under Vector registers.',
  follow: 'Choose Step to go one line at a time. When the `vsetvli` has run, watch `t0` and the places under Vector registers.',
  why: [
    'Each vector register of this processor has 16 bytes. Numbers of 8 bytes take 2 places, so `v1` shows the places 0 and 1.',
    'The `vsetvli` on line 6 asked for 5 places. It gave back 2 in `t0` here, because only 2 fit. It also put 2 in `vl` here. That is the number of places that the next vector instructions use.',
    'The e64 on line 6 says that each number has 64 bits, which is 8 bytes. With e32 each number has 4 bytes.',
    'Line 1 turns the vector instructions on for the assembler. Without it the build stops at the first of them.',
  ],
  tries: ['Change the 5 on line 5 to 1. What does `t0` hold now? Decide first, then run the program.'],
  takeaway: 'A `vsetvli` asks for a number of places and gives back how many it will use: all of them, or as many as fit.',
  fix: {
    goal: ['This program should get 4 places, for numbers of 4 bytes. It still asks for numbers of 8 bytes, so `t0` gets 2.', {list: [
      'The register `t0` should end with 4',
      'The page also puts 3 in `a0` here, and then `t0` should hold 3',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.text
.globl _start
_start:
    li a0, 8
    vsetvli t0, a0, e64

${ENDING}`,
    without: {source: String.raw`\bvsetvli\b[^\n]*,\s*mf?\d`, text: 'A letter m after the size joins vector registers into a group, and this course leaves groups out. Keep one register, and change the size of the numbers.'},
    expect: {t0: 4},
    again: [{name: 'count', register: 'a0', from: 8, to: 3, expect: {t0: 3}}],
    hints: [
      {phase: 'build', message: 'illegal operands `vsetvli', text: 'After `vsetvli` the assembler needs the register for the answer, the register with the count, and then a size such as e64. Put a comma between them.'},
      {phase: 'registers', regs: {t0: 2}, text: 'The register `t0` holds 2, because the `vsetvli` still asks for numbers of 8 bytes. Which size has numbers of 4 bytes?',
        more: 'In the `vsetvli` line, write e32 in place of e64.'},
      {phase: 'registers', source: String.raw`\bvsetvli\b[^\n]*\be16\b`, text: 'The size e16 is for numbers of 2 bytes, and 8 of them fit. Numbers of 4 bytes have 32 bits.'},
      {phase: 'registers', source: String.raw`\bvsetvli\b[^\n]*\be8\b`, text: 'The size e8 is for numbers of 1 byte, so all 8 places fit. Numbers of 4 bytes have 32 bits.'},
      {phase: 'registers', regs: {t0: 0}, source: String.raw`\bvsetvli\b[^\n]*,[ \t]*\d+[ \t]*(?:\n|$)`, text: 'The register `t0` holds 0, so the processor did not take the size. Write it as the letter e and the number of bits, as in e64.'},
      {phase: 'registers', regs: {t0: 0}, source: String.raw`\bvsetvli\s+t0\s*,`, text: 'The register `t0` holds 0, so the `vsetvli` asked for 0 places. Does it ask for the count in `a0` here, and does `a0` hold 8 by then?'},
      {phase: 'registers', regs: {t0: 0}, text: 'The register `t0` holds 0. Does the `vsetvli` still put its answer in `t0` here?'},
      {phase: 'registers', regs: {t0: 3}, text: 'The register `t0` holds 3, because `a0` here asks for 3 places only. Put the 8 back, and change the size of the numbers instead.'},
      {phase: 'again', text: 'The register `t0` holds 4, but with 3 in `a0` it should hold 3. Let the `vsetvli` ask for the count in `a0` here, and do not type the answer.'},
    ],
    general: 'Numbers of 4 bytes have 32 bits. Change the size in the `vsetvli` line, so that 4 such numbers fit in a vector register.',
    solution: {change: [['    vsetvli t0, a0, e64', '    vsetvli t0, a0, e32']], why: 'Numbers of 4 bytes take half the room, so 4 of them fit in the 16 bytes.'},
    pass: 'The register `t0` holds 4, and 3 when the page asked for 3. A `vsetvli` gives back all the places that it asks for when they fit.',
  },
};
