// SPDX-License-Identifier: MIT
// More practice: put the LED out without a store to GPIO_OUT, by making pin 25 no output again with GPIO_OE_CLR (0x40
// past SIO). Its output bit stays 1. (Not by setting ISO again: the RP2350's pads latch their state while isolated.)
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';
import {FUNCTION, OUTPUT, PAD, RELEASE, setup} from './steps.mjs';

export default {
  id: 'practice',
  title: 'Put the LED out another way',
  objective: 'Put the LED out by undoing one step of the set-up, with the copy of a register that clears bits.',
  intro: ['The LED needs every one of the four steps. Here the program lights the LED, and then puts it out without any store to GPIO_OUT: pin 25 stops being an output.'],
  action: 'run',
  registers: ['a1', 'a2'],
  hex: true,
  board: {own: true, see: 'The green LED next to the USB socket stays dark, though the output bit of pin 25 is 1.'},
  fix: {
    goal: [
      'After the LED is lit, make pin 25 no output again, with one store that keeps the other bits of GPIO_OE. Then the LED goes off, and GPIO_OUT stays as it is.',
      'The program stores the mask of pin 25 at GPIO_OE, but the LED stays on.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a1, 0xd0000000 # SIO
    li a2, 1 << 25
    sw a2, 0x18(a1) # sets
    sw a2, 0x30(a1) # GPIO_OE
stop:
    j stop
${setup(RELEASE, FUNCTION, PAD, OUTPUT)}`,
    expect: {board: {led: false, oe25: false, out25: true}},
    hints: [
      {phase: 'board', board: {oe25: true}, source: String.raw`\bsw\s+a2\s*,\s*0x30\(\s*a1\s*\)`, text: 'A store of the mask at GPIO_OE writes bit 25 as 1, as it was. Use the copy of GPIO_OE that clears the bits of the mask.'},
      {phase: 'board', board: {out25: false}, text: 'The LED is off because its output bit is 0. Keep GPIO_OUT as it is, and make the pin no output instead.'},
      {phase: 'board', board: {oe25: true}, text: 'Pin 25 is still an output. GPIO_OE_CLR, 0x40 past SIO, clears the bits of a mask.'},
      {phase: 'board', text: 'Pin 25 should be no output, with its output bit still 1. Clear its bit with a store at GPIO_OE_CLR.'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep `setup.s` as it is, and call `setup` first.'},
      ...ENDS,
    ],
    general: 'GPIO_OE_CLR, 0x40 past SIO, clears the bits of the mask in GPIO_OE. Store the mask of pin 25 there.',
    solution: {change: [['    sw a2, 0x30(a1) # GPIO_OE\n', '    sw a2, 0x40(a1) # OE_CLR\n']], why: 'A store at GPIO_OE_CLR clears bit 25 alone, so pin 25 is no output and the LED goes out.'},
    pass: 'The LED is out, with its output bit still 1. Pin 25 is simply no output now.',
  },
};
