// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'The average of a list',
  objective: 'Write a function that calls another function.',
  intro: ['The function `total` is ready. It adds up a list. You write the function `average` that calls `total` and divides the sum by how many numbers there are.', 'By agreement a function may change all the a registers and t registers. So `total` may change them too.'],
  action: 'run',
  registers: ['s1', 's2'],
  whole: true,
  fix: {
    goal: ['Write the function `average` here:', {list: [
      'It gets the address of a list in `a0`',
      'It gets how many numbers the list has in `a1`',
      'It leaves the average in `a0`',
      'For a list with no numbers, the average is 0',
    ]}, 'The program calls it for two lists. At the end `s1` should hold 6 and `s2` should hold -2.'],
    program: asm`
.data
first:
    .dword 4, 9, 2, 9
second:
    .dword -3, 7, -10, 1, -5

.text
.globl _start
_start:
    la a0, first
    li a1, 4
    call average
    mv s1, a0
    la a0, second
    li a1, 5
    call average
    mv s2, a0

${ENDING}
average:
    # Your code here

    ret

# Gets a list as average does.
# Leaves the sum in a0.
total:
    li t0, 0
more:
    beq a1, x0, added
    ld t1, 0(a0)
    add t0, t0, t1
    addi a0, a0, 8
    addi a1, a1, -1
    j more
added:
    mv a0, t0
    ret
`,
    expect: {s1: 6, s2: -2},
    again: [
      {name: 'lists', set: {first: [10, 20, 30, 40], second: [-8, -9, -10, -11, -12]}, expect: {s1: 25, s2: -10}},
      {name: 'empty', register: 'a1', from: 5, to: 0, expect: {s1: 6, s2: 0}},
      {name: 'one', register: 'a1', from: 5, to: 1, expect: {s1: 6, s2: -3}},
    ],
    hints: [
      {phase: 'build', source: String.raw`\bcall\s+(?!average\b|total\b)\w+`, text: 'The function that adds up a list has the name `total` here.'},
      {phase: 'endless', source: String.raw`^(?![^]*\bsd\s+ra\b)[^]*\baverage:[^]*\bcall\s+total\b`, text: 'The function `average` never gets back to the main program. The call to `total` put another way back in `ra` and the first one is lost.'},
      {phase: 'endless', text: 'The program goes round and round. Look at `ra` when `average` begins and when it ends. The two addresses have to be the same.'},
      {phase: 'crash', source: String.raw`\bsd\s+ra\b(?![^]*\bld\s+ra\b)`, text: 'The program broke off. What `average` stores on the stack, it has to load again before its `ret` line.'},
      {phase: 'crash', text: 'The program broke off. Does each load in `average` read the place that its store wrote to? And is `sp` the same at the end as at the start?'},
      {phase: 'registers', source: String.raw`\baverage:\s*ret\b`, text: 'The function `average` is still empty, so `a0` still holds the address of the list. A good start is to call `total` and look at what comes back.'},
      {phase: 'registers', regs: {s1: 24, s2: -10}, text: 'These are the two sums, so the call works. Now divide the sum by how many numbers the list has.'},
      {phase: 'registers', regs: {s1: -1, s2: -1}, text: 'A division by 0 gives -1. The function `total` counted `a1` down to 0. Where can `average` keep how many numbers there are during the call?'},
      {phase: 'registers', regs: {s1: 0, s2: 0}, text: 'Both answers are 0. Is the number that you divide by still in `a1` after the call? And is the sum the first number of the division?'},
      {phase: 'registers', source: String.raw`\baverage:[^]*\bs1\b[^]*\btotal:`, regs: {s2: -2}, text: 'The second answer is right, but the first one is lost. The main program keeps it in `s1` and `average` uses the same register without putting the old number back.'},
      {phase: 'start', text: 'Nearly. Your function works only if some register holds 0 at the start. Which register does it read before it puts a number there?'},
      {phase: 'again', fails: ['empty'], text: 'Nearly. The page also tried a list with no numbers. A division by 0 gives -1, and the average should be 0 then.'},
      {phase: 'again', text: 'The answers are right for these two lists only. The page tried other lists and the answers did not follow. Let the function work with the sum and with `a1` each time.'},
      {phase: 'pass', source: String.raw`\baddi\s+sp\s*,\s*sp\s*,\s*-(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*\d)`, text: 'The answer is right. But `average` takes 16 bytes of the stack and does not give them back. After many calls the stack would be full. Add 16 to `sp` again before the last `ret` of the function.'},
      {phase: 'pass', source: String.raw`^(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*-)[^]*\bs[dw]\s+\w+\s*,\s*-?\d*\(sp\)`, text: 'The answer is right. But `average` stores numbers on the stack without taking room there first. Another function may write over that place. Take 16 bytes from `sp` before the first store.'},
      {phase: 'pass', source: String.raw`\bmv\s+([at]\d)\s*,\s*(?:ra|a1)\b(?![^]*\bsd\s+\1\b)[^]*\bcall\s+total\b`, text: 'Both averages are right. But a number that you need after the call waits in an a register or a t register, and `total` may change all of those. It only happens to leave this one alone. The stack is a safe place.'},
      {phase: 'pass', source: String.raw`\baverage:(?![^]*\bsd\s+s[^]*\btotal:)[^]*\bs(?:\d|1[01])\b[^]*\btotal:`, text: 'Both averages are right. But `average` uses an s register and does not put the old number back. Another program may keep a number of its own there.'},
    ],
    general: 'The function needs two things again after `total` has run: its own way back, and how many numbers there are. Both can wait on the stack.',
    solution: {change: [['    # Your code here\n\n', `    addi sp, sp, -16
    sd ra, 8(sp)
    sd a1, 0(sp)
    call total
    ld a1, 0(sp)
    ld ra, 8(sp)
    addi sp, sp, 16
    beq a1, x0, empty
    div a0, a0, a1
empty:
`]],
      why: 'The stack keeps `ra` and the count while `total` runs, and the branch goes past the division when the list has no numbers.'},
    pass: 'You wrote a function that calls another one and finds its way back. The page also tried other lists, one of them with no numbers.',
  },
};
