// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'does-not-jump',
  title: 'A guess, and what it costs',
  objective: 'Count how often the guess "does not jump" is wrong in a loop, and what that costs.',
  intro: [
    'A branch is decided in execute, two stages after fetch. The processor does not wait for it: it fetches the next instruction at once, so it has to guess which one comes next.',
    'The model processor of Chapter 11 always guesses that a branch does not jump. A wrong guess costs 2 cycles, and a right one costs nothing. Real processors guess more cleverly.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t2, 10
    li t1, 0
loop:
    addi t1, t1, 3
    addi t2, t2, -1
    bne t2, x0, loop

${ENDING}`,
  action: 'run',
  model: {guess: 'not'},
  registers: ['t1', 't2'],
  question: {
    line: 9,
    until: 'end',
    text: 'The loop runs 10 rounds. How many times is the guess for the branch on line 9 wrong?',
    choices: [
      {value: 'A', label: 'Once, when the loop ends',
        mistake: 'The processor learns that the loop jumps back',
        head: 'You chose A, but the guess is wrong 9 times.',
        text: 'This processor does not learn. It guesses "does not jump" every time, and the branch jumps back in 9 of the 10 rounds.'},
      {value: 'B', label: '9 times', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The branch jumps back in 9 rounds, and each time the guess "does not jump" is wrong. In the last round it does not jump, and the guess is right.'},
      {value: 'C', label: '10 times',
        mistake: 'The guess is wrong in every round, the last one too',
        head: 'You chose C, but the guess is wrong 9 times.',
        text: 'In the last round the branch does not jump. That is just what the processor guessed, so that guess is right.'},
    ],
    none: {head: 'The guess is wrong 9 times.', text: 'The branch jumps back in 9 of the 10 rounds, and each time the guess "does not jump" is wrong.'},
  },
  run: 'Choose Run. The table under the registers shows what the branch did each time, and where the guess was wrong.',
  why: [
    'The row of the branch has 10 letters, one for each time it ran. J means that it jumped, and N that it did not.',
    'The first 9 are J, each in a dashed box: the processor guessed "does not jump", and was wrong. Each wrong guess cost 2 cycles, 18 in all.',
    'The last one is N. The loop ended, as the processor guessed.',
  ],
  tries: ['Change the 10 on line 4 to 3. How many wrong guesses are there now? Decide first, then run the program.'],
  takeaway: 'A processor guesses where a branch goes, because it decides the branch two stages too late. Guessing "does not jump" is wrong in every round of a loop but the last.',
  fix: {
    goal: ['This loop adds 6, 5, 4, 3, 2 and 1. It tests `t0` at the top, and a `j` at the bottom jumps back. A `j` is decided in execute too, so the processor guesses that it does not jump, and is wrong in every round.', {list: [
      'The register `t1` should still end with the sum 21',
      'The processor should guess wrong at most 5 times',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 6
    li t1, 0
loop:
    beq t0, x0, done
    add t1, t1, t0
    addi t0, t0, -1
    j loop
done:

${ENDING}`,
    registers: ['t0', 't1'],
    expect: {t1: 21, model: {wrong: {atMost: 5}}},
    again: [{name: 'count', register: 't0', from: 6, to: 3, expect: {t1: 6}}],
    hints: [
      {phase: 'endless', text: 'The loop never ends. Does `t0` still go down by 1 in each round, and does a branch at the end test it?'},
      {phase: 'registers', regs: {t1: 15}, text: 'The sum is 5 + 4 + 3 + 2 + 1: it misses the 6. Each round has to add `t0` before it counts down.'},
      {phase: 'registers', text: 'The register `t1` should end with 6 + 5 + 4 + 3 + 2 + 1, which is 21. Does each round add `t0` once, and then count it down by 1?'},
      {phase: 'again', text: 'The sum is right when `t0` starts at 6 only. The page put 3 there, and your sum did not follow. Let the loop count down from what `t0` holds.'},
      {phase: 'model', text: 'The processor still guesses wrong too often. The `j` at the bottom jumps in every round. Can a branch at the bottom test `t0` itself, so that no `j` is needed?'},
    ],
    general: 'The `j` jumps in every round, and the guess "does not jump" is wrong each time. A branch at the bottom that tests `t0` jumps back in 5 rounds only.',
    solution: {change: [['    beq t0, x0, done\n', ''], ['    j loop\n', '    bne t0, x0, loop\n']],
      why: 'The branch at the bottom tests `t0` and jumps back in one go, so it is guessed wrong only the 5 times that it jumps back.'},
    pass: 'The processor now guesses wrong 5 times, not 7. The page also started `t0` at 3, and the sum followed.',
  },
};
