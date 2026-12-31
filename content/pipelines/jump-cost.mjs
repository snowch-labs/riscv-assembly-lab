// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'jump-cost',
  title: 'A jump costs two cycles',
  objective: 'Count the cycles that a loop loses each time its branch jumps back.',
  intro: [
    'A branch is decided in execute. Until then the processor goes on fetching the next two instructions, as if the branch would not jump.',
    'When the branch does jump, those two instructions are thrown away. The model processor loses 2 cycles.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 4
    li t1, 0
loop:
    addi t1, t1, 2
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: true,
  registers: ['t0', 't1'],
  question: {
    line: 9,
    until: 'end',
    text: 'The loop runs 4 rounds. How many cycles are lost to the branch on line 9?',
    choices: [
      {value: 'A', label: 'None, because the program needs the jump',
        mistake: 'A jump that the program needs costs nothing',
        head: 'You chose A, but 6 cycles are lost.',
        text: 'The processor does not know that the branch will jump until execute. By then it has fetched two instructions too many.'},
      {value: 'B', label: '6 cycles', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The branch jumps back 3 times, and each jump throws away two instructions. In the last round it does not jump, and nothing is lost.'},
      {value: 'C', label: '8 cycles',
        mistake: 'The branch costs the same in every round, also the last',
        head: 'You chose C, but 6 cycles are lost.',
        text: 'In the last round the branch does not jump. The processor guessed that, and the instructions that it fetched are the right ones.'},
    ],
    none: {head: '6 cycles are lost.', text: 'The branch jumps back 3 times, and each jump throws away two instructions. In the last round it does not jump, and nothing is lost.'},
  },
  run: 'Choose Run. The grey rows in the grid are instructions that were fetched and thrown away.',
  why: [
    'After each jump back the grid shows two grey rows. They are the instructions after the loop, fetched while the branch was not yet decided.',
    'The branch jumps 3 times, and each jump costs 2 cycles. That is 6 cycles, and the 14 instructions take 24 cycles in all.',
    'In the last round the branch does not jump, and the next instructions are the right ones. A guess that is right costs nothing.',
  ],
  tries: ['Change the 4 on line 4 to 8. How many cycles are lost now? Decide first, then run the program.'],
  takeaway: 'On a processor that guesses that a branch does not jump, every branch or jump that does jump costs cycles. A loop pays that in every round but the last.',
  fix: {
    goal: ['This loop adds `t2` to `t1` 8 times, once in each round. Its branch jumps back 7 times, and on the model processor the loop loses 14 cycles.', {list: [
      'The register `t1` should still end with 8 times `t2`',
      'The loop should lose at most 6 cycles',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t2, 5
    li t0, 8
    li t1, 0
loop:
    add t1, t1, t2
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t1: 40, model: {lost: {atMost: 6}}},
    again: [{name: 'number', register: 't2', from: 5, to: 3, expect: {t1: 24}}],
    hints: [
      {phase: 'registers', regs: {t1: 20}, text: 'The loop runs 4 rounds now, but each round adds `t2` only once. Each round has to add it twice.'},
      {phase: 'registers', regs: {t1: 80}, text: 'Each round adds `t2` twice now, but the loop still runs 8 rounds. How many rounds are needed when each round adds twice?'},
      {phase: 'registers', text: 'The register `t1` should end with 8 times what `t2` holds. How many rounds does the loop make, and how often does each round add?'},
      {phase: 'again', text: 'The sum is right when `t2` holds 5 only. The page put 3 there, and your program did not follow. Let the loop add `t2` itself.'},
      {phase: 'model', text: 'Each jump back loses 2 cycles. How many rounds does the loop need when each round adds `t2` twice?'},
    ],
    general: 'Each jump back loses 2 cycles. With two additions in each round the loop needs only 4 rounds, and its branch jumps back 3 times.',
    solution: {change: [['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n', '    add t1, t1, t2\n    add t1, t1, t2\n']],
      why: 'Four rounds with two additions each add `t2` eight times, and the branch jumps back only 3 times.'},
    pass: 'The loop now loses 6 cycles and not 14 on the model processor. The page also put another number in `t2` and the sum followed.',
  },
};
