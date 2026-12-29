// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {sendEarly} from '../../src/threads.mjs';

export default {
  id: 'task',
  title: 'Keep the order that the reader needs',
  objective: 'Mend a program that hands two numbers to another thread, so that the reader always gets both.',
  intro: ['Thread A measures a box and hands its width and height to thread B, which works out the area. Everything you need is in lessons {store-buffer} to {one-place}.'],
  action: 'run',
  registers: ['t1', 't2', 't3'],
  memory: true,
  threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
  fix: {
    goal: ['Thread A stores the width and the height at `box` here, and then 1 at `ready` in memory. Thread B waits for that 1, and then multiplies the two numbers. But sometimes the area is wrong.', {list: [
      'The memory at `area` should hold 24, for a box of 6 by 4',
      'The page also tries another box, and the threads in several orders, also with stores that reach memory early',
      'Thread B already has its fence with r, r here, and it keeps it',
    ]}],
    program: asm`
.data
size: .dword 6, 4
box: .dword 0, 0
ready: .dword 0
area: .dword 0
.text
.globl _start
_start:
    la t0, size
    ld t1, 0(t0)
    ld t2, 8(t0)
    la t0, box
    sd t1, 0(t0)
    sd t2, 8(t0)
    li t1, 1
    sd t1, 16(t0)  # ready
    j done
reader:
    la t0, box
wait:
    ld t3, 16(t0)  # ready
    beq t3, x0, wait
    fence r, r
    ld t1, 0(t0)
    ld t2, 8(t0)
    mul t1, t1, t2
    sd t1, 24(t0)  # area
done:
${ENDING}`,
    memory: {size: 'numbers', box: 'numbers', ready: 'numbers', area: 'numbers'},
    threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
    orders: [...sendEarly({index: 0, from: 4, to: 12}), ...sendEarly({index: 2, from: 4, to: 12}), ...sendEarly({index: 1, from: 4, to: 12})],
    needs: [
      {source: String.raw`_start:(?:(?!reader:)[\s\S])*?(?:\bfence\s+[a-z]*w[a-z]*,\s*[a-z]*w[a-z]*\b|\bfence[ \t]*$|\bfence\.tso\b|\bamo\w+\.d\.aqrl\b|\bamo\w+\.d\.rl\b[^\n]*\n(?:(?![ \t]*(?:s[bhwd]|(?:amo\w+|sc)\.[dw])[ \t])(?![ \t]*(?:reader|done|end):)[^\n]*\n)*[ \t]*(?:reader|done|end):)`, text: 'Here the area is right, but only because this page sends all waiting stores at any fence or atomic instruction. A real processor needs a fence with w, w before the store to `ready` here.', more: 'An AMO with `.rl` that stores the 1 at `ready` itself keeps the order too.'},
      {source: String.raw`\bb(?:eq|ne|lt|ge|ltu|geu)z?\b[^\n]*\n(?:(?![ \t]*ld\b)[^\n]*\n)*?[ \t]*fence(?:[ \t]+[a-z]*r[a-z]*,[ \t]*[a-z]*r[a-z]*)?[ \t]*$`, text: 'Thread B should keep its fence with r, r right after its wait, before it loads anything more. A real processor may load in another order without it.'},
    ],
    expect: {memory: {area: [24]}},
    again: [{name: 'numbers', set: {size: [7, 5]}, expect: {memory: {area: [35]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'endless', text: 'Thread B waits for ever. Does thread A still store 1 at `ready` here, after the width and the height?'},
            {phase: 'memory', holds: {area: [0]}, text: 'The area is 0: thread B multiplied before thread A had set `ready` here. Does thread B still wait in its loop until it loads 1 from `ready`?'},
      {phase: 'memory', text: 'The area is not 24. Thread A should store the width and the height, and only then 1 at `ready` here.'},
      {phase: 'again', text: 'The area is right for this box only. Thread B should multiply the two numbers that it loaded from `box` here.'},
      {phase: 'turns', source: String.raw`\bfence\s+w,\s*w\b`, text: 'The area is right in one order, but not in another. The store to `ready` can still pass the store of the width or the height. Does the fence stand right before the store to `ready` here?'},
      {phase: 'turns', text: 'The area is right in one order, but not in another. There the store to `ready` reached memory before the width or the height.',
        more: 'Put a line with fence w, w right after the store of the height, before the 1 is stored at `ready` here.'},
    ],
    general: 'The store to `ready` can reach memory before the width and the height. Put a line with fence w, w right before the store to `ready` here.',
    solution: {change: [['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence w, w\n']], why: 'The fence sends the width and the height to memory before the store to `ready` can go there.'},
    pass: 'Thread B always gets both numbers once it sees the 1 at `ready` here, so the area is right in every order.',
  },
};
