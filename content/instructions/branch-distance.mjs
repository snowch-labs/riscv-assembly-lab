// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'branch-distance',
  title: 'See what a branch holds',
  objective: 'Find out how a branch says where to go.',
  intro: [
    'You write the name of a label after a branch. But names do not go to the processor, only numbers. So something in the number of the branch has to say where to go.',
    'The branch on line 5 goes to `done` and skips two instructions.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 0
    beq t0, x0, done
    li t1, 1
    li t1, 2
done:
${ENDING}`,
  action: 'step',
  registers: ['t0', 't1'],
  instructions: 'distance',
  question: {
    line: 5,
    text: 'What does the number of the branch say about `done`?',
    choices: [
      {value: 'A', label: 'The address of `done`',
        mistake: 'A branch holds the address where it goes',
        head: 'You chose A, but the branch holds a distance.',
        text: 'A whole address does not fit in the 32 bits beside everything else. The branch holds how far to go: 12 bytes, for three instructions.'},
      {value: 'B', label: 'That `done` is 12 bytes further on', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The branch holds how far to go. From the branch to `done` there are three instructions of 4 bytes each.'},
      {value: 'C', label: 'That two lines have to be skipped',
        mistake: 'A branch counts lines',
        head: 'You chose C, but the branch holds a distance in bytes.',
        text: 'The processor knows nothing about lines. The branch says how far to go from its own address: 12 bytes, for three instructions.'},
    ],
    none: {head: 'The branch says that `done` is 12 bytes further on, as in B.', text: 'From the branch to `done` there are three instructions of 4 bytes each.'},
  },
  run: 'Choose Step two times. In the table the branch has a dot and a number in place of the label. The dot means the address of the branch itself.',
  why: [
    'The branch jumped, and the program counter went up by 12 and not by 4. A branch that goes back holds a number below 0.',
    'So the number of the branch stays the same, wherever the program is in memory. Only the distance to the label counts.',
    'A branch has 12 bits for the distance, and reaches about 4000 bytes each way. A `j` has more bits and reaches about a million bytes. The bits of a distance do not stand side by side, and a page of more practice shows how to find the distance.',
  ],
  tries: ['Add the line below just above the branch. What changes in the table: the address of the branch, its number, or both? Decide first, then run the program.', {code: '    li t2, 7'}],
  takeaway: 'A branch holds how far to go from its own address.',
  fix: {
    goal: ['Somebody typed the distance of this branch, and later added one more line. The branch should skip all three `addi` lines, so `t2` should hold 5 at the end. Instead `t2` holds 105.'],
    program: asm`
.text
.globl _start
_start:
    li t1, 0
    li t2, 5
    beq t1, x0, .+12
    addi t2, t2, 1
    addi t2, t2, 10
    addi t2, t2, 100

${ENDING}`,
    registers: ['t1', 't2'],
    expect: {t2: 5},
    again: [
      {name: 'start', register: 't2', from: 5, to: 40, expect: {t2: 40}},
      {name: 'no jump', register: 't1', from: 0, to: 7, expect: {t2: 116}},
      {name: 'moved', address: 0x40000, expect: {t2: 5}},
    ],
    hints: [
      {phase: 'build', message: 'relocation truncated|misaligned|illegal operands', source: String.raw`\.\s*[+-]\s*\d*[13579]\b`, text: 'A branch cannot go an odd number of bytes. Each instruction takes 4 bytes, so the distance is a multiple of 4 here.'},
      {phase: 'endless', text: 'The program never ends. A branch with a minus goes back, and with a distance of 0 the branch goes to itself. This branch has to go further on.'},
      {phase: 'crash', source: String.raw`\.\s*\+\s*(?:2|6|10|14|18|22)\b`, text: 'The branch went to the middle of an instruction. Each instruction takes 4 bytes, so the distance is a multiple of 4 here.'},
      {phase: 'crash', source: String.raw`\bbeqz?\b[^\n]*,\s*[+-]?\d+\s*(?:#|$|\n)`, text: 'The last part of the branch is only a number, and the assembler takes that number as an address. A distance has a dot in front: the dot means the address of the branch.'},
      {phase: 'crash', text: 'The branch went to a place where the program has no instruction to run. Count from the branch itself: each instruction takes 4 bytes.'},
      {phase: 'registers', source: String.raw`\.\s*\+\s*12\b`, regs: {t2: 105}, text: 'The branch skips two instructions, and the line that adds 100 still runs. A distance counts from the branch itself, so the branch is part of it. How far is it over three instructions?'},
      {phase: 'registers', regs: {t2: 115}, text: 'The branch skips only one instruction now. A distance counts from the branch itself, so the branch is part of it. How far is it over three instructions?'},
      {phase: 'registers', regs: {t2: 116}, text: 'All three lines ran. Did the branch jump, and how far? With `.+4` a branch goes only to the next instruction.'},
      {phase: 'status', text: 'The program ended, but not as it should. The branch may have skipped a line that ends the program. Count the instructions from the branch on.'},
      {phase: 'start', text: 'Nearly. The branch goes too far: it also skips the line that sets the exit status. Count the instructions from the branch on, 4 bytes for each.'},
      {phase: 'again', fails: ['no jump'], text: 'Nearly. The page also put 7 in `t1` and then the branch should not jump. All three lines should run then. Leave the three lines and the test in the branch as they were.'},
      {phase: 'again', text: 'The 5 is right for this program, but not for every number that the page tried. Does the branch still compare `t1` with 0? Do the three lines still add their numbers?'},
    ],
    general: 'The branch should go to the instruction after the three `addi` lines. Count from the branch itself, 4 bytes for each instruction. Or let the assembler count, with a label.',
    solution: {change: [['.+12', '.+16']],
      why: 'From the branch to the line after the three `addi` lines there are four instructions of 4 bytes each.'},
    pass: 'The branch skips all three lines. With a label the assembler counts the bytes, also after you add a line.',
  },
};
