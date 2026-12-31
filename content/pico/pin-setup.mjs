// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, PIN, SETUP} from './setup.mjs';

const MAIN = asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x18(t0) # OUT_SET
    sw t1, 0x38(t0) # OE_SET
stop:
    j stop
`;
// The set-up without the pad of pin 25.
const PAD = `    # Pin 25's pad: clear ISO
    li t0, 0x4003b000 # clear
    li t1, 0x100 # ISO
    sw t1, 0x68(t0) # GPIO25
`;
// The same set-up in other registers, so that no line of the lesson fits the program to mend.
const other = text => text.replace(/\bt0\b/g, 'a4').replace(/\bt1\b/g, 'a5').replace(/\bt2\b/g, 'a6');

export default {
  id: 'pin-setup',
  title: 'Get a pin ready',
  objective: 'Release a pin\u2019s parts from reset, give the pin the function SIO, and connect its pad.',
  intro: [
    'When the chip is switched on, its parts are held in reset, and each pin is cut off from the chip. The function `setup` in `setup.s` gets pin 25 ready, in three parts.',
    'Here it has only two of them: it leaves out the last part, for the pad of pin 25.',
  ],
  program: MAIN + SETUP.replace(PAD, ''),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  board: true,
  question: {
    file: 'main.s', line: 8, until: 'end',
    text: 'The set-up leaves out pin 25\u2019s pad. Is the LED on when the program has come to its loop?',
    choices: [
      {value: 'A', label: 'No, it is off', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'SIO drives pin 25, but the pad still cuts the pin off from the chip. So nothing reaches the LED.'},
      {value: 'B', label: 'Yes, it is on',
        mistake: 'SIO alone drives the wire of a pin',
        head: 'You chose B, but the LED is off.',
        text: 'SIO sets pin 25 to 1, but between the chip and the wire there is the pad. Until its bit ISO is 0, the pad lets nothing through.'},
      {value: 'C', label: 'The program stops at a fault',
        mistake: 'A pin that is not ready makes the program fail',
        head: 'You chose C, but the program comes to its loop, and the LED is off.',
        text: 'Every store works. The pad of pin 25 still cuts the pin off, so the LED stays off without a word.'},
    ],
    none: {head: 'The LED is off, as in A.', text: 'The pad of pin 25 still cuts the pin off from the chip.'},
  },
  run: 'Choose Run. The panel The board says why the LED is off.',
  follow: 'Open `setup.s` and choose Step through the function. Watch the stores in the panel.',
  why: [
    'A pin needs three parts of the chip, and each needs one store. The table below lists them, and this set-up makes only the first two.',
    'A part leaves reset a moment after the store. RESET_DONE, at 0x40020008, has a bit for each part, which is 1 once the part is out of reset. So `setup` loads it until bits 6 and 9 are both 1.',
    'The board\u2019s boot ROM releases these two parts before your program starts, but leaves each pad cut off. The Pico SDK, Raspberry Pi\u2019s own kit for programs on the board, releases them again anyway. The function `setup` does so too.',
    'Each pin can do several jobs, such as SIO or a serial port. IO_BANK0 has a register for each pin, and its low bits choose the job.',
    'The pad is the part at the wire itself. When the chip starts, bit 8 of each pad cuts the pin off. The datasheet calls that bit ISO, short for isolate.',
    {table: {head: ['Part', 'Address', 'The store'], rows: [
      ['RESETS', '0x40023000', 'releases IO_BANK0 and PADS_BANK0 from reset'],
      ['IO_BANK0', '0x400280cc', 'gives pin 25 the function SIO, number 5'],
      ['PADS_BANK0', '0x4003b068', 'clears ISO in pin 25\u2019s pad'],
    ]}},
    {head: 'The registers of each pin'},
    'For pin n, its register in IO_BANK0 is at 8 \u00d7 n + 4, and its pad at 4 \u00d7 n + 4 in PADS_BANK0. For pin 25 that is 0xcc and 0x68.',
    {head: 'A copy of the registers that clears bits'},
    'RESETS, IO_BANK0 and PADS_BANK0 have a copy of their registers 0x3000 bytes further on. A store there clears the bits that are 1 in the number.',
    'So these three lines store 0x100 at 0x4003b068 to clear only ISO in the pad of pin 25.',
    {code: '    li t0, 0x4003b000\n    li t1, 0x100\n    sw t1, 0x68(t0)'},
  ],
  tries: ['Put those three lines back in `setup` before its last line. Then run the program again. Is the LED on now?'],
  takeaway: 'Before SIO can drive a pin, its parts must be out of reset, its function must be SIO, and ISO in its pad must be 0.',
  fix: {
    goal: ['On a board, wire a second LED with a resistor from pin 16, GP16, to ground. The program should switch it on.',
      'The set-up was copied from pin 25\u2019s, and changed for pin 16, but one store is still for pin 25. Mend `setup.s` so that pin 16 is on.'],
    program: other(MAIN).replace(/\ba4\b/g, 'a0').replace(/\ba5\b/g, 'a1').replace('li a1, 1 << 25 # pin 25', 'li a1, 1 << 16 # pin 16')
      + other(SETUP).replace('pin 25, the LED.', 'pin 16.').replace(/Pin 25's/g, 'Pin 16\'s').replace('0xcc(a4) # GPIO25_CTRL', '0x84(a4) # GPIO16_CTRL').replace('0x68(a4) # GPIO25', '0x68(a4) # GPIO16'),
    registers: ['a0', 'a1'],
    expect: {board: {on: 1 << 16}},
    hints: [
      {...PIN.reset, text: 'IO_BANK0 or PADS_BANK0 is held in reset, so pin 16 is not ready. A store at RESETS holds a part in reset with a 1 in its bit.'},
      {phase: 'board', board: {iso16: true}, source: String.raw`0x68\s*\(\s*a4\s*\)`, text: 'Pin 16\u2019s pad still cuts it off. The store that clears ISO is at 0x68 in PADS_BANK0, which is the pad of pin 25.',
        more: 'The pad of pin n is at 4 \u00d7 n + 4 in PADS_BANK0. Work it out for pin 16, and use it in the last `sw` of `setup` in place of 0x68.'},
      {phase: 'board', board: {iso16: true}, text: 'Pin 16\u2019s pad still cuts it off. Clear ISO, 0x100, at 4 \u00d7 16 + 4 past 0x4003b000, the copy of PADS_BANK0 that clears bits.'},
      {phase: 'board', board: {sio16: false}, text: 'Pin 16\u2019s function is not SIO. Its register in IO_BANK0 is at 8 \u00d7 16 + 4, and SIO is function 5.'},
      {phase: 'board', board: {oe16: false}, text: 'Pin 16 is not an output, because its bit of OE is 0. Keep the store of bit 16 at 0xd0000038.'},
      {phase: 'board', board: {out16: false}, text: 'Pin 16 is an output, but its bit of the output register is 0. Keep the store of bit 16 at 0xd0000018.'},
      {phase: 'endless', text: 'The program never comes to its loop at `stop` that does nothing. The wait for RESET_DONE in `setup` goes round until bits 6 and 9 are both 1.'},
      CRASH,
    ],
    general: 'Pin 16 shows 1 when it is out of reset, has the function SIO, has ISO cleared in its pad, and is an output.',
    solution: {change: [['0x68(a4) # GPIO16', '0x44(a4) # GPIO16']], why: 'The pad of pin 16 is at 4 \u00d7 16 + 4 = 0x44, so the store now clears ISO there.'},
    pass: 'Pin 16 is ready, and it shows 1. On a board, its LED is on.',
  },
};
