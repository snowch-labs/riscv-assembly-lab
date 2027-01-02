// SPDX-License-Identifier: MIT
// The third step: clear ISO, bit 8 of pin 25's pad register in PADS_BANK0, and keep its other bits. A reset leaves the
// pad at 0x116: ISO, a drive of 4 mA, the pull-down and the Schmitt trigger. The Pico SDK's gpio_set_function does
// this step and the one before together (pico-sdk, hardware_gpio).
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';
import {FUNCTION, RELEASE, setup} from './steps.mjs';

export default {
  id: 'pad-iso',
  title: 'Unlock the pad',
  objective: 'Clear one bit of a register and keep the others, so that a pin\u2019s pad is no longer cut off from the chip.',
  intro: [
    'Each pin has a pad, the part at the edge of the chip that meets the wire. After a reset, a bit called ISO cuts the pad off from the chip, so that the pin stays as it was.',
    'The pad of pin 25 has its register 0x68 bytes past PADS_BANK0. ISO is bit 8, with the value 0x100.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0x40038000 # PADS
    lw t1, 0x68(t0) # GPIO25
    li t2, 0x100 # ISO
    not t2, t2
    and t1, t1, t2
    sw t1, 0x68(t0)
    lw a0, 0x68(t0)
stop:
    j stop
${setup(RELEASE, FUNCTION)}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2', 'a0'],
  hex: true,
  board: {own: true},
  question: {
    file: 'main.s', line: 11, until: 'end',
    text: 'After a reset the pad register holds 0x116. What does `a0` hold after line 11 loads it back?',
    choices: [
      {value: 'A', label: '0x16', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The `and` clears bit 8 alone, so 0x100 goes, and the other bits of 0x116 stay.'},
      {value: 'B', label: '0x100',
        mistake: 'An `and` with a mask keeps only the bit of the mask',
        head: 'You chose B, but `a0` holds 0x16.',
        text: 'The `not` turns the mask round: every bit is 1 but bit 8. So the `and` keeps every bit but ISO.'},
      {value: 'C', label: '0',
        mistake: 'A store of a register clears the bits that the program did not name',
        head: 'You chose C, but `a0` holds 0x16.',
        text: 'The store writes all 32 bits of `t1` back. That register still holds the other bits of the pad, as the load gave them.'},
    ],
    none: {head: 'The register `a0` holds 0x16, as in A.', text: 'The `and` clears bit 8 alone, and the other bits of 0x116 stay.'},
  },
  run: 'Choose Run. Then read what the panel says about the LED.',
  follow: 'Choose Step until line 11 has run. Watch `t2` after the `not` there.',
  why: [
    'Line 6 loads the pad register: 0x116. Lines 7 and 8 make a mask with every bit on but bit 8. Line 9 clears bit 8 with `and` and keeps the others.',
    'Line 10 stores the pad back without ISO. The other bits set the pad\u2019s strength and its pull-down, and they stay as they were.',
    'The LED is still off, because pin 25 is not an output yet. That is the last step, in the next lesson.',
    {head: 'Load, change, store'},
    'As with RESET in lesson {out-of-reset}, to change one bit of a register, load it, change the bit, and store it back. A store of a number in full changes all 32 bits.',
    {head: 'In C'},
    'With the Pico SDK, one call does this step and the one before it. It chooses the function and clears ISO, and it also lets the pad\u2019s input in.',
    {code: 'gpio_set_function(25,\n    GPIO_FUNC_SIO);'},
  ],
  tries: ['Take out the `not` on line 8, and run again. What does `a0` hold now, and is the pad still cut off?'],
  takeaway: 'To clear one bit of a register, load it, `and` it with a mask where only that bit is 0, and store it back.',
  fix: {
    goal: [
      'The program should clear ISO in pin 25\u2019s pad, and keep every other bit of the pad as it is.',
      'The panel says that the pad is still cut off. Change the one bit as the goal asks.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a1, 0x40038000 # PADS
    li a2, 0x100 # ISO
    lw a3, 0x68(a1) # GPIO25
    or a3, a3, a2
    sw a3, 0x68(a1)
stop:
    j stop
${setup(RELEASE, FUNCTION)}`,
    registers: ['a2', 'a3'],
    expect: {board: {pad25: 0x16, func25: 5}},
    hints: [
      {phase: 'board', board: {iso25: true}, source: String.raw`\bor\s+a3\s*,\s*a3\s*,\s*a2\b`, text: 'An `or` with 0x100 sets bit 8, and ISO was on already. To clear the bit, use `and` with a mask where only bit 8 is 0.'},
      {phase: 'board', board: {iso25: true}, text: 'The pad of pin 25 is still cut off, so bit 8 is still on. Clear it with `and` and a mask where only bit 8 is 0.'},
      {phase: 'board', board: {iso25: false}, text: 'ISO is off, but the store changed other bits of the pad too, such as its pull-down. Load the pad, clear bit 8 alone, and store it back.'},
      {phase: 'board', text: 'The pad of pin 25 should lose ISO and keep its other bits. Keep `setup.s` as it is, and change only bit 8 here.'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep `setup.s` as it is, and call `setup` first.'},
      ...ENDS,
    ],
    general: 'Turn the mask round with `not` so that only bit 8 is 0. Then clear the bit with `and` in place of `or` there.',
    solution: {change: [['    or a3, a3, a2\n', '    not a2, a2\n    and a3, a3, a2\n']], why: 'The `and` with a mask where only bit 8 is 0 clears ISO, and keeps every other bit of the pad.'},
    pass: 'The pad of pin 25 is no longer cut off, and its other bits are as they were.',
  },
};
