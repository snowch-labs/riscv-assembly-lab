// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT} from '../system.mjs';

// The three lines that the jump skips, as given, and the last three lines. A hint that counts the skipped
// lines, or that blames the jump, is true only while they stand.
const SKIPPED = String.raw`first:\s*addi\s+t2\s*,\s*t2\s*,\s*1\s+addi\s+t2\s*,\s*t2\s*,\s*4\s+addi\s+t2\s*,\s*t2\s*,\s*16\b`;
const ENDS = String.raw`\bli\s+a0\s*,\s*0\s+li\s+a7\s*,\s*${EXIT}\s+ecall\s*$`;

export default {
  id: 'two-bytes',
  title: 'Instructions of 2 bytes',
  objective: 'See where the next instruction starts when some instructions take 2 bytes.',
  intro: [
    'Every instruction so far took 4 bytes, because the assembler of this page makes only those unless a program asks. Many RISC-V processors also have instructions of 2 bytes for common jobs, so a program takes less memory.',
    'The `.option` on line 1 lets the assembler use them. Its word rvc stands for RISC-V compressed.',
  ],
  program: asm`
.option rvc
.text
.globl _start
_start:
    li t0, 5
    addi t0, t0, 1
    add t1, t0, t0

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 6},
  registers: ['t0', 't1'],
  instructions: true,
  question: {
    line: 6,
    text: 'The `addi` on line 6 has run. How much larger is the address of the instruction that runs next?',
    choices: [
      {value: 'A', label: '4 larger',
        mistake: 'Every instruction takes 4 bytes',
        head: 'You chose A, but the next address is 2 larger.',
        text: 'Line 1 lets the assembler make the `addi` an instruction of 2 bytes. So the next one starts 2 bytes further on.'},
      {value: 'B', label: '2 larger', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The assembler made the `addi` an instruction of 2 bytes. So the next one starts 2 bytes further on.'},
      {value: 'C', label: 'The program breaks off',
        mistake: 'The processor reads 4 bytes at a time, so an instruction of 2 bytes confuses it',
        head: 'You chose C, but the program goes on.',
        text: 'The processor sees from each number how long the instruction is. The `addi` takes 2 bytes, so the next one starts 2 bytes further on.'},
    ],
    none: {head: 'The next address is 2 larger, as in B.', text: 'The assembler made the `addi` an instruction of 2 bytes. So the next one starts 2 bytes further on.'},
  },
  run: 'Choose Run to line 6. In the table, compare the address of the `addi` with the address of the instruction that is marked as next.',
  follow: 'Choose Step until the program ends. Watch the address of each instruction, and how many digits its number has.',
  why: [
    'In the table, a short instruction has a name that starts with `c.` for compressed. Its number has four digits, which are 16 bits or 2 bytes.',
    'The processor sees the length in the two lowest bits of the number. They are 11 in an instruction of 4 bytes, and something else in one of 2 bytes.',
    {head: 'A mix of both'},
    'The `add` on line 7 and the last two lines stay 4 bytes long, because they do not fit in 2. Lesson {fit-short} shows which lines fit.',
  ],
  tries: ['Delete line 1 and run the program again. How many digits has each number in the table now? Decide first, then run the program.'],
  takeaway: 'An instruction takes 2 or 4 bytes. The program counter goes up by its length, or a jump changes the address.',
  fix: {
    // The second paragraph speaks of the table, which the playground does not have.
    along: 1,
    goal: ['The number in `t1` says how many of the three `addi` lines to skip. Here two lines should be skipped, so `t2` should hold 16 at the end. Instead it holds 0.', 'The `la` puts the address of `first` in a register. Then the `jr` jumps to the address in that register. Keep line 1, so that the instructions take at most 34 bytes.'],
    program: asm`
.option rvc
.text
.globl _start
_start:
    li t1, 2
    li t2, 0
    la t0, first

    # Skip t1 instructions
    slli t1, t1, 2
    add t0, t0, t1
    jr t0
first:
    addi t2, t2, 1
    addi t2, t2, 4
    addi t2, t2, 16

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 16, size: {atMost: 34}},
    again: [
      {name: 'three', register: 't1', from: 2, to: 3, expect: {t2: 0}},
      {name: 'none', register: 't1', from: 2, to: 0, expect: {t2: 21}},
      {name: 'moved', address: 0x40000, expect: {t2: 16}},
    ],
    hints: [
      {phase: 'endless', text: 'The jump goes back to a line that has run already, and so the program never ends. The address in `t0` has to be the address of an instruction after the jump.'},
      {phase: 'crash', source: ENDS, text: 'The program broke off. Step through the program and look at the address in `t0` before the `jr` runs. Is that the address of an instruction in the table?'},
      {phase: 'registers', source: String.raw`\bli\s+t1\s*,\s*2\b[\s\S]*\bslli\s+t1\s*,\s*t1\s*,\s*2\b[\s\S]*` + SKIPPED + String.raw`[\s\S]*` + ENDS, regs: {t2: 0}, text: 'None of the three `addi` lines added its number, so the jump went past all of them. Look in the table: how many bytes does each `addi` after `first` take?',
        more: 'Each `addi` after `first` takes 2 bytes. So two lines are 4 bytes, and the shift should make `t1` twice as large, not 4 times.'},
      {phase: 'registers', source: SKIPPED, regs: {t2: 20}, text: 'The program skips only one line, the one that adds 1. The address in `t0` has to go up by the length of two of the `addi` lines.'},
      {phase: 'registers', source: SKIPPED, regs: {t2: 21}, text: 'The program skips nothing now. The address in `t0` has to be larger than the address of `first` by the bytes of two lines.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 16 is right when two lines are skipped. But the page also put 0 and 3 in `t1` at the start, and then `t2` was wrong. Do the three lines still add 1, 4 and 16, and does the jump skip as many as `t1` says?'},
      {phase: 'size', source: String.raw`^(?![\s\S]*\.option\s+(?:rvc\b|arch\b.*(?:\+c\b|rv(?:32|64)[a-z]*c)))`, text: 'No line at the top lets the assembler make instructions of 2 bytes now, so every instruction takes 4 bytes. Keep the line with `.option` and let the jump count 2 bytes for each line that it skips.'},
    ],
    general: 'Each `addi` after `first` takes 2 bytes here. So the address has to go up by 2 for each line that is skipped, and `t1` says how many lines.',
    solution: {change: [['slli t1, t1, 2', 'slli t1, t1, 1']],
      why: 'Each `addi` takes 2 bytes, and a shift left by 1 place makes a number twice as large.'},
    pass: 'The jump skips as many lines as `t1` says, 2 bytes for each. The page also tried 0 and 3.',
  },
};
