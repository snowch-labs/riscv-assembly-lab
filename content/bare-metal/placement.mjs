// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';

export default {
  id: 'placement',
  title: 'Where the program starts',
  objective: 'Put the code where the machine has memory, and find where `_start` is.',
  intro: [
    'This machine has no Linux to load the program. The file `link.ld` tells the linker where in memory the code goes.',
    'The machine begins at the label `_start` in the file. Line 4 puts the address of that label in a register.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, _start
    li t1, 0x10000000
    li t2, 65
    sb t2, 0(t1)
${OFF}#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  question: {
    file: 'main.s', line: 4, until: 'end',
    text: 'What does `t0` hold when line 4 has run?',
    choices: [
      {value: 'A', label: '0x80000000', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The script puts the part `.text` at 0x80000000, and `_start` is its first line.'},
      {value: 'B', label: '0x10000 and a little more, as for a program on Linux',
        mistake: 'A program is always at the same address',
        head: 'You chose B, but `t0` holds 0x80000000.',
        text: 'On Linux the linker chose the address. Here the script puts the part `.text` at 0x80000000, where the memory is.'},
      {value: 'C', label: '0, because the program is the first thing in memory',
        mistake: 'Memory starts at address 0',
        head: 'You chose C, but `t0` holds 0x80000000.',
        text: 'This machine has no memory at address 0. Its memory starts at 0x80000000, and the script puts the code there.'},
    ],
    none: {head: 'The register `t0` holds 0x80000000, as in A.', text: 'The script puts the part `.text` at 0x80000000, and `_start` is its first line.'},
  },
  run: 'Choose Run. The page shows the registers in hexadecimal.',
  follow: 'Choose Step until the program ends. Each time, the page says which line ran.',
  why: [
    'Line 4 of the script sets the dot to 0x80000000, and line 5 puts the code of all files there. So `_start` is at 0x80000000.',
    'Programs on Linux started near 0x10000, because the linker\u2019s own script chose that place. A board needs a script that knows its memory. Its memory is at fixed addresses, so the program must be built for them.',
    {head: 'Where the machine begins'},
    'Line 1 of the script names `_start` as the first instruction, with the word `ENTRY` there. The file keeps its address. The machine begins there. Without that line it would begin at the first byte of `.text` instead.',
    'On a real board a small program of its own, the boot ROM, runs first. It jumps to a fixed address, or to one that the board\u2019s image names.',
  ],
  tries: ['Change 0x80000000 on line 4 of the script to 0x80001000. Then run again. What does `t0` hold now?'],
  takeaway: 'Without an operating system, the linker script puts the program at the addresses where the machine has memory.',
  fix: {
    goal: ['The program sends the letter at `letter` in memory, but it does not build. Change the file `link.ld` only, so that the part `.data` starts at 0x80001000. Then `t0` holds that address at the end.', 'Output should show exactly this:', {code: 'Z'}],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, letter
    lbu t2, 0(t0)
    li t1, 0x10000000
    sb t2, 0(t1)
${OFF}.data
letter:
    .byte 90
#file link.ld
ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  . = 0x10000;
  .data : { *(.data) }
}
`,
    registers: ['t0', 't1', 't2'],
    expect: {t0: 0x80001000, out: 'Z'},
    again: [{name: 'letter', set: {letter: {bytes: [89]}}, expect: {t0: 0x80001000, out: 'Y'}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'build', message: 'is at 0x10000:', text: 'The linker says that the part `.data` is at 0x10000, where this machine has no memory. Which address does the dot before `.data` give?',
        more: 'Set the dot before `.data` to 0x80001000, as the goal says.'},
      {phase: 'build', message: 'overlap', text: 'The linker says that two parts overlap: the script puts the part `.data` where the code already is. Look at the dot before `.data` in the script.'},
      {phase: 'build', message: 'must lie from 0x80000000', text: 'A part is still outside the memory, which runs from 0x80000000 for 1 MB. Look at both dots in the script.'},
      {phase: 'build', message: 'link\\.ld', text: 'The script cannot be read now. Keep its lines as they were, and change only the address after the dot before `.data` there.'},
      {phase: 'registers', wrong: ['t0'], text: 'The program runs now, but the part `.data` is not at 0x80001000. Look at the address that the dot before `.data` gives.'},
      {phase: 'crash', text: 'The machine stopped at a fault. The goal changes only the script, so put the file `main.s` back as it was.'},
      FAULTS.at(-1),
    ],
    general: 'The part `.data` must lie where the machine has memory, at 0x80001000. Look at the dot before `.data` in the script. Output should show exactly this:',
    solution: {change: [['  . = 0x10000;', '  . = 0x80001000;']], why: 'The dot before `.data` is where the linker puts that part, and 0x80001000 is inside the memory, after the code.'},
    pass: 'The script now puts the part `.data` at 0x80001000, inside the memory and after the code. The page also tried another letter.',
  },
};
