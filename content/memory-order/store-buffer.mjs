// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'store-buffer',
  title: 'A store that waits',
  objective: 'See a store wait in a store buffer, where its own thread sees it and the other thread does not.',
  intro: [
    'On this page each thread keeps its stores in a store buffer, a short queue of its own, before they reach memory. Real processors have them. The page is a model of them on the real emulator.',
    'Thread A starts with 42 in `a1` here, and thread B starts at the label `reader` below. Both use the same register `t3` for what they load.',
  ],
  program: asm`
.data
.balign 8
data: .dword 0
.text
.globl _start
_start:
    la t0, data
    sd a1, 0(t0)
    ld t3, 0(t0)
    j done
reader:
    la t0, data
    ld t3, 0(t0)
done:
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['a1', 't0', 't3'],
  memory: true,
  threads: {start: [{regs: {a1: 42}}, {entry: 'reader'}], stores: 'wait', turns: 'AAAABB'},
  question: {
    line: 13,
    until: 'end',
    text: 'Thread A stores 42 in `data` and loads it back. Then thread B loads `data` on line 13. What does `t3` of thread B hold at the end?',
    choices: [
      {value: 'A', label: '42, as in thread A',
        mistake: 'A store reaches memory at once',
        head: 'You chose A, but `t3` of thread B holds 0.',
        text: 'The store of thread A still waited in its store buffer. Thread B loaded from memory, which still held 0.'},
      {value: 'B', label: '0', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The store of thread A still waited in its store buffer. Thread B loaded from memory, which still held 0.'},
      {value: 'C', label: 'Nothing yet: the load waits until the store is in memory',
        mistake: 'A load waits for the stores of other threads',
        head: 'You chose C, but the load ran at once, and `t3` of thread B holds 0.',
        text: 'A load does not wait for the stores of other threads. Memory still held 0, so thread B got 0.'},
    ],
    none: {head: 'The register `t3` of thread B holds 0.', text: 'The store of thread A still waited in its store buffer. Thread B loaded from memory, which still held 0.'},
  },
  run: 'Choose Run. Thread A stores and loads, and then thread B loads. Compare `t3` in the two boxes, and look at Memory at the end.',
  follow: 'Step thread A past its `sd` line, and look at Stores that wait in its box. Then step thread B, or choose Send to memory first.',
  why: [
    'The `sd` of thread A put 42 in its store buffer, not in memory. The box of thread A listed it under Stores that wait.',
    'Thread A loaded 42 back at once, because a thread sees its own stores, also while they wait.',
    'Thread B loaded from memory, which still held 0. For a while, one place held 42 for thread A and 0 for thread B.',
    'When thread A ended, its stores reached memory, so `data` holds 42 at the end. A store buffer lets a processor go on without waiting for memory.',
  ],
  tries: ['Step thread A past its `sd` line, and choose Send to memory in its box. Then step thread B. What does B load now?'],
  takeaway: 'A store can wait in a store buffer before it reaches memory. Its own thread sees it at once, but another thread sees it only once it is in memory.',
  fix: {
    goal: ['Thread A copies the new price into `price` here. Thread B should copy that price into `seen` in memory. But B may load before the store of A has reached memory, and then it copies 0.', {list: [
      'Let thread B load again until the price is not 0',
      'The memory at `seen` should hold 25',
      'The page also tries another price, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
new: .dword 25
price: .dword 0
seen: .dword 0
.text
.globl _start
_start:
    la t0, new
    ld t1, 0(t0)
    la t2, price
    sd t1, 0(t2)
    j done
reader:
    la t2, price
    ld t3, 0(t2)
    la t4, seen
    sd t3, 0(t4)
done:
${ENDING}`,
    memory: true,
    threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
    registers: ['t1', 't3'],
    expect: {memory: {seen: [25]}},
    again: [{name: 'numbers', set: {new: [40]}, expect: {memory: {seen: [40]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'endless', text: 'Thread B waits for ever. Does it load the price again in each round, so that it sees the store once it reaches memory?'},
      {phase: 'memory', holds: {seen: [0]}, text: 'Thread B copied 0: it loaded before the store of thread A had reached memory. Let thread B go back and load again while the price is 0.',
        more: 'Put a label on the `ld` line of thread B. After it, add a `beq` that goes back there while that register holds 0.'},
      {phase: 'memory', text: 'The number at `seen` is not 25. Thread B should load the price until it is not 0, and then store it at `seen` in memory.'},
      {phase: 'again', text: 'The copy is right for this price only. Thread B should copy the price that it loaded.'},
      {phase: 'turns', text: 'The copy is right in one order, but not in another. Does thread B go back and load again whenever it loaded 0?'},
    ],
    general: 'Thread B should load the price again while it is 0. Put a label on its `ld` line, and a `beq` after it that goes back there.',
    solution: {change: [['    la t2, price\n    ld t3, 0(t2)\n', '    la t2, price\nwait:\n    ld t3, 0(t2)\n    beq t3, x0, wait\n']], why: 'Thread B now loads again until the store of thread A has reached memory, so it copies the new price.'},
    pass: 'Thread B waited until the price was in memory, and copied it. The page also tried another price and other orders.',
  },
};
