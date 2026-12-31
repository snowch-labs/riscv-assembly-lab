// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'rounded-sum',
  title: 'Every result is rounded',
  objective: 'See that a sum of fractions is rounded, and stop a loop without comparing fractions.',
  intro: [
    'An `fadd.d` adds two registers for fractions, as `add` does for whole numbers. An `feq.d` puts 1 in a register such as `t1` when two of them hold the same number, and 0 when not.',
    'Line 3 stores 0.1, 0.2 and 0.3, each as the nearest number that 8 bytes hold. Line 11 adds the first two.',
  ],
  program: asm`
.data
nums:
    .double 0.1, 0.2, 0.3
.text
.globl _start
_start:
    la t0, nums
    fld ft0, 0(t0)
    fld ft1, 8(t0)
    fld ft2, 16(t0)
    fadd.d ft3, ft0, ft1
    feq.d t1, ft3, ft2

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['ft2', 'ft3', 't1'],
  memory: {nums: 'doubles', step: 'doubles', goal: 'doubles', sum: 'doubles'},
  question: {
    line: 11,
    until: 11,
    text: 'How does the sum in `ft3` compare with the stored 0.3 in `ft2` here?',
    choices: [
      {value: 'A', label: 'They are the same',
        mistake: 'In the processor too, 0.1 plus 0.2 is 0.3',
        head: 'You chose A, but the sum is a little more.',
        text: 'The sum shows 0.30000000000000004, and `ft2` shows 0.29999999999999999. The two numbers added were not exact, and the sum was rounded once more.'},
      {value: 'B', label: 'The sum is a little more', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The sum is 0.30000000000000004, and `ft2` holds 0.29999999999999999. So the `feq.d` on line 12 puts 0 in `t1` here.'},
      {value: 'C', label: 'The sum is a little less',
        mistake: 'A processor always cuts off what does not fit, so results come out too small',
        head: 'You chose C, but the sum is a little more.',
        text: 'The processor does not just cut off. It rounds to a number that 8 bytes hold, and here that is above 0.3.'},
    ],
    none: {head: 'The sum is a little more than the stored 0.3.', text: 'The sum is 0.30000000000000004, and `ft2` holds 0.29999999999999999. So the `feq.d` on line 12 puts 0 in `t1` here.'},
  },
  run: 'Choose Run. Compare `ft3` with `ft2` under Registers. Then look at the number in `t1` too.',
  follow: 'Choose Step to go one line at a time. Watch the digits of `ft3` when line 11 has run.',
  why: [
    'The numbers 0.1 and 0.2 were stored a little too large. Their exact sum is 0.30000000000000001665, and 8 bytes cannot hold that.',
    'So the `fadd.d` on line 11 rounded the sum to 0.30000000000000004. That is not the number that the `.double` on line 3 stored for 0.3.',
    'So the `feq.d` on line 12 found two different numbers and put 0 in `t1` here. Two results that should be equal often differ in their last digits.',
  ],
  tries: ['On line 3, change 0.2 to 0.5 and 0.3 to 0.6. Does `t1` get 1 now? Decide first, then run the program.'],
  takeaway: 'Each calculation with fractions rounds its result to fit its bytes. So two results that should be equal may differ in their last digits.',
  fix: {
    goal: ['This program should add 0.1 to `sum` ten times, and count the rounds in `t2` as it goes. It stops when the sum equals 1.0, but that never happens.', {list: [
      'The register `t2` should end with 10',
      'The memory at `sum` should hold the sum of ten steps of 0.1',
    ]}],
    program: asm`
.data
step:
    .double 0.1
goal:
    .double 1.0
sum:
    .double 0
.text
.globl _start
_start:
    la t0, step
    fld ft1, 0(t0)
    fld ft2, 8(t0)
    fld ft0, 16(t0)
    li t2, 0
loop:
    fadd.d ft0, ft0, ft1
    addi t2, t2, 1
    feq.d t1, ft0, ft2
    beq t1, x0, loop
    fsd ft0, 16(t0)

${ENDING}`,
    registers: ['ft0', 't2'],
    expect: {t2: 10, memory: {sum: {doubles: [0.9999999999999999]}}},
    again: [{name: 'step', set: {step: {doubles: [0.25]}}, expect: {t2: 10, memory: {sum: {doubles: [2.5]}}}}],
    hints: [
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'endless', source: String.raw`\bfeq\.d\s+(\w+)\s*,[\s\S]*\bb(?:eq|ne)z?\s+\1\b`, text: 'The program does not end. After ten rounds the sum in `ft0` is 0.99999999999999989 and not 1.0, so the `feq.d` never finds them equal. Count the rounds instead.',
        more: 'Put 10 in a register before the loop, and let the branch go back while `t2` is not that number.'},
      {phase: 'endless', text: 'The program does not end. Does the branch at the end of the loop stop when `t2` reaches 10?'},
      {phase: 'registers', regs: {t2: 11}, source: String.raw`\bfl[te]\.d\b`, text: 'The loop ran 11 times. After ten rounds the sum is still a little under 1.0, so a test for less than goes round once more. Count the rounds in `t2` instead.'},
      {phase: 'registers', text: 'The register `t2` should end with 10. Let the loop count its rounds in `t2` and stop when that count is 10.'},
      {phase: 'memory', holds: {sum: {doubles: [0]}}, source: String.raw`^(?![\s\S]*\bfsd\b)`, text: 'The memory at `sum` still holds 0. Is the `fsd` after the loop still there?'},
      {phase: 'memory', holds: {sum: {doubles: [0]}}, text: 'The count is right, but the memory at `sum` still holds 0. Does the loop add the step to `ft0` in each round? Does the `fsd` store that register at sum?'},
      {phase: 'memory', text: 'The count is right, but the memory at `sum` should hold the sum of ten steps of 0.1. Let the loop add the step to `ft0` in each round, and store `ft0` after the loop.'},
      {phase: 'again', source: String.raw`\bfeq\.d\b`, text: 'The count and the sum are right for a step of 0.1. With a step of 0.25 the loop never ended, because it still waits for a sum that equals `goal` in memory. Count the rounds instead.'},
      {phase: 'again', text: 'The count is right, but the page put 0.25 in `step` and the sum did not follow. Let the loop add the step that it loaded.'},
    ],
    general: 'Stop the loop by counting. Put 10 in a register before the loop, and let the branch go back while `t2` is not 10.',
    solution: {change: [['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop']],
      why: 'A whole number counts exactly, so the loop stops after 10 rounds whatever the sum is.'},
    pass: 'The loop stops after 10 rounds, and `sum` holds 0.99999999999999989. The page also tried a step of 0.25, and the sum followed.',
  },
};
