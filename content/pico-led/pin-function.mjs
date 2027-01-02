// SPDX-License-Identifier: MIT
// The second step: pin 25 gets function 5, SIO, in its CTRL register in IO_BANK0. Each pin has 8 bytes there, STATUS
// and then CTRL, so pin n's CTRL is at 8n + 4. The LED stays off, because the pad is still cut off (the next lesson).
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';
import {RELEASE, setup} from './steps.mjs';

export default {
  id: 'pin-function',
  title: 'Choose what drives the pin',
  objective: 'Choose which part of the chip drives a pin, with a store to the pin\u2019s register in IO_BANK0.',
  intro: [
    'Many parts of the chip can drive pin 25. A number in the pin\u2019s register GPIO25_CTRL chooses one. For SIO, the part that a core drives pins with, it is 5.',
    'The file `setup.s` holds what you wrote in lesson {out-of-reset}. The main program calls it first.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0x40028000 # IO_BANK0
    li t1, 5 # SIO
    sw t1, 0xcc(t0) # GPIO25_CTRL
    lw a0, 0xcc(t0)
stop:
    j stop
${setup(RELEASE)}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 'a0'],
  hex: true,
  board: {own: true},
  question: {
    file: 'main.s', line: 7, until: 'end',
    text: 'Line 7 gives pin 25 to SIO. What does the LED do when the program is at its loop?',
    choices: [
      {value: 'A', label: 'It stays off', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Pin 25 has its function now, but two steps are still missing. The panel names the next one.'},
      {value: 'B', label: 'It comes on',
        mistake: 'A pin drives the LED as soon as SIO has it',
        head: 'You chose B, but the LED stays off.',
        text: 'Pin 25 has its function now, but its pad is still cut off from it. The panel says so.'},
      {value: 'C', label: 'The page stops at the store',
        mistake: 'A store to a part faults until the pin is set up',
        head: 'You chose C, but the store works, and the LED stays off.',
        text: 'IO_BANK0 is out of reset, so its registers work. The LED needs two more steps.'},
    ],
    none: {head: 'The LED stays off, as in A.', text: 'Pin 25 has its function now, but two steps are still missing.'},
  },
  run: 'Choose Run. Then read what the panel says about the LED.',
  follow: 'Choose Step until line 7 has run. The panel lists the store, and what the LED still needs.',
  why: [
    'IO_BANK0 has 8 bytes for each pin: GPIO_STATUS, which only reads, and then GPIO_CTRL. So pin 25\u2019s CTRL is 25 \u00d7 8 + 4 = 204 bytes past IO_BANK0, 0xcc.',
    'Line 7 stores 5 in its low 5 bits. Line 8 loads it back, so `a0` holds 5. SIO may drive pin 25 now.',
    'The LED stays off, because the pin\u2019s pad is still cut off from the chip. That is the next lesson.',
    {table: {head: ['Function', 'The part that drives the pin'], rows: [
      ['1 to 4', 'SPI, the serial port, I2C and PWM'],
      ['5', 'SIO, which the cores drive pins with'],
      ['31', 'None: the pin is joined to no part. So a reset leaves it'],
    ]}},
  ],
  tries: ['Change the 5 on line 6 to 4, and run again. What does the panel say about pin 25 now?'],
  takeaway: 'The low 5 bits of a pin\u2019s GPIO_CTRL choose the part that drives it. Pin n\u2019s CTRL is 8n + 4 bytes past IO_BANK0, and 5 is SIO.',
  fix: {
    goal: [
      'Pin 25 should get function 5, SIO. The program puts the address where pin 25\u2019s 8 bytes start in `a1` and stores 5 there.',
      'The panel says that pin 25 still has function 31. Store the 5 where it counts.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a1, 0x400280c8 # pin 25
    li a2, 5 # SIO
    sw a2, 0(a1)
stop:
    j stop
${setup(RELEASE)}`,
    registers: ['a1', 'a2'],
    expect: {board: {func25: 5}},
    hints: [
      {phase: 'board', board: {func25: 31}, source: String.raw`\bsw\s+a2\s*,\s*0\(\s*a1\s*\)`, text: 'The store goes to GPIO25_STATUS, the first 4 of pin 25\u2019s 8 bytes, which only reads. GPIO25_CTRL comes 4 bytes after it.'},
      {phase: 'board', board: {func25: 31}, text: 'Pin 25 still has function 31. Its GPIO_CTRL is 8 \u00d7 25 + 4 bytes past IO_BANK0. Does the store go there?'},
      {phase: 'board', text: 'Pin 25 has another function than 5. Store 5 at its GPIO_CTRL, which chooses SIO.'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep `setup.s` as it is, and call `setup` first.'},
      ...ENDS,
    ],
    general: 'Pin 25\u2019s 8 bytes start with GPIO_STATUS. Store 5 at GPIO_CTRL, 4 bytes further on.',
    solution: {change: [['    sw a2, 0(a1)\n', '    sw a2, 4(a1)\n']], why: 'GPIO25_CTRL is 4 bytes past the start of pin 25\u2019s 8 bytes, so the 5 now chooses SIO.'},
    pass: 'Pin 25 has function 5, so SIO may drive it. The LED still needs two steps.',
  },
};
