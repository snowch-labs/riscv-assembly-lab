// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'branch',
  title: 'Choose what runs next',
  objective: 'Let the program take one of two ways.',
  intro: [
    'A branch compares two registers, and then the processor may go on at another place.',
    'The instruction `blt` is short for branch if less than. It names two registers and a label. If the first register holds less than the second, the processor goes to the label. Here `t2` should get the smaller number.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 7
    li t1, 5
    blt t0, t1, first

    # The number in t1 is smaller
    mv t2, t1
    j done

first:
    mv t2, t0
done:
${ENDING}`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 6},
  registers: ['t0', 't1', 't2'],
  question: {
    line: 6,
    text: 'Which line runs after line 6?',
    choices: [
      {value: 'Line 9', right: true,
        head: 'You chose line 9. Your guess is right.',
        text: 'The branch asks if 7 is less than 5. The answer is no, so the processor goes on with the next instruction.'},
      {value: 'Line 13',
        mistake: 'A branch always goes to its label',
        head: 'You chose line 13, but line 9 runs.',
        text: 'A branch goes to its label only when the answer is yes. Here 7 is not less than 5, so the next instruction runs.'},
      {value: 'none', label: 'None. The program ends',
        mistake: 'A condition that is false ends the program',
        head: 'You chose none, but line 9 runs.',
        text: 'When the answer is no, a branch does nothing at all. The processor goes on with the next instruction.'},
    ],
    none: {head: 'Line 9 runs.', text: 'The branch asks if 7 is less than 5. The answer is no, so the processor goes on with the next instruction.'},
  },
  run: 'Choose Run to line 6. The page stops the program after the branch and says which line is next.',
  follow: 'Choose Step until the program ends. Which lines never run?',
  why: [
    'The branch did not jump, so line 9 copied the 5. The instruction `mv` is short for move, and it copies one register to another.',
    'Line 10 is `j` which is short for jump, and it always jumps. Without line 10 the processor would go on into line 13, and copy the 7 as well. A label does not stop the processor.',
    {list: [
      'The branch `beq` jumps when two registers are equal, and `bne` when they are not. The names are short for branch if equal and branch if not equal.',
      'The name `bge` is short for branch if greater or equal. A `bge` jumps when the first number is greater, or when the two numbers are equal.',
      'Both `blt` and `bge` read the numbers as signed. For unsigned numbers there are `bltu` and `bgeu` too.',
      'For `beq` and `bne` signed or unsigned makes no difference. Two registers are equal when all their bits are equal.',
    ]},
  ],
  tries: ['Change the 7 on line 4 to 3 and step through the program again. Which lines run now?'],
  takeaway: 'A branch jumps when the answer to its question is yes. If not, the next instruction runs.',
  fix: {
    goal: ['A shop sends parcels free from 50 up. The price is in `t0` and this program should put the cost of sending in `t2` too. The cost is 0 from 50 up, and 4 below 50. A price of exactly 50 should be free.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 50
    li t1, 50

    # Free from 50 up
    li t2, 0
    blt t1, t0, done
    li t2, 4

done:
${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t0: 50, t2: 0},
    again: [
      {name: 'above', register: 't0', from: 50, to: 70, expect: {t0: 70, t2: 0}},
      {name: 'below', register: 't0', from: 50, to: 49, expect: {t0: 49, t2: 4}},
      {name: 'far below', register: 't0', from: 50, to: 10, expect: {t0: 10, t2: 4}},
    ],
    hints: [
      {phase: 'registers', wrong: ['t0'], text: 'The price in `t0` has changed. Your program should only read the price.'},
      {phase: 'registers', regs: {t2: 4}, source: String.raw`\bblt\s+t1\s*,\s*t0\b`, text: 'The branch did not jump, so the line after the branch ran. The branch asks if 50 is less than the price. What should the branch ask, so that it also jumps when the price is exactly 50?'},
      {phase: 'registers', regs: {t2: 4}, source: String.raw`\b(blt|bgt|bne)\b`, text: 'The branch did not jump for a price of 50. What should the branch ask, so that it also jumps when the price is exactly 50?'},
      {phase: 'registers', regs: {t2: 4}, text: 'A price of 50 costs 4 here. Which line puts the 4 in `t2` last?'},
      {phase: 'again', fails: ['above'], text: 'A price of 50 is free now, but 70 is not. Every price above 50 should be free too.'},
      {phase: 'again', fails: ['below', 'far below'], text: 'Now every price is free. A price below 50 should cost 4 to send.'},
      {phase: 'again', text: 'The cost is right for 50, but the page tried other prices and some costs came out wrong. Compare `t0` with the 50 in `t1` and think about when to jump over the next line.'},
    ],
    general: 'The cost should be 0 or 4. First the program puts 0 in `t2` for every price. Then it puts 4 there, unless the branch jumps over that line.',
    solution: {change: [['blt t1, t0', 'bge t0, t1']],
      why: 'The branch now also jumps when the two numbers are equal, so a price of exactly 50 is free.'},
    pass: 'The branch jumps from exactly 50 up. The page also tried prices above and below 50.',
  },
};
