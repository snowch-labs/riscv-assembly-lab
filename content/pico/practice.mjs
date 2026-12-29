// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, ENDLESS, RELEASE} from './setup.mjs';

export default {
  id: 'any-pin',
  title: 'A function for any pin',
  objective: 'Write one function that gets any pin ready as an output and sets it to 1, from the pin\u2019s number.',
  intro: [
    'Each pin has its own registers, at addresses that follow from its number. So one function can get any pin ready from its number in `a0` alone.',
  ],
  action: 'run',
  registers: ['a0', 't0', 't1'],
  hex: true,
  board: true,
  fix: {
    goal: [
      'Write the function `output` in the file `pins.s` of this program. It gets the pin in `a0` ready, and makes it an output that shows 1. With `sll` the 1 of a bit moves left by a number in a register. For pin n:',
      {list: [
        'Its control register in IO_BANK0 is at 0x40028004 + 8 \u00d7 n. Store 5 there, for SIO.',
        'Its pad is at 4 + 4 \u00d7 n in PADS_BANK0. Clear ISO, 0x100, through the copy at 0x4003b000.',
        'Its bit in SIO\u2019s registers is 1 shifted left n places. Set it at 0xd0000018 and at 0xd0000038.',
      ]},
      'The main program calls `output` for pin 25, so the LED comes on. The page also tries pin 16.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call release
    li a0, 25
    call output
stop:
    j stop
#file pins.s
# Make pin a0 an output that
# shows 1.
.text
.globl output
output:
    # Your code here
    ret
#file setup.s
# Release the parts of the pins.
.text
.globl release
release:
${RELEASE}    ret
`,
    registers: ['a0', 't0', 't1'],
    maxSteps: 20000,
    expect: {board: {on: 1 << 25}},
    again: [{name: 'pin 16', register: 'a0', from: 25, to: 16, expect: {board: {on: 1 << 16}}}],
    hints: [
      {phase: 'board', board: {on: 0, sio25: false}, text: 'Pin 25\u2019s function is not SIO yet. Store 5 at 0x40028004 + 8 \u00d7 n, which is 0x400280cc for pin 25.',
        more: 'Shift `a0` left by 3 to get 8 \u00d7 n, and add it to 0x40028004 in another register. Store 5 at the sum.'},
      {phase: 'board', board: {on: 0, iso25: true}, text: 'Pin 25\u2019s pad still cuts it off. Store 0x100 at 0x4003b004 + 4 \u00d7 n, the copy of the pad that clears bits.',
        more: 'Shift `a0` left by 2 to get 4 \u00d7 n, and add it to 0x4003b004. Store 0x100 at the sum.'},
      {phase: 'board', board: {on: 0, oe25: false}, text: 'Pin 25 is ready, but bit 25 of OE is 0. Set bit n at 0xd0000038, with a 1 that moves left by the pin\u2019s number as it came in.'},
      {phase: 'board', board: {on: 0}, text: 'Pin 25 is an output, but it shows 0. Set bit n at 0xd0000018 too. With `sll` the 1 moves left by the number in `a0` as it is.'},
      {phase: 'board', board: {on: {atLeast: 1}}, text: 'A pin is on, but not pin 25. The main program should pass 25 in `a0` to the function, which should use that number as it came in.'},
      {phase: 'again', text: 'The function works for pin 25 only. Work out each address and the bit from the number in `a0` and not from 25.'},
      ENDLESS,
      CRASH,
    ],
    general: 'For pin n the function stores 5 at 0x40028004 + 8 \u00d7 n, and 0x100 at 0x4003b004 + 4 \u00d7 n. It sets bit n at 0xd0000018 and 0xd0000038.',
    solution: {change: [['    # Your code here\n', `    li t0, 0x40028004 # CTRL 0
    slli t1, a0, 3
    add t0, t0, t1
    li t1, 5
    sw t1, 0(t0)
    li t0, 0x4003b004 # pad 0
    slli t1, a0, 2
    add t0, t0, t1
    li t1, 0x100 # ISO
    sw t1, 0(t0)
    li t0, 0xd0000000 # SIO
    li t1, 1
    sll t1, t1, a0
    sw t1, 0x18(t0) # OUT_SET
    sw t1, 0x38(t0) # OE_SET
`]], why: 'Each address and the bit come from the number in `a0` alone, so the same lines get any pin ready.'},
    pass: 'The function gets any pin ready from its number. The LED is on, and pin 16 worked too.',
  },
};
