// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'price-rise',
  title: 'The same rise for every price',
  objective: 'Optional. Add the number in one register to every place of a vector register.',
  intro: [
    'A `vadd.vx` adds the number in a register for whole numbers to each place in use. The .vx in its name says that one number comes from such a register.',
    'In this program the rise is in `t2` here, and each round loads some of the prices into `v1` before it stores them again.',
  ],
  action: 'run',
  registers: ['a0', 't2', 't3'],
  vectors: ['v1'],
  memory: {count: 'numbers', prices: 'numbers'},
  fix: {
    goal: ['This program should add the rise in `t2` to every price at `prices` in memory. The line that adds it is missing.', {list: [
      'The memory at `prices` should hold 43, 28, 63, 18 and 33',
      'The page also tries another rise, and a shorter list in `count`',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
count:
    .dword 5
prices:
    .dword 40, 25, 60, 15, 30
.text
.globl _start
_start:
    la t0, count
    ld a0, 0(t0)
    la t1, prices
    li t2, 3
loop:
    vsetvli t3, a0, e64
    vle64.v v1, (t1)
    # Add the rise here
    vse64.v v1, (t1)
    slli t4, t3, 3
    add t1, t1, t4
    sub a0, a0, t3
    bne a0, x0, loop

${ENDING}`,
    expect: {memory: {prices: [43, 28, 63, 18, 33]}},
    again: [
      {name: 'rise', register: 't2', from: 3, to: 10, expect: {memory: {prices: [50, 35, 70, 25, 40]}}},
      {name: 'length', set: {count: [2]}, expect: {memory: {prices: [43, 28, 60, 15, 30]}}},
    ],
    hints: [
      {phase: 'crash', text: 'The program broke off. Does the count in `a0` reach exactly 0, and does each load and store stay inside the list?'},
      {phase: 'build', message: 'illegal operands `vadd\\.vv', text: 'A `vadd.vv` adds two vector registers, and `t2` is a register for whole numbers. For a number in such a register use `vadd.vx` instead.'},
      {phase: 'build', message: 'illegal operands `vadd\\.vx', text: 'A `vadd.vx` takes the vector register for the result, then a vector register, and last a register for whole numbers.'},
      {phase: 'memory', holds: {prices: [40, 25, 60, 15, 30]}, text: 'The prices did not change. Does `a0` hold the count from memory? Is the new line between the load and the store, and does the store write its result?'},
      {phase: 'memory', holds: {prices: [43, 28, 60, 15, 30]}, text: 'Only the first two prices went up. Does `t1` move on to the next prices in each round, and is the new line inside the loop?'},
      {phase: 'memory', source: String.raw`\bli\s+t2\s*,\s*(?![\s3])`, text: 'The prices went up by another amount. The rise is 3, so put the 3 back in `t2` here.'},
      {phase: 'endless', text: 'The program does not end. Does the count in `a0` go down in each round by what the `vsetvli` gave back?'},
      {phase: 'again', fails: ['rise'], text: 'The prices are right for a rise of 3 only. The page put 10 in `t2` here, and the prices did not follow. Add the number in `t2` itself.'},
      {phase: 'again', text: 'The prices are right for 5 prices only. The page put 2 in `count` here, and your program changed the wrong prices.'},
    ],
    general: 'Between the load and the store, add the rise in `t2` with one `vadd.vx` line.',
    solution: {change: [['    # Add the rise here\n', '    vadd.vx v1, v1, t2\n']], why: 'One `vadd.vx` adds the rise in `t2` to every place that the round uses.'},
    pass: 'Every price went up by the rise, also for a rise of 10 and for a list of 2.',
  },
};
