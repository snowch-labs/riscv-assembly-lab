// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'retry',
  title: 'Store only if no one came first',
  objective: 'Add to a shared number with `lr.d` and `sc.d` lines, and try again when another thread came first.',
  intro: [
    'An `lr.d` loads 8 bytes, as `ld` does. It also reserves the place for its thread, until another thread stores there.',
    'An `sc.d` stores only while that reservation holds. Its first register gets 0 when it stored, and another number when it did not.',
  ],
  program: asm`
.data
.balign 8
count:
    .dword 0
.text
.globl _start
_start:
    la t0, count
again:
    lr.d t1, (t0)
    addi t1, t1, 1
    sc.d t2, t1, (t0)
    bne t2, x0, again
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: true,
  threads: {start: [{}, {}], turns: 'AABBAABB'},
  question: {
    line: 12,
    until: 'end',
    text: 'Both threads load 0 with `lr.d` before either `sc.d` runs. Thread A stores first. What does `count` hold when both threads have ended?',
    choices: [
      {value: 'A', label: '1, as when the threads used `ld` and `sd`',
        mistake: 'lr.d and sc.d work as a plain load and store',
        head: 'You chose A, but `count` holds 2.',
        text: 'The `sc.d` of thread B stored nothing, because the store of thread A had ended its reservation. So thread B went back and loaded again.'},
      {value: 'B', label: '2', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The `sc.d` of thread B stored nothing, because the store of thread A had ended its reservation. So thread B went back and loaded again.'},
      {value: 'C', label: 'Nothing: thread B tries again for ever',
        mistake: 'A store that failed once fails every time',
        head: 'You chose C, but both threads ended, and `count` holds 2.',
        text: 'Thread B tried again with a new `lr.d` line. That made a new reservation, and no other thread stored in between.'},
    ],
    none: {head: 'The number `count` holds 2.', text: 'The `sc.d` of thread B stored nothing, because the store of thread A had ended its reservation. So thread B went back and loaded again.'},
  },
  run: 'Choose Run. Both threads load before either one stores, as in the lesson before. Look at Memory and at `t2` of each thread.',
  follow: 'Step both `lr.d` lines first, as Run did. Then step thread A past its `sc.d` line, and then thread B. Watch the line Reserves in each box.',
  why: [
    'Each `lr.d` loaded 0 and reserved `count` for its thread. The boxes said so.',
    'Thread A stored 1 with its `sc.d` and got 0 in its `t2` register. That store ended the reservation of thread B.',
    'So the `sc.d` of thread B stored nothing, and it put 1 in its `t2` register. Its `bne` then went back to the label `again` above.',
    'The second time, thread B loaded 1 and stored 2. A thread that tries again loads what the other thread stored.',
    'An `lr.d` or an `sc.d` needs an address that is a multiple of 8. On a real processor, any other address makes Linux end the program.',
    'So the line with `.balign` and 8 puts `count` at such an address.',
  ],
  tries: ['Put a # in front of the `bne` line, so that it is a comment. What does `count` hold now? Decide first, then run.'],
  takeaway: 'An `sc.d` stores only while the reservation of its `lr.d` still holds. A thread that gets another number than 0 loads again and tries again.',
  fix: {
    goal: ['Both threads should add 5 to the number `total` in memory. Each thread tries again when its `sc.d` line did not store. But a thread that has to try again never stops.', {list: [
      'The memory at `total` should hold 10',
      'The page also tries another number at `total` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
total:
    .dword 0
.text
.globl _start
_start:
    la t0, total
    lr.d t1, (t0)
again:
    addi t1, t1, 5
    sc.d t3, t1, (t0)
    bne t3, x0, again
${ENDING}`,
    memory: true,
    threads: {start: [{}, {}]},
    registers: ['t1', 't3'],
    expect: {memory: {total: [10]}},
    again: [{name: 'numbers', set: {total: [20]}, expect: {memory: {total: [30]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does `t0` still hold the address of `total` when the thread loads?'},
      {phase: 'endless', text: 'A thread tries again for ever. After its `sc.d` stored nothing, does the thread load again with `lr.d` before it tries to store?',
        more: 'Put the label `again` on the line before the `lr.d` line, so that each try loads again and makes a new reservation.'},
      {phase: 'memory', holds: {total: [5]}, text: 'Only one add of 5 counts. Each thread should add 5 to the number that its `lr.d` loaded, and try again when its `sc.d` stored nothing.'},
      {phase: 'memory', holds: {total: [0]}, text: 'The number at `total` is still 0. Does the `addi` line add 5 to the number that the thread loaded, before the store?'},
      {phase: 'memory', text: 'The number at `total` is not 10. Each try should load with `lr.d` and add 5, and then store with `sc.d` here.'},
      {phase: 'again', text: 'The sum is right only when `total` starts at 0. Each thread should load the number with `lr.d` and add 5 to it.'},
      {phase: 'turns', text: 'The sum is right in one order of turns, but not in another. Each try should load again with `lr.d` here, so that the `sc.d` has a new reservation.'},
    ],
    general: 'After a failed `sc.d` line, the thread should load again with `lr.d` here. Put the label `again` before the `lr.d` line.',
    solution: {change: [['    lr.d t1, (t0)\nagain:\n', 'again:\n    lr.d t1, (t0)\n']], why: 'Each try now loads again and makes a new reservation, so the `sc.d` can store once no other thread came first.'},
    pass: 'Each thread tried again with a new `lr.d` when it had to, and `total` holds 10. The page also tried another start and other orders.',
  },
};
