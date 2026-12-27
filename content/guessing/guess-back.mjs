// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'guess-back',
  title: 'Guess that a loop jumps back',
  objective: 'Say how often a loop’s branch is guessed wrong when the processor guesses that a branch back jumps.',
  intro: [
    'The processor of lesson {jump-cost} guessed that a branch does not jump, and a loop jumps back in every round but the last. A branch back to an earlier line is usually the end of a loop. So this model processor guesses that a branch back jumps, and that a branch forward does not.',
    'Real processors guess in many other ways, so their numbers differ.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 10
    li t1, 0
loop:
    addi t1, t1, 2
    addi t0, t0, -1
    bne t0, x0, loop

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: {guess: 'backwards'},
  registers: ['t0', 't1'],
  question: {
    line: 9,
    until: 'end',
    text: 'The loop runs 10 rounds. How many times does the model processor guess wrong for the branch on line 9?',
    choices: [
      {value: 'A', label: '9 times',
        mistake: 'A guess is wrong whenever the branch jumps',
        head: 'You chose A, but the guess is wrong once.',
        text: 'The branch goes back, so the model guesses that it jumps. In 9 rounds it does jump, and that guess is right.'},
      {value: 'B', label: 'Once', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The branch jumps back in 9 rounds, as the model guessed. In the last round it does not jump, and that guess is wrong.'},
      {value: 'C', label: 'Never, because the branch goes back',
        mistake: 'A branch back always jumps',
        head: 'You chose C, but the guess is wrong once.',
        text: 'In the last round `t0` is 0, and the branch does not jump. The model guessed that it would, so it fetched the wrong instructions.'},
    ],
    none: {head: 'The guess is wrong once.', text: 'The branch jumps back in 9 rounds, as the model guessed. In the last round it does not jump, and that guess is wrong.'},
  },
  run: 'Choose Run. Under the registers, the table shows each time the branch ran, with a box round each wrong guess.',
  why: [
    'The branch jumped back 9 times, and the model guessed each of them right. In the last round it did not jump, and the guess was wrong.',
    'That one wrong guess threw away 2 instructions and cost 2 cycles. With the guess of lesson {jump-cost} the loop would lose 18 cycles.',
    'With this rule a loop is guessed wrong once each time it ends, however many rounds it runs.',
  ],
  tries: ['Change the 10 on line 4 to 3. How many wrong guesses do you expect now? Decide first, then run the program.'],
  takeaway: 'A processor that guesses that a branch back jumps is wrong once each time a loop ends. A loop that ends more often costs more.',
  fix: {
    goal: ['This program adds `t2` to `t1` 12 times. The inner loop adds it 2 times, and the outer loop runs the inner loop 6 times. On the model processor 7 guesses are wrong.', {list: [
      'The register `t1` should still end with 12 times `t2`',
      'At most 3 guesses should be wrong on the model processor',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t2, 5
    li t0, 6
    li t1, 0
outer:
    li t3, 2
inner:
    add t1, t1, t2
    addi t3, t3, -1
    bne t3, x0, inner
    addi t0, t0, -1
    bne t0, x0, outer

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t1: 60, model: {wrongGuesses: {atMost: 3}}},
    again: [{name: 'number', register: 't2', from: 5, to: 3, expect: {t1: 36}}],
    hints: [
      {phase: 'endless', text: 'The program does not end. Does each loop still count its register down to 0?'},
      {phase: 'registers', text: 'The register `t1` should end with 12 times what `t2` holds. Multiply the rounds of the two loops: together they should make 12.'},
      {phase: 'again', text: 'The sum is right when `t2` holds 5 only. The page put 3 there, and your program did not follow. Let the loop add `t2` itself.'},
      {phase: 'model', text: 'Look at the table. The inner branch is guessed wrong each time the inner loop ends. How can the inner loop end fewer times, and still add 12 times?',
        more: 'Let the inner loop run more rounds, and the outer loop fewer. The two numbers that count the rounds are at the top of each loop.'},
    ],
    general: 'The model is wrong once each time a loop ends, and the inner loop ends 6 times. Let the inner loop run more rounds, and the outer loop fewer.',
    solution: {change: [['li t0, 6', 'li t0, 2'], ['li t3, 2', 'li t3, 6']],
      why: 'The inner loop now ends only twice, so its branch is guessed wrong twice, and the outer branch once.'},
    pass: 'At most 3 guesses are wrong now on the model processor, and not 7. The page also put another number in `t2` and the sum followed.',
  },
};
