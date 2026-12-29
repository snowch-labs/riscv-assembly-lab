// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';

// The script of 21.5: names for the start and the end of .bss.
const BSS = `ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  . = ALIGN(8);
  .bss : {
    bss_start = .;
    *(.bss)
    bss_end = .;
  }
}
`;

export default {
  id: 'clear-bss',
  title: 'Memory that nobody cleared',
  objective: 'Clear the part `.bss` in the start code, from one label of the script to another.',
  intro: [
    'The part `.bss` holds numbers that start at 0, such as counters. Its bytes are not in the file, because they are all 0.',
    'On Linux, Linux cleared them before the program began. Here nothing runs before the program.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, count
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
${OFF}
.bss
count:
    .zero 8
#file link.ld
ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  . = ALIGN(8);
  .bss : { *(.bss) }
}
`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  memory: {count: 'numbers', total: 'numbers'},
  question: {
    file: 'main.s', line: 6, until: 'end',
    text: 'The counter `count` is in the part `.bss` here. What does `t1` hold when line 6 has run?',
    choices: [
      {value: 'A', label: 'A large number that nobody chose, plus 1', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Nothing cleared the 8 bytes of `count` here. They hold left-over bits, and line 6 adds 1 to them.'},
      {value: 'B', label: '1',
        mistake: 'Memory always starts at 0',
        head: 'You chose B, but `t1` holds a large number.',
        text: 'Linux used to clear `.bss` for a program. Here nothing did, so `count` holds left-over bits, and line 6 adds 1 to those.'},
      {value: 'C', label: '0, because the `.zero` line puts zeros there',
        mistake: 'A line of zeros writes zeros into memory when the program starts',
        head: 'You chose C, but `t1` holds a large number.',
        text: 'In `.bss` the `.zero` line only makes room. The zeros are not in the file, so nothing puts them in memory.'},
    ],
    none: {head: 'The register `t1` holds a large number, as in A.', text: 'Nothing cleared the 8 bytes of `count` here. They hold left-over bits, and line 6 adds 1 to them.'},
  },
  run: 'Choose Run. The page shows the registers in hexadecimal.',
  follow: 'Choose Step until the program ends. Watch `t1` when line 5 runs.',
  why: [
    'Line 5 loads the 8 bytes of `count` from memory. No program wrote them, so they hold the bits that memory had at the start. Line 6 adds 1 to that.',
    'Memory on a real board holds such left-over bits after it is switched on. This machine fills it in the same way, with other bits on other runs that the page checks.',
    'QEMU clears `.bss` when it loads a file, so there this fault would stay hidden.',
    {head: 'Clear it first'},
    'The start code clears `.bss` before anything uses it. A script can name the start and the end of the part, with a dot before and after its files:',
    {code: '  . = ALIGN(8);\n  .bss : {\n    bss_start = .;\n    *(.bss)\n    bss_end = .;\n  }'},
    'The line with `ALIGN` moves the dot on to a multiple of 8, so each store of 8 bytes is aligned, as a board needs. A loop then stores 0 at every 8 bytes from `bss_start` up to `bss_end` there.',
  ],
  tries: [{text: 'Put this line before line 5. Then run again. What does `t1` hold now?', code: '    sd x0, 0(t0)'}],
  takeaway: 'Without an operating system nothing clears `.bss` for a program. The start code stores 0 from the script\u2019s label at its start up to the label at its end.',
  fix: {
    goal: ['At the end `count` should hold 1 and `total` 5. The start code clears memory, but not all of `.bss` yet. Make it clear from `bss_start` up to `bss_end` there.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, bss_start
    addi t1, t0, 8
clear:
    bgeu t0, t1, cleared
    sd x0, 0(t0)
    addi t0, t0, 8
    j clear
cleared:
    la t0, count
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
    la t0, total
    ld t1, 0(t0)
    addi t1, t1, 5
    sd t1, 0(t0)
${OFF}.bss
count:
    .zero 8
total:
    .zero 8
#file link.ld
${BSS}`,
    registers: ['t0', 't1'],
    expect: {memory: {count: [1], total: [5]}},
    again: [],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'memory', source: String.raw`addi\s+t1\s*,\s*t0\s*,\s*\d+`, text: 'The loop stops a fixed number of bytes after `bss_start` so it does not clear both counters. One keeps its left-over bits. Where should the loop stop?',
        more: 'In place of the `addi` before the loop, put the address of `bss_end` in that register instead.'},
      {phase: 'start', text: 'Nearly. The page tried other left-over bits, and then one number was wrong. Does the loop clear every byte from `bss_start` up to `bss_end`?'},
      {phase: 'memory', text: 'A counter does not hold its number. Does the loop clear every byte from `bss_start` up to `bss_end` first, before the counters are used?'},
      {phase: 'pass', source: String.raw`addi\s+t1\s*,\s*t0\s*,\s*16\b`, text: 'That works for these two counters. A loop up to `bss_end` stays right when `.bss` gets another counter, so programs use the label.'},
      {phase: 'endless', text: 'The loop does not end now. It should stop when `t0` reaches the address in `t1` and go round only before that.'},
      FAULTS.at(-1),
    ],
    general: 'The loop should clear all of `.bss` here. It goes from `bss_start` up to `bss_end` in steps of 8 bytes.',
    solution: {change: [['    addi t1, t0, 8\n', '    la t1, bss_end\n']], why: 'The script names the end of `.bss` for the loop, so the loop clears every byte of it, however many counters it holds.'},
    pass: 'The start code now clears all of `.bss` first, so both counters start at 0. The page also tried other left-over bits in memory.',
  },
};
