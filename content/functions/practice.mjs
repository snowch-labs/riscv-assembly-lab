// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Choose a function by its number',
  objective: 'Optional. Keep the addresses of functions in a list, and call the one you need.',
  intro: [
    'The address of a function is a number, and a program can keep such numbers in memory. The list `jobs` below holds three addresses. The program loads one of them, and `jalr` calls the function at that address.',
  ],
  action: 'step',
  whole: true,
  registers: ['a0', 't0', 't1', 't2'],
  fix: {
    goal: ['The number in `t0` says which function to call:', {list: ['With 0 it is `double`', 'With 1 it is `square`', 'With 2 it is `negate`']}, 'With 1 in `t0` this program should call `square` with 7. So `t1` should hold 49 at the end. Instead the program breaks off.'],
    program: asm`
.data
jobs:
    .dword double, square, negate

.text
.globl _start
_start:
    li t0, 1
    li a0, 7
    la t2, jobs
    add t2, t2, t0
    ld t2, 0(t2)
    jalr ra, 0(t2)
    mv t1, a0

${ENDING}
double:
    add a0, a0, a0
    ret
square:
    mul a0, a0, a0
    ret
negate:
    neg a0, a0
    ret
`,
    expect: {t1: 49},
    again: [
      {name: 'first', register: 't0', from: 1, to: 0, expect: {t1: 14}},
      {name: 'last', register: 't0', from: 1, to: 2, expect: {t1: -7}},
      {name: 'number', register: 'a0', from: 7, to: 9, expect: {t1: 81}},
    ],
    hints: [
      {phase: 'build', text: 'The assembler stopped. A shift needs two registers and then a number of places.'},
      {phase: 'crash', source: String.raw`\bslli\s+\w+\s*,\s*\w+\s*,\s*[124-9]\b`, text: 'The shift does not make 8 bytes out of each place. How many places to the left make a number 8 times as large?'},
      {phase: 'crash', text: 'The address in `t2` is only 1 byte further on now, in the middle of the first address. How many bytes does each address in the list take?'},
      {phase: 'endless', text: 'The program goes round and round. Does the call still put a way back in `ra` for the function?'},
      {phase: 'registers', regs: {t1: 14}, text: 'The program called `double` and not `square` here. The number in `t0` has to choose the place in the list.'},
      {phase: 'registers', regs: {t1: -7}, text: 'The program called `negate` and not `square` here. It went one place too far in the list.'},
      {phase: 'again', fails: ['first', 'last'], text: 'Nearly. The page also put 0 and 2 in `t0` and the program called the same function as before. Let `t0` choose the place in the list.'},
      {phase: 'again', text: 'The answer is right for these numbers only. The page put other numbers in `t0` and `a0` and the answer did not follow.'},
    ],
    general: 'Each address in the list takes 8 bytes. So the place is the address of the list, plus 8 times the number in `t0` here.',
    solution: {change: [['    add t2, t2, t0\n', '    slli t1, t0, 3\n    add t2, t2, t1\n']],
      why: 'Three places to the left make the number 8 times as large, and each address takes 8 bytes.'},
    pass: 'The number chooses the function. The page also tried 0 and 2. A real program first checks that the number is not larger than the list.',
  },
};
