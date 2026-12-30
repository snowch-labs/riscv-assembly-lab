// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {sendEarly} from '../../src/threads.mjs';

export default {
  id: 'plain-release',
  title: 'A lock given back too soon',
  objective: 'See why a lock is given back with `amoswap.d.rl` and not with a plain store.',
  intro: [
    'With store buffers, a lock that is given back with a plain `sd` can reach memory before the stores that the lock guards. Then another thread takes the lock too soon.',
  ],
  action: 'run',
  registers: ['a0', 't2', 't4'],
  memory: true,
  threads: {start: [{regs: {a0: 5}}, {regs: {a0: 7}}], stores: 'wait'},
  fix: {
    goal: ['Both threads add their `a0` to the number `total` in memory while they hold the lock. But the lock is given back with a plain `sd` line, and an update can be lost.', {list: [
      'Thread A has 5 in `a0` here, and thread B has 7',
      'The memory at `total` should hold 12',
      'The page also tries another number at `total` in memory, and the threads in several orders, also with stores that reach memory early',
    ]}],
    program: asm`
.data
.balign 8
lock: .dword 0
total: .dword 0
.text
.globl _start
_start:
    la t0, lock
    li t1, 1
wait:
    amoswap.d.aq t2, t1, (t0)
    bne t2, x0, wait
    la t3, total
    ld t4, 0(t3)
    add t4, t4, a0
    sd t4, 0(t3)
    sd x0, 0(t0)  # free the lock
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 5}}, {regs: {a0: 7}}], stores: 'wait'},
    orders: [...sendEarly({index: 1, from: 9, to: 14}), ...sendEarly({thread: 1, index: 1, from: 9, to: 14})],
    needs: [{source: String.raw`\bamo\w+\.d\.aqrl\b|\bamo\w+\.d\.rl\b(?![\s\S]*^[ \t]*(?:s[bhwd]|(?:amo\w+|sc)\.[dw])[ \t])|\bfence\s+[a-z]*w[a-z]*,\s*[a-z]*w[a-z]*\b|\bfence[ \t]*$|\bfence\.tso\b`, text: 'Here the sum is right, but only because this page sends all waiting stores at any fence or atomic instruction. On a real processor the load and the store of `total` must stay before the free lock. An `amoswap.d.rl` line that frees the lock does that, or a fence with w, w before the store that frees the lock.'}],
    expect: {memory: {lock: [0], total: [12]}},
    again: [{name: 'numbers', set: {total: [50]}, expect: {memory: {lock: [0], total: [62]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'endless', text: 'A thread waits at the lock for ever. Does each thread still put 0 back in the lock after its store?'},
      {phase: 'memory', holds: {lock: [0], total: [7]}, text: 'One update was lost, so both threads were inside the lock at once. Does each thread still take the lock with its swap, and wait while it gets 1 back?'},
      {phase: 'memory', holds: {lock: [0], total: [5]}, text: 'One update was lost, so both threads were inside the lock at once. Does each thread still take the lock with its swap, and wait while it gets 1 back?'},
      {phase: 'memory', holds: {lock: [1]}, text: 'The lock still holds 1 at the end. Give it back with 0, not 1.'},
      {phase: 'memory', text: 'The numbers are not right. Each thread should add its `a0` to `total` while it holds the lock, and then give the lock back.'},
      {phase: 'again', text: 'The sum is right only when `total` starts at 0. Each thread should load `total` after it has the lock.'},
      {phase: 'turns', text: 'The sum is right in one order, but not in another. There the free lock reached memory before the store of `total` here, and the other thread came in too soon.',
        more: 'Give the lock back with an `amoswap.d.rl` line in place of the plain `sd` line, as in the chapter before.'},
      {phase: 'pass', source: String.raw`(?:^|\n)[ \t]*fence(?:[ \t]+[a-z]*w[a-z]*,[ \t]*[a-z]*w[a-z]*|\.tso)?[ \t]*\n[ \t]*s[bhwd][ \t]+(?:x0|zero),`, text: 'Both updates count. A fence before the plain `sd` keeps the order too, as the load of `total` comes before its store. An `amoswap.d.rl` does the same in one line.'},
    ],
    general: 'Give the lock back with an `amoswap.d.rl` line in place of the plain `sd` line. Its .rl sends the store of `total` to memory first.',
    solution: {change: [['    sd x0, 0(t0)  # free the lock\n', '    amoswap.d.rl x0, x0, (t0)\n']], why: 'The `amoswap.d.rl` sends the store of `total` to memory before the lock is free, so no thread loads an old total.'},
    pass: 'The release now keeps the store of `total` before the free lock, so `total` holds 12 in every order.',
  },
};
