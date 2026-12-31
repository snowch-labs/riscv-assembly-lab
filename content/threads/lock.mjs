// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'lock',
  title: 'A lock around several lines',
  objective: 'Take a lock with `amoswap.d.aq` before some lines, and give it back with `amoswap.d.rl` after them.',
  intro: [
    'A lock is a number in memory: 0 when it is free, and 1 when a thread has it. An `amoswap.d.aq` puts 1 there and gets back the number that was there, in one step.',
    'Here a thread takes the lock, adds 1 to `count` with three lines, and gives the lock back.',
  ],
  program: asm`
.data
.balign 8
lock: .dword 0
count: .dword 0
.text
.globl _start
_start:
    la t0, lock
    li t1, 1
wait:
    amoswap.d.aq t2, t1, (t0)
    bne t2, x0, wait
    la t3, count
    ld t4, 0(t3)
    addi t4, t4, 1
    sd t4, 0(t3)
    amoswap.d.rl x0, x0, (t0)
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't2', 't4'],
  memory: true,
  threads: {start: [{}, {}], turns: 'AAAAAABBB'},
  runTo: {label: 'Run until B tries the lock', done: 'Thread B has tried the lock'},
  question: {
    line: 11,
    text: 'Thread A has the lock, and it has loaded `count` from memory. Then thread B runs the `amoswap.d.aq` on line 11. What does thread B get in its `t2` register?',
    choices: [
      {value: 'A', label: '1', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Thread A had put 1 in `lock` here, so the swap of thread B got 1 back. Its `bne` sends thread B back to try again.'},
      {value: 'B', label: '0',
        mistake: 'A lock stops nothing, and both threads go in',
        head: 'You chose B, but thread B got 1 in its `t2` register.',
        text: 'Thread A had put 1 in `lock` here. A swap gets the number that is in memory, so thread B got 1 and must try again.'},
      {value: 'C', label: 'Nothing yet: the line waits until thread A gives the lock back',
        mistake: 'A swap waits until the lock is free',
        head: 'You chose C, but the line ran at once, and thread B got 1 in its `t2` register.',
        text: 'A swap never waits. It gets what is there, and the `bne` after it sends thread B round to try again.'},
    ],
    none: {head: 'Thread B got 1 in its `t2` register.', text: 'Thread A had put 1 in `lock` here, so the swap of thread B got 1 back. Its `bne` sends thread B back to try again.'},
  },
  run: 'Choose Run until B tries the lock. Thread A takes the lock and loads `count` from memory. Then thread B runs its first `amoswap.d.aq` line. Look at `t2` in the box of thread B.',
  follow: 'Step begins again here. Step thread A until it has the lock. Then choose Step B a few times, and watch `t2` of thread B. Then step thread A on, until it gives the lock back.',
  why: [
    'Thread A swapped first. It put 1 in `lock` and got 0 back, so the lock was free, and its `bne` let it go on.',
    'Thread B then put 1 in `lock` too, but got 1 back. So its `bne` went back to the label `wait` above, and B tried again.',
    'Only one thread at a time gets past the `bne` line. So the load, the add and the store of `count` stay together, and no update is lost.',
    'The last swap puts 0 back in `lock` here. After that, the next try of thread B gets 0, and B goes in.',
    'The .aq and .rl keep the loads and stores of `count` between the two swaps. The next chapter shows why a processor needs that.',
  ],
  tries: ['Put a # in front of the second `amoswap` line, the one with .rl. Choose Run. What happens to thread B? Choose Stop if it takes too long.'],
  takeaway: 'An `amoswap.d.aq` puts 1 in a lock and gets back 0 only when the lock was free. Lines after it then run in one thread at a time, until an `amoswap.d.rl` puts 0 back.',
  fix: {
    goal: ['Both threads add their `a0` to `total` while they hold the lock. But one line that belongs inside the lock stands before it, and an update can be lost.', {list: [
      'Thread A has 5 in `a0` here, and thread B has 7',
      'The memory at `total` should hold 12',
      'The page also tries another number at `total` in memory, and the threads in several orders',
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
    la t3, total
    ld t4, 0(t3)
    li t1, 1
wait:
    amoswap.d.aq t2, t1, (t0)
    bne t2, x0, wait
    add t4, t4, a0
    sd t4, 0(t3)
    amoswap.d.rl x0, x0, (t0)
${ENDING}`,
    memory: true,
    threads: {start: [{regs: {a0: 5}}, {regs: {a0: 7}}]},
    registers: ['a0', 't2', 't4'],
    expect: {memory: {total: [12]}},
    again: [{name: 'numbers', set: {total: [50]}, expect: {memory: {total: [62]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load, a store or a swap. Does `t0` still hold the address of the lock there? And does `t3` hold the address of `total` here?'},
      {phase: 'endless', text: 'A thread waits at the lock for ever. Does each thread take the lock once, wait only while its swap gets 1 back, and put 0 back after its store?'},
      {phase: 'memory', holds: {total: [7]}, source: String.raw`\bld\b[\s\S]*\bamoswap\.d\.aq\b`, text: 'One update was lost. Both threads loaded `total` before they took the lock. Which line reads `total` from memory, and where does it stand?',
        more: 'Move the `ld` line down, so that it stands after the `bne` that waits for the lock.'},
      {phase: 'memory', holds: {total: [5]}, source: String.raw`\bld\b[\s\S]*\bamoswap\.d\.aq\b`, text: 'One update was lost. Both threads loaded `total` before they took the lock. Move the `ld` line below the `bne` line.'},
      {phase: 'memory', holds: {total: [7]}, text: 'One update was lost, so both threads were inside the lock at once. Does the swap put 1 in the lock, and does the `bne` wait while it gets 1 back?'},
      {phase: 'memory', holds: {total: [5]}, text: 'One update was lost, so both threads were inside the lock at once. Does the swap put 1 in the lock, and does the `bne` wait while it gets 1 back?'},
      {phase: 'memory', text: 'The number at `total` is not 12. Inside the lock each thread should load `total` from memory, add its `a0` register and store the sum.'},
      {phase: 'again', text: 'The sum is right only when `total` starts at 0. Each thread should load `total` after it has the lock.'},
      {phase: 'turns', text: 'The sum is right in one order of turns, but not in another. Does every line that reads or writes `total` stand between the two swaps?'},
    ],
    general: 'The `ld` of `total` should stand inside the lock. Move it below the `bne` line that waits for the lock.',
    solution: {change: [['    ld t4, 0(t3)\n    li t1, 1\n', '    li t1, 1\n'], ['    bne t2, x0, wait\n', '    bne t2, x0, wait\n    ld t4, 0(t3)\n']], why: 'Now each thread loads `total` only while it holds the lock, so the other thread cannot store between the load and the store.'},
    pass: 'The load, the add and the store of `total` now all stand inside the lock, so `total` holds 12 in every order.',
  },
};
