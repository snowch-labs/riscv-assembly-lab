// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'lost-update',
  title: 'Two threads, one number',
  objective: 'See how two threads that load, add and store one number can lose an update.',
  intro: [
    'On this page two threads run the same program at the same time. Each thread has its own registers, but both use the same memory.',
    'The page lets them take turns, one line at a time. Thread A and thread B each add 1 to the number `count` in memory. It starts at 0.',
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
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: true,
  threads: {start: [{}, {}], turns: 'AABBAABB'},
  question: {
    line: 11,
    until: 'end',
    text: 'Both threads load `count` before either thread stores it. What does `count` hold when both threads have ended?',
    choices: [
      {value: 'A', label: '2, because each thread added 1',
        mistake: 'Each add counts, whatever the order',
        head: 'You chose A, but `count` holds 1.',
        text: 'Both threads loaded 0, and each stored 1. The second store wrote 1 over the first, so one add was lost.'},
      {value: 'B', label: '1', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Both threads loaded 0, and each stored 1. The second store wrote 1 over the first, so one add was lost.'},
      {value: 'C', label: 'Nothing: the program breaks off when two threads store to one place',
        mistake: 'Two threads may not store to the same place',
        head: 'You chose C, but the program ran to its end, and `count` holds 1.',
        text: 'Two threads may store to one place. Both loaded 0, and each stored 1, so one add was lost.'},
    ],
    none: {head: 'The number `count` holds 1.', text: 'Both threads loaded 0, and each stored 1. The second store wrote 1 over the first, so one add was lost.'},
  },
  run: 'Choose Run. Thread A loads, and then thread B loads. After that, A adds and stores, and then B adds and stores. Look at Memory.',
  follow: 'Choose Step A or Step B to run one line of that thread. Load in both threads first, as Run did. Watch `t1` in each box.',
  why: [
    'Each thread has its own register `t1` here. Both loads on line 9 read 0, because neither thread had stored to `count` yet.',
    'Each `addi` made 1 in the `t1` of its own thread. Thread A stored 1, and then thread B stored 1 over it. One add was lost.',
    'This is called a lost update. A load, an add and a store are three instructions, and the other thread can run between them.',
    'In another order, such as all of thread A before thread B, `count` ends at 2. So a program like this can be right on one run and wrong on the next.',
    'Here the page starts both threads at `_start` for you. A real program asks Linux for each new thread.',
  ],
  tries: ['Step thread A to its end first, and then thread B. What does `count` hold now? Decide first, then step.'],
  takeaway: 'When two threads load, change and store the same place, one thread can store between the load and the store of the other. Then an update is lost.',
  fix: {
    goal: ['In this program each thread should count in a place of its own. Thread A counts in the first number at `counts` in memory, and thread B in the second. Then no thread stores over the other.', {list: [
      'Thread A starts with 0 in `a0` here, and thread B with 8. That is how far its own number is from the label `counts` in memory',
      'The memory at `counts` should hold 1 and 1',
      'The page also tries other numbers at `counts` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
counts:
    .dword 0, 0
.text
.globl _start
_start:
    # a0 is 0 in A and 8 in B
    la t0, counts
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 0}}, {regs: {a0: 8}}]},
    registers: ['a0', 't0', 't1'],
    expect: {memory: {counts: [1, 1]}},
    again: [{name: 'numbers', set: {counts: [5, 9]}, expect: {memory: {counts: [6, 10]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does `t0` still hold an address in `counts` when the thread loads?'},
      {phase: 'memory', holds: {counts: [1, 0]}, source: String.raw`\badd\s+t0,\s*t0,\s*a0\b`, text: 'Thread B did not count in the second number. Add `a0` to the address once, between the line that puts the address in `t0` and the load.'},
      {phase: 'memory', holds: {counts: [1, 0]}, text: 'Both threads count in the first number, and one add is lost. Each thread should add its `a0` to the address in `t0` before it loads.',
        more: 'Right after the `la` line, add the number in `a0` to that address. Then thread B loads and stores 8 bytes further on.'},
      {phase: 'memory', holds: {counts: [0, 0]}, text: 'Each thread stored its number back without adding 1. Does the `addi` line add 1 to the number that the thread loaded?'},
      {phase: 'memory', holds: {counts: [0, 1]}, text: 'Both threads count in the second number. Thread A has 0 in `a0` here, so its address should stay at the label `counts` in memory.'},
      {phase: 'memory', text: 'The numbers at `counts` are not 1 and 1. Each thread should load its own number, add 1 to it and store it back in the same place.'},
      {phase: 'again', source: String.raw`\bld\b[^\n]*\n(?:[^\n]*\n)*?\s*add\s+t0,\s*t0,\s*a0\b`, text: 'The numbers are right only when `counts` holds 0 and 0. Each thread loads the first number. Add `a0` to the address before the load.'},
      {phase: 'again', text: 'The numbers are right only when `counts` holds 0 and 0. The page put 5 and 9 there. Each thread should add 1 to the number that it loaded.'},
      {phase: 'turns', text: 'The numbers are right in one order of turns, but not in another. Does each thread load and store only its own number?'},
    ],
    general: 'Each thread should add its `a0` to the address in `t0` before it loads. Then thread A counts in the first number, and thread B 8 bytes further on.',
    solution: {change: [['    la t0, counts\n', '    la t0, counts\n    add t0, t0, a0\n']], why: 'Now the `t0` of thread B holds 8 more, so it loads and stores its own number, and no thread stores over the other.'},
    pass: 'Each thread counted in its own number, so no add was lost. The page also tried other numbers and other orders of turns.',
  },
};
