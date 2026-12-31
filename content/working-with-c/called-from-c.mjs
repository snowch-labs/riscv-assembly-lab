// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {ownComputer} from './own-computer.mjs';

// The lines of more and sum_squares do what the C code in the comments does and keep the calling convention.
// The page runs no C compiler and does not offer them as a compiler's output (CDG-203).
// The C code of more is long more(long x) { return twice(x) + x; }.
export default {
  id: 'called-from-c',
  title: 'Assembly that C code calls',
  objective: 'Write a function that C code can call safely.',
  intro: [
    'C code can call a function that you wrote in assembly. Here the C function `more` gives back the answer of `twice` plus the number it got.',
    'The lines of `more` do what that C function does and keep the calling convention. The comment on line 15 shows the sum in C, where `x` is the number that `more` got. The function `twice` changes `s0` on its way. This page runs no C compiler.',
  ],
  program: asm`
.text
.globl _start
_start:
    li a0, 5
    call more
    mv t1, a0
${ENDING}twice:
    slli s0, a0, 1
    mv a0, s0
    ret
more:  # C: twice(x) + x
    addi sp, sp, -16
    sd ra, 8(sp)
    sd s0, 0(sp)
    mv s0, a0
    call twice
    add a0, a0, s0
    ld ra, 8(sp)
    ld s0, 0(sp)
    addi sp, sp, 16
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 's0', 't1'],
  question: {
    line: 6,
    text: 'The C code asks for 5 doubled, plus 5. What does `t1` hold when line 6 has run?',
    choices: [
      {value: 'A', label: '15',
        mistake: 'C code always gets the right answer',
        head: 'You chose A, but `t1` holds 20.',
        text: 'The function `more` kept the 5 in `s0` during the call. Then `twice` changed that register to 10.'},
      {value: 'B', label: '20', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The function `more` kept the 5 in `s0` during the call. Then `twice` changed that register to 10, so the sum was 10 and 10.'},
      {value: 'C', label: '10',
        mistake: 'The C code only uses the answer of twice',
        head: 'You chose C, but `t1` holds 20.',
        text: 'The C code adds a number to the answer of `twice` but that number is not 5 any more. It kept the 5 in `s0` and then `twice` changed that register to 10.'},
    ],
    none: {head: 'The register `t1` holds 20, as in B.', text: 'The function `more` kept the 5 in `s0` during the call. Then `twice` changed that register to 10, so the sum was 10 and 10.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Watch the register `s0` when `twice` runs.',
  why: [
    'The C function needs the 5 again after the call. By agreement a function leaves the s registers as it found them, so `more` keeps the 5 in `s0` during the call.',
    'C code trusts this agreement and never checks it. The function `twice` broke it, so `more` added 10 and not 5.',
    {head: 'How the C function keeps s0'},
    'Line 18 stores the old number of `s0` on the stack, and line 23 loads it back. The function `more` keeps the agreement itself.',
    'A function that C code calls can change the a registers and the t registers. Such a function may use an s register only if it stores the old number first and loads that number back before `ret` runs.',
    {head: 'On your own computer'},
    ...ownComputer('more.c', 'long twice(long x);\nlong more(long x)\n{ return twice(x) + x; }'),
  ],
  tries: ['Use `t0` in place of `s0` on lines 12 and 13. What does `t1` hold now? Decide first, then run the program.'],
  takeaway: 'C code trusts the agreement: a function that C code calls leaves every s register as it was.',
  fix: {
    goal: ['The function `sum_squares` does what the C code in its comment does. It adds the squares of 3 and 4, by calling `square` two times. At the end `t1` should hold 25, because 9 and 16 make 25. Instead `t1` holds 18. Change the function `square` only.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 3
    li a1, 4
    call sum_squares
    mv t1, a0

${ENDING}
# Written by hand: a0 times a0
square:
    mv s0, a0
    mul a0, s0, s0
    ret

# Does what this C does:
# long square(long x);
# long sum_squares(long a,
#   long b)
# { return square(a)
#   + square(b); }
sum_squares:
    addi sp, sp, -32
    sd ra, 24(sp)
    sd s0, 16(sp)
    sd s1, 8(sp)
    mv s0, a1
    call square
    mv s1, a0
    mv a0, s0
    call square
    add a0, a0, s1
    ld ra, 24(sp)
    ld s0, 16(sp)
    ld s1, 8(sp)
    addi sp, sp, 32
    ret
`,
    registers: ['a0', 's0', 's1', 't1'],
    expect: {t1: 25},
    again: [
      {name: 'first', register: 'a0', from: 3, to: 5, expect: {t1: 41}},
      {name: 'second', register: 'a1', from: 4, to: -6, expect: {t1: 45}},
    ],
    hints: [
      {phase: 'registers', regs: {t1: 18}, text: 'The sum is 9 and 9, so the second call also squared 3. The function `sum_squares` keeps the 4 in `s0` during the first call. Which line of `square` changes `s0`?', more: 'A function that C code calls has to leave `s0` as it found it. Use a t register in place of `s0` there.'},
      {phase: 'registers', source: String.raw`square:[^]*\bs\d+\b[^]*sum_squares:`, text: 'Your function `square` changes an s register. The C function keeps its own numbers in `s0` and `s1` during each call, so use a t register there.'},
      {phase: 'again', text: 'The answer is right for 3 and 4 only. The page tried other numbers and the answer did not follow. Let `square` work with the number in `a0` each time.'},
      {phase: 'pass', source: String.raw`^(?![^]*\bmv\s+s0\s*,\s*a1\b)`, text: 'The answer is right, but the lines of `sum_squares` stand for the C function. Leave those lines as they were, and mend `square` instead.'},
      {phase: 'pass', source: String.raw`square:[^]*\bsd\s+s0\b[^]*sum_squares:`, text: 'The answer is right, and `square` puts the old number of `s0` back. A t register would do the same work with no stack at all.'},
    ],
    general: 'By agreement a function leaves the s registers as it found them, and C code trusts that. Look at which registers `square` changes.',
    solution: {change: [['    mv s0, a0\n    mul a0, s0, s0', '    mv t0, a0\n    mul a0, t0, t0']],
      why: 'A t register may change in a call, so `square` can use it and leave `s0` to the C function.'},
    pass: 'The function `square` now leaves `s0` as it found it, so the C function finds its number there. The page also tried other numbers.',
  },
};
