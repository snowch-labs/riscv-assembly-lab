// SPDX-License-Identifier: MIT
// Where a program and its data are on the Pico 2: all of a build for the board is in flash, from 0x10000000, where a
// store cannot change it. A number that changes goes in SRAM, from 0x20000000, which holds left-over bytes at the start.
// The registers hold 32 bits, so an address fits in one register and `lw` and `sw` move a whole one.
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'program-lives',
  title: 'Where your program lives',
  objective: 'Say where the program and its data are kept on the Pico 2, and keep a number that changes in SRAM.',
  intro: [
    'The Pico 2 has two kinds of memory. Flash keeps the program while the power is off, and SRAM is fast memory that forgets it.',
    'Its two RISC-V cores have registers of 32 bits, not 64. So an address fits in 4 bytes, and `lw` moves a whole register.',
  ],
  program: asm`
.data
.balign 4
count: .word 7
.text
.globl _start
_start:
    auipc t0, 0
    la t1, count
    lw t2, 0(t1)
    mv t3, sp
stop:
    j stop
`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2', 't3'],
  hex: true,
  question: {
    line: 8, until: 'end',
    text: 'Line 8 puts the address of `count` in `t1` for the load. Where on the board is that word kept?',
    choices: [
      {value: 'A', label: 'In flash, beside the program', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The address in `t1` is 0x10001014, in flash. A build for the board puts its data there with the program.'},
      {value: 'B', label: 'In SRAM, where data can change',
        mistake: 'The data of a program are in memory that a store can change, as with Linux',
        head: 'You chose B, but `count` is in flash.',
        text: 'The address in `t1` is 0x10001014, in flash. Nothing copies the data to SRAM, so they stay with the program.'},
      {value: 'C', label: 'In the registers of the core',
        mistake: 'A word that a label names is kept in a register',
        head: 'You chose C, but `count` is in flash.',
        text: 'A label names an address in memory, and `t1` holds that address, 0x10001014. It is in flash, beside the program.'},
    ],
    none: {head: 'The word `count` is in flash, as in A.', text: 'The address in `t1` is 0x10001014, in flash, beside the program.'},
  },
  run: 'Choose Run. The page stops the program at its loop, and the registers show the addresses.',
  follow: 'Choose Step for each line. Watch which addresses go into the registers.',
  why: [
    'Line 7 puts its own address in `t0` with `auipc` and 0. The program starts at 0x10000000, the first byte of flash, where the board keeps your file.',
    'Lines 8 and 9 find `count` at 0x10001014, still in flash. A build for this board keeps its data in flash too, beside the program.',
    'Line 10 copies `sp` into `t3` for you to see. The board starts it at 0x20082000. That is the end of SRAM, so the stack grows down into SRAM.',
    {table: {head: ['Address', 'What is there'], rows: [
      ['0x00000000', 'The boot ROM, the chip\u2019s own program, which starts yours'],
      ['0x10000000', 'Flash: your program and its data. A store cannot change it'],
      ['0x20000000', 'SRAM, 520 KB, up to 0x20082000: for numbers that change'],
    ]}},
    {head: 'A store to flash'},
    'Flash keeps your program with no power, and changes only through a set of commands that this course leaves out. A store cannot change it.',
    'So a number that changes goes in SRAM. The model stops at a store to flash, to show the mistake. A board ignores the store and runs on, so the number never changes.',
    {head: 'SRAM at the start'},
    'Each time the power comes on, SRAM holds left-over bytes. A program stores a first number in a place of SRAM before it loads from there.',
    {head: 'On the board'},
    'Nothing shows on the board here, because no pin is ready yet. This page runs on the model alone, and chapter 24 gets the LED ready.',
    {head: '32 bits'},
    'Every address fits in a register of 32 bits. A `lw` loads a whole register and a `sw` stores one. This board has no instructions for 8 bytes.',
  ],
  tries: ['After line 9, add 1 to `t2` with `addi` there. Then store it back where `t1` points, and run the program. What does the page say?'],
  takeaway: 'Your program and its data are in flash, from 0x10000000, where a store cannot change them. A number that changes goes in SRAM, from 0x20000000.',
  fix: {
    goal: [
      'The program should add 5 to a total in memory, 3 times, and then load the total into `a0` at the end. It stops at its first store. Keep the total where a store can change it.',
      'The page also tries another number of rounds.',
    ],
    program: asm`
.data
.balign 4
total: .word 0
.text
.globl _start
_start:
    la t0, total
    li t1, 3 # rounds
more:
    lw t2, 0(t0)
    addi t2, t2, 5
    sw t2, 0(t0)
    addi t1, t1, -1
    bne t1, x0, more
    lw a0, 0(t0)
stop:
    j stop
`,
    registers: ['t0', 't2', 'a0'],
    expect: {a0: 15},
    again: [{name: 'rounds', register: 't1', from: 3, to: 2, expect: {a0: 10}}],
    hints: [
      {phase: 'crash', source: String.raw`\bla\s+t0\s*,\s*total\b`, text: 'The store at `total` stops the program. The word is in flash with the program, where a store cannot change it. Keep the total in SRAM instead.',
        more: 'Put the first address of SRAM, 0x20000000, in `t0` with `li` there. Then store 0 at that address before the loop.'},
      {phase: 'crash', text: 'A load or a store stops the program. Does `t0` hold an address in SRAM, from 0x20000000 up to 0x20082000?'},
      {phase: 'registers', source: String.raw`^(?![^]*\bsw\s+(?:x0|zero)\s*,)`, wrong: ['a0'], text: 'The total starts from the left-over bytes in SRAM, not from 0. Store 0 at the total\u2019s address before the loop.'},
      {phase: 'again', text: 'The total is right only for 3 rounds. Keep the loop, so that the program adds 5 once each round.'},
      {phase: 'registers', wrong: ['a0'], text: 'The register `a0` should hold the total that the loop kept in memory. Load it from the same address after the loop.'},
      ...ENDS,
    ],
    general: 'A store cannot change flash, where the program and its data are. Keep the total at an address in SRAM, and store 0 there first.',
    solution: {change: [['    la t0, total\n', '    li t0, 0x20000000 # SRAM\n    sw x0, 0(t0)\n']], why: 'The total is now at the first word of SRAM, which starts at 0, so each store changes it.'},
    pass: 'The total is in SRAM, where each store changes it, and `a0` holds it at the end.',
  },
};
