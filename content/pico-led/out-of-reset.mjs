// SPDX-License-Identifier: MIT
// The first step of four: IO_BANK0 and PADS_BANK0 out of reset, with a wait until RESET_DONE shows them ready. The
// boot ROM has let them go already, so the example's store changes nothing. The program to mend holds both in reset
// first, as a chip does when its power comes on, and then loads from PADS_BANK0 too soon.
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'out-of-reset',
  title: 'A part held in reset',
  objective: 'Let a part of the chip out of reset, and wait until it is ready before you use its registers.',
  intro: [
    'Pin 25, the LED, needs four steps before it lights. The first is that two parts are out of reset: IO_BANK0, for the pin, and PADS_BANK0, for its pad.',
    'The boot ROM let them go already. The Pico SDK still lets them go at the start of a program, so the program works however the chip started.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 0x40020000 # RESETS
    li t1, 0x240 # bits 6, 9
    lw t2, 0(t0) # RESET
    not t3, t1
    and t2, t2, t3
    sw t2, 0(t0) # let go
wait:
    lw t2, 8(t0) # RESET_DONE
    and t2, t2, t1
    bne t2, t1, wait
    li t0, 0x40028000 # IO_BANK0
    lw a0, 0xcc(t0) # GPIO25_CTRL
stop:
    j stop
`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2', 'a0'],
  hex: true,
  board: {own: true},
  question: {
    line: 15, until: 'end',
    text: 'Line 15 loads GPIO25_CTRL, whose low 5 bits choose the part that drives pin 25. What does `a0` hold when the program is at its loop?',
    choices: [
      {value: 'A', label: '0x1f', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'After a reset, the low 5 bits hold 31, which chooses no part at all. So nothing drives pin 25 yet.'},
      {value: 'B', label: '0',
        mistake: 'A register holds 0 after a reset',
        head: 'You chose B, but `a0` holds 0x1f.',
        text: 'Each register of a part starts at a value that the datasheet gives. For GPIO25_CTRL that is 31, which chooses no part.'},
      {value: 'C', label: '5',
        mistake: 'The boot ROM has got the LED ready for your program',
        head: 'You chose C, but `a0` holds 0x1f.',
        text: 'The boot ROM leaves pin 25 as a reset leaves it. Its function is 31, which chooses no part, until your program chooses one.'},
    ],
    none: {head: 'The register `a0` holds 0x1f, as in A.', text: 'After a reset, GPIO25_CTRL holds 31 in its low 5 bits, which chooses no part.'},
  },
  run: 'Choose Run. The page stops the program at its loop. The panel says why the LED is still off.',
  follow: 'Choose Step for each line. Watch `t2` in the loop at `wait` until both bits are on.',
  why: [
    'Lines 4 to 9 load RESET, clear bits 6 and 9, and store it back. The other parts stay as they were, because only those two bits change.',
    'A part needs a moment before it is ready. Lines 11 to 13 load RESET_DONE, 8 bytes past RESETS, until bits 6 and 9 are both on.',
    'Line 15 then reads GPIO25_CTRL in IO_BANK0. Its low 5 bits are 31, as after every reset: no part drives pin 25 yet.',
    {head: 'Why parts are held in reset'},
    'A part held in reset is switched off, and its registers go back to their first values. So a program starts each part from a known state, and parts it does not use cost no power.',
    'While a part is held in reset, its registers do not work. The model stops at a load or a store there. On a board, what such a load gives is not something to count on.',
    {head: 'On the board'},
    'Nothing shows yet, and the LED stays off. Three more steps come in the next lessons, and the panel names the next one that is missing.',
  ],
  tries: ['Take out the three lines of the loop at `wait` there, and run the program. Does it still reach its loop at the end?'],
  takeaway: 'A bit of 1 in RESET holds its part in reset. Clear the bit, and wait until RESET_DONE shows the part ready before you use it.',
  fix: {
    goal: [
      'The program holds both parts in reset, as a chip does when its power comes on, and then lets them go. It should put pin 25\u2019s pad register in `a0` at the end.',
      'It loads from PADS_BANK0 too soon, and the page stops there. Wait until both parts are ready.',
    ],
    program: asm`
.text
.globl _start
_start:
    li a1, 0x40020000 # RESETS
    li a2, 0x240 # bits 6, 9
    lw a3, 0(a1) # RESET
    or a3, a3, a2
    sw a3, 0(a1) # both held
    not a4, a2
    and a3, a3, a4
    sw a3, 0(a1) # let go
    li a1, 0x40038000 # PADS
    lw a0, 0x68(a1) # GPIO25
stop:
    j stop
`,
    registers: ['a0', 'a3'],
    expect: {a0: 0x116},
    // The board as the power leaves it, with both parts held: the program must let them go itself.
    again: [{name: 'held', held: true, expect: {a0: 0x116}}],
    hints: [
      {phase: 'crash', source: String.raw`\b8\(\s*a1\s*\)`, text: 'The loop ends before both parts are ready. RESET_DONE has a bit of 1 for each part that is ready, so go round while bits 6 and 9 are not both on.'},
      {phase: 'crash', source: String.raw`\blw\s+\w+\s*,\s*0\(\s*a1\s*\)[^]*\blw\s+\w+\s*,\s*0\(\s*a1\s*\)`, text: 'RESET shows the bits as cleared at once, before the parts are ready. Wait on RESET_DONE instead, 8 bytes past RESETS.'},
      {phase: 'crash', text: 'The load from PADS_BANK0 comes before the part is ready. Before it, wait in a loop until RESET_DONE, 8 bytes past RESETS, has bits 6 and 9 on.'},
      {phase: 'endless', text: 'The loop never ends. Does it load RESET_DONE each time round, keep bits 6 and 9 with `and` and compare with 0x240?'},
      {phase: 'registers', wrong: ['a0'], text: 'The register `a0` should hold the pad register of pin 25, loaded from 0x68 past PADS_BANK0 after the wait.'},
      {phase: 'again', text: 'When the board starts with both parts held in reset, the page stops at the load. Hold them and let them go as given, and then wait.'},
      ...ENDS,
    ],
    general: 'After the store that lets the parts go, load RESET_DONE from 8 bytes past RESETS. Keep bits 6 and 9, and go round until both are on.',
    solution: {change: [['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a3, 8(a1) # RESET_DONE\n    and a3, a3, a2\n    bne a3, a2, ready\n']], why: 'The loop goes round until RESET_DONE shows both parts ready, so the load from PADS_BANK0 comes after that.'},
    pass: 'The program waits until both parts are ready, and then reads the pad of pin 25.',
  },
};
