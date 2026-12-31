// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'remember',
  title: 'Remember each branch',
  objective: 'Say how often a branch is guessed wrong when the processor counts what the branch did before.',
  intro: [
    'This model processor keeps a count from 0 to 3 for each branch. Each jump counts up and each time the branch does not jump counts down, but never past 0 or 3. At 2 or more it guesses that the branch jumps.',
    'So once a branch has gone the same way twice, one wrong guess does not change the guess. A branch that has not run yet starts at 2 if it goes back, and at 1 if it goes forward.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 3
    li t1, 0
outer:
    li t2, 4
inner:
    addi t1, t1, 1
    addi t2, t2, -1
    bne t2, x0, inner
    addi t0, t0, -1
    bne t0, x0, outer

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: {guess: 'counter'},
  registers: ['t0', 't1', 't2'],
  question: {
    line: 11,
    until: 'end',
    text: 'The inner loop runs 4 rounds, and the outer loop runs it 3 times. How often does the model processor guess the branch on line 11 wrong?',
    choices: [
      {value: 'A', label: '5 times',
        mistake: 'One wrong guess changes the guess',
        head: 'You chose A, but it is guessed wrong 3 times.',
        text: 'After the inner loop ends, the count goes down from 3 to 2 only. At 2 the guess is still “jumps”, so the next run starts with a right guess.'},
      {value: 'B', label: '3 times', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'At the end of each run the branch does not jump, and the guess is wrong. The count goes down to 2 only, so the first round of the next run is guessed right.'},
      {value: 'C', label: 'Once',
        mistake: 'The processor learns where the loop ends',
        head: 'You chose C, but it is guessed wrong 3 times.',
        text: 'The count says only how the branch went before. It cannot know which round is the last, so each end of the inner loop is a wrong guess.'},
    ],
    none: {head: 'It is guessed wrong 3 times.', text: 'At the end of each run the branch does not jump, and the guess is wrong. The count goes down to 2 only, so the first round of the next run is guessed right.'},
  },
  run: 'Choose Run. The table has a row for each branch, and a box round each wrong guess.',
  why: [
    'The branch on line 11 ran 12 times. Its guess was wrong 3 times, once at the end of each run of the inner loop.',
    'After each of those wrong guesses the count was 2, and 2 still means “jumps”. A processor that changed its guess after one wrong guess would also be wrong at the start of the next two runs: 5 times.',
    'The branch on line 13 ends the outer loop. It was wrong once, at its end.',
  ],
  tries: ['Change the 4 on line 7 to 1, so that the inner branch never jumps. How often is it guessed wrong now? Decide first, then run the program.'],
  takeaway: 'Once a branch has gone the same way twice, a count for each branch does not change its guess after one wrong guess. So the end of a loop does not make the processor forget the loop.',
  fix: {
    goal: ['This loop runs 8 rounds. It adds `t2` to `t1` in every round. In every other round, it adds `t4` as well. The branch that decides jumps in one round and not in the next, and on the model processor 9 guesses are wrong.', {list: [
      'The sum in `t1` should still be right',
      'At most 1 guess should be wrong on the model processor',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t2, 5
    li t4, 1
    li t0, 8
    li t1, 0
loop:
    add t1, t1, t2
    andi t3, t0, 1
    beq t3, x0, skip
    add t1, t1, t4
skip:
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
    registers: ['t0', 't1', 't2', 't4'],
    expect: {t1: 44, model: {wrongGuesses: {atMost: 1}}},
    again: [
      {name: 'every round', register: 't2', from: 5, to: 3, expect: {t1: 28}},
      {name: 'every other round', register: 't4', from: 1, to: 2, expect: {t1: 48}},
    ],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does `t0` still go down to 0, one step in each round?'},
      {phase: 'registers', text: 'The loop should add `t2` to the sum 8 times, and `t4` 4 times. Count how often your loop adds each register.'},
      {phase: 'again', text: 'The sum is right for these numbers only. The page put other numbers in the registers `t2` and `t4` and your sum did not follow. Let the loop add the registers.'},
      {phase: 'model', text: 'Look at the table. The branch after the `andi` is guessed wrong again and again. What if one round did the work of two, so that no branch has to choose?',
        more: 'In two rounds the loop adds `t2` twice and `t4` once. Let each round do exactly that, and let the loop run half as many rounds. Then no branch has to choose.'},
    ],
    general: 'The branch after the `andi` changes its way in every round, so the count guesses it wrong again and again. Let each round do the work of two rounds, and the branch is not needed.',
    solution: {change: [['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n    andi t3, t0, 1\n    beq t3, x0, skip\n    add t1, t1, t4\nskip:\n', '    add t1, t1, t2\n    add t1, t1, t2\n    add t1, t1, t4\n']],
      why: 'Each of 4 rounds adds `t2` twice and `t4` once, so no branch has to choose, and only the end of the loop is guessed wrong.'},
    pass: 'At most 1 guess is wrong now on the model processor, and not 9. The page also put other numbers in `t2` and `t4` and the sum followed.',
  },
};
