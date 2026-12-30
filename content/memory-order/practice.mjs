// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {sendEarly} from '../../src/threads.mjs';

export default {
  id: 'release-flag',
  title: 'Set the flag with a release',
  objective: 'Keep the order of a message and its flag with one `amoswap.d.rl` line, and no fence.',
  intro: [
    'An `amoswap.d.rl` sends every older store of its thread to memory before its own store. So it can set a flag after a message, with no fence.',
  ],
  action: 'run',
  registers: ['t1', 't3', 't4'],
  memory: true,
  threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
  fix: {
    goal: ['Thread A copies a score to `score` here, and then sets `done` to 1. Thread B waits for that 1, and then copies the score to `seen` in memory. But the store to `done` can reach memory first.', {list: [
      'Set the flag `done` with an `amoswap.d.rl` line, and use no fence in thread A',
      'The memory at `seen` should hold 90',
      'The page also tries another score, and the threads in several orders',
    ]}],
    program: asm`
.data
.balign 8
new: .dword 90
score: .dword 0
done: .dword 0
seen: .dword 0
.text
.globl _start
_start:
    la t2, new
    ld t1, 0(t2)
    la t0, score
    sd t1, 0(t0)
    li t1, 1
    sd t1, 8(t0)  # done
    j end
reader:
    la t0, score
wait:
    ld t3, 8(t0)  # done
    beq t3, x0, wait
    fence r, r
    ld t4, 0(t0)
    sd t4, 16(t0)  # seen
end:
${ENDING}`,
    memory: true,
    threads: {start: [{}, {entry: 'reader'}], stores: 'wait'},
    orders: [...sendEarly({index: 0, from: 4, to: 10}), ...sendEarly({index: 1, from: 4, to: 10})],
    without: {source: String.raw`_start:(?:(?!reader:)[\s\S])*?\bfence\b`, text: 'Here thread A keeps the order with the `.rl` of one `amoswap.d.rl` line, and with no fence. Take the fence out of thread A.'},
    needs: [
      {source: String.raw`_start:(?:(?!reader:)[\s\S])*?(?:\bamo\w+\.d\.aqrl\b|\bamo\w+\.d\.rl\b[^\n]*\n(?:(?![ \t]*(?:s[bhwd]|(?:amo\w+|sc)\.[dw])[ \t])(?![ \t]*(?:reader|done|end):)[^\n]*\n)*[ \t]*(?:reader|done|end):)`, text: 'Here the order is right, but only because this page sends all waiting stores at any atomic instruction. A real processor keeps the order only when the flag itself is stored by the `amoswap.d.rl` line, with no plain store after it.'},
      {source: String.raw`\bb(?:eq|ne|lt|ge|ltu|geu)z?\b[^\n]*\n(?:(?![ \t]*ld\b)[^\n]*\n)*?[ \t]*fence(?:[ \t]+[a-z]*r[a-z]*,[ \t]*[a-z]*r[a-z]*)?[ \t]*$`, text: 'Thread B should keep its fence with r, r right after its wait, before it loads anything more. A real processor may load in another order without it.'},
    ],
    expect: {memory: {seen: [90]}},
    again: [{name: 'numbers', set: {new: [75]}, expect: {memory: {seen: [75]}}}],
    hints: [
      {phase: 'crash', text: 'A thread broke off at a load or a store. Does each register in brackets hold an address that a `la` line put there?'},
      {phase: 'build', message: 'illegal operands `amoswap\\.d\\.rl', text: 'An `amoswap.d.rl` takes three registers: one for the old number, one with the number to store, and one with the address, in brackets.'},
      {phase: 'endless', text: 'Thread B waits for ever. Does thread A still put 1 at `done` here, after the score?'},
      {phase: 'memory', holds: {seen: [0]}, text: 'Thread B copied 0 before thread A had set `done` here. Does thread B still wait in its loop until it loads 1 from `done`?'},
      {phase: 'memory', text: 'The number at `seen` is not 90. Thread A should store the score, and then put 1 at `done` with one `amoswap.d.rl` line.'},
      {phase: 'again', text: 'The copy is right for this score only. Thread B should copy the number that it loaded from `score` here.'},
      {phase: 'turns', source: String.raw`\bamoswap\.d\.rl\b`, text: 'The copy is right in one order, but not in another. Is the 1 at `done` stored by the `amoswap.d.rl` line, after the score?'},
      {phase: 'turns', text: 'The copy is right in one order, but not in another. There the store to `done` reached memory before the score. Set the flag with an `amoswap.d.rl` line in place of its `sd` line.',
        more: 'The `amoswap.d.rl` needs the address of `done` in a register. An addi of 8 to t0 gives it, and its old number can go to x0.'},
    ],
    general: 'Put the address of `done` in a register here. Then set the flag with an `amoswap.d.rl` line in place of its `sd` line.',
    solution: {change: [['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d.rl x0, t1, (t2)\n']], why: 'The `amoswap.d.rl` sends the score to memory before it stores the 1 at `done` here, so thread B never sees the flag first.'},
    pass: 'The release kept the score before the flag, so thread B always copies the score. The page tried several orders.',
  },
};
