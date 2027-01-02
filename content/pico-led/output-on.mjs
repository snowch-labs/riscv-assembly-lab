// SPDX-License-Identifier: MIT
// The last step: pin 25 an output, with its bit in SIO's GPIO_OE, and its output bit in GPIO_OUT. The LED lights with
// the learner's own set-up. Both registers take a mask, one bit for each pin. The SDK's gpio_set_dir and gpio_put store
// to the copies of these registers that set or clear bits (pico-sdk, hardware_gpio, on the RISC-V cores).
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';
import {FUNCTION, PAD, RELEASE, setup} from './steps.mjs';

export default {
  id: 'output-on',
  title: 'Turn the output on',
  objective: 'Make a pin an output and set its output bit, so that the LED lights with the set-up that you wrote.',
  intro: [
    'SIO has a register GPIO_OE with a bit for each pin: 1 makes the pin an output. GPIO_OUT, with a bit for each pin too, says what an output drives.',
    'The file `setup.s` now holds the three steps that you wrote. This is the fourth.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x10(t0) # GPIO_OUT
    sw t1, 0x30(t0) # GPIO_OE
stop:
    j stop
${setup(RELEASE, FUNCTION, PAD)}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  board: {own: true, see: 'The green LED next to the USB socket comes on and stays on. This time, every step of the set-up is yours.'},
  question: {
    file: 'main.s', line: 8, until: 'end',
    text: 'The program stores the mask of pin 25 twice. After which store does the LED come on?',
    choices: [
      {value: 'A', label: 'After the store at GPIO_OE', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The output bit is 1 from the first store, but the pin drives it only once it is an output.'},
      {value: 'B', label: 'After the store at GPIO_OUT',
        mistake: 'An output bit of 1 lights the LED by itself',
        head: 'You chose B, but the LED comes on after the store at GPIO_OE.',
        text: 'GPIO_OUT says what the pin would drive. Until its bit in GPIO_OE is 1, the pin drives nothing.'},
      {value: 'C', label: 'At neither: it needs a wait',
        mistake: 'A pin needs time after its set-up before it drives anything',
        head: 'You chose C, but the LED comes on after the store at GPIO_OE.',
        text: 'A store to SIO changes the pin at once, with no wait. The panel lists each store by its instruction.'},
    ],
    none: {head: 'The LED comes on after the store at GPIO_OE, as in A.', text: 'The pin drives its output bit only once it is an output.'},
  },
  run: 'Choose Run. The LED in the panel comes on.',
  follow: 'Choose Step until line 8 has run. Watch the LED in the panel after each store.',
  why: [
    'Line 6 makes the mask of pin 25, bit 25. Line 7 stores it at GPIO_OUT, so the pin would drive 1, but it is no output yet.',
    'Line 8 stores the same mask at GPIO_OE, and pin 25 becomes an output. It drives 1 now, and the LED lights.',
    'The four steps were: out of reset, the function SIO, the pad without ISO, and the output. Leave out any one, and the LED stays dark.',
    {head: 'A whole register'},
    'Both stores write all 32 bits. So every other pin is now no output, with an output bit of 0. The next lesson changes one pin\u2019s bit alone.',
    {head: 'In C'},
    'The Pico SDK makes the pin an output and sets its bit with two calls. Each stores the mask of pin 25 to a copy of the register, which the next lesson shows.',
    {code: 'gpio_set_dir(25, GPIO_OUT);\ngpio_put(25, 1);'},
  ],
  tries: ['Swap lines 7 and 8, and step through the program again. Does the LED come on sooner, later, or at the same store?'],
  takeaway: 'A bit of 1 in GPIO_OE makes its pin an output, and GPIO_OUT says what it drives. Each takes a mask, with bit 25 for pin 25.',
  fix: {
    goal: [
      'Pin 25 should be an output that drives 1, so that the LED lights. The program stores at GPIO_OE and GPIO_OUT, but the LED stays off.',
      'The panel says why. Mend the store that is wrong.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a1, 0xd0000000 # SIO
    li a2, 25 # pin 25
    sw a2, 0x30(a1) # GPIO_OE
    li a3, 1 << 25
    sw a3, 0x10(a1) # GPIO_OUT
stop:
    j stop
${setup(RELEASE, FUNCTION, PAD)}`,
    registers: ['a2', 'a3'],
    expect: {board: {led: true}},
    hints: [
      {phase: 'board', board: {oe25: false}, source: String.raw`\bli\s+a2\s*,\s*25\b`, text: 'The number 25 has bits 0, 3 and 4, so pins 0, 3 and 4 became outputs. GPIO_OE takes a mask, with bit 25 for pin 25.'},
      {phase: 'board', board: {oe25: false}, text: 'Pin 25 is not an output, because its bit in GPIO_OE is 0. Store a mask with bit 25 at 0x30 past SIO.'},
      {phase: 'board', board: {out25: false}, text: 'Pin 25 is an output, but it drives 0. Store a mask with bit 25 at GPIO_OUT, 0x10 past SIO.'},
      {phase: 'board', text: 'The LED stays off. Keep `setup.s` as it is, and store the mask of pin 25 at both GPIO_OE and GPIO_OUT.'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep `setup.s` as it is, and call `setup` first.'},
      ...ENDS,
    ],
    general: 'A pin\u2019s bit in GPIO_OE is bit 25 for pin 25. Put that mask in `a2` in place of the number of the pin.',
    solution: {change: [['    li a2, 25 # pin 25\n', '    li a2, 1 << 25 # pin 25\n']], why: 'The mask with bit 25 makes pin 25 an output, so it drives the 1 of GPIO_OUT and the LED lights.'},
    pass: 'The LED lights with your own set-up: out of reset, the function, the pad and the output.',
  },
};
