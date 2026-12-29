// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, ENDLESS, PIN, SETUP_BOTH} from './setup.mjs';

const main = ([base, bit]) => asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li ${base}, 0xd0000000 # SIO
    lw ${bit}, 4(${base}) # GPIO_IN
    srli ${bit}, ${bit}, 15
    andi ${bit}, ${bit}, 1
stop:
    j stop
`;
// The same set-up in other registers, so that no line of the lesson fits the program to mend.
const other = text => text.replace(/\bt0\b/g, 'a4').replace(/\bt1\b/g, 'a5').replace(/\bt2\b/g, 'a6');

export default {
  id: 'button',
  title: 'Read a button',
  objective: 'Read a pin through SIO, and say what a pin with a pull-up reads while nobody holds its button.',
  intro: [
    'On a board, wire a push button from pin 15 to ground: the board calls them GP15 and GND. The panel The board has the same button, for the page\u2019s model.',
    'SIO\u2019s register at 0xd0000004 has a bit for each pin: 1 while the pin is high, 0 while it is low. The set-up now gets the pad of pin 15 ready too.',
  ],
  program: main(['t0', 't1']) + SETUP_BOTH,
  action: 'run',
  stepIn: 'why',
  registers: ['t1'],
  hex: true,
  board: {button: true},
  question: {
    file: 'main.s', line: 8, until: 'end',
    text: 'Nobody holds the button. What does `t1` hold when the program has come to its loop?',
    choices: [
      {value: 'A', label: '1', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The pad of pin 15 pulls the pin up, so it is high while nothing else joins it to ground.'},
      {value: 'B', label: '0',
        mistake: 'A button that nobody holds reads 0',
        head: 'You chose B, but `t1` holds 1.',
        text: 'The free button joins pin 15 to nothing. The pad pulls the pin up, so it reads 1. A held button joins it to ground, and then it reads 0.'},
      {value: 'C', label: 'Another number each time',
        mistake: 'A wire that is joined to nothing reads noise',
        head: 'You chose C, but `t1` holds 1 every time.',
        text: 'A pin that is joined to nothing could read noise, but this pad pulls the pin up. So it reads 1 every time.'},
    ],
    none: {head: 'The register `t1` holds 1, as in A.', text: 'The pad of pin 15 pulls the pin up while nobody holds the button.'},
  },
  run: 'Choose Run. The panel The board says what pin 15 read.',
  follow: 'Choose Step until line 8 has run. Watch the bits of `t1` after each line.',
  why: [
    'Line 6 loads the inputs of all pins from 0xd0000004. Line 7 moves bit 15 to the bottom, and line 8 keeps only that bit.',
    'The last store in `setup` writes 0x48 to the pad of pin 15. Bit 0x40, IE for input enable, lets the input in. Bit 0x08, PUE for pull-up enable, pulls the pin up.',
    'The pull is weak. A held button joins the pin to ground, which is stronger, so the pin reads 0. Free, the pull wins, and the pin reads 1.',
    {head: 'Held reads 0'},
    'So with a button to ground and a pull-up, 0 means held. Many boards wire their buttons this way.',
    'On the RP2350 a pad lets no input in when it starts, and it pulls down. That is why the set-up writes the whole pad register.',
  ],
  tries: ['Choose Hold the button in the panel, and run the program again. What does `t1` hold now?'],
  takeaway: 'GPIO_IN at 0xd0000004 has a bit for each pin. With a pull-up, a button to ground reads 1 while free, and 0 while held.',
  fix: {
    goal: ['On this board the button is wired from pin 14, GP14, to ground. The set-up gets the pad of pin 14 ready. The register `a1` should hold 1 while nobody holds the button, and 0 while someone does.',
      'The page runs the program with the button free, and again with it held.'],
    program: main(['a0', 'a1']) + other(SETUP_BOTH).replace('and pin 15\n', 'and pin 14\n').replace("Pin 15's pad", "Pin 14's pad").replace('0x40(a4) # GPIO15', '0x3c(a4) # GPIO14'),
    registers: ['a1'],
    buttonPin: 14,
    expect: {a1: 1},
    again: [{name: 'held', button: [[0, true]], expect: {a1: 0}}],
    hints: [
      {...PIN.reset, phase: 'registers', text: 'IO_BANK0 or PADS_BANK0 is held in reset, so the pad of pin 14 is not ready. A store at RESETS holds a part in reset with a 1 in its bit.'},
      {phase: 'registers', board: {ie14: false}, text: 'Pin 14\u2019s pad lets no input in, so the pin always reads 0. Keep the store of 0x48 in its pad: 0x40 lets the input in.'},
      {phase: 'registers', board: {pue14: false, pde14: true}, text: 'Pin 14\u2019s pad pulls the pin down, so the free button should read 0. On some early chips it may read 1. Keep the store of 0x48 in its pad: 0x08 pulls the pin up.'},
      {phase: 'registers', board: {float14: true}, text: 'Nothing pulls pin 14 up or down, so on a board the free button could read either number. Keep the store of 0x48 in its pad.'},
      {phase: 'registers', source: String.raw`\bsrli\s+a1\s*,\s*a1\s*,\s*15\b`, text: 'The `srli` moves bit 15 down to bit 0, but the button is on pin 14. Pin 15 is joined to nothing, so its bit tells nothing of the button.',
        more: 'GPIO_IN has a bit for each pin, and bit 14 is pin 14. Shift by 14 in place of 15.'},
      {phase: 'registers', text: 'The register `a1` is not bit 14 of the inputs. Load from 4 past 0xd0000000, move bit 14 down to bit 0, and keep only that bit.'},
      {phase: 'again', text: 'The program reads 1 even while the button is held. The register `a1` should come from bit 14 of the register at 0xd0000004.'},
      ENDLESS,
      CRASH,
    ],
    general: 'Bit 14 of GPIO_IN at 0xd0000004 is pin 14. Free, the button reads 1, and held, it reads 0.',
    solution: {change: [['    srli a1, a1, 15\n', '    srli a1, a1, 14\n']], why: 'Bit 14 of GPIO_IN is pin 14, where the button is, so `a1` now follows the button.'},
    pass: 'The program reads the button on pin 14: 1 while it is free, and 0 while it is held.',
  },
};
