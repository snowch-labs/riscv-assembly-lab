// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'page-rights',
  title: 'What a page allows',
  objective: 'Read in an entry which bits allow what, and find the one that a store needs.',
  intro: [
    'An entry of a page table also has bits that say what the processor lets the program do with its page. U marks a page of the program. Here the label `total` stands after the instructions, in the part for instructions.',
    'Lesson {read-only} showed that a store there breaks off the program. Here you find the bit of the entry that makes the store trap.',
  ],
  program: asm`
.text
.globl _start
_start:
    la t0, total
    li t1, 5
    sd t1, 0(t0)

${ENDING}total:
    .dword 0
`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 5},
  registers: ['t0', 't1'],
  hex: true,
  pages: ['t0'],
  question: {
    line: 5,
    until: 5,
    text: 'After line 5 the register `t0` holds the address of `total` here. Which bit is missing from the entry of its page, so that the store on line 6 traps into Linux?',
    choices: [
      {value: 'A', label: 'V, because the page is not in the table',
        mistake: 'A page that may not be written is left out of the table',
        head: 'You chose A, but the entry has V.',
        text: 'The page holds the instructions, which the processor reads all the time. So its entry is valid. What it lacks is W.'},
      {value: 'B', label: 'W, for write', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The entry of the page of `total` has V, R, X and U, but no W. So the store traps into Linux. This page may not be written, so Linux ends the program.'},
      {value: 'C', label: 'U, because instructions belong to Linux',
        mistake: 'The instructions of a program belong to Linux, not to the program',
        head: 'You chose C, but the entry has U.',
        text: 'The instructions belong to the program, so the entry has U. What it lacks is W.'},
    ],
    none: {head: 'The entry lacks W.', text: 'The entry of the page of `total` has V, R, X and U, but no W. So the store traps into Linux. This page may not be written, so Linux ends the program.'},
  },
  run: 'Choose Run to line 5. Under Page table, read the bits of the entry for the address in `t0` here.',
  follow: 'Choose Step to go one line at a time from the start. Watch the entry of `total` here, and see the `sd` on line 6 break off the program.',
  why: [
    'In an entry, V says that it is valid. R lets the program read the page, W write it, and X run instructions from it. U says that the page belongs to the program.',
    'Linux takes these bits from the part of the program. A page of `.text` gets R and X but no W, so a program cannot change its own instructions by mistake. A page of `.data` may be read and written but not run. It can lack W before its first store. Then Linux gives W, and the store runs again, as in the program to fix.',
    'So the `sd` on line 6 caused a page fault. Linux saw that the page may not be written. It ended the program with a signal, a short message from Linux that here means a broken rule.',
    'In an entry, V is bit 0, R bit 1, W bit 2, X bit 3 and U bit 4. G marks a page that every program\'s table has, such as those of Linux. A and D say that the page was used and changed.',
  ],
  tries: ['Put the number -2147483648 in `t0` in place of the address of `total` here, and step to line 6. Linux keeps its own instructions there, in every program\'s table. Which bit is missing?'],
  takeaway: 'The bits of an entry say what the processor lets the program do with its page now. A store to a page that the program may not write breaks off the program.',
  fix: {
    goal: ['This program should add 1 to `visits` in memory. It breaks off.', {list: [
      'The memory at `visits` should hold 42',
      'The page also tries another number in `visits`',
    ]}],
    program: asm`
.text
.globl _start
_start:
    la t0, visits
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)

${ENDING}visits:
    .dword 41
`,
    memory: true,
    pages: ['visits'],
    expect: {memory: {visits: [42]}},
    again: [{name: 'another number', set: {visits: [9]}, expect: {memory: {visits: [10]}}}],
    hints: [
      {phase: 'crash', source: String.raw`\.data\b(?:(?!\.text\b)[\s\S])*_start:`, text: 'The instructions now stand in the part `.data` here. Its pages have no X, so the processor cannot run instructions there. Keep `.text` above `_start` here.'},
      {phase: 'crash', source: String.raw`_start:[\s\S]*\.data\b[\s\S]*\becall\b`, text: 'Some instructions now stand after the line `.data` here. Its pages have no X, so the processor cannot run instructions there. Put that line after the last `ecall` here.'},
      {phase: 'build', message: 'non-zero value in section', text: 'The part `.bss` holds only zeros, so it cannot start with 41. Choose the part for data that has numbers to start with.'},
      {phase: 'crash', source: String.raw`\.rodata[\s\S]*visits:`, text: 'The program broke off at the `sd` again. The part `.rodata` may be read but not written, so a store there breaks off too.'},
      {phase: 'crash', source: String.raw`^(?![\s\S]*\.(?:data|section\s+\.data)\b(?:(?!\.text\b|\.section\b)[\s\S])*visits:)`, text: 'The program broke off. The label `visits` stands among the instructions, in pages that the program may not write, so a store there breaks off. Put it in a part that the program may change.',
        more: 'A line `.data` before the label puts what follows into the part for data.'},
      {phase: 'memory', holds: {visits: [41]}, text: 'The memory at `visits` still holds 41. Does the program add 1 to the number, and store the sum at `visits` here?'},
      {phase: 'memory', text: 'The memory at `visits` should hold 1 more than at the start. Does the program still load it, add 1 and store it again?'},
      {phase: 'again', text: 'The memory at `visits` is right for 41 only. The page put another number there, and your program did not follow. Load it from memory.'},
    ],
    general: 'Put the label `visits` in the part for data, whose pages the program may write. A line `.data` before the label does that.',
    solution: {change: [['visits:', '.data\nvisits:']], why: 'Linux lets the program write a page of the part `.data` here, so the `sd` may store the new number there.'},
    pass: 'The memory at `visits` holds 1 more than before. The program may write its page now, because the label stands in `.data` here.',
  },
};
