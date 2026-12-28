// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// The results under "Recorded on a processor with Zbb" come from QEMU 8.2.2. tests/recorded.test.mjs runs
// the same program there again when QEMU is installed.
export default {
  id: 'count-bits',
  title: 'One instruction counts bits',
  objective: 'Say whether a processor can run an instruction such as `cpop` from a group of extra instructions.',
  intro: [
    'Besides its base instructions, a RISC-V processor may have groups of extra ones. Each group has a name. The group Zbb has instructions for bits. One of them is `cpop` for count population, and it counts the bits that are 1.',
    'Line 1 lets the assembler use the group Zbb. The number 182 is 10110110 in bits, so it has five bits that are 1.',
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
    until: 'crash',
    text: 'What happens when the processor of this page comes to the `cpop` on line 6?',
    choices: [
      {value: 'A', label: 'The register `t1` holds 5',
        mistake: 'The assembler took the line, so every processor can run it',
        head: 'You chose A, but the program breaks off at line 6.',
        text: 'The assembler made the instruction, because line 1 allowed it. But the processor of this page does not have the group Zbb.'},
      {value: 'B', label: 'The build stops at line 6',
        mistake: 'The assembler knows only the instructions of the processor that runs the program',
        head: 'You chose B, but the build works and the program breaks off at line 6.',
        text: 'The assembler cannot know which processor runs the program. Line 1 allowed Zbb, so it made the instruction. This processor does not have it.'},
      {value: 'C', label: 'The program breaks off at line 6', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The assembler made the instruction, because line 1 allowed it. But the processor of this page does not have the group Zbb.'},
    ],
    none: {head: 'The program breaks off at line 6, as in C.', text: 'The assembler made the instruction, because line 1 allowed it. But the processor of this page does not have the group Zbb.'},
  },
  run: 'Choose Run. The page then shows where the program stopped, and the number of each instruction.',
  follow: 'Choose Step twice. The second step comes to the `cpop` and the system stops the program there.',
  why: [
    'The processor of this page has the groups that the name rv64gc lists. It stands for RISC-V with registers of 64 bits, g for the usual groups and c for the short instructions of lesson {two-bytes}. Zbb is not among them.',
    'Line 1 only tells the assembler which groups it may use. Only the processor that runs the program decides which groups are there. Without line 1 the assembler refuses `cpop` at once.',
    'A short form, as in chapter 6, can change with the groups. Without Zbb the assembler writes some short forms as instructions that every processor has.',
    {head: 'Recorded on a processor with Zbb'},
    'The program QEMU 8.2.2 can act as a processor with Zbb. It ran this program with the command below, and wrote the registers after each instruction to a file. The numbers in the table were recorded there, and not on this page.',
    {code: 'qemu-riscv64 -cpu rv64,zbb=true \\\n  -one-insn-per-tb -d cpu -D log ./program'},
    {table: {head: ['Instruction', 'Counts', 'In t1 for 182'], rows: [
      ['`cpop`', 'the bits that are 1', '5'],
      ['`clz`', 'the 0 bits at the left end, for count leading zeros', '56'],
      ['`ctz`', 'the 0 bits at the right end, for count trailing zeros', '1'],
    ]}},
    'The rows of `clz` and `ctz` come from the same program, with that instruction on line 6.',
    'Without Zbb, a program counts the bits with a loop, one bit in each round.',
  ],
  tries: ['Change 182 on line 5 to 255. What happens at line 6 now? Decide first, then run the program.'],
  takeaway: 'A processor runs only the groups of instructions that it has, whatever the assembler made.',
  fix: {
    goal: ['The short form `zext.h` for zero-extend half keeps the lower 16 bits of a register and makes the other bits 0. So `t1` should end with 65534, the lower 16 bits of −2.', 'Instead the program breaks off on the processor of this page, which has no Zbb.'],
    program: asm`
.option arch, +zbb
.text
.globl _start
_start:
    li t0, -2
    zext.h t1, t0

${ENDING}`,
    registers: ['t0', 't1'],
    expect: {t1: 65534},
    again: [
      {name: 'large', register: 't0', from: -2, to: 74565, expect: {t1: 9029}},
      {name: 'small', register: 't0', from: -2, to: 7, expect: {t1: 7}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\.option\s+arch\b.*\+zbb\b[\s\S]*\bzext\.h\b`, text: 'The program broke off at `zext.h` because the table shows one instruction of the group Zbb for it. Which line lets the assembler use that group?',
        more: 'Delete the line with `.option` at the top. Then the assembler writes two shifts for `zext.h` that this processor has.'},
      {phase: 'crash', source: String.raw`\.option\s+arch\b.*\+zbb\b[\s\S]*\b(?:zext\.h|sext\.[bh]|cpop|clz|ctz|andn|orn|xnor|min|max|minu|maxu|rol|ror|rori|rev8|orc\.b)\b`, text: 'The program broke off at an instruction of the group Zbb, which this processor does not have. The table of instructions shows which one.'},
      {phase: 'registers', text: 'The program runs now, but `t1` should end with 65534. That is −2 with all bits but the lower 16 made 0.'},
      {phase: 'again', text: 'The answer is right for −2 only. The page put other numbers in `t0` and `t1` did not follow. Let the program keep the lower 16 bits of `t0` each time.'},
    ],
    general: 'The line for Zbb at the top lets the assembler make `zext.h` an instruction of that group. Without the line the assembler writes two shifts that this processor has.',
    solution: {change: [['.option arch, +zbb\n', '']],
      why: 'Without the line for Zbb, the assembler writes `zext.h` as two shifts, which this processor has.'},
    pass: 'The program runs on a processor without Zbb now. The page also tried two other numbers in `t0` at the start.',
  },
};
