// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {sendEarly} from '../../src/threads.mjs';

export default {
  id: 'one-place',
  title: 'One place keeps its order',
  objective: 'See that stores to one place reach every thread in the order of the program.',
  intro: [
    'Thread A stores 1 and then 2 in the same place, `x` here. Both stores wait in its store buffer.',
    'The page then tries to send the second store, the 2, to memory before the first. After that, thread B loads `x` twice.',
  ],
  program: asm`
.data
.balign 8
x: .dword 0
.text
.globl _start
_start:
    la t0, x
    sd a1, 0(t0)
    sd a2, 0(t0)
    j done
reader:
    la t0, x
    ld t3, 0(t0)
    ld t4, 0(t0)
done:
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't3', 't4'],
  memory: true,
  threads: {start: [{regs: {a1: 1, a2: 2}}, {entry: 'reader'}], stores: 'wait', turns: ['A', 'A', 'A', {drain: 'A', index: 1}, 'B', 'B', 'B']},
  question: {
    line: 14,
    until: 'end',
    text: 'The page tries to send the 2 to memory first. Then thread B loads the number twice, into `t3` and then into `t4` here. What do the two loads get?',
    choices: [
      {value: 'A', label: '2 and 2', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The older store to the same place had to go first. So the 1 and then the 2 reached memory, before thread B loaded.'},
      {value: 'B', label: '2, and then 1 when the older store arrives',
        mistake: 'An older store to one place can arrive later and win',
        head: 'You chose B, but both loads got 2.',
        text: 'Stores to one place never pass each other. The 1 reached memory first, and the 2 after it, so the 1 never came back.'},
      {value: 'C', label: '1 and then 2',
        mistake: 'The newer store waits until the reader has seen the older one',
        head: 'You chose C, but both loads got 2.',
        text: 'Both stores reached memory before thread B loaded, the 1 and then the 2. So both loads found 2.'},
    ],
    none: {head: 'Both loads got 2.', text: 'The older store to the same place had to go first. So the 1 and then the 2 reached memory, before thread B loaded.'},
  },
  run: 'Choose Run. Thread A stores twice to `x` here. The page sends the second store, and thread B loads twice. Compare `t3` and `t4` of thread B.',
  follow: 'Step thread A past both `sd` lines. Send the second store to memory, and watch the box of thread A and Memory.',
  why: [
    'The page asked for the store of 2. The store of 1 went to the same place and was older, so it reached memory first, and then the 2.',
    'Stores to one place never pass each other. Every thread sees the stores to one place in one order, the order in which the program of thread A made them. This is called coherence.',
    'Stores to different places have no such order, as the lesson before showed. A thread that loads one place again and again never finds an older number after a newer one.',
  ],
  tries: ['Change the second `sd` line so that it stores at 8(t0), a place after `x` here. What do the two loads of thread B get now? Decide first, then run.'],
  takeaway: 'Stores to one place reach memory in the order of the program, and every thread sees them in that order. Stores to different places can go in another order.',
  fix: {
    goal: ['Thread A stores 1 in `stage` here, and then the number at `last` in memory. Thread B should wait until `stage` holds that number, and then store a copy at `seen` in memory. But thread B waits for ever.', {list: [
      'Thread B should load `stage` again in each round while it waits',
      'The memory at `seen` should hold 2',
      'The page also tries another number at `last` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
last: .dword 2
stage: .dword 0
seen: .dword 0
.text
.globl _start
_start:
    la t0, stage
    li t1, 1
    sd t1, 0(t0)
    ld t1, -8(t0)  # last
    sd t1, 0(t0)
    j done
reader:
    la t0, stage
    ld t5, -8(t0)  # last
    ld t3, 0(t0)
wait:
    bne t3, t5, wait
    sd t3, 8(t0)  # seen
done:
${ENDING}`,
    memory: true,
    threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
    orders: sendEarly({index: 0, from: 3, to: 8}),
    registers: ['t3', 't5'],
    expect: {memory: {seen: [2]}},
    again: [{name: 'numbers', set: {last: [7]}, expect: {memory: {seen: [7]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'again', text: 'The copy is right for this number only. Thread B should copy the number that it loaded from `stage` here.'},
      {phase: 'endless', source: String.raw`\n\s*ld\s+t3,[^\n]*\nwait:`, text: 'Thread B waits for ever. It loads `stage` once, before its loop. Can `t3` change while thread B goes round the loop?',
        more: 'Move the `ld` line of thread B down, below the label `wait` here. Then each round loads the number again.'},
      {phase: 'endless', text: 'Thread B waits for ever. Does each round of its loop load `stage` again, and compare it with the number from `last` here?'},
      {phase: 'memory', text: 'The number at `seen` is not 2. Thread B should wait until `stage` holds the last number, and then store it at `seen` in memory.'},
      {phase: 'turns', text: 'The copy is right in one order, but not in another. Does thread B load `stage` again in each round, until it holds the last number?'},
    ],
    general: 'Thread B loads `stage` only once, before its loop. Move the `ld` line below the label `wait` here, so that each round loads again.',
    solution: {change: [['    ld t3, 0(t0)\nwait:\n', 'wait:\n    ld t3, 0(t0)\n']], why: 'Each round now loads `stage` again, so thread B sees the last number once it reaches memory, and its loop ends.'},
    pass: 'Thread B loaded `stage` in each round, saw it reach the last number, and copied it. The page tried the threads in several orders.',
  },
};
