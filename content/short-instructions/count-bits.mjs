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
    'The `cpop` on line 6 is short for count population. It counts the bits of a register that are 1. The number 182 is 10110110 in bits.',
  ],
  program: asm`
.option arch, +zbb
.text
.globl _start
_start:
    li t0, 182
    cpop t1, t0

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  instructions: true,
  question: {
    line: 6,
    text: 'What does `t1` hold when the `cpop` on line 6 has run?',
    choices: [
      {value: 'A', label: '5', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Five of the bits of 182 are 1, and `cpop` counts them in one instruction.'},
      {value: 'B', label: '8',
        mistake: 'It counts the bits up to the highest 1, as the length of the number',
        head: 'You chose B, but `t1` holds 5.',
        text: 'The number 182 has 8 bits up to its highest 1, but three of them are 0. The `cpop` counts only the bits that are 1.'},
      {value: 'C', label: '3',
        mistake: 'It counts the bits that are 0',
        head: 'You chose C, but `t1` holds 5.',
        text: 'Three of the 8 bits are 0. The `cpop` counts the bits that are 1, and five of them are.'},
    ],
    none: {head: 'The register `t1` holds 5, as in A.', text: 'Five of the bits of 182 are 1, and `cpop` counts them in one instruction.'},
  },
  run: 'Choose Run. The page then shows the registers, and the number of each instruction.',
  follow: 'Choose Step twice, and watch `t1` when the `cpop` runs.',
  why: [
    'The `cpop` counts the bits that are 1 in all 64 bits of the register. Here the upper 56 bits of `t0` are 0, so only the 8 bits of 182 count.',
    'Without Zbb a program counts the bits with a loop, one bit in each round. The processor of this page has the groups that the name rv64gc lists, and Zbb as well.',
    {head: 'The line for the group'},
    'Line 1 lets the assembler use the group Zbb. Without it the assembler refuses `cpop` because it builds for rv64g, the base and its usual groups.',
    'A processor without Zbb would stop at line 6. So a program asks for a group only when every processor that runs it has the group.',
  ],
  tries: [
    'Delete line 1 and run the program again. What does the assembler say about line 6?',
    'Change `cpop` on line 6 to `ctz` for count trailing zeros, which counts the 0 bits at the right end. What does `t1` hold now? Decide first, then run the program.',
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
