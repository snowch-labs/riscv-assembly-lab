// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'next-instruction',
  title: 'See which instruction runs next',
  objective: 'Follow the address that the processor goes to.',
  intro: [
    'The instructions of a program are in memory, one after the other. So each instruction has an address. How does the processor know where to go on?',
    'The table shows the address of every instruction. On line 5 a branch can jump over line 6. But `t0` holds 5 here, so the branch does not jump.',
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
  action: 'step',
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
  run: 'Choose Step two times. In the table, compare the address of the branch with the address of the next instruction.',
  why: [
    'The processor keeps the address of its instruction in a special place, the program counter. After an ordinary instruction the program counter goes up by 4.',
    'A jump puts another address there, and that is all a jump does. If the branch had jumped, the program counter would have gone up by more.',
    'You have used this before. A `jal` keeps the way back, and the way back is the address of the `jal` and 4 more. Then `jr` puts that address in the program counter.',
  ],
  tries: ['Change the 5 on line 4 to 0. How much larger is the next address after the branch now? Decide first, then run the program.'],
  takeaway: 'The program counter holds the address of the instruction. It goes up by 4, or a jump changes it.',
  fix: {
    goal: ['The `jr` should skip two of the last three `addi` lines, so that only 100 is added. Then `t2` should hold 103 at the end. Instead `t2` holds 113.'],
    program: asm`
.text
.globl _start
_start:
    li t2, 3
    la t0, first
    addi t0, t0, 4
    jr t0
first:
    addi t2, t2, 1
    addi t2, t2, 10
    addi t2, t2, 100

${ENDING}`,
    registers: ['t0', 't2'],
    expect: {t2: 103},
    again: [
      {name: 'start', register: 't2', from: 3, to: 50, expect: {t2: 150}},
      {name: 'moved', address: 0x40000, expect: {t2: 103}},
    ],
    hints: [
      {phase: 'endless', text: 'The jump goes back to a line that has run already, and so the program never ends. The address in `t0` has to be larger than the address of the first `addi` line.'},
      {phase: 'crash', source: String.raw`\baddi\s+t0\s*,\s*t0\s*,\s*(?:[2367]|1[0145])\b`, text: 'The jump went to the middle of an instruction. Each instruction takes 4 bytes. How many bytes do two instructions take?'},
      {phase: 'crash', text: 'The program broke off. Step through the program and look at the address in `t0` before the `jr` runs. Is that the address of an instruction in the table?'},
      {phase: 'registers', regs: {t2: 113}, text: 'The program skips only one line, the one that adds 1. An instruction takes 4 bytes, so 4 goes over one instruction. How far is it over two?'},
      {phase: 'registers', regs: {t2: 114}, text: 'The program skips nothing now. The address in `t0` has to be larger than the address of `first` by the length of two instructions.'},
      {phase: 'registers', regs: {t2: 3}, text: 'The program skips all three lines now. How many bytes do two instructions take?'},
      {phase: 'registers', regs: {t2: 104}, text: 'The program added 1 and 100, and left out only the 10. The first two of the three lines should be skipped.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 103 is right for this program only. The page put another number in `t2` at the start, and 100 should be added to that number.'},
    ],
    general: 'After the jump only the line that adds 100 should run. It is two instructions after `first` and every instruction takes 4 bytes.',
    solution: {change: [['addi t0, t0, 4', 'addi t0, t0, 8']],
      why: 'Two instructions take 8 bytes, so the third one begins 8 bytes after the first.'},
    pass: 'The jump goes over both lines. A small surprise: with 9 the answer is the same, because a `jr` always makes the rightmost bit of the address 0.',
  },
};
