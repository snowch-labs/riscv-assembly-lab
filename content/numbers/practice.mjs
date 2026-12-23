// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ANSWER = 'slt t1, x0, t0\n    slti t2, t0, 32\n    and t2, t2, t1';

export default {
  id: 'more-practice',
  title: 'Is the day possible?',
  objective: 'Optional. Compare with a number in the line.',
  intro: [
    'So far you compared two registers. The instruction `slti` compares a register with a number that stands in the line. Its partner `sltiu` does the same, and reads both numbers as unsigned.',
    'Both instructions put 1 in the first register for yes, and 0 for no.',
    'You know `andi` from lesson {test-bit}. The instruction `and` does the same with two registers.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  answer: ANSWER,
  fix: {
    goal: ['A month has at most 31 days. Can the number in `t0` be the day of a month? The number in `t0` is signed, so it can also be below 0.', {list: [
      'Put 1 in `t2` when the number is from 1 to 31',
      'Put 0 in `t2` for every other number',
      'Do not change `t0`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    # The day
    li t0, 17

    # Your code here


${ENDING}`,
    expect: {t0: 17, t2: 1},
    again: [
      {name: 'first', register: 't0', from: 17, to: 1, expect: {t0: 1, t2: 1}},
      {name: 'last', register: 't0', from: 17, to: 31, expect: {t0: 31, t2: 1}},
      {name: 'zero', register: 't0', from: 17, to: 0, expect: {t0: 0, t2: 0}},
      {name: 'above', register: 't0', from: 17, to: 32, expect: {t0: 32, t2: 0}},
      {name: 'far', register: 't0', from: 17, to: 1000, expect: {t0: 1000, t2: 0}},
      {name: 'below', register: 't0', from: 17, to: -4, expect: {t0: -4, t2: 0}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The day in `t0` has changed. Your program should only read the day.'},
      {phase: 'registers', regs: {t2: 0}, text: 'The answer should be 1, because 17 is a possible day. Which comparison gives 1 for 17?'},
      {phase: 'again', fails: ['zero', 'below'], text: 'Nearly. The upper end is right. But the page also tried 0 and -4, and your program said yes. Does your program look at the lower end? Lesson {overflow} made one answer from two.'},
      {phase: 'again', fails: ['zero'], text: 'Nearly. The page also tried 0, and no month has such a day. How could you move the days, so that the first one is 0?'},
      {phase: 'again', fails: ['above', 'far'], text: 'Nearly. The lower end is right. But the page also tried 32 and 1000, and your program said yes. Does your program look at the upper end? Lesson {overflow} made one answer from two.'},
      {phase: 'again', fails: ['above'], text: 'Nearly. The page also tried 32, and your program said yes. Is your last day one too high?'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried 31, and your program said no. A comparison with 31 asks for less than 31.'},
      {phase: 'again', fails: ['first'], text: 'Nearly. The page also tried 1, and your program said no. The first day counts too.'},
      {phase: 'again', text: 'The answer is right for 17, but not for every number. Try 0, 1, 31 and 32 in place of 17 yourself.'},
    ],
    general: 'The answer in `t2` should be 1 or 0. One way is to ask about each end, and then to put the two answers together.',
    solution: {change: [['# Your code here', ANSWER]],
      why: 'One comparison asks if the day is above 0, the other asks if the day is below 32, and both answers have to be 1.'},
    pass: 'Your program knows both ends. There is also a way with two instructions. Take 1 away first, and then one unsigned comparison is enough. The day 0 becomes -1, and -1 read as unsigned is a very large number.',
  },
};
