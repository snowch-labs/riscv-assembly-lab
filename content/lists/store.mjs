// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (name, value, lines) => asm`
.data
${name}:
    .dword ${value}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'store',
  title: 'Store a number in memory',
  objective: 'Change a number that is in memory.',
  intro: [
    'An `ld` copies a number from memory to a register. For the way back there is `sd` and it copies a number from a register to memory. The name `sd` is short for store doubleword.',
    'This program counts visitors. The number of visitors so far is in memory, and one more visitor comes in. Line 9 loads the number, line 10 adds 1, and line 11 stores the sum.',
  ],
  program: program('visitors', 99, `    la t0, visitors
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)`),
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 10},
  registers: ['t0', 't1'],
  memory: true,
  whole: true,
  question: {
    line: 10,
    text: 'Line 10 has run, and line 11 has not run yet. What does memory hold at `visitors` then?',
    choices: [
      {value: 'A', label: 'The number 99', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Line 9 made a copy in `t1` and line 10 added 1 to that copy. Memory changes only when line 11 stores the 100.'},
      {value: 'B', label: 'The number 100',
        mistake: 'The register and the place in memory stay linked after the load',
        head: 'You chose B, but memory still holds 99.',
        text: 'Line 9 made a copy in `t1` and line 10 added 1 to that copy. Memory changes only when line 11 stores the 100.'},
      {value: 'C', label: 'Nothing, because line 9 took the number out',
        mistake: 'A load takes the number away from memory',
        head: 'You chose C, but memory still holds 99.',
        text: 'A load only makes a copy, so the 99 stays in its place. Line 11 puts the 100 there later, and then the 99 is gone.'},
    ],
    none: {head: 'Memory still holds 99, as in A.', text: 'Line 9 made a copy in `t1` and line 10 added 1 to that copy. Memory changes only when line 11 stores the 100.'},
  },
  run: 'Choose Run to line 10. The page stops the program before line 11. Look at `t1` and the number in the Memory table.',
  follow: 'Choose Step four times. Which line changes the register, and which line changes the Memory table?',
  why: [
    'After line 10 the register held 100 and memory held 99. A register and a place in memory are never linked. Each `ld` and each `sd` makes one copy.',
    'Look at the order in line 11. An `add` names first the register that changes. In an `sd` no register changes. The register `t1` stands first and holds the number to store. The brackets hold the address where the number goes.',
    'The old number is gone after an `sd` has run. So a program that still needs the old number has to load it first.',
  ],
  tries: ['Take line 11 out of the program and run what is left. What do `t1` and memory hold at the end? Decide first.'],
  takeaway: 'An `ld` copies from memory to a register, and an `sd` copies from a register to memory. Until the `sd` runs, memory keeps the old number.',
  fix: {
    goal: ['A game keeps the best score in memory, and the name `best` marks its place. Now a player has 45 points, so the 45 in `t2` should take the place of the 30. But the program breaks off.'],
    program: program('best', 30, `    la t1, best
    li t2, 45
    sd t1, 0(t2)`),
    registers: ['t1', 't2'],
    expect: {memory: {best: [45]}},
    again: [
      {name: 'score', register: 't2', from: 45, to: 72, expect: {memory: {best: [72]}}},
      {name: 'old', set: {best: [12]}, expect: {memory: {best: [45]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {best: [45]}}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\bsd\s+t1\s*,\s*-?\w*\(t2\)`, text: 'The store used the 45 as an address, and the program has no memory there. In an `sd` the brackets hold the address. Which register holds the address of the 30?'},
      {phase: 'crash', source: String.raw`\bld\b.*\(t2\)`, text: 'The program used the 45 as an address, and the program has no memory there. Which register holds the address of the 30?'},
      {phase: 'crash', text: 'An instruction used a number as an address, and the program has no memory there. Look at the register in brackets. What does that register hold when the line runs?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bbest\s*:)`, text: 'The name `best` is gone, so the page cannot find the score. Put the name back in front of the number.'},
      {phase: 'memory', source: String.raw`\bsd\s+t1\s*,\s*0?\(t1\)`, text: 'Now memory holds the address and not the score. The register before the comma holds the number to store. Which register holds the 45?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsd\b)[^]*\bld\b`, holds: {best: [30]}, text: 'The program does not break off now, but memory still holds 30. An `ld` copies from memory to a register. Which instruction copies the other way?'},
      {phase: 'memory', source: String.raw`\bsd\b.*,\s*-?[1-9]\w*\(`, text: 'The 45 went to another place, because the number before the brackets is a distance. How far is it from the address in `t1` to the place `best` itself?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsd\b)`, holds: {best: [30]}, text: 'The program does not break off now, but memory still holds 30. Something has to store the 45 there.'},
      {phase: 'memory', holds: {best: [30]}, text: 'Memory still holds 30 when the program ends. Step through the program and watch the Memory table. Does any line change the number there?'},
      {phase: 'again', source: String.raw`\bla\s+t2\b`, fails: ['score'], text: 'Memory holds 45 now. But the goal says that the score is in `t2` and your program puts an address there. Leave the lines above the store as they were, and change the store.'},
      {phase: 'again', source: String.raw`\bsd\b`, fails: ['score'], text: 'The page put another score in `t2` and memory did not follow. Store the number that `t2` holds.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 45 is in memory from the start now, so the program does not store a score. Put the 30 back at `best` first, and let the program store the number from `t2` there.'},
    ],
    general: 'An `sd` names two registers. The first holds the number to store, and the one in brackets holds the address. Which register holds which of the two here?',
    solution: {change: [['sd t1, 0(t2)', 'sd t2, 0(t1)']],
      why: 'The register with the number to store stands first, and the register with the address stands in the brackets.'},
    pass: 'The new score is in memory. The page also stored another score, and the right number was at `best` again.',
  },
};
