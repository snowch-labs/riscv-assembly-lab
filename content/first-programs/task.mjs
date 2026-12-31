// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'A fence round a garden',
  objective: 'Write the calculation yourself.',
  intro: ['This time you write the instructions. Everything you need is in lessons {add} and {running-total}.'],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  fix: {
    goal: ['A garden has four straight sides. Two sides are 8 metres long, and two are 5 metres. How long is a fence that goes all the way round?', {list: [
      'The long side is in `t0` and the short side is in `t1`',
      'Put the length of the whole fence in `t2`',
      'Do not change `t0` or `t1`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    # Two sides of the garden
    li t0, 8
    li t1, 5

    # Your code here


${ENDING}`,
    expect: {t0: 8, t1: 5, t2: 26},
    again: [
      {name: 't0', register: 't0', from: 8, to: 20, expect: {t0: 20, t1: 5, t2: 50}},
      {name: 't1', register: 't1', from: 5, to: 6, expect: {t0: 8, t1: 6, t2: 28}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0', 't1'], text: 'One of the two sides has changed. Your program should only read the two sides. Use `t2` for the total.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` yet. Start with one `add` that puts the sum of two sides in that register.'},
      {phase: 'registers', regs: {t2: 13}, text: 'Your answer is 8 + 5, one long side and one short side. You are halfway round. Which sides are missing?'},
      {phase: 'registers', regs: {t2: 21}, text: 'Your answer is 8 + 8 + 5. One short side is missing.'},
      {phase: 'registers', regs: {t2: 18}, text: 'Your answer is 8 + 5 + 5. One long side is missing.'},
      {phase: 'registers', regs: {t2: 40}, text: 'Your answer is 8 times 5, the size of the ground inside. The fence goes round the outside.'},
      {phase: 'start', text: 'Nearly. Your program works only if `t2` holds 0 before you put anything in it. On another computer `t2` may hold another number. The first line that writes to `t2` should not read `t2` too.'},
      {phase: 'again', fails: ['t0', 't1'], text: 'The number 26 is right for this garden only. The page tried other gardens, and your answer did not follow. Let the processor add the registers.'},
      {phase: 'again', text: 'Nearly. The page tried another garden, and your answer did not follow. Read the registers themselves, whatever they hold.'},
    ],
    general: 'Go round the garden one side at a time: long, short, long, short. Add each side to the total in `t2` as you did in lesson {running-total}.',
    solution: {change: [['# Your code here', 'add t2, t0, t1\n    add t2, t2, t0\n    add t2, t2, t1']],
      why: 'The total goes on from one side of the garden to the next, until all four sides are in the total.'},
    pass: 'You wrote the calculation yourself. The page also tried gardens of other sizes, and your fence fitted each time.',
  },
};
