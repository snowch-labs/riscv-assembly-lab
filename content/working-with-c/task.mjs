// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {ownComputer} from './own-computer.mjs';

// The lines of both do what the C code in the comment does and keep the calling convention.
// The page runs no C compiler and does not offer them as a compiler's output (CDG-203).
export default {
  id: 'task',
  title: 'A function for C code',
  objective: 'Write a function in assembly that C code calls.',
  intro: ['The C function `both` calls `count_above` for two lists. You write `count_above` in assembly. It counts how many numbers of a list are larger than a limit.', 'The lines of `both` do what the C code in the comment does and keep the calling convention. The C code keeps numbers of its own in `s0` and `s1` during each call. This page runs no C compiler.', ...ownComputer('both.c')],
  action: 'run',
  registers: ['t1'],
  whole: true,
  fix: {
    goal: ['Write the function `count_above` here:', {list: [
      'It gets the address of a list in `a0`',
      'It gets how many numbers the list has in `a1`',
      'It gets the limit in `a2`',
      'It leaves in `a0` how many numbers are larger than the limit',
      'It leaves every s register as it found it',
    ]}, 'The first list has 2 numbers larger than 10, and the second has 1 larger than 0. The function `both` gives the first count times 10, plus the second. So at the end `t1` should hold 21.'],
    program: asm`
.data
first:
    .dword 12, 7, 30, 10
second:
    .dword -4, 9, 0

.text
.globl _start
_start:
    la a0, first
    la a1, second
    call both
    mv t1, a0

${ENDING}
count_above:
    # Your code here

    ret

# Does what this C does:
# long count_above(const long
#   *p, long n, long limit);
# long both(const long *a,
#   const long *b) {
#   return count_above(a, 4,
#     10) * 10 +
#     count_above(b, 3, 0); }
both:
    addi sp, sp, -32
    sd ra, 24(sp)
    sd s0, 16(sp)
    sd s1, 8(sp)
    mv s0, a1
    li a1, 4
    li a2, 10
    li s1, 10
    call count_above
    mul s1, a0, s1
    li a1, 3
    mv a0, s0
    li a2, 0
    call count_above
    add a0, a0, s1
    ld ra, 24(sp)
    ld s0, 16(sp)
    ld s1, 8(sp)
    addi sp, sp, 32
    ret
`,
    expect: {t1: 21},
    again: [
      {name: 'lists', set: {first: [11, 11, 11, 3], second: [5, 5, 5]}, expect: {t1: 33}},
      {name: 'none', set: {first: [1, 2, 3, 4], second: [-1, -2, -3]}, expect: {t1: 0}},
    ],
    hints: [
      {phase: 'build', source: String.raw`^(?![^]*^count_above:)`, text: 'The function `both` calls a function with the name `count_above` so the label has to keep that name.'},
      {phase: 'endless', text: 'The program goes round and round. Does each round of your loop count `a1` down, and does the loop stop when it reaches 0?'},
      {phase: 'crash', text: 'The program broke off. Does your loop stop after `a1` numbers, and does it go 8 bytes further on in each round?'},
      {phase: 'registers', source: String.raw`count_above:\s*(?:#[^\n]*\s*)*ret\b`, text: 'The function `count_above` is still empty, so `a0` still holds the address of a list. Start with a count of 0 and a loop over the numbers.'},
      {phase: 'registers', source: String.raw`count_above:(?![^]*\bsd\s+s[^]*both:)[^]*\bs(?:\d|1[01])\b[^]*both:`, text: 'Your function changes an s register and does not put the old number back. The C function keeps its own numbers in `s0` and `s1` during the call. Use t registers in your function.'},
      {phase: 'registers', regs: {t1: 32}, text: 'The count is one too large for each list. A number that is equal to the limit is not larger than it.'},
      {phase: 'registers', regs: {t1: 11}, text: 'Your function counts the numbers that are smaller than the limit. Does the branch go past the line that counts at the right time?'},
      {phase: 'start', text: 'Nearly. Your function works only if some register holds 0 at the start. Which register does it read before it puts a number there?'},
      {phase: 'again', text: 'The answer is right for these two lists only. The page tried other lists and the answer did not follow. Let the function count the numbers in memory each time.'},
    ],
    general: 'Go through the list with a loop. In each round load a number, add 1 to a count when it is larger than `a2` and count `a1` down. At the end copy the count to `a0` as the answer.',
    solution: {change: [['    # Your code here\n\n', `    li t0, 0
next:
    beq a1, x0, done
    ld t1, 0(a0)
    bge a2, t1, skip
    addi t0, t0, 1
skip:
    addi a0, a0, 8
    addi a1, a1, -1
    j next
done:
    mv a0, t0
`]],
      why: 'The loop counts the numbers above `a2` in `t0` and the function uses only a registers and t registers.'},
    pass: 'You wrote a function that C code can call, and it kept the agreement. The page also tried other lists.',
  },
};
