// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'keep-number',
  title: 'What a call leaves behind',
  objective: 'Choose a register that still holds your number after a call.',
  intro: [
    'A program and its functions use the same registers. So a function can change a number that the program still needs.',
    'Here the program puts 100 in the two registers `t0` and `s1` first. Then it calls a function, and adds each of the two numbers to the answer.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 100
    li s1, 100
    li a0, 5
    call triple
    add t1, a0, t0
    add t2, a0, s1

${ENDING}
triple:
    add t0, a0, a0
    add a0, a0, t0
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 's1', 't1', 't2'],
  question: {
    line: 8,
    text: 'What does `t1` hold when line 8 has run?',
    choices: [
      {value: 'A', label: '115, which is 15 and 100',
        mistake: 'A return puts the registers back as they were',
        head: 'You chose A, but `t1` holds 25.',
        text: 'A `ret` only jumps back. The function put 10 in `t0` and the 10 is still there after the call.'},
      {value: 'B', label: '25, which is 15 and 10', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The function put 10 in `t0` and the 100 was lost.'},
      {value: 'C', label: '15, because a call sets `t0` to 0',
        mistake: 'A call clears the registers that a function may use',
        head: 'You chose C, but `t1` holds 25.',
        text: 'A `call` clears no register. The function put 10 in `t0` and the 10 is still there after the call.'},
    ],
    none: {head: 'The register `t1` holds 25, as in B.', text: 'The function put 10 in `t0` and the 100 was lost.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Watch `t0` while the function runs.',
  why: [
    'The function was allowed to do this. Programs and functions that work together on this processor follow an agreement about registers:',
    {table: {head: ['Registers', 'After a call'], rows: [['From `t0` to `t6`', 'May hold something else'], ['From `a0` to `a7`', 'The answer is in `a0` and the others may hold something else'], ['From `s0` to `s11`', 'Hold the same as before the call']]}},
    'The t is short for temporary, the a for argument, which is a value for a function, and the s for saved. The agreement is called the calling convention.',
    'So a number that you need after a call goes in an s register. Do this also when you can see that the function leaves a t register alone. The function may change later.',
  ],
  tries: ['Change `t0` to `t3` in lines 17 and 18, so that the function uses another register. What does `t1` hold now, and is the program safe? Decide first, then run it.'],
  takeaway: 'Keep a number in an s register if you need it after a call.',
  fix: {
    goal: ['This program should add the squares of 3 and 4, and leave the sum in `t2` at the end. The sum should be 25, because 9 and 16 make 25. Instead `t2` holds 20.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 3
    call square
    mv t1, a0
    li a0, 4
    call square
    add t2, t1, a0

${ENDING}
square:
    mv t1, a0
    mul a0, a0, t1
    ret
`,
    registers: ['a0', 't1', 's1', 't2'],
    expect: {t2: 25},
    again: [
      {name: 'first', register: 'a0', from: 3, to: 6, expect: {t2: 52}},
      {name: 'second', register: 'a0', from: 4, to: 12, expect: {t2: 153}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: 20}, text: 'The 16 is right, but a 4 is added to it and not the 9. The program kept the 9 in `t1` during the second call. Is `t1` a safe place then?'},
      {phase: 'registers', regs: {t2: 32}, text: 'The program adds the 16 two times now, so the 9 is lost. The register `a0` gets a new answer in every call.'},
      {phase: 'registers', regs: {t2: 16}, text: 'Only the 16 is in the sum. The line that keeps the 9 and the line that adds must name the same register.'},
      {phase: 'registers', regs: {t2: 7}, text: 'The program adds 3 and 4 now, without the squares. The function still has to multiply.'},
      {phase: 'start', text: 'Nearly. The line that adds reads a register that nothing filled. It must be the register that keeps the 9.'},
      {phase: 'again', text: 'The sum is right for 3 and 4 only. The page tried other numbers and the sum did not follow. Let the program add the two answers of the function.'},
      {phase: 'pass', source: String.raw`^(?![^]*\bs(?:\d|1[01])\b)(?![^]*\bsd\b)`, text: 'The sum is right with this function. But no s register holds the 9 during the second call. By agreement a function may change every a register and every t register, so an s register is the safe place.'},
    ],
    general: 'The program needs the first answer after the second call. By agreement only the s registers hold the same after a call.',
    solution: {change: [['mv t1, a0\n    li a0, 4', 'mv s1, a0\n    li a0, 4'], ['add t2, t1, a0', 'add t2, s1, a0']],
      why: 'By agreement `s1` still holds the first answer after the second call.'},
    pass: 'The first answer is safe during the second call. The page also tried two other numbers.',
  },
};
