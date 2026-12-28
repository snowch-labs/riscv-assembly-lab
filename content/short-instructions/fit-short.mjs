// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fit-short',
  title: 'Which lines fit in 2 bytes',
  objective: 'Say which lines the assembler can make short, and change a line so that it fits.',
  intro: [
    'Not every line becomes an instruction of 2 bytes. A short instruction has fewer bits, so the assembler makes one only where everything fits.',
  ],
  program: asm`
.option rvc
.text
.globl _start
_start:
    li t0, 5
    addi t0, t0, 1
    addi t1, t0, 1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  instructions: 'size',
  question: {
    line: 5,
    until: 'end',
    text: 'Line 1 lets the assembler make instructions of 2 bytes. Which of lines 5 to 7 still takes 4 bytes?',
    choices: [
      {value: 'A', label: 'Line 5, the `li`',
        mistake: 'A short form such as `li` cannot become an instruction of 2 bytes',
        head: 'You chose A, but line 5 takes 2 bytes.',
        text: 'A `li` with a small number fits in 2 bytes. Line 7 does not, because it reads one register and writes another.'},
      {value: 'B', label: 'Line 7, the second `addi`', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Line 7 reads `t0` but writes its result to another register. A short `addi` of this kind has room for one register, which it both reads and writes.'},
      {value: 'C', label: 'None of them',
        mistake: 'The line at the top makes every instruction short',
        head: 'You chose C, but line 7 takes 4 bytes.',
        text: 'Line 1 lets the assembler make a line short only where it fits. Line 7 reads one register and writes another, and that does not fit.'},
    ],
    none: {head: 'Line 7 takes 4 bytes, as in B.', text: 'Line 7 reads `t0` but writes its result to another register. A short `addi` of this kind has room for one register, which it both reads and writes.'},
  },
  run: 'Choose Run. The table then shows the number of each instruction, and how many bytes they take.',
  follow: 'Choose Step until the program ends, and find the instruction of each line in the table.',
  why: [
    'An instruction of 4 bytes has 32 bits for its name, its registers and its number. One of 2 bytes has only 16 bits. So the assembler makes a line short only where it fits. For the instructions of this chapter that means:',
    {list: [
      'A `li` fits with a number from −32 to 31. So does an `addi` that also writes the register that it reads, as line 6 does.',
      'An `add` fits when its result goes to one of the two registers that it adds.',
      'An `andi` or an `srli` fits only when it writes the register that it reads, and only with the registers s0, s1 and a0 to a5. An `andi` also needs a number from −32 to 31.',
      'A branch that compares a register with 0 fits only with those eight registers too.',
      'An `ld` fits when both of its registers are among those eight, and its number is a multiple of 8 up to 248.',
    ]},
    'The table names a short branch that compares with 0 `c.bnez` for branch if not equal to zero. Chapter 6 read instructions of 4 bytes. A short instruction keeps its registers and its number in other places, with fewer bits.',
  ],
  tries: ['Change the 1 at the end of line 6 to 50. How many digits has its number in the table now? Decide first, then run the program.'],
  takeaway: 'A line fits in 2 bytes only with a small number and few registers.',
  fix: {
    // The second paragraph speaks of the table, which the playground does not have.
    along: 1,
    goal: ['This program adds `t0` to `t2` five times. So the register `t2` ends with 30. But the instructions take 24 bytes, and they should take at most 22.', 'The table of instructions shows which line still takes 4 bytes.'],
    program: asm`
.option rvc
.text
.globl _start
_start:
    li t0, 6
    li t3, 5
    li t2, 0
more:
    add t2, t2, t0
    addi t3, t3, -1
    bne t3, x0, more

${ENDING}`,
    registers: ['t0', 't3', 't2'],
    expect: {t2: 30, size: {atMost: 22}},
    again: [
      {name: 'other', register: 't0', from: 6, to: 9, expect: {t2: 45}},
    ],
    hints: [
      {phase: 'endless', source: String.raw`\bbne\s+\w+\s*,\s*(?:x0|zero)\s*,`, text: 'The loop never ends. Does the register that the branch compares with `x0` count down by 1 in each round, and start at 5?'},
      {phase: 'registers', text: 'The register `t2` should still end with 30. The loop should add `t0` to it five times, and count the rounds in another register.'},
      {phase: 'again', text: 'The 30 is right for 6 only. The page put 9 in `t0` and `t2` did not follow. Let the loop add `t0` each time.'},
      {phase: 'size', source: String.raw`^(?![\s\S]*\.option\s+(?:rvc\b|arch\b.*(?:\+c\b|rv(?:32|64)[a-z]*c)))`, text: 'No line at the top lets the assembler make instructions of 2 bytes now, so every instruction takes 4 bytes. Put the line with `.option` back.'},
      {phase: 'size', source: String.raw`\bbnez?\s+(?:t[0-6]|ra|sp|gp|tp|s(?:[2-9]|1[01])|a[67]|x(?:[1-7]|1[6-9]|[23]\d))\s*,\s*(?:(?:x0|zero)\s*,|\w+\s*\n)`, text: 'The table shows that the branch still takes 4 bytes. Which registers can a short branch compare with `x0` in its line?',
        more: 'Count down in `a1` in place of `t3` in all three lines that use the counter.'},
    ],
    general: 'A branch that compares with `x0` fits in 2 bytes only with the registers s0, s1 and a0 to a5. Let one of them count down in place of the register `t3` in the loop.',
    solution: {change: [['li t3, 5', 'li a1, 5'], ['addi t3, t3, -1', 'addi a1, a1, -1'], ['bne t3, x0, more', 'bne a1, x0, more']],
      why: 'With the register `a1` in the loop, the branch fits in 2 bytes.'},
    pass: 'The instructions take at most 22 bytes now, and `t2` still ends with 30. The page also tried another number in `t0` for the sum.',
  },
};
