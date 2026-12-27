// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'wait-load',
  title: 'Waiting for a load',
  objective: 'Find the instruction that waits for a number from memory, and move a line so that nothing waits.',
  intro: [
    'A sum is ready at the end of execute. A number that is loaded from memory comes one stage later, at the end of the memory stage.',
    'Here the `add` needs the number that the `ld` just before it loads.',
  ],
  program: asm`
.data
price:
    .dword 40

.text
.globl _start
_start:
    la t2, price
    ld t0, 0(t2)
    add t1, t0, t0

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: true,
  registers: ['t0', 't1'],
  question: {
    line: 10,
    until: 'end',
    text: 'Line 10 needs the number that line 9 loads. How many cycles does line 10 wait?',
    choices: [
      {value: '0', label: 'None, the number is passed on as a sum is',
        mistake: 'A loaded number is ready as early as a sum',
        head: 'You chose 0, but line 10 waits 1 cycle.',
        text: 'A sum is ready after execute, but a loaded number only after the memory stage. That is one cycle later.'},
      {value: '1', label: '1 cycle', right: true,
        head: 'You chose 1. Your guess is right.',
        text: 'The loaded number is ready one stage later than a sum. So the `add` waits one cycle in decode.'},
      {value: '10', label: '10 cycles, because memory is slow',
        mistake: 'Every load from memory is slow',
        head: 'You chose 10, but line 10 waits 1 cycle.',
        text: 'On the model processor the memory stage takes one cycle, as every stage does. A later chapter shows loads that take longer.'},
    ],
    none: {head: 'Line 10 waits 1 cycle.', text: 'The loaded number is ready one stage later than a sum. So the `add` waits one cycle in decode.'},
  },
  run: 'Choose Run. Look for a dashed box in the grid.',
  why: [
    'The `la` is two instructions, and the `ld` uses their address without waiting. The `add` stays two cycles in decode, and the second one is dashed.',
    'The `add` goes on in the cycle after the `ld` has been in the memory stage. So four instructions take 9 cycles and not 8.',
    'Only the next instruction waits. One that comes later gets the number in time.',
  ],
  tries: ['Put one more `li` line with any register and number just after the `ld` line. Does anything wait now? How many cycles does the program take? Decide first, then run the program.'],
  takeaway: 'On the model processor of this chapter, an instruction that uses a loaded number straight after the load waits 1 cycle. Any other instruction in between saves that cycle.',
  fix: {
    goal: ['This program adds two prices from memory, and two instructions wait for a load.', {list: [
      'Move one line so that no instruction waits',
      'The register `t3` should still hold the sum of both prices',
      'The program should take at most 11 cycles on the model processor',
    ]}],
    program: asm`
.data
prices:
    .dword 40, 30

.text
.globl _start
_start:
    la t2, prices
    li t3, 0
    ld t0, 0(t2)
    add t3, t3, t0
    ld t1, 8(t2)
    add t3, t3, t1

${ENDING}`,
    registers: ['t0', 't1', 't3'],
    memory: true,
    expect: {t3: 70, model: {cycles: {atMost: 11}}},
    again: [{name: 'prices', set: {prices: [5, 9]}, expect: {t3: 14}}],
    hints: [
      {phase: 'registers', text: 'The sum in `t3` is not right now. Move a line only to a place where its register already holds what it needs.'},
      {phase: 'again', text: 'The sum is right for 40 and 30 only. The page put other prices in memory, and your program did not follow. Let both `ld` lines load the prices.'},
      {phase: 'model', model: {waits: 1}, text: 'One `add` still waits, because it comes straight after the `ld` that it needs. Can another line stand between them?'},
      {phase: 'model', text: 'Each `add` comes straight after the `ld` that it needs, so it waits. Can the second load come before the first `add`?'},
    ],
    general: 'An `add` that comes straight after the `ld` that it needs waits a cycle. Load both prices first, then add them.',
    solution: {change: [['    add t3, t3, t0\n    ld t1, 8(t2)\n', '    ld t1, 8(t2)\n    add t3, t3, t0\n']],
      why: 'With both loads first, each `add` comes at least one line after the `ld` that it needs.'},
    pass: 'No instruction waits on the model processor now, and the sum is right. The page also tried other prices.',
  },
};
