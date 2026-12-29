// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, ENDLESS, PIN, SETUP} from './setup.mjs';

const main = (body, regs = ['t0', 't1']) => asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li ${regs[0]}, 0xd0000000 # SIO
    li ${regs[1]}, 1 << 25 # pin 25
${body}stop:
    j stop
${SETUP}`;

export default {
  id: 'light-on',
  title: 'Switch the LED on',
  objective: 'Make pin 25 an output and set it to 1, so that the LED of the Pico 2 comes on.',
  intro: [
    'A pin of the chip is a wire that a program can switch on and off. On the Pico 2, pin 25 goes to its green LED. A Pico 2 W has its LED elsewhere, so use a Pico 2.',
    'A part of the chip called SIO, short for single-cycle input and output, switches the pins. A store at one of its addresses changes a pin. The function `setup` in the second file gets pin 25 ready.',
  ],
  program: main(`    sw t1, 0x18(t0) # OUT_SET
    sw t1, 0x38(t0) # OE_SET
`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  board: true,
  runTo: {line: 7, file: 'main.s'},
  question: {
    file: 'main.s', line: 7,
    text: 'Line 7 sets bit 25 of SIO\u2019s output register. Is the LED on after line 7 has run?',
    choices: [
      {value: 'A', label: 'No, it is off', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The output bit of pin 25 is 1, but the pin is not an output yet. Line 8 makes it one.'},
      {value: 'B', label: 'Yes, it is on',
        mistake: 'Setting the output bit drives the pin',
        head: 'You chose B, but the LED is off.',
        text: 'Line 7 sets the bit that pin 25 would show. The pin shows it only once it is an output, and line 8 makes it one.'},
      {value: 'C', label: 'It is on, and line 8 turns it off',
        mistake: 'A second store to the pin undoes the first',
        head: 'You chose C, but the LED is still off after line 7.',
        text: 'Pin 25 is not an output yet, so the LED stays off. Line 8 makes the pin an output, and then the LED comes on.'},
    ],
    none: {head: 'The LED is off after line 7, as in A.', text: 'Pin 25 is not an output yet. Line 8 makes it one.'},
  },
  run: 'Choose Run to line 7. The panel The board shows the LED, and the stores to the chip so far.',
  follow: 'Step starts again from the first line, and `setup` comes first. Choose Step until line 8 of `main.s` has run, and watch the LED in the panel.',
  why: [
    'SIO has a register with a bit for each pin, at 0xd0000010. A bit there is what its pin shows, as 1 or 0. That is the output register.',
    'A second register, at 0xd0000030, says which pins are outputs at all. That is the output enable register, OE for short.',
    'Line 7 sets bit 25 of the output register. Pin 25 is not an output yet, so the LED stays off. Line 8 sets bit 25 of OE, and the LED comes on.',
    'The chip\u2019s datasheet calls a pin GPIO, short for general-purpose input and output. So its names for these registers start with GPIO.',
    {head: 'A register to set bits'},
    'A store at 0xd0000018 does not write over the whole output register. It sets the bits that are 1 in the stored number, and leaves the others. 0xd0000038 does the same for OE.',
    {table: {head: ['Address', 'Register', 'What a store does'], rows: [
      ['0xd0000010', 'GPIO_OUT', 'writes every bit'],
      ['0xd0000018', 'GPIO_OUT_SET', 'sets bits'],
      ['0xd0000020', 'GPIO_OUT_CLR', 'clears bits'],
      ['0xd0000038', 'GPIO_OE_SET', 'sets bits of OE'],
    ]}},
  ],
  tries: ['Swap lines 7 and 8, and run the program again. After which line is the LED on now?'],
  takeaway: 'A pin shows its bit of the output register only while its bit of OE is 1. The register at 0xd0000018 sets bits, and leaves the others.',
  fix: {
    goal: ['The program makes pin 25 an output, but the LED stays off. Make the LED come on, and stay on.'],
    program: main(`    sw a1, 0x38(a0)
    sw a1, 0x20(a0)
`, ['a0', 'a1']),
    registers: ['a0', 'a1'],
    expect: {board: {led: true}},
    hints: [
      {phase: 'board', source: String.raw`^(?![^]*\b(?:li|la|lui|mv|addi|auipc)\s+t0\b[^]*#file setup\.s)[^]*\bsw\s+\w+\s*,\s*\w+\s*\(\s*t0\s*\)(?=[^]*#file setup\.s)`, text: 'A store in the main program takes its address from `t0` without setting it. The function `setup` changed that register. In this program, `a0` holds the address of SIO and `a1` holds the bit.'},
      {phase: 'board', source: String.raw`^(?![^]*\b(?:li|la|lui|mv|addi|auipc)\s+t1\b[^]*#file setup\.s)[^]*\bsw\s+t1\s*,[^\n]*(?=[^]*#file setup\.s)`, text: 'A store in the main program stores `t1` without setting it. The function `setup` left 0x100 in that register. In this program, `a1` holds the bit.'},
      {phase: 'board', source: String.raw`\bli\s+a1\s*,\s*1\s*<<\s*(?!25\b)\d+`, text: 'The register `a1` holds the bit of another pin. Pin 25 needs bit 25: the number 1 shifted left 25 places.'},
      {phase: 'board', source: String.raw`\bli\s+a1\s*,\s*25\b`, text: 'The register `a1` holds the number 25, but each store needs bit 25 set: the number 1 shifted left 25 places.'},
      {phase: 'board', board: {oe25: false}, text: 'Pin 25 is not an output now. Keep the `sw` that stores at 0xd0000038, which sets bit 25 of OE.'},
      {phase: 'board', source: String.raw`0x20\s*\(\s*a0\s*\)`, text: 'The second `sw` stores at 0xd0000020, which clears bits of the output register. So pin 25 shows 0. Which address sets bits there?',
        more: 'Make the second `sw` store at 0x18 past the address that `a0` holds, not at 0x20. That sets bit 25 of the output register.'},
      {phase: 'board', board: {out25: false}, text: 'Pin 25 is an output, but its bit of the output register is 0. Set that bit with a store at 0xd0000018.'},
      PIN.reset, PIN.sio, PIN.iso,
      ENDLESS,
      CRASH,
    ],
    general: 'Pin 25 should be an output, and its bit of the output register should be 1.',
    solution: {change: [['    sw a1, 0x20(a0)\n', '    sw a1, 0x18(a0)\n']], why: 'The store at 0xd0000018 sets bit 25 of the output register, so pin 25 shows 1 and the LED is on.'},
    pass: 'Pin 25 is an output and shows 1, so the LED is on.',
  },
};
