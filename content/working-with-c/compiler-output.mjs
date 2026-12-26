// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// The lines of add are what clang 18.1.3 wrote with -O2 for the C code in the comment.
export default {
  id: 'compiler-output',
  title: 'What a C compiler writes',
  objective: 'Read the instruction that a C compiler chose for an int.',
  intro: [
    'A C compiler turns each C function into assembly. The compiler keeps to the calling convention. The values come in `a0` and `a1` and so on. The answer goes back in the first of them.',
    'The page has no C compiler. So the lines of `add` were written by clang 18.1.3 with the option -O2, which asks for fast code, and copied here as they came out. In C an `int` has 32 bits.',
  ],
  program: asm`
.text
.globl _start
_start:
    li a0, 2147483647
    li a1, 1
    call add
    mv t1, a0

${ENDING}
# Recorded: clang 18.1.3 -O2
# wrote this from the C code
# int add(int a, int b)
# { return a + b; }
add:
    addw a0, a0, a1
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 'a1', 't1'],
  question: {
    line: 7,
    text: 'The program adds 1 to 2147483647 with the compiled function. What does `t1` hold when line 7 has run?',
    choices: [
      {value: 'A', label: '2147483648',
        mistake: 'A register has 64 bits, so the sum always fits',
        head: 'You chose A, but `t1` holds -2147483648.',
        text: 'The register has room, but the compiler wrote `addw` for the two values of type `int` and that instruction keeps only 32 bits.'},
      {value: 'B', label: '-2147483648', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The compiler wrote `addw` for the two values of type `int` and the sum does not fit in a signed number of 32 bits.'},
      {value: 'C', label: '0',
        mistake: 'A sum that does not fit becomes 0',
        head: 'You chose C, but `t1` holds -2147483648.',
        text: 'Nothing is lost: the sum 0x80000000 fits in 32 bits. But the leftmost of the 32 bits is 1, so they stand for -2147483648.'},
    ],
    none: {head: 'The register `t1` holds -2147483648, as in B.', text: 'The compiler wrote `addw` for the two values of type `int` and the sum does not fit in a signed number of 32 bits.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Watch `a0` when the line with `addw` runs.',
  why: [
    'The C code adds two values of type `int` and an `int` has 32 bits. So the compiler wrote `addw` and not `add` for the sum.',
    'The instruction `addw` works with the lower 32 bits only. The number 2147483647 is the largest one that fits there, so one more wraps round to -2147483648.',
    {head: 'The whole register'},
    'After `addw` the upper 32 bits of the register copy the leftmost bit of the 32. So all 64 bits of `a0` stand for -2147483648 too.',
    'For a `long` the compiler writes `add` instead. A `long` has 64 bits. The compiler chooses the instruction from the type in the C code.',
  ],
  tries: ['Put 5 in place of 2147483647 on line 4. What does `t1` hold now? Decide first, then run the program.'],
  takeaway: 'A C compiler chooses the instruction from the type: for an `int` it uses `addw` and keeps 32 bits.',
  fix: {
    goal: ['This function was written by hand for the C code in its comment. A `long` has 64 bits. At the end `t1` should hold 5000000000, but it holds 705032704.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 3000000000
    li a1, 2000000000
    call total
    mv t1, a0

${ENDING}
# Written by hand for the C code
# long total(long a, long b)
# { return a + b; }
total:
    addw a0, a0, a1
    ret
`,
    registers: ['a0', 'a1', 't1'],
    expect: {t1: 5000000000},
    again: [
      {name: 'other', register: 'a0', from: 3000000000, to: 4000000000, expect: {t1: 6000000000}},
      {name: 'negative', register: 'a1', from: 2000000000, to: -5000000000, expect: {t1: -2000000000}},
    ],
    hints: [
      {phase: 'registers', regs: {t1: 705032704}, text: 'The sum lost its upper bits. Look at the instruction that adds. How many bits of `a0` and `a1` does it add?', more: 'A `long` has 64 bits, so the function needs the instruction that adds all 64 bits.'},
      {phase: 'again', text: 'The answer is right for these two numbers only. The page put other numbers in `a0` and `a1` and the answer did not follow. Let the function add them each time.'},
    ],
    general: 'A `long` has 64 bits. The function has to add all 64 bits of the two values. It leaves the sum in `a0` as before.',
    solution: {change: [['addw a0, a0, a1', 'add a0, a0, a1']],
      why: 'The instruction `add` keeps all 64 bits, as a `long` needs.'},
    pass: 'The function now adds all 64 bits, as the C code with `long` asks. The page also tried a larger number and one below 0.',
  },
};
