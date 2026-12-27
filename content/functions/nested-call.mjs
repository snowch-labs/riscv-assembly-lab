// SPDX-License-Identifier: MIT
import {CALLS} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'nested-call',
  title: 'A function that calls another one',
  objective: 'Let each function find its own way back.',
  intro: [
    'A function can call other functions. The function `fourfold` below calls `double` two times.',
    CALLS,
    'Each `call` puts a way back in the register `ra` and the next return uses it. But there is only one register `ra` for all functions. So `fourfold` stores its own way back on the stack first. The stack is a piece of memory for this, and the register `sp` holds the address where its used part begins.',
  ],
  program: asm`
.text
.globl _start
_start:
    li a0, 5
    call fourfold
    mv t1, a0

${ENDING}
fourfold:
    addi sp, sp, -16
    sd ra, 8(sp)
    call double
    call double
    ld ra, 8(sp)
    addi sp, sp, 16
    ret

double:
    add a0, a0, a0
    ret
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 24},
  whole: true,
  hex: true,
  registers: ['a0', 'ra', 't1'],
  question: {
    line: 24,
    text: 'Line 24 is the return of `double` and it goes to the address that `ra` holds. Which line runs after line 24 runs for the first time?',
    choices: [
      {value: 'A', label: 'Line 6, the way back to the main program',
        mistake: 'The register ra keeps the first way back until the program is back there',
        head: 'You chose A, but line 17 runs.',
        text: 'Every `call` writes to `ra` and what was there is gone. The call on line 16 put the address of line 17 there. The way back to line 6 is safe on the stack.'},
      {value: 'B', label: 'Line 17, after the call on line 16', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Every `call` puts the address of its next line in `ra` also inside a function.'},
      {value: 'C', label: 'None, because the main program lost its way back',
        mistake: 'A call inside a function breaks the way back',
        head: 'You chose C, but line 17 runs.',
        text: 'The call on line 16 put a new way back in `ra` and the `ret` uses it. Line 15 stored the old way back on the stack first, so it is not lost.'},
    ],
    none: {head: 'Line 17 runs, as in B.', text: 'Every `call` puts the address of its next line in `ra` also inside a function.'},
  },
  run: 'Choose Run to line 24. The page stops the program after the first `ret` of `double` and says which line is next.',
  follow: 'Choose Step until the program ends. Watch `ra` at every `call` line and at line 18.',
  why: [
    'Line 18 loaded the first way back from the stack. So the `ret` on line 20 went to line 6.',
    'The function `double` calls nothing. No line in it changes `ra` so it needs no room on the stack.',
    {head: 'The shape of a function that calls'},
    {code: 'name:\n    addi sp, sp, -16\n    sd ra, 8(sp)\n    # The work, with its calls\n    ld ra, 8(sp)\n    addi sp, sp, 16\n    ret'},
    'The first lines and the last lines belong together. What the first lines store, the last lines load again.',
  ],
  tries: ['Add a third line that calls `double` after line 17. Which address does `ra` hold when the function ends, and what is in `t1` then? Decide first, then run the program.'],
  takeaway: 'A function that calls another one stores `ra` first and loads it again before its own `ret` line.',
  fix: {
    goal: ['This program should call `next_even` with 6. That function calls `double` and then adds 2, so `t1` should hold 14 at the end. Instead the program breaks off.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 6
    call next_even
    mv t1, a0

${ENDING}
next_even:
    addi sp, sp, -16
    call double
    sd ra, 0(sp)
    addi a0, a0, 2
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

double:
    add a0, a0, a0
    ret
`,
    registers: ['a0', 'ra', 't1'],
    expect: {t1: 14},
    again: [
      {name: 'other', register: 'a0', from: 6, to: 50, expect: {t1: 102}},
      {name: 'negative', register: 'a0', from: 6, to: -9, expect: {t1: -16}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\bcall\s+double\b[^]*\bsd\s+ra\b`, text: 'The function went back to the wrong place again and again. Which way back is in `ra` at the moment when the `sd` stores it? A `call` has already run then.'},
      {phase: 'endless', source: String.raw`\bcall\s+double\b[^]*\bsd\s+ra\b`, text: 'The function stores `ra` and loads it again. But which way back is in `ra` at the moment when the `sd` stores it? A `call` has already run then.'},
      {phase: 'endless', source: String.raw`^(?![^]*\bld\s+ra\b)`, text: 'The way back has to come from the stack to `ra` again before the last `ret` of the function.'},
      {phase: 'endless', source: String.raw`\bld\s+ra\b[^]*\bcall\s+double\b`, text: 'The way back is loaded too early. The `call` after it changes `ra` once more.'},
      {phase: 'endless', text: 'The `ret` of `next_even` goes to the wrong place again and again. Step through the program and look at `ra` when the function begins and when it ends.'},
      {phase: 'crash', text: 'The program jumped to an address where it has no instructions, or used a wrong address in memory. Does the `ld` read the same place that the `sd` wrote to?'},
      {phase: 'registers', regs: {t1: 12}, text: 'The program ends now, and `double` works. But the function should also add 2.'},
      {phase: 'registers', regs: {t1: 8}, text: 'The program ends now, but the number is not doubled. The function should still call `double` before it adds 2.'},
      {phase: 'registers', regs: {t1: 16}, text: 'The 2 was added before the number was doubled. First comes the call, and then the 2.'},
      {phase: 'again', text: 'The answer is right for 6 only. The page put other numbers in `a0` and the answer did not follow.'},
      {phase: 'pass', source: String.raw`\baddi\s+sp\s*,\s*sp\s*,\s*-(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*\d)`, text: 'The answer is right. But `next_even` takes 16 bytes of the stack and does not give them back. After many calls the stack would be full. Add 16 to `sp` again before the last `ret` of the function.'},
      {phase: 'pass', source: String.raw`^(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*-)[^]*\bs[dw]\s+\w+\s*,\s*-?\d*\(sp\)`, text: 'The answer is right. But `next_even` stores numbers on the stack without taking room there first. Another function may write over that place. Take 16 bytes from `sp` before the first store.'},
      {phase: 'pass', source: String.raw`\bmv\s+([at]\d)\s*,\s*ra\b(?![^]*\bsd\s+\1\b)`, text: 'The answer is right. But the way back waits in an a register or a t register, and `double` may change all of those. It only happens to leave this one alone. The stack is a safe place.'},
      {phase: 'pass', source: String.raw`^(?![^]*\bsd\s+s\d)[^]*\bmv\s+s\d+\s*,\s*ra\b`, text: 'The answer is right, and the way back is safe during the call. But `next_even` uses an s register and does not put the old number back. The program that called it may keep a number of its own there.'},
    ],
    general: 'The function should double the number, add 2 and go back to the main program. Its own way back is in `ra` only until the first `call` runs.',
    solution: {change: [['    call double\n    sd ra, 0(sp)\n', '    sd ra, 0(sp)\n    call double\n']],
      why: 'The `sd` has to store `ra` before another way back goes there.'},
    pass: 'Each function finds its own way back. The page also tried 50 and a number below 0.',
  },
};
