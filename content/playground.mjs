// SPDX-License-Identifier: MIT
// The playground: a blank program, and challenges for someone who has done Chapter 1.
// A challenge is checked like a lesson's program to mend. README.md describes the fields.
import {asm, ENDING, WRITE} from './system.mjs';

const lines = text => asm`
# The message
.section .rodata
message:
    .ascii "${text}"
.equ length, . - message

.text
.globl _start
_start:
    # Show the message
    li a0, 1
    la a1, message
    li a2, length
    li a7, ${WRITE}
    ecall

${ENDING}`;

// The two numbers that the third challenge starts with are not both in the program.
const START = String.raw`^(?![\s\S]*\b(?:li|addi)\s+t0\s*,(?:\s*(?:x0|zero)\s*,)?\s*3\b)|^(?![\s\S]*\b(?:li|addi)\s+t1\s*,(?:\s*(?:x0|zero)\s*,)?\s*8\b)`;

export default {
  folder: 'playground',
  title: 'Playground',
  objective: 'Write your own programs, or try a challenge.',
  lead: 'Write your own programs here, run them, and watch the registers. Nothing you do here changes a lesson.',
  blank: asm`
.text
.globl _start
_start:
    # Your code here


${ENDING}`,
  can: [
    'run a whole program, or one instruction at a time',
    'show each register that your program names, and what the program sends to Output',
    'keep your programs in this browser, under names that you choose',
    'save a program as a file, so that you can use it on a Linux computer',
  ],
  cannot: [
    'show what is in memory',
    'build one program from several files',
    'let you type something into a program while it runs',
  ],
  challenges: [
    {
      id: 'play.lines',
      title: 'Three lines',
      objective: 'Show three lines with one message.',
      fix: {
        goal: ['Output should show these three lines:', {code: 'Red\nGreen\nBlue'}, 'You need to change only the text on line 4. Lesson {first-program} shows how a line ends.'],
        program: lines(String.raw`Red Green Blue\n`),
        expect: {out: 'Red\nGreen\nBlue'},
        hints: [
          {phase: 'output', out: '^$', text: 'Nothing showed. Only the text on line 4 needs a change, and it stays between its quotation marks.'},
          {phase: 'output', out: '\\0$', text: 'The lines are right. But `.asciz` also sends one more character, a zero that does not show. Use `.ascii` as line 4 did.'},
          {phase: 'output', out: '/n', text: 'A slash on line 4 leans the wrong way. A backslash belongs there, as at the end of the text.'},
          {phase: 'output', out: '^Red ?n ?Green ?n ?Blue', text: 'Output shows the letter `n` because no backslash stands before that letter on line 4. Put a backslash right before the letter.'},
          {phase: 'output', out: String.raw`^Red[^\n]*Green[^\n]*Blue\n*$`, text: 'Output still shows all three words on one line. The `\\n` on line 4 ends the line after `Blue` only. Which two words should have a `\\n` right after the word too?', more: 'On line 4, put `\\n` right after `Red` in place of the space. Do the same right after `Green` there.'},
          {phase: 'output', out: String.raw`^Red *\n *Green +Blue$`, text: 'The first line is right. On line 4, the next `\\n` belongs right after `Green` in place of the space.'},
          {phase: 'output', out: String.raw`^Red +Green *\n *Blue$`, text: 'The last line is right. On line 4, another `\\n` belongs right after `Red` in place of the space.'},
          {phase: 'output', out: String.raw`^Red *\n *Green *\n *Blue *$`, text: 'The three lines are there, but one line has an extra space. On line 4, take out every space beside a `\\n` in the text.'},
          {phase: 'output', out: String.raw`^Red\n+Green\n+Blue\n*$`, text: 'There is an empty line. On line 4, one `\\n` after each word is enough.'},
          {phase: 'output', out: String.raw`^[^\n]*\n[^\n]*$`, text: 'Output shows two lines. One more line has to end early.'},
        ],
        general: 'Compare Output one line at a time. Capital letters count too. Output should show exactly this:',
        solution: {change: [['Red Green Blue', String.raw`Red\nGreen\nBlue`]],
          why: 'Each `\\n` ends a line, so one stands after every word.'},
        pass: 'One message can hold as many lines as you like. Each newline ends one line.',
      },
    },
    {
      id: 'play.bill',
      title: 'The wrong bill',
      objective: 'Find two faults by stepping.',
      fix: {
        goal: ['A shop adds up three prices: 4, 6 and 10. The total should be 20, but this program gets another number. Two lines have a fault. Use Step to find both faults. The program should:', {list: [
          'leave each price in its own register',
          'put the total in `t2`',
        ]}],
        program: asm`
.text
.globl _start
_start:
    # Three prices
    li t0, 4
    li t1, 6
    li t3, 10

    # The total
    add t1, t0, t1
    add t2, t0, t3

${ENDING}`,
        expect: {t0: 4, t1: 6, t3: 10, t2: 20},
        again: [
          {name: 't0', register: 't0', from: 4, to: 19, expect: {t0: 19, t1: 6, t3: 10, t2: 35}},
          {name: 't1', register: 't1', from: 6, to: 7, expect: {t0: 4, t1: 7, t3: 10, t2: 21}},
          {name: 't3', register: 't3', from: 10, to: 100, expect: {t0: 4, t1: 6, t3: 100, t2: 110}},
        ],
        hints: [
          {phase: 'registers', regs: {t1: 10, t2: 14}, text: 'One price has changed. Step until line 10 has run and see which register gets the sum. Line 11 has a fault of its own.'},
          {phase: 'registers', regs: {t1: 10, t2: 20}, text: 'The total is right, but the price in `t1` is lost. The first sum needs a place of its own.'},
          {phase: 'registers', wrong: ['t0', 't1', 't3'], text: 'One of the three prices has changed. Your program should only read the prices.'},
          {phase: 'registers', regs: {t2: 14}, text: 'The total is 4 + 10, so the second price is missing. Which line should have added the second price?'},
          {phase: 'registers', regs: {t2: 16}, text: 'The total is 6 + 10, so the first price is missing. Which line should have added the first price?'},
          {phase: 'registers', regs: {t2: 10}, text: 'The total is 10, so part of the bill is missing. Step through the two `add` lines and watch the total after each one.'},
          {phase: 'start', text: 'Nearly. Your program works only if `t2` holds 0 before you put anything in it. On another computer `t2` may hold another number.'},
          {phase: 'again', text: 'The total is right for these prices only. The page tried other prices, and the total did not follow. Let the processor add the registers.'},
        ],
        general: 'Step through the two `add` lines. After each line, ask which register got the sum, and whether the sum belongs in that register.',
        solution: {change: [['add t1, t0, t1', 'add t2, t0, t1'], ['add t2, t0, t3', 'add t2, t2, t3']],
          why: 'The first sum goes to `t2` so no price is lost, and the second line goes on from that sum.'},
        pass: 'You found both faults. The page also tried other prices, and the total was right each time.',
      },
    },
    {
      id: 'play.swap',
      title: 'Change places',
      objective: 'Swap the numbers in two registers.',
      fix: {
        goal: ['This program puts 3 in `t0` and 8 in `t1` when it starts. Make the two numbers change places. At the end:', {list: [
          'the number from `t1` should be in `t0`',
          'the number from `t0` should be in `t1`',
        ]}, 'You may use other registers on the way.'],
        program: asm`
.text
.globl _start
_start:
    # Two numbers
    li t0, 3
    li t1, 8

    # Your code here


${ENDING}`,
        expect: {t0: 8, t1: 3},
        again: [
          {name: 't0', register: 't0', from: 3, to: 20, expect: {t0: 8, t1: 20}},
          {name: 't1', register: 't1', from: 8, to: 30, expect: {t0: 30, t1: 3}},
        ],
        hints: [
          {phase: 'registers', source: START, text: 'The program now starts with other numbers. On lines 5 and 6, put 3 in `t0` and 8 in `t1` again. Then write lines below line 6 that make the two numbers change places.'},
          {phase: 'registers', regs: {t0: 3, t1: 8}, text: 'Both numbers are still where they began. Adding 0 to a number gives the same number, so an `add` with `x0` makes a copy.'},
          {phase: 'registers', regs: {t0: 8, t1: 8}, text: 'Now both registers hold 8, and the 3 is gone. Writing to a register loses what was there. Where could the 3 wait?'},
          {phase: 'registers', regs: {t0: 3, t1: 3}, text: 'Now both registers hold 3, and the 8 is gone. Writing to a register loses what was there. Where could the 8 wait?'},
          {phase: 'start', text: 'Nearly. Your program works only if another register holds 0 to begin with. On another computer that register may hold another number. Only `x0` is always 0.'},
          {phase: 'again', source: START, text: 'The program now starts with other numbers. On lines 5 and 6, put 3 in `t0` and 8 in `t1` again. Then write lines below line 6 that make the two numbers change places.'},
          {phase: 'again', text: 'The answer is right for 3 and 8 only. The page began with other numbers, and those numbers did not change places. Copy the registers, whatever they hold.'},
        ],
        general: 'You want to swap two full glasses, and you have a third one that is empty. What do you pour first?',
        solution: {change: [['# Your code here', 'add t2, t0, x0\n    add t0, t1, x0\n    add t1, t2, x0']],
          why: 'The register `t2` keeps the first number safe while the second number moves.'},
        pass: 'The numbers changed places. The page also tried other numbers, and those numbers changed places too. The usual way is a third register, which keeps one number safe while the other moves.',
      },
    },
    {
      id: 'play.five',
      title: 'Five times',
      objective: 'Multiply with additions only.',
      fix: {
        goal: ['Multiply the number in `t0` by five, using only what you know from Chapter 1. Your program should:', {list: ['put the answer in `t1`', 'leave the number in `t0` as it is']}, 'Three `add` lines are enough, but any number of lines is right.'],
        program: asm`
.text
.globl _start
_start:
    # One number
    li t0, 4

    # Your code here


${ENDING}`,
        expect: {t0: 4, t1: 20},
        again: [{name: 't0', register: 't0', from: 4, to: 9, expect: {t0: 9, t1: 45}}],
        hints: [
          {phase: 'registers', wrong: ['t0'], text: 'The number in `t0` has changed. Your program should only read that number. Use `t1` for the answer.'},
          {phase: 'registers', regs: {t1: 0}, text: 'Nothing is in `t1` yet. An `add` may read the same register twice. What do you get when you add `t0` to itself?'},
          {phase: 'registers', regs: {t1: 8}, text: 'Your answer is two times the number. A good start.'},
          {phase: 'registers', regs: {t1: 12}, text: 'Your answer is three times the number. Go on.'},
          {phase: 'registers', regs: {t1: 16}, text: 'Your answer is four times the number. One more to go.'},
          {phase: 'registers', regs: {t1: 24}, text: 'Your answer is six times the number, one too many.'},
          {phase: 'registers', regs: {t1: 32}, text: 'Your answer is eight times the number. Each time you add `t1` to itself it doubles.'},
          {phase: 'start', text: 'Nearly. Your program works only if `t1` holds 0 before you put anything in it. On another computer `t1` may hold another number.'},
          {phase: 'again', text: 'The number 20 is right for 4 only. The page tried 9, and the answer did not follow. Read `t0` itself, whatever it holds.'},
        ],
        general: 'Step through your lines. After each line, work out how many times the first number is in `t1` now.',
        solution: {change: [['# Your code here', 'add t1, t0, t0\n    add t1, t1, t1\n    add t1, t1, t0']],
          why: 'Twice the number, twice that again, and then the number once more makes five times.'},
        pass: 'Your program multiplies by five. The page also tried another number, and the answer was right. With additions only, three lines are enough: twice the number, four times, and then once more.',
      },
    },
  ],
};
