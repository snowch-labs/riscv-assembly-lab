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
    'The e64 on line 6 says that each number has 64 bits, which is 8 bytes. The size is always written as the letter e and the number of bits.',
    'Line 1 turns the vector instructions on for the assembler. Without it the build stops at the first of them.',
  ],
  tries: ['Change the 5 on line 5 to 1. What does `t0` hold now? Decide first, then run the program.'],
  takeaway: 'A `vsetvli` asks for a number of places and gives back how many it will use: all of them, or as many as fit.',
  fix: {
    goal: ['This program should get 8 places. It asks for 12 numbers of 8 bytes, so `t0` gets 2.', {list: [
      'The register `t0` should end with 8',
      'The page also puts 3 in `a0` here, and then `t0` should hold 3',
    ]}, 'Change the size of the numbers so that 8 of them fit in a vector register.'],
    program: asm`
.option arch, +v  # use vectors
.text
.globl _start
_start:
    li a0, 12
    vsetvli t0, a0, e64

${ENDING}`,
    without: {source: String.raw`\bvsetvli\b[^\n]*,\s*m(?:[2-8]|f\d)\b`, text: 'A letter m after the size joins vector registers into a group, and this course leaves groups out. Keep one register, and change the size of the numbers.'},
    expect: {t0: 8},
    again: [{name: 'count', register: 'a0', from: 12, to: 3, expect: {t0: 3}}],
    hints: [
      {phase: 'build', message: 'illegal operands `vsetvli', text: 'After `vsetvli` the assembler needs the register for the answer, the register with the count, and then a size such as e64. Put a comma between them.'},
      {phase: 'registers', regs: {t0: 2}, text: 'The register `t0` holds 2, because the `vsetvli` still asks for numbers of 8 bytes. How many bytes does each number have when 8 of them fill 16 bytes?',
        more: 'Each number needs 2 bytes, which are 16 bits. Write that size in the `vsetvli` line.'},
      {phase: 'registers', regs: {t0: 4}, text: 'The register `t0` holds 4, so each number has 4 bytes now. For 8 places each number has to be smaller.',
        more: 'Each number needs 2 bytes, which are 16 bits. Write that size in the `vsetvli` line.'},
      {phase: 'registers', regs: {t0: 12}, text: 'The register `t0` holds 12, all that `a0` asks for. So each number has 1 byte now, and 16 of them would fit. For 8 places each number has to be larger.'},
      {phase: 'registers', regs: {t0: 0}, source: String.raw`\bvsetvli\b[^\n]*,[ \t]*\d+[ \t]*(?:\n|$)`, text: 'The register `t0` holds 0, so the processor did not take the size. Write it as the letter e and the number of bits, as in e64.'},
      {phase: 'registers', regs: {t0: 0}, source: String.raw`\bvsetvli\s+t0\s*,`, text: 'The register `t0` holds 0, so the `vsetvli` asked for 0 places. Does it ask for the count in `a0` here, and does `a0` hold 12 by then?'},
      {phase: 'registers', regs: {t0: 0}, text: 'The register `t0` holds 0. Does the `vsetvli` still put its answer in `t0` here?'},
      {phase: 'registers', source: String.raw`\bli\s+a0\s*,\s*(?!\s)(?!(?:12|0)\b)`, text: 'The register `t0` holds what `a0` here asks for, and not 8. Put the 12 back, and change the size of the numbers instead.'},
      {phase: 'again', source: String.raw`\bli\s+a0\s*,\s*(?!\s)(?!(?:12|0)\b)`, text: 'The page puts 3 in place of the 12 in `a0` here, and your program has another number there. Put the 12 back.'},
      {phase: 'again', text: 'The register `t0` holds 8, but with 3 in `a0` it should hold 3. Let the `vsetvli` ask for the count in `a0` here, and do not type the answer.'},
    ],
    general: 'Eight numbers fill the 16 bytes of a vector register when each has 2 bytes. Change the size in the `vsetvli` line to fit that.',
    solution: {change: [['    vsetvli t0, a0, e64', '    vsetvli t0, a0, e16']], why: 'Numbers of 2 bytes have 16 bits, and 8 of them fit in the 16 bytes.'},
    pass: 'The register `t0` holds 8, and 3 when the page asked for 3. A `vsetvli` gives back all the places that it asks for when they fit.',
  },
};
