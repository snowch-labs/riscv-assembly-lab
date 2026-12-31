// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'short-forms',
  title: 'See what a short form stands for',
  objective: 'Find out which instructions the processor really has.',
  intro: [
    'The word `mv` copies one register to another, and `li` puts a number in a register. But a processor can stay simple only if it has few instructions. Does the processor have an instruction for each of these words?',
    'When you run the program, a table shows which instructions the assembler makes out of such words. The new word `neg` is short for negate, and changes the sign of a number.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 5
    mv t1, t0
    neg t2, t1
    j done
    li t1, 9
done:
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  instructions: true,
  question: {
    line: 5,
    text: 'What does the processor get for the `mv` on line 5?',
    choices: [
      {value: 'A', label: 'An instruction that only copies',
        mistake: 'Every word of the assembler is an instruction of its own',
        head: 'You chose A, but the processor gets an `addi` for it.',
        text: 'There is no instruction that only copies. The assembler writes an `addi` that adds 0 to `t0` and that gives the same number.'},
      {value: 'B', label: 'An `addi` that adds 0', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'There is no instruction that only copies. The `addi` adds 0 to `t0` and that gives the same number.'},
      {value: 'C', label: 'A store and then a load',
        mistake: 'A copy from register to register goes through memory',
        head: 'You chose C, but the processor gets one `addi` for it.',
        text: 'Nothing goes to memory here. The `addi` adds 0 to `t0` and that gives the same number.'},
    ],
    none: {head: 'The processor gets an `addi` that adds 0, as in B.', text: 'The `addi` adds 0 to `t0` and that gives the same number.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step until the program ends. Each time the page names the next line in your words. Compare these words with the marked row of the table.',
  why: [
    'Words such as `mv` are short forms. The assembler replaces each short form with an instruction that the processor has.',
    {table: {head: ['You write', 'The processor gets'], rows: [['a `li` with a small number', 'an `addi` that adds to `x0`'], ['`mv`', 'an `addi` that adds 0'], ['`neg`', 'a `sub` that starts from `x0`'], ['`j`', 'a `jal` with `x0` for the way back']]}},
    'The register `x0` makes these short forms possible. This register always holds 0, and a number that a program puts there is lost. So `x0` is a good place for a number that the program does not need, such as the way back of a `j` instruction.',
  ],
  tries: ['Change `neg` in line 6 to `not` and look at the table again. Which instruction does the processor get now?'],
  takeaway: 'A short form is an ordinary instruction, often with `x0` or a 0 in one place.',
  fix: {
    goal: ['This program should add 30 and 12 and leave the sum in the register `t2` for later. So `t2` should hold 42 at the end. Instead `t2` holds 0.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 30
    li t1, 12
    add x0, t0, t1
    mv t2, x0

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 42},
    again: [
      {name: 'first', register: 't0', from: 30, to: 77, expect: {t2: 89}},
      {name: 'second', register: 't1', from: 12, to: -40, expect: {t2: -10}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`\badd\s+(?:x0|zero)\b`, regs: {t2: 0}, text: 'The `add` puts the sum in `x0` and a number that goes there is lost. The `mv` then finds a 0. Which registers can keep a sum?'},
      {phase: 'registers', source: String.raw`\bmv\s+t2\s*,\s*(?:x0|zero)\b`, regs: {t2: 0}, text: 'The `mv` still copies `x0` and that register always holds 0. Where does your program keep the sum?'},
      {phase: 'registers', regs: {t2: 0}, text: 'The number in `t2` is 0 at the end. In which register is the sum, and how does the sum come to `t2`?'},
      {phase: 'registers', regs: {t2: 30}, text: 'Now `t2` holds only the first number. Something has to add 12 to it as well.'},
      {phase: 'registers', regs: {t2: 12}, text: 'Now `t2` holds only the second number. Something has to add 30 to it as well.'},
      {phase: 'again', text: 'The 42 is right for 30 and 12 only. The page put other numbers in the registers, and `t2` did not follow. Let the program add `t0` and `t1` itself.'},
    ],
    general: 'The sum of `t0` and `t1` has to stay in a register that can hold a number. At the end the sum has to be in `t2` as well.',
    solution: {change: [['add x0, t0, t1\n    mv t2, x0', 'add t2, t0, t1']],
      why: 'The register `x0` always holds 0, so the sum has to go to another register.'},
    pass: 'The sum is safe now. The page also tried other numbers.',
  },
};
