// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'pass-on',
  title: 'A result passed on',
  objective: 'See that an instruction can use the result of the one just before it without waiting.',
  intro: [
    'Here the second instruction needs the number that the first one has just made. That number is ready at the end of execute, two cycles before it is written back.',
    'The model processor passes such a result straight on to the next instruction.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 7
    add t1, t0, t0
    add t2, t1, t0

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: true,
  registers: ['t0', 't1', 't2'],
  question: {
    line: 5,
    until: 'end',
    text: 'Line 5 needs the 7 that line 4 has just made. How many cycles does line 5 wait?',
    choices: [
      {value: 'A', label: 'Three cycles, until line 4 has written its result back',
        mistake: 'A result can only be read after write back',
        head: 'You chose A, but line 5 does not wait.',
        text: 'The 7 is ready at the end of execute. The model processor passes it on from there, without waiting for write back.'},
      {value: 'B', label: 'One cycle, to be safe',
        mistake: 'Every instruction that uses a result waits a little',
        head: 'You chose B, but line 5 does not wait.',
        text: 'Line 5 is in execute one cycle after line 4, and the 7 is ready just then. So there is nothing to wait for.'},
      {value: 'C', label: 'It does not wait', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The 7 is ready at the end of execute, and it goes straight on to the next instruction.'},
    ],
    none: {head: 'Line 5 does not wait.', text: 'The 7 is ready at the end of execute, and it goes straight on to the next instruction.'},
  },
  run: 'Choose Run. Look at cycles 3 and 4 in the grid.',
  why: [
    'In cycle 3 the `li` is in execute and makes the 7. In cycle 4 the `add` is in execute and uses it. Nothing waits in between.',
    'So the grid has no dashed box. Three instructions take 7 cycles, as in lesson {five-stages}.',
    'Passing a result on in this way is called forwarding. The processor does it by itself, and the program needs nothing for it.',
  ],
  tries: ['Put a third `add` after line 6 that adds `t2` to itself. Will it wait? Decide first, then run the program.'],
  takeaway: 'On the model processor a result of an `add` or an `addi` goes straight on to the next instruction. Nothing waits for it.',
  fix: {
    goal: ['Somebody thought that each `add` had to wait for the result before it, and put `nop` lines in. A `nop` does nothing, but it still takes a cycle.', {list: [
      'Make the program take at most 7 cycles on the model processor',
      'Keep the same numbers in `t1` and `t2`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 5
    nop
    nop
    add t1, t0, t0
    nop
    nop
    add t2, t1, t0

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t1: 10, t2: 15, model: {cycles: {atMost: 7}}},
    again: [{name: 'start', register: 't0', from: 5, to: 6, expect: {t1: 12, t2: 18}}],
    hints: [
      {phase: 'registers', text: 'The sums have changed. Take out only the `nop` lines, and leave the other lines as they are.'},
      {phase: 'again', text: 'The sums are right when `t0` holds 5 only. The page put 6 there, and your program did not follow. Let each `add` read its registers as before.'},
      {phase: 'model', model: {cycles: 8}, text: 'One `nop` is still there, and it still takes a cycle.'},
      {phase: 'model', text: 'Each `nop` takes a cycle. Does an `add` need to wait, when a result is passed straight on?'},
    ],
    general: 'A result is passed straight on to the next instruction, so no `add` needs a `nop` before it. Take out every `nop` line.',
    solution: {change: [['    nop\n    nop\n    add t1', '    add t1'], ['    nop\n    nop\n    add t2', '    add t2']],
      why: 'Each result is passed straight on, so the three instructions need no time in between.'},
    pass: 'The program takes 7 cycles on the model processor now, and each `add` gets its number in time. The page also tried another number in `t0` and the sums followed.',
  },
};
