// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'vector-total',
  title: 'The total of a list',
  objective: 'Optional. Add up all the numbers of a list with one vector instruction in each round.',
  intro: [
    'A `vredsum.vs` adds every place in use of one vector register to place 0 of another. It puts that sum in place 0 of the result, so it adds many numbers into one.',
    'A `vmv.s.x` puts a register for whole numbers into place 0, and a `vmv.x.s` reads place 0 back.',
  ],
  action: 'run',
  registers: ['a0', 'a1', 't3'],
  vectors: ['v1', 'v2'],
  memory: {count: 'numbers', nums: 'numbers'},
  fix: {
    goal: ['This program should put the total of the list in `a1` here. It starts the total again in every round, so it gives only the last round.', {list: [
      'The register `a1` should end with 70',
      'The page also tries other numbers, and a shorter list in `count`',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
count:
    .dword 5
nums:
    .dword 12, 7, 30, 5, 16
.text
.globl _start
_start:
    la t0, count
    ld a0, 0(t0)
    la t1, nums
loop:
    vsetvli t3, a0, e64
    vmv.s.x v2, x0
    vle64.v v1, (t1)
    vredsum.vs v2, v1, v2
    slli t4, t3, 3
    add t1, t1, t4
    sub a0, a0, t3
    bne a0, x0, loop
    vmv.x.s a1, v2

${ENDING}`,
    expect: {a1: 70},
    again: [
      {name: 'numbers', set: {nums: [1, 2, 3, 4, 5]}, expect: {a1: 15}},
      {name: 'length', set: {count: [3]}, expect: {a1: 49}},
    ],
    hints: [
      {phase: 'crash', text: 'The program broke off. Does the count in `a0` reach exactly 0, and does each load stay inside the list?'},
      {phase: 'registers', regs: {a1: 16}, source: String.raw`\bvmv\.x\.s\s+a1\s*,\s*v1\b`, text: 'The register `a1` holds 16, the last number that was loaded. The `vmv.x.s` reads place 0 of `v1` here, and not of the register with the total.'},
      {phase: 'registers', regs: {a1: 16}, source: String.raw`loop:[\s\S]*\bvmv\.s\.x\b`, text: 'The register `a1` holds 16, the last number alone. The `vmv.s.x` puts 0 in place 0 of `v2` in every round, so each round starts the total again.',
        more: 'Put 0 in `v2` once, before the loop. A `vsetvli` must run before that line too, so that a place is in use.'},
      {phase: 'registers', regs: {a1: 0}, source: String.raw`^(?![\s\S]*\bvmv\.x\.s\s+a1\b)`, text: 'The register `a1` holds 0. Is the `vmv.x.s` that reads the total into `a1` still after the loop?'},
      {phase: 'registers', regs: {a1: 16}, text: 'The register `a1` holds 16, the last number alone, so each round starts the total again. Does the `vredsum.vs` add to the total in `v2` here?'},
      {phase: 'registers', text: 'The register `a1` should hold the total of the whole list. Does `a0` hold the count from memory? Does each round load the next numbers and add them to the total?'},
      {phase: 'endless', text: 'The program does not end. Does the count in `a0` go down in each round by what the `vsetvli` gave back?'},
      {phase: 'again', text: 'The total is right for this list only. The page put other numbers or another length in memory, and the total did not follow.'},
      {phase: 'pass', source: String.raw`^(?![\s\S]*\bvmv\.s\.x\b)`, text: 'The total is right, because `v2` happened to hold 0 at the start. Put 0 in place 0 of `v2` before the loop, so that the total never depends on that.'},
      {phase: 'pass', source: String.raw`^(?=[\s\S]*\bvmv\.s\.x\b[\s\S]*\bloop:)(?![\s\S]*\bvsetvli\b[\s\S]*\bvmv\.s\.x\b[\s\S]*\bloop:)`, text: 'The total is right. But the `vmv.s.x` before the loop runs before any `vsetvli` here. So no place is in use, and it does nothing. Here `v2` happened to hold 0.'},
    ],
    general: 'Start the total in `v2` at 0 once, before the loop. Each round then adds its numbers to place 0 of `v2` here.',
    solution: {change: [['loop:\n    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\n', '    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\nloop:\n    vsetvli t3, a0, e64\n']],
      why: 'The total starts at 0 once, and each round adds its numbers to it.'},
    pass: 'The register `a1` holds 70, also for other numbers and a shorter list. Each round added its numbers to the same total.',
  },
};
