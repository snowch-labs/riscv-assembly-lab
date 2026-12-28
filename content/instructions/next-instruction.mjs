// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'next-instruction',
  title: 'See which instruction runs next',
  objective: 'Follow the address that the processor goes to.',
  intro: [
    'The instructions of a program are in memory, one after the other. So each instruction has an address. How does the processor know where to go on?',
    'When you run the program, a table shows the address of every instruction. On line 5 a branch can jump over line 6. But `t0` holds 5 here, so the branch does not jump.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 5
    beq t0, x0, done
    addi t0, t0, 1
done:
    addi t0, t0, 10

${ENDING}`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 5},
  registers: ['t0'],
  instructions: true,
  question: {
    line: 5,
    text: 'The branch does not jump. How much larger is the address of the instruction that runs next?',
    choices: [
      {value: 'A', label: '1 larger',
        mistake: 'Addresses count instructions, as line numbers do',
        head: 'You chose A, but the next address is 4 larger.',
        text: 'An address belongs to one byte, and an instruction has 32 bits. So each instruction takes 4 bytes.'},
      {value: 'B', label: '4 larger', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'An instruction has 32 bits, so it takes 4 bytes in memory. The next instruction begins 4 bytes further on.'},
      {value: 'C', label: '8 larger',
        mistake: 'A branch always goes to its label',
        head: 'You chose C, but the next address is 4 larger.',
        text: 'The label `done` is 8 bytes further on, and the branch would go there if `t0` were 0. Without a jump the next instruction runs, 4 bytes further on.'},
    ],
    none: {head: 'The next address is 4 larger, as in B.', text: 'An instruction has 32 bits, so it takes 4 bytes in memory. The next instruction begins 4 bytes further on.'},
  },
  run: 'Choose Run to line 5. The page stops the program after the branch. In the table, compare the address of the branch with the address of the instruction that is marked as next.',
  follow: 'Choose Step until the program ends. Watch the address of each instruction in the table.',
  why: [
    'The processor keeps the address of its instruction in a special place, the program counter. After an ordinary instruction the program counter goes up by 4.',
    'A jump puts another address in the program counter.',
    'A `jal` keeps the way back, and the way back is the address of the `jal` and 4 more. Then `jr` puts that address in the program counter.',
  ],
  tries: ['Change the 5 on line 4 to 0. How much larger is the next address after the branch now? Decide first, then run the program.'],
  takeaway: 'The program counter holds the address of the instruction. This address goes up by the length of the instruction, 4 bytes in this chapter, or a jump changes the address.',
  fix: {
    // The second paragraph speaks of the table, which the playground does not have.
    along: 1,
    goal: ['The number in `t1` says how many of the last three `addi` lines to skip. Here two lines should be skipped, so `t2` should hold 100 at the end. Instead the program breaks off.', 'When you run the program, the table shows two new names. An `auipc` comes from the `la` line, and puts the sum of the program counter and a number in a register. A `jalr` comes from the `jr` line, and jumps to the address in a register.'],
    program: asm`
.text
.globl _start
_start:
    li t1, 2
    li t2, 0
    la t0, first

    # Skip t1 instructions
    add t0, t0, t1
    jr t0
first:
    addi t2, t2, 1
    addi t2, t2, 10
    addi t2, t2, 100

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 100},
    again: [
      {name: 'three', register: 't1', from: 2, to: 3, expect: {t2: 0}},
      {name: 'none', register: 't1', from: 2, to: 0, expect: {t2: 111}},
      {name: 'moved', address: 0x40000, expect: {t2: 100}},
    ],
    hints: [
      {phase: 'endless', text: 'The jump goes back to a line that has run already, and so the program never ends. The address in `t0` has to be the address of an instruction after the jump.'},
      {phase: 'crash', source: String.raw`\bla\s+t0\s*,\s*first\s*\n[\s#\w]*\n\s*add\s+t0\s*,\s*t0\s*,\s*t1\b(?![^]*\badd\s+t0)`, text: 'The jump went to the middle of an instruction. The address in `t0` went up by 2 only. How many bytes do two instructions take?'},
      {phase: 'crash', text: 'The program broke off. Step through the program and look at the address in `t0` before the `jr` runs. Is that the address of an instruction in the table?'},
      {phase: 'registers', regs: {t2: 110}, text: 'The program skips only one line, the one that adds 1. The address in `t0` has to go up by the length of two instructions.'},
      {phase: 'registers', regs: {t2: 111}, text: 'The program skips nothing now. The address in `t0` has to be larger than the address of `first` by the length of two instructions.'},
      {phase: 'registers', regs: {t2: 0}, text: 'The number in `t2` is 0 at the end, so none of the three lines added its number. How many bytes do two instructions take?'},
      {phase: 'registers', regs: {t2: 108}, text: 'The jump skips the right two lines. But the 100 was added to a number that was in `t2` already. What does `t2` hold before the `jr` runs?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 100 is right when two lines are skipped. The page also put 0 and 3 in `t1` at the start. Does your program work out the bytes from the number in `t1` each time?'},
    ],
    general: 'Every instruction takes 4 bytes. So the address has to go up by 4 for each line that is skipped, and `t1` says how many lines.',
    solution: {change: [['    add t0, t0, t1', '    slli t1, t1, 2\n    add t0, t0, t1']],
      why: 'Every instruction takes 4 bytes, and a shift left by 2 places makes a number 4 times as large.'},
    pass: 'The jump skips as many lines as `t1` says. The page also tried 0 and 3.',
  },
};
