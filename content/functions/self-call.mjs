// SPDX-License-Identifier: MIT
import {FRAMES} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'self-call',
  title: 'A function that calls itself',
  objective: 'See how every call gets its own place on the stack.',
  intro: [
    'The function `sum` below adds all the numbers from 1 up to the number in `a0` and it calls itself to do so. The sum up to 3 is 3 plus the sum up to 2.',
    'With 0 there is nothing to add, so the function goes straight back. With any other number it needs that number again after the call, and stores it on the stack beside `ra` first. The stack is a piece of memory, and `sp` holds the address where its used part begins. The register `ra` holds the way back to the line after the call.',
  ],
  program: asm`
.text
.globl _start
_start:
    li a0, 3
    call sum
    mv t1, a0

${ENDING}
sum:
    beq a0, x0, done
    addi sp, sp, -16
    sd ra, 8(sp)
    sd a0, 0(sp)
    addi a0, a0, -1
    call sum
    ld t0, 0(sp)
    add a0, a0, t0
    ld ra, 8(sp)
    addi sp, sp, 16
done:
    ret
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  whole: true,
  registers: ['a0', 't0', 't1'],
  question: {
    until: 'end',
    text: 'The number in `a0` is 3. What is in `t1` when the program ends?',
    choices: [
      {value: 'A', label: '3, because each call stores its number in the same place',
        mistake: 'A function has one place on the stack, however often it is called',
        head: 'You chose A, but `t1` holds 6.',
        text: 'Line 15 runs in each call and moves `sp` on by 16 bytes. So each call stores its number in a place of its own, and the 3 and the 2 are still there on the way back.'},
      {value: 'B', label: '6, which is 3 + 2 + 1', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The calls with 3, 2 and 1 each took 16 bytes of the stack for their own number. On the way back each call loaded its own number and added it.'},
      {value: 'C', label: 'Nothing, because the program never ends',
        mistake: 'A function that calls itself goes on for ever',
        head: 'You chose C, but `t1` holds 6 at the end.',
        text: 'With 0 the `beq` on line 14 jumps to the `ret` and makes no more calls. Then each call goes back to the one before it.'},
    ],
    none: {head: 'The register `t1` holds 6, as in B.', text: 'The calls with 3, 2 and 1 each took 16 bytes of the stack for their own number. On the way back each call loaded its own number and added it.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Count how often line 15 runs. Then watch how `a0` grows on the way back.',
  why: [
    FRAMES,
    'On the way back each call loaded its own number and added it. So `a0` went from 0 to 1, then 3 and then 6.',
    'A function that calls itself is called recursive. It needs a case that makes no more calls. Here this is the 0.',
    'The stack is not endless. A function that calls itself too often runs out of room, and the program breaks off.',
  ],
  tries: ['Change the 3 on line 4 to 5. How often does the program take room now, and what is in `t1` at the end? Decide first, then run the program.'],
  takeaway: 'Each call takes its own room on the stack, so a function can call itself.',
  fix: {
    goal: ['This program should multiply all the numbers from 1 to 5, and leave the answer in `t1` at the end. The answer should be 120. Instead `t1` holds 1.'],
    program: asm`
.text
.globl _start
_start:
    li a0, 5
    call product
    mv t1, a0

${ENDING}
product:
    beq a0, x0, last
    addi sp, sp, -16
    sd ra, 0(sp)
    mv t2, a0
    addi a0, a0, -1
    call product
    mul a0, a0, t2
    ld ra, 0(sp)
    addi sp, sp, 16
    ret
last:
    li a0, 1
    ret
`,
    registers: ['a0', 't2', 't1'],
    expect: {t1: 120},
    again: [
      {name: 'other', register: 'a0', from: 5, to: 4, expect: {t1: 24}},
      {name: 'zero', register: 'a0', from: 5, to: 0, expect: {t1: 1}},
    ],
    hints: [
      {phase: 'endless', text: 'The program never ends. Did something write over the way back on the stack, or does the function never reach the 0?'},
      {phase: 'crash', text: 'The program broke off. On the stack the first 8 bytes hold the way back, and the number needs the other 8. Every load must read what its store wrote.'},
      {phase: 'registers', regs: {t1: 1}, text: 'Every call puts its number in the same register `t2` so only the last number, 1, is left on the way back. Where has each call a place of its own?'},
      {phase: 'registers', source: String.raw`\bsd\s+a0\b(?![^]*\bld\s+\w+\s*,[^]*\bmul\b)`, text: 'The number is on the stack now, but nothing brings the number back before the `mul` runs. Which instruction loads from memory?'},
      {phase: 'registers', regs: {t1: 0}, text: 'Something was multiplied by 0. Is the number stored before the line that makes it 1 smaller?'},
      {phase: 'registers', regs: {t1: 24}, text: 'The 5 is missing from the product. Is the number stored before the line that makes it 1 smaller?'},
      {phase: 'registers', regs: {t1: 15}, text: 'The numbers are added now. The answer should be their product.'},
      {phase: 'again', text: 'The answer is right for 5 only. The page put other numbers in `a0` and the answer did not follow. Let the function work with its own number in each call.'},
    ],
    general: 'Each call needs its own number again after the inner call. A register is shared by all the calls, and the stack has room for each of them.',
    solution: {change: [['    mv t2, a0\n', '    sd a0, 8(sp)\n'], ['    mul a0, a0, t2\n', '    ld t2, 8(sp)\n    mul a0, a0, t2\n']],
      why: 'Each call stores its number in its own 16 bytes, so no other call writes over it.'},
    pass: 'Every call keeps its own number. The page also tried 4 and 0.',
  },
};
