// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'linker-script',
  title: 'Where the linker puts each part',
  objective: 'Read a linker script, and place a part of the program at an address.',
  intro: [
    'A file whose name ends in `.ld` is a linker script. It tells the linker at which address each part of the program starts. Here the file `place.ld` is that script.',
    'In the script a dot stands for the address where the next part goes. The line `.data` and its braces say: put the parts `.data` of all files here.',
  ],
  program: asm`
#file main.s
.data
count:
    .dword 3
.text
.globl _start
_start:
    la t0, count
    ld t1, 0(t0)
${ENDING}#file place.ld
SECTIONS
{
  . = 0x20000;
  .text : { *(.text) }
  . = 0x30000;
  .data : { *(.data) }
}
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  inspect: 'segments',
  question: {
    file: 'main.s', line: 7, until: 'end',
    text: 'What does `t0` hold when line 7 of `main.s` has run?',
    choices: [
      {value: 'A', label: '0x30000', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The script puts the part `.data` at 0x30000, and `count` is the first number in it.'},
      {value: 'B', label: '0x10000 and a little more, as in every program so far',
        mistake: 'A program always starts at the same address',
        head: 'You chose B, but `t0` holds 0x30000.',
        text: 'Without a script the linker uses addresses of its own. This script puts the part `.data` at 0x30000, and `count` is the first number in it.'},
      {value: 'C', label: '0, because `count` is the first number of the part',
        mistake: 'The address of a label is its place in its part',
        head: 'You chose C, but `t0` holds 0x30000.',
        text: 'The place of `count` in its part is 0, but the part itself starts at 0x30000. The script put it there.'},
    ],
    none: {head: 'The register `t0` holds 0x30000, as in A.', text: 'The script puts the part `.data` at 0x30000, and `count` is the first number in it.'},
  },
  run: 'Choose Run. The page shows the registers in hexadecimal, and what Linux loads.',
  follow: 'Choose Step until the program ends. Each time, the page says which line of which file ran.',
  why: [
    'Line 3 of the script sets the dot to 0x20000, so the part `.text` of the program starts there. Line 5 sets the dot to 0x30000 for the part `.data` and `count` is at the start of it.',
    'The table shows two pieces that Linux loads, at 131072 and 196608. These are 0x20000 and 0x30000 written in decimal. The piece with the instructions may be read and run, and the piece with `count` may be read and written.',
    {head: 'What a script can and cannot do'},
    'A script is useful when a part has to be at a fixed address, as on a small board without Linux. This course builds a program only when every part lies from 0x10000 up to 0x40000000. So a part outside these addresses stops the build here.',
  ],
  tries: ['Change 0x30000 on line 5 of the script to 0x24000. Then run again. What does `t0` hold now?'],
  takeaway: 'A linker script says where each part goes. In a script the dot is the address for the next part.',
  fix: {
    goal: ['The data part should start at 0x28000. So at the end `t0` should hold 0x28000, and `t1` the number 12. The program does not build. Change the file `place.ld` only.'],
    program: asm`
#file main.s
.data
size:
    .dword 12
.text
.globl _start
_start:
    la t0, size
    ld t1, 0(t0)
${ENDING}#file place.ld
SECTIONS
{
  . = 0x20000;
  .text : { *(.text) }
  . = 0x20000;
  .data : { *(.data) }
}
`,
    registers: ['t0', 't1'],
    expect: {t0: 0x28000, t1: 12},
    again: [{name: 'number', set: {size: [-5]}, expect: {t0: 0x28000, t1: -5}}],
    hints: [
      {phase: 'build', message: 'overlaps', text: 'The linker says that two parts overlap: the script puts the data part where the code part already is. Look at the dot before `.data` in the script.'},
      {phase: 'registers', regs: {t1: 12}, text: 'The program builds now, but `size` is at another address. Look at which address the script gives the part `.data` and compare it with the goal.'},
      {phase: 'crash', text: 'The program broke off. The goal changes only the script `place.ld` here. So put the file `main.s` back as it was.'},
      {phase: 'build', message: 'place\\.ld', text: 'The script cannot be read now. Keep its lines as they were, and change only the address of the part `.data` there.'},
    ],
    general: 'The script should put the part `.data` at 0x28000. Look at the dot before `.data` in the script.',
    solution: {change: [['  . = 0x20000;\n  .data', '  . = 0x28000;\n  .data']], why: 'The dot before `.data` is the address where the linker puts that part, so `size` is at 0x28000.'},
    pass: 'The script now puts the part `.data` at 0x28000, after the part `.text` of the program. The page also tried another number.',
  },
};
