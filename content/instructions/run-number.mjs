// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'run-number',
  title: 'Run a number',
  objective: 'See what the processor gets from the lines that you type.',
  intro: [
    'You type words such as `add` and `li` in your programs. But memory holds only numbers. So what does the processor get?',
    'The processor gets numbers too, one for each instruction. If you can read those numbers, you can see what any program does, also one that came without its text. The `.insn` on line 8 puts such a number in the program. The name is short for instruction.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 20
    li t1, 22

    # What does this number do?
    .insn 0x006283b3

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  instructions: true,
  question: {
    line: 8,
    text: 'What happens when the program comes to the number on line 8?',
    choices: [
      {value: 'A', label: 'The number goes to a register',
        mistake: 'A number in a program is always data',
        head: 'You chose A, but line 8 adds two numbers.',
        text: 'The processor takes whatever comes next in the program as an instruction. The number 0x006283b3 means: put into `t2` the sum of two other registers.'},
      {value: 'B', label: 'Two numbers are added', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The number 0x006283b3 means: put into `t2` the sum of two other registers. The processor needs no words for that.'},
      {value: 'C', label: 'The program breaks off, because line 8 is not an instruction',
        mistake: 'The processor reads the words of the program',
        head: 'You chose C, but line 8 adds two numbers.',
        text: 'The processor never sees the words of a program. The number 0x006283b3 means: put into `t2` the sum of two other registers.'},
    ],
    none: {head: 'Line 8 adds two numbers, as in B.', text: 'The number 0x006283b3 means: put into `t2` the sum of two other registers. The processor needs no words for that.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step three times. Find line 8 in the table, and read the number and the instruction in this row.',
  why: [
    'The number of every instruction has 32 bits. The assembler turns your words into these numbers.',
    'The number on line 8 also says that `t0` and `t1` are the registers to add.',
  ],
  tries: ['Put the line below in place of line 8. Is the number in the table the same? Decide first, then run the program.', {code: '    add t2, t0, t1'}],
  takeaway: 'An instruction is a number, of 32 bits in the programs of this chapter. The words are for people.',
  fix: {
    goal: ['This program should take 8 from 50, so `t2` should hold 42 at the end. Instead `t2` holds 58.', 'Here are an addition and a subtraction that put the answer in `t3` instead. Only one digit is different.', {table: {head: ['Instruction', 'Number'], rows: [['`add`', '0x00628e33'], ['`sub`', '0x40628e33']]}}],
    program: asm`
.text
.globl _start
_start:
    li t0, 50
    li t1, 8

    # Take t1 from t0
    .insn 0x006283b3

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 42},
    again: [
      {name: 'first', register: 't0', from: 50, to: 90, expect: {t2: 82}},
      {name: 'second', register: 't1', from: 8, to: 61, expect: {t2: -11}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`0x40628e33`, regs: {t2: 0}, text: 'This number does take 8 from 50. But the answer goes to `t3` and not to `t2` as it should. Change the first digit of the old number only.'},
      {phase: 'crash', source: String.raw`\.insn\b`, text: 'The program broke off. The processor may not know the number after `.insn` as an instruction. Compare all eight digits with the number that was there before. Only one digit has to change.'},
      {phase: 'registers', source: String.raw`\.insn\s+(?:4\s*,\s*)?0x0*6283b3\b`, regs: {t2: 58}, text: 'The number 0x006283b3 still adds. The goal of this step also gives the numbers of an addition and a subtraction. Which digit makes the difference between those two numbers?'},
      {phase: 'registers', regs: {t2: 58}, text: 'The program still adds the two numbers. Which instruction takes one number from another?'},
      {phase: 'registers', regs: {t2: -42}, text: 'The size is right, but the sign is wrong. The program takes 50 from 8, and not 8 from 50.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing is in `t2` at the end. The table shows what each number does. Which registers does the third instruction name?'},
      {phase: 'again', text: 'The 42 is right for 50 and 8 only. The page put other numbers in the registers, and `t2` did not follow. Let the program take `t1` from `t0` itself.'},
    ],
    general: 'The third instruction should take `t1` from `t0` instead of adding. The goal of this step shows which digit makes the difference between an addition and a subtraction. All the other digits of your number stay as they were.',
    solution: {change: [['0x006283b3', '0x406283b3']],
      why: 'The number 0x406283b3 stands for a `sub` with the same three registers.'},
    pass: 'You have changed an instruction without its words. The page also tried other numbers in the two registers.',
  },
};
