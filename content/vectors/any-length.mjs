// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'any-length',
  title: 'A list of any length',
  objective: 'Go through a list of any length with a vector loop, a few numbers in each round.',
  intro: [
    'A vector loop does a few numbers in each round. Its `vsetvli` asks for all the numbers that are left, and gets back how many this round does.',
    'This loop doubles each of the 5 numbers in `nums` here. The count of numbers left is in `a0` here, and the address is in `t1` here.',
  ],
  program: asm`
.option arch, +v  # use vectors
.data
nums:
    .dword 1, 2, 3, 4, 5
.text
.globl _start
_start:
    li a0, 5
    la t1, nums
loop:
    vsetvli t0, a0, e64
    vle64.v v1, (t1)
    vadd.vv v1, v1, v1
    vse64.v v1, (t1)
    slli t2, t0, 3
    add t1, t1, t2
    sub a0, a0, t0
    bne a0, x0, loop

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 't0', 't1'],
  vectors: ['v1'],
  memory: true,
  question: {
    line: 11,
    until: 'end',
    text: 'The loop doubles 5 numbers, and each vector register holds 2 of them. How many rounds does the loop go?',
    choices: [
      {value: 'A', label: '2 rounds',
        mistake: 'Each round does 2 numbers, so the fifth one is left over',
        head: 'You chose A, but the loop goes 3 rounds.',
        text: 'After 2 rounds one number is still left, and `a0` holds 1. The third round asks for 1 place and gets 1.'},
      {value: 'B', label: '3 rounds', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Two rounds did 2 numbers each. In the third round `a0` held 1, so the `vsetvli` gave back 1, and the round did the last number.'},
      {value: 'C', label: '5 rounds',
        mistake: 'A vector loop still does one number in each round',
        head: 'You chose C, but the loop goes 3 rounds.',
        text: 'Each round does as many numbers as `vl` says. That is 2, then 2, and then 1.'},
    ],
    none: {head: 'The loop goes 3 rounds.', text: 'Two rounds did 2 numbers each. In the third round `a0` held 1, so the `vsetvli` gave back 1, and the round did the last number.'},
  },
  run: 'Choose Run. Look at `nums` in the Memory table. Is every number doubled?',
  follow: 'Choose Step until line 11 is next. Then choose Next round, and watch `t0` and the places of `v1` in each round.',
  why: [
    'In each round the `vsetvli` asked for the numbers that were left, in `a0` here. It gave back 2, then 2, and then 1.',
    'The `slli` on line 15 multiplies `t0` by 8, the bytes of one number. So `t1` moves on by the numbers that the round did.',
    'The `sub` on line 17 takes those numbers away from the count. When none are left, `a0` holds 0 and the loop ends.',
    'In the last round only place 0 was in use. So the loop did not touch the memory after the list.',
  ],
  tries: ['Put a sixth number on line 4, and change the 5 on line 8 to 6. How many rounds does the loop go now? Decide first, then run the program.'],
  takeaway: 'A vector loop does `vl` numbers in each round, and takes them away from the count until none are left. So it works for a list of any length.',
  fix: {
    goal: ['This loop should copy the 5 numbers of `from` to `to` in memory. It takes 2 from the count in each round, so it runs off the end of the list.', {list: [
      'The memory at `to` should hold 3, 1, 4, 1 and 5',
      'The page also puts 3 in `a1` here, and then only the first three should be copied',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
from:
    .dword 3, 1, 4, 1, 5
to:
    .dword 0, 0, 0, 0, 0
.text
.globl _start
_start:
    li a1, 5
    la t1, from
    la t2, to
loop:
    vsetvli t0, a1, e64
    vle64.v v1, (t1)
    vse64.v v1, (t2)
    slli t3, t0, 3
    add t1, t1, t3
    add t2, t2, t3
    addi a1, a1, -2
    bne a1, x0, loop

${ENDING}`,
    registers: ['a1', 't0', 't1', 't2'],
    without: {source: String.raw`^\s*addi\s+a1\s*,\s*a1\s*,\s*-?\d+\s*$`, text: 'The `addi` takes a typed number from the count, but a round may do fewer numbers than that. Which register holds the numbers that the round did?'},
    expect: {memory: {to: [3, 1, 4, 1, 5]}},
    again: [
      {name: 'length', register: 'a1', from: 5, to: 3, expect: {memory: {to: [3, 1, 4, 0, 0]}}},
      {name: 'numbers', set: {from: [9, 8, 7, 6, 2]}, expect: {memory: {to: [9, 8, 7, 6, 2]}}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\bvsetvli\b[^\n]*\be(?:8|16|32)\b`, text: 'The program broke off at a vector instruction. The `vsetvli` asks for numbers of fewer than 8 bytes, but the loads and stores are for numbers of 8 bytes.'},
      {phase: 'crash', source: String.raw`^(?![\s\S]*\bvsetvli\b)`, text: 'The program broke off at a vector instruction. No `vsetvli` ran before it, so the vector registers are not set up yet.'},
      {phase: 'crash', text: 'The program broke off at a vector load or store. Does each register in brackets hold an address in the lists? Does the count in `a1` reach exactly 0?',
        more: 'In each round `t0` holds the numbers that the round did. Take `t0` away from `a1` in each round.'},
      {phase: 'endless', text: 'The program does not end. Does the count in `a1` reach exactly 0?',
        more: 'In each round `t0` holds the numbers that the round did. Take `t0` away from `a1` in each round.'},
      {phase: 'memory', holds: {to: [0, 0, 0, 0, 0]}, text: 'The memory at `to` still holds only zeros. Does `a1` hold the count when the loop starts? Does the `vse64.v` store at the address in `t2` here?'},
      {phase: 'memory', holds: {to: [3, 1, 0, 0, 0]}, text: 'Only the first two numbers reached `to` here. Do both addresses move on in each round? Does the branch go back to `loop` while numbers are left?'},
      {phase: 'memory', text: 'The memory at `to` is not a copy of the list. In each round both addresses should move on by the bytes of the numbers that the round did, 8 for each.'},
      {phase: 'again', fails: ['length'], text: 'The copy is right for 5 numbers only. With 3 in `a1` here the loop copied the wrong numbers. Take away from the count what each round did.'},
      {phase: 'again', text: 'The copy is right for these numbers only. The page put other numbers in `from` here, and your program did not follow. Load them from memory.'},
    ],
    general: 'In each round `t0` holds the numbers that the round did. Take `t0` away from the count in `a1` here.',
    solution: {change: [['    addi a1, a1, -2', '    sub a1, a1, t0']], why: 'The count goes down by the numbers that each round did, so it reaches exactly 0.'},
    pass: 'The memory at `to` holds the whole list. The page also tried 3 numbers and other numbers, and the copy followed.',
  },
};
