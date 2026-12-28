// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT} from '../system.mjs';

// The last three lines, as given. A hint that blames another line is true only while they stand.
const ENDS = String.raw`\bli\s+a0\s*,\s*0\s+li\s+a7\s*,\s*${EXIT}\s+ecall\s*$`;
// The three lines that the branch skips, as given.
const SKIPPED = String.raw`\baddi\s+t1\s*,\s*t1\s*,\s*100\s+addi\s+t1\s*,\s*t1\s*,\s*1\s+addi\s+t1\s*,\s*t1\s*,\s*3\b`;
// The branch as given, with t0 still 0.
const ZERO = String.raw`\bli\s+t0\s*,\s*0\s+li\s+t1\s*,\s*7\s+beq\s+t0\s*,\s*(?:x0|zero)\s*,`;

// The long `addi` stands first. A branch into the middle of an instruction of 4 bytes can run the rest as
// another instruction and go on, and with the long line in the middle one wrong distance gave 14 by chance.
export default {
  id: 'mixed-jump',
  title: 'Jump over lines of two lengths',
  objective: 'Optional. Count the bytes of a branch over instructions of 2 and 4 bytes.',
  intro: ['The distance of a branch such as `.+16` counts bytes from the branch itself. Here some of the lines that it jumps over take 2 bytes and one takes 4.'],
  action: 'run',
  instructions: true,
  registers: ['t0', 't1'],
  fix: {
    // The second paragraph speaks of the table, which the playground does not have.
    along: 1,
    goal: ['When the register `t0` holds 0, the branch should skip the three `addi` lines. Then `t1` should end with 14, but it ends with 7. Somebody counted 4 bytes for each line.', 'The table of instructions shows how many bytes each line takes. Keep the line with `.option` at the top, so that the instructions take at most 28 bytes.'],
    program: asm`
.option rvc
.text
.globl _start
_start:
    li t0, 0
    li t1, 7
    beq t0, x0, .+16
    addi t1, t1, 100
    addi t1, t1, 1
    addi t1, t1, 3
    slli t1, t1, 1

${ENDING}`,
    expect: {t1: 14, size: {atMost: 28}},
    again: [{name: 'other', register: 't0', from: 0, to: 5, expect: {t1: 222}}],
    hints: [
      {phase: 'build', source: String.raw`\.\s*[+-]\s*\d*[13579]\b`, text: 'A branch cannot go an odd number of bytes. Every instruction here takes 2 or 4 bytes, so the distance is even.'},
      {phase: 'crash', source: String.raw`\bbeq\s+[^\n]*,\s*\d+\s*(?:\n|$)`, text: 'Without the dot, the assembler takes the number as an address, and the program has nothing there. Write a dot and a plus sign before the distance.'},
      {phase: 'crash', source: ENDS, text: 'The branch went past the end of the program. Count the bytes in the table again, from the branch to the `slli` line.'},
      {phase: 'endless', text: 'The branch goes back or to itself, and so the program never ends. Count forward from the branch, with a plus sign.'},
      {phase: 'registers', source: SKIPPED + String.raw`\s+slli\s+t1\s*,\s*t1\s*,\s*1\b`, regs: {t1: 7}, text: 'The branch went too far: it also skipped the `slli` after the three lines. Count the bytes in the table again, from the branch on.'},
      {phase: 'registers', regs: {t1: 20}, text: 'The line that adds 3 still runs. The branch has to go past all three `addi` lines.'},
      {phase: 'registers', regs: {t1: 22}, text: 'The lines that add 1 and 3 still run. The branch skips only the `addi` with 100, which takes 4 bytes.'},
      {phase: 'registers', source: ZERO, regs: {t1: 222}, text: 'All three lines ran when `t0` held 0. The branch has to go past them.'},
      {phase: 'again', source: SKIPPED, text: 'Nearly. The page put 5 in `t0` at the start, and then all three lines should run. The branch should jump only when `t0` holds 0.'},
      {phase: 'size', source: String.raw`^(?![\s\S]*\.option\s+(?:rvc\b|arch\b.*(?:\+c\b|rv(?:32|64)[a-z]*c)))`, text: 'No line at the top lets the assembler make instructions of 2 bytes now, so every line takes 4 bytes and the distance of 16 fits. Keep the line with `.option` and count the bytes of the lines of two lengths.'},
    ],
    general: 'Count from the branch itself. The branch takes 4 bytes, the `addi` with 100 takes 4, and the other two take 2 each. The table shows each length.',
    solution: {change: [['.+16', '.+12']],
      why: 'From the branch to the `slli` there are 4 + 4 + 2 + 2 bytes.'},
    pass: 'The branch skips exactly the three `addi` lines. The page also put 5 in `t0` at the start, and then all three lines ran.',
  },
};
