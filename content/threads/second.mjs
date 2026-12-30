// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'give-back',
  title: 'Give the lock back',
  objective: 'Find why one thread waits for ever, and give the lock back after the lines that it guards.',
  intro: [
    'A thread that holds a lock must give it back when it is done. Until then, every other thread that wants the lock waits at its `bne` line.',
  ],
  action: 'run',
  registers: ['a0', 't2', 't4'],
  memory: true,
  threads: {start: [{regs: {a0: 20}}, {regs: {a0: 15}}]},
  fix: {
    goal: ['Two threads pay money into one account. Each takes the lock, adds its `a0` to `money` and should then give the lock back. But one thread waits for ever.', {list: [
      'Thread A pays 20, and thread B pays 15',
      'The memory at `money` should hold 135, and `lock` should hold 0 again at the end',
      'The page also tries another number at `money` in memory, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
lock: .dword 0
money: .dword 100
.text
.globl _start
_start:
    la t0, lock
    li t1, 1
wait:
    amoswap.d.aq t2, t1, (t0)
    bne t2, x0, wait
    la t3, money
    ld t4, 0(t3)
    add t4, t4, a0
    sd t4, 0(t3)
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 20}}, {regs: {a0: 15}}]},
    expect: {memory: {lock: [0], money: [135]}},
    again: [{name: 'numbers', set: {money: [0]}, expect: {memory: {lock: [0], money: [35]}}}],
    hints: [
      {phase: 'endless', source: String.raw`\bamoswap\.d\.rl\s+x0,\s*t1\b`, text: 'A thread still waits for ever. The `amoswap.d.rl` line puts the 1 from `t1` in the lock. It should put 0 there.'},
      {phase: 'crash', text: 'A thread broke off at a load, a store or a swap. Does `t0` still hold the address of the lock there? And does `t3` hold the address of `money` here?'},
      {phase: 'endless', source: String.raw`^(?![\s\S]*\bamoswap\.d\.rl\b)`, text: 'Thread A took the lock and ended, but it never gave the lock back. So thread B waits at its `bne` for ever.',
        more: 'Below the store of `money` here, put 0 back in the lock with an `amoswap.d.rl` line.'},
      {phase: 'endless', text: 'A thread waits at the lock for ever. Does each thread take the lock once, wait only while its swap gets 1 back, and put 0 back after its store?'},
      {phase: 'memory', holds: {lock: [0], money: [115]}, text: 'One payment was lost, so both threads were inside the lock at once. Does the swap put 1 in the lock, and does the `bne` wait while it gets 1 back?'},
      {phase: 'memory', holds: {lock: [0], money: [120]}, text: 'One payment was lost, so both threads were inside the lock at once. Does the swap put 1 in the lock, and does the `bne` wait while it gets 1 back?'},
      {phase: 'memory', holds: {lock: [1]}, text: 'The money is right, but `lock` still holds 1 at the end. Give the lock back with 0, not 1.'},
      {phase: 'memory', text: 'The numbers are not right. Each thread should add its `a0` to `money` while it holds the lock, and give the lock back after the store.'},
      {phase: 'again', text: 'The money is right only when `money` starts at 100. Each thread should load the number that is in memory and add its `a0` register.'},
      {phase: 'turns', source: String.raw`\bamoswap\.d\.rl\b[^\n]*\n(?:[^\n]*\n)*?\s*sd\s+t4\b`, text: 'The money is right in one order of turns, but not in another. The lock is given back before the store of `money` here, so the other thread can come in too early.'},
      {phase: 'turns', text: 'The money is right in one order of turns, but not in another. Is the lock given back only after the store of `money`?'},
      {phase: 'pass', source: String.raw`(?:^|\n)\s*s[bhwd]\s+(?:x0|zero),\s*0?\(t0\)`, text: 'Both payments arrived, and the lock is free at the end. The plain store works on this page, but use `amoswap.d.rl` on a real processor. Its .rl keeps the store of `money` before it, as the next chapter shows.'},
    ],
    general: 'Thread A never gives the lock back. Below the store of `money` here, put 0 back in the lock with an `amoswap.d.rl` line.',
    solution: {change: [['    sd t4, 0(t3)\n', '    sd t4, 0(t3)\n    amoswap.d.rl x0, x0, (t0)\n']], why: 'The `amoswap.d.rl` puts 0 back in `lock` after the store, so the other thread can take the lock and pay too.'},
    pass: 'Both payments arrived, and the lock is free again at the end. The page also tried another start and other orders.',
  },
};
