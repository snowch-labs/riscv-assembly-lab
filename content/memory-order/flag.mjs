// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {sendEarly} from '../../src/threads.mjs';

export default {
  id: 'flag',
  title: 'A flag that comes too early',
  objective: 'See two stores reach another thread in the other order, and keep their order with a fence.',
  intro: [
    'Thread A sends a message: it stores 42 in `data` here, and then 1 in `flag` to say that the message is there. Thread B loads `flag` and then `data` here.',
    'Both stores of thread A wait in its store buffer. On this page the store to `flag` reaches memory first.',
  ],
  program: asm`
.data
data: .dword 0
flag: .dword 0
.text
.globl _start
_start:
    la t0, data
    sd a1, 0(t0)
    sd a2, 8(t0)  # flag
    j done
reader:
    la t0, data
    ld t3, 8(t0)  # flag
    ld t4, 0(t0)
done:
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't3', 't4'],
  memory: true,
  threads: {start: [{regs: {a1: 42, a2: 1}}, {entry: 'reader'}], stores: 'wait', turns: ['A', 'A', 'A', 'A', {drain: 'A', label: 'flag'}, 'B', 'B', 'B']},
  question: {
    line: 14,
    until: 'end',
    text: 'Thread B finds 1 in `flag` here. Then it loads `data` into `t4` on line 14. What does `t4` of thread B hold?',
    choices: [
      {value: 'A', label: '42, because thread A stored it first',
        mistake: 'Other threads see the stores in the order of the program',
        head: 'You chose A, but `t4` of thread B holds 0.',
        text: 'The store to `flag` reached memory before the store to `data` here. So thread B saw the flag, but not yet the message.'},
      {value: 'B', label: '0', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The store to `flag` reached memory before the store to `data` here. So thread B saw the flag, but not yet the message.'},
      {value: 'C', label: 'Nothing: the processor stops thread B, because the order is wrong',
        mistake: 'The processor notices stores in the wrong order',
        head: 'You chose C, but thread B ran on, and its `t4` holds 0.',
        text: 'Nothing checks the order of stores to different places. Thread B saw the flag, but not yet the message.'},
    ],
    none: {head: 'The register `t4` of thread B holds 0.', text: 'The store to `flag` reached memory before the store to `data` here. So thread B saw the flag, but not yet the message.'},
  },
  run: 'Choose Run. Thread A stores to `data` and to `flag` here, and both stores wait. Then the store to `flag` reaches memory, and thread B loads both.',
  follow: 'Step thread A past both `sd` lines. In its box, send the second store to memory first, and then step thread B.',
  why: [
    'Both stores of thread A waited in its store buffer. The page let the store to `flag` reach memory first, as a real processor may do.',
    'RISC-V allows stores to different places to reach other threads in another order than the program has them. So thread B saw the flag, but not the message.',
    {head: 'A fence keeps the order'},
    'A fence with w, w between the two stores keeps them in order. Every store before it reaches memory before any store after it.',
    'The reader needs a fence too. On a real processor its two loads can also run in another order, so a fence with r, r goes between them. This model never moves a load, so it cannot show that.',
  ],
  tries: ['Step thread A past both `sd` lines, and send the older store, the one to `data` here, to memory first. Then step thread B. What does it load now?'],
  takeaway: 'Stores to different places can reach another thread in another order. A fence with w, w between them keeps their order, and the reader puts a fence with r, r between its loads.',
  fix: {
    goal: ['Thread A copies a new temperature to `temp` here, and then sets `ready` to 1. Thread B waits for `ready` here, and then copies the temperature to `seen` in memory. But the store to `ready` can reach memory first.', {list: [
      'Keep the two stores of thread A in their order',
      'The memory at `seen` should hold 21',
      'The page also tries another temperature, and the threads in several orders',
    ]}],
    program: asm`
.data
new: .dword 21
temp: .dword 0
ready: .dword 0
seen: .dword 0
.text
.globl _start
reader:
    la t0, temp
wait:
    ld t3, 8(t0)  # ready
    beq t3, x0, wait
    fence r, r
    ld t4, 0(t0)
    sd t4, 16(t0)  # seen
    j done
_start:
    la t2, new
    ld t1, 0(t2)
    la t0, temp
    sd t1, 0(t0)
    li t1, 1
    sd t1, 8(t0)  # ready
done:
${ENDING}`,
    memory: true,
    threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
    orders: [...sendEarly({index: 0, from: 3, to: 10}), ...sendEarly({index: 1, from: 3, to: 10}), ...sendEarly({index: 2, from: 4, to: 10})],
    registers: ['t3', 't4'],
    needs: [
      {source: String.raw`_start:(?:(?!reader:)[\s\S])*?(?:\bfence\s+[a-z]*w[a-z]*,\s*[a-z]*w[a-z]*\b|\bfence[ \t]*$|\bfence\.tso\b|\bamo\w+\.d\.aqrl\b|\bamo\w+\.d\.rl\b[^\n]*\n(?:(?![ \t]*(?:s[bhwd]|(?:amo\w+|sc)\.[dw])[ \t])(?![ \t]*(?:reader|done|end):)[^\n]*\n)*[ \t]*(?:reader|done|end):)`, text: 'Here the order is right, but only because this page sends all waiting stores at any fence or atomic instruction. A real processor needs a fence with w, w between the stores.', more: 'An AMO with `.rl` that stores the flag itself keeps the order too.'},
      {source: String.raw`\bb(?:eq|ne|lt|ge|ltu|geu)z?\b[^\n]*\n(?:(?![ \t]*ld\b)[^\n]*\n)*?[ \t]*fence(?:[ \t]+[a-z]*r[a-z]*,[ \t]*[a-z]*r[a-z]*)?[ \t]*$`, text: 'Thread B should keep its fence with r, r right after its wait, before it loads anything more. A real processor may load in another order without it.'},
    ],
    expect: {memory: {seen: [21]}},
    again: [{name: 'numbers', set: {new: [30]}, expect: {memory: {seen: [30]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'endless', text: 'Thread B waits for ever. Does thread A still store 1 at `ready` in memory, after the temperature?'},
            {phase: 'memory', holds: {seen: [0]}, text: 'Thread B copied 0 before thread A had set `ready` here. Does thread B still wait in its loop until it loads 1 from `ready`?'},
      {phase: 'memory', text: 'The number at `seen` is not 21. Thread A should store the temperature, and then 1 at `ready` here.'},
      {phase: 'again', text: 'The copy is right for this temperature only. Thread B should copy the number that it loaded from `temp` here.'},
      {phase: 'turns', source: String.raw`\bfence\s+w,\s*w\b`, text: 'The copy is right in one order, but not in another. Does the fence stand between the store of the temperature and the store to `ready` here?'},
      {phase: 'turns', text: 'The copy is right in one order, but not in another. There the store to `ready` reached memory before the temperature, and thread B copied 0.',
        more: 'Put a line with fence w, w between the two `sd` lines of thread A.'},
    ],
    general: 'Put a line with fence w, w between the two `sd` lines of thread A. Then the store to `ready` cannot pass the temperature.',
    solution: {change: [['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence w, w\n    li t1, 1\n']], why: 'The fence sends the temperature to memory before the store to `ready` can go there.'},
    pass: 'Thread B now sees the temperature whenever it sees `ready` here. The page tried the threads in several orders.',
  },
};
