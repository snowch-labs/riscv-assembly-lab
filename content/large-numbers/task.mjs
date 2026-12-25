// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Split a number as the assembler does',
  objective: 'Find the two parts of a number that does not fit in one instruction.',
  intro: ['This time you do the work of the assembler, and write all the lines. The assembler splits a large number in two. A `lui` loads a multiple of 4096, and an `addi` adds the rest.', 'A `div` says how many times one number goes into another, and a `rem` gives what is left.'],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['A number is in `t0` at the start. Which `lui` and which `addi` load this number? Leave two numbers in the registers:', {list: [
      'In `t1` goes the number for the `lui` which is 2 here',
      'In `t2` goes the number for the `addi` which is -1192 here',
    ]}, 'The number for the `addi` has to be from -2048 to 2047.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 7000

    # Your code here


${ENDING}`,
    expect: {t1: 2, t2: -1192},
    again: [
      {name: 'positive', register: 't0', from: 7000, to: 5000, expect: {t1: 1, t2: 904}},
      {name: 'last', register: 't0', from: 7000, to: 6143, expect: {t1: 1, t2: 2047}},
      {name: 'first', register: 't0', from: 7000, to: 6144, expect: {t1: 2, t2: -2048}},
      {name: 'even', register: 't0', from: 7000, to: 12288, expect: {t1: 3, t2: 0}},
      {name: 'small', register: 't0', from: 7000, to: 100, expect: {t1: 0, t2: 100}},
      {name: 'large', register: 't0', from: 7000, to: 10002000, expect: {t1: 2442, t2: -432}},
    ],
    hints: [
      {phase: 'endless', text: 'The program never ends. This task needs no loop. Look at the label of each branch: does the program go back?'},
      {phase: 'registers', regs: {t1: 0, t2: 0}, text: 'Nothing is in the two registers yet. Begin with a division: how many times does 4096 go into the number, and what is left?'},
      {phase: 'registers', regs: {t1: 1, t2: 2904}, text: 'The division is right: 7000 is 4096 plus 2904. But an `addi` cannot add 2904. What does the assembler do when the lower part is larger than 2047?'},
      {phase: 'registers', regs: {t1: 2, t2: 2904}, text: 'The number for the `lui` is right. It loads 8192, and that is too much. So the number for the `addi` has to be 4096 smaller.'},
      {phase: 'registers', regs: {t1: 1, t2: -1192}, text: 'The number for the `addi` is right. But 4096 less 1192 is not 7000, so the number for the `lui` has to be 1 larger.'},
      {phase: 'registers', regs: {t1: 2, t2: 1192}, text: 'The size is right, but the sign is wrong. The `lui` loads 8192, and that is more than 7000.'},
      {phase: 'registers', regs: {t1: -1192, t2: 2}, text: 'The two numbers are the wrong way round. The number for the `lui` belongs in `t1` here.'},
      {phase: 'start', text: 'Nearly. Your program works only if some register holds 0 before you put a number there. Which register does your program read first?'},
      {phase: 'again', fails: ['even', 'last', 'positive', 'small'], text: 'Nearly. The page also tried 5000 and 100, where the lower part fits as it is. Only a lower part above 2047 needs the change.'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried 6143. There the lower part is 2047, and an `addi` can add 2047.'},
      {phase: 'again', fails: ['first'], text: 'Nearly. The page also tried 6144. There the lower part is 2048, and an `addi` cannot add 2048.'},
      {phase: 'again', text: 'The two numbers are right for 7000, but not for every number that the page tried. Do both numbers come from `t0` each time? What does your program do when nothing is left, or less than 2048?'},
    ],
    general: 'Divide the number by 4096. What is left is the lower part. If the lower part is larger than 2047, add 1 to the upper part and take 4096 from the lower part.',
    solution: {change: [['# Your code here', `li t3, 4096
    div t1, t0, t3
    rem t2, t0, t3
    li t4, 2048
    blt t2, t4, done
    addi t1, t1, 1
    sub t2, t2, t3
done:`]],
      why: 'When the lower part does not fit in an `addi` the upper part becomes 1 larger, and the lower part 4096 smaller.'},
    pass: 'You can split a number as the assembler does. The page also tried 6143 and 6144, where the rule changes, and a very large number.',
  },
};
