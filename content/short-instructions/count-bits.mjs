// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT} from '../system.mjs';

// The last three lines, as given. A hint that blames another line is true only while they stand.
const ENDS = String.raw`\bli\s+a0\s*,\s*0\s+li\s+a7\s*,\s*${EXIT}\s+ecall\s*$`;

// Zbb needs runtime-riscv v0.1.0-rc.5 or later. The assembler of the runtime still builds for rv64g, so
// each program asks for the group with a line of its own.
export default {
  id: 'count-bits',
  title: 'One instruction counts bits',
  objective: 'Count the bits that are 1 with one instruction from a group of extra instructions.',
  intro: [
    'Besides its base instructions, a RISC-V processor may have groups of extra ones. Each group has a name. The group Zbb has instructions for bits, and line 1 lets the assembler use it.',
    'The `cpop` on line 6 is short for count population. It counts the bits of a register that are 1.',
  ],
  program: asm`
.option arch, +zbb
.text
.globl _start
_start:
    li t0, -1
    cpop t1, t0

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  instructions: true,
  question: {
    line: 6,
    text: 'The register `t0` holds −1. What does `t1` hold when the `cpop` on line 6 has run?',
    choices: [
      {value: 'A', label: '1',
        mistake: 'A negative number is stored as the number with a minus sign, so −1 has one bit that is 1',
        head: 'You chose A, but `t1` holds 64.',
        text: 'A register keeps −1 as 64 bits that are all 1, as chapter 2 showed. The `cpop` counts all of them.'},
      {value: 'B', label: '32',
        mistake: 'A number has 32 bits',
        head: 'You chose B, but `t1` holds 64.',
        text: 'A register has 64 bits, and for −1 all of them are 1. The `cpop` counts all 64 bits of the register.'},
      {value: 'C', label: '64', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'A register keeps −1 as 64 bits that are all 1. The `cpop` counts all of them in one instruction.'},
    ],
    none: {head: 'The register `t1` holds 64, as in C.', text: 'A register keeps −1 as 64 bits that are all 1. The `cpop` counts all of them in one instruction.'},
  },
  run: 'Choose Run. The page then shows the registers, also in hexadecimal, and the number of each instruction.',
  follow: 'Choose Step twice, and watch `t1` when the `cpop` runs.',
  why: [
    'The `cpop` counts the bits that are 1 in all 64 bits of the register. In hexadecimal −1 is sixteen digits f, and each f is four bits that are 1.',
    'Without Zbb a program counts the bits with a loop, one bit in each round. The processor of this page has Zbb, and the groups that the name rv64gc lists. That name stands for RISC-V with registers of 64 bits, g for the usual groups and c for the short instructions of lesson {two-bytes}.',
    {head: 'The line for the group'},
    'Line 1 lets the assembler use the group Zbb. Without it the assembler refuses `cpop` because it builds for rv64g, the base and its usual groups.',
    'A processor without Zbb would stop at line 6. So a program asks for a group only when every processor that runs it has the group.',
  ],
  tries: [
    'Delete line 1 and run the program again. What does the assembler say about line 6?',
    'Change −1 on line 5 to 182, which is 10110110 in bits. What does `t1` hold now? Decide first, then run the program.',
  ],
  takeaway: 'With the group Zbb, `cpop` counts the bits that are 1 in all 64 bits of a register.',
  fix: {
    goal: ['Each bit of the byte at `doors` stands for a door, and a 1 means that the door is open. So `t1` should count the open doors: 6 for 235. Instead it holds 62.'],
    program: asm`
.option arch, +zbb
.data
doors: .byte 235
.text
.globl _start
_start:
    la a0, doors
    lb a1, 0(a0)
    cpop t1, a1

${ENDING}`,
    registers: ['a1', 't1'],
    expect: {t1: 6},
    again: [
      {name: 'four', set: {doors: {bytes: [15]}}, expect: {t1: 4}},
      {name: 'last', set: {doors: {bytes: [128]}}, expect: {t1: 1}},
      {name: 'none', set: {doors: {bytes: [0]}}, expect: {t1: 0}},
    ],
    hints: [
      {phase: 'build', message: "extension `zbb' required", text: 'The line with `.option` at the top lets the assembler use the group Zbb. Without it the assembler refuses `cpop` at once.'},
      {phase: 'registers', source: String.raw`\blb\s+a1\b`, regs: {t1: 62}, text: 'The count has 56 too many. The `cpop` counts all 64 bits of the register. Look at the register after the load: which load fills the upper bits with copies of the leftmost bit?',
        more: 'Load the byte with `lbu` in place of `lb` and the upper 56 bits become 0.'},
      {phase: 'crash', source: ENDS, text: 'The program broke off. Does the load still read from the address that `la` put in a register?'},
      {phase: 'registers', text: 'The register `t1` should end with 6, the bits of 235 that are 1. Only the 8 bits of the byte may count, so the upper 56 bits of `a1` have to be 0.'},
      {phase: 'again', text: 'The count is right for 235 only. The page put other bytes at `doors` and `t1` did not follow. Let `cpop` count the byte that the program loads.'},
    ],
    general: 'The `cpop` counts all 64 bits of the register. Only the 8 bits of the byte should count, so the load has to fill the other bits with 0.',
    solution: {change: [['lb a1, 0(a0)', 'lbu a1, 0(a0)']],
      why: 'An `lbu` fills the upper 56 bits with 0, so `cpop` counts only the bits of the byte.'},
    pass: 'The program counts only the 8 bits of the byte now. The page also tried other bytes at `doors` such as 15, 128 and 0.',
  },
};
