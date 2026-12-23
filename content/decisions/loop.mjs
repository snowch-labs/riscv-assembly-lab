// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'loop',
  title: 'Repeat with a loop',
  objective: 'Add the numbers from 1 to 3 without writing three sums.',
  intro: [
    'A jump can also go back to an earlier line. Then the lines between run again. That is a loop, and a branch decides when to leave it.',
    'This program adds every number from 1 up to the one that `t0` holds. While it runs, `t1` holds the next number and `t2` the total so far.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 3
    li t1, 1
    li t2, 0

loop:
    blt t0, t1, done
    add t2, t2, t1
    addi t1, t1, 1
    j loop

done:
${ENDING}`,
  action: 'step',
  registers: ['t0', 't1', 't2'],
  question: {
    line: 9,
    until: 'end',
    text: 'This line decides when to leave the loop. What is in `t2` when the program ends?',
    choices: [
      {value: '3', label: '3',
        mistake: 'The loop stops as soon as t1 reaches 3',
        head: 'You chose 3, but it is 6.',
        text: 'When `t1` holds 3 the branch asks if 3 is less than 3. It is not. So the loop goes round once more and adds the 3.'},
      {value: '6', label: '6', right: true,
        head: 'You chose 6. That is right.',
        text: 'The loop adds 1, 2 and 3. It leaves when `t1` holds 4, because 3 is less than 4.'},
      {value: '10', label: '10',
        mistake: 'The loop runs one time too many',
        head: 'You chose 10, but it is 6.',
        text: 'When `t1` holds 4 the branch jumps before line 10 can add it. So the loop adds only 1, 2 and 3.'},
    ],
    none: {head: 'It is 6.', text: 'The loop adds 1, 2 and 3. It leaves when `t1` holds 4, because 3 is less than 4.'},
  },
  run: 'Choose Next round. Then choose Step until line 9 is next again. After that, choose Next round until the program ends. Look at `t1` and `t2` each time.',
  why: [
    'Line 9 ran four times. This is your table again, and it also says what the line did each time:',
    {table: {head: ['Round', '`t1`', '`t2`', 'Line 9'], rows: [['1', '1', '0', 'goes on'], ['2', '2', '1', 'goes on'], ['3', '3', '3', 'goes on'], ['4', '4', '6', 'leaves the loop']]}},
    'Most loops have these parts: numbers to begin with, a test, the work, a step to the next number, and a jump back.',
    'The test can also stand at the end of the loop. Then one branch does both jobs: it jumps back as long as there is more to do. Such a loop always runs at least once.',
  ],
  tries: ['Change the 3 on line 4 to 100 and choose Next round a few times. Then you can leave the loop in one go. How many rounds had begun?', 'Now try 0. How many times does line 10 run then?'],
  takeaway: 'To check a loop, look at its last time round. Does it stop too early, or too late?',
  fix: {
    goal: ['This program starts with 1 and should make it twice as large as many times as `t0` says. For 5 times the answer in `t2` should be 32. It is 64. The number in `t0` is always at least 1.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 5
    li t2, 1

loop:
    add t2, t2, t2
    addi t0, t0, -1
    bge t0, x0, loop

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t2: 32},
    again: [
      {name: 'one', register: 't0', from: 5, to: 1, expect: {t2: 2}},
      {name: 'three', register: 't0', from: 5, to: 3, expect: {t2: 8}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: 0}, text: 'Twice 0 is still 0. The number in `t2` has to start with 1, as line 5 had it.'},
      {phase: 'endless', text: 'The program goes round for ever. The number in `t0` has to go down each time, and the branch has to stop jumping back when it gets there.'},
      {phase: 'registers', regs: {t2: 64}, text: 'That is once too often. The branch on line 10 jumped back once more when `t0` was already 0. What should it ask, so that it does not?'},
      {phase: 'registers', regs: {t2: 16}, text: 'That is once too few. The loop ended while `t0` was still 1, so one time was left. What should the branch on line 10 ask?'},
      {phase: 'registers', regs: {t2: 2}, text: 'The loop ran only once. After it `t0` holds 4 and the branch on line 10 did not jump back. What does that branch ask now?'},
      {phase: 'again', source: String.raw`\bli\s+t0\s*,(?!\s*5\b)`, text: 'You changed how many times the loop should run. Leave the 5, and mend the loop.'},
      {phase: 'again', text: 'The answer 32 is right for 5 times only. The page put other numbers in `t0` and the answer did not follow. Let the loop count them.'},
    ],
    general: 'Step through the loop and count. It should run as many times as `t0` says at the beginning.',
    pass: 'The loop now stops when nothing is left to do. The page also tried 1 and 3 times.',
  },
};
