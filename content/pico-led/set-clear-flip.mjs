// SPDX-License-Identifier: MIT
// Copies of a register that change only the bits of the mask: SIO's GPIO_OUT_SET, GPIO_OUT_CLR and GPIO_OUT_XOR at 0x18,
// 0x20 and 0x28, and for most other parts a copy 0x1000 past each register that flips, 0x2000 that sets and 0x3000
// that clears (RP2350 datasheet, atomic register access). The rest of the Pico part uses them.
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';
import {FUNCTION, OUTPUT, PAD, RELEASE, setup} from './steps.mjs';

export default {
  id: 'set-clear-flip',
  title: 'Change one bit, keep the others',
  objective: 'Set, clear or flip the bit of one pin with one store, and leave the other pins as they are.',
  intro: [
    'A store at GPIO_OUT writes the bits of every pin at once. Here the program lights the LED, and then switches on pin 24 as well, with a second store there.',
    'The file `setup.s` now holds all four steps, with the output of pin 25. The main program only drives it.',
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
    li t2, 1 << 24 # pin 24
    sw t2, 0x10(t0) # GPIO_OUT
stop:
    j stop
${setup(RELEASE, FUNCTION, PAD, OUTPUT)}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2'],
  hex: true,
  board: {own: true, see: 'The green LED next to the USB socket comes on and stays on.'},
  question: {
    file: 'main.s', line: 9, until: 'end',
    text: 'Line 9 stores the mask of pin 24 at GPIO_OUT. What does the LED do after it?',
    choices: [
      {value: 'A', label: 'It goes off', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The store writes all 32 bits of GPIO_OUT, and bit 25 of the mask is 0. So pin 25 drives 0.'},
      {value: 'B', label: 'It stays on',
        mistake: 'A store changes only the bits that are 1 in the number',
        head: 'You chose B, but the LED goes off.',
        text: 'A store writes every bit of the register. Bit 25 of the mask of pin 24 is 0, so pin 25 drives 0.'},
      {value: 'C', label: 'It stays on, and so does pin 24',
        mistake: 'Each store to GPIO_OUT adds its bits to the ones there',
        head: 'You chose C, but the LED goes off.',
        text: 'A store does not add to a register. It puts its 32 bits there, so bit 25 is 0 now.'},
    ],
    none: {head: 'The LED goes off, as in A.', text: 'The second store writes all 32 bits of GPIO_OUT, with bit 25 at 0.'},
  },
  run: 'Choose Run. The panel counts how often the LED changed.',
  follow: 'Choose Step until line 9 has run. Watch the LED come on and go off again.',
  why: [
    'Line 7 writes GPIO_OUT with bit 25 on, and the LED lights. Line 9 writes it again with only bit 24 on, so bit 25 is 0, and the LED goes off.',
    'To keep the LED on, the program could load GPIO_OUT, set bit 24 with `or` and store it back. SIO has a shorter way.',
    {head: 'Copies that set, clear and flip'},
    'SIO has three more addresses for GPIO_OUT. A store at each changes only the bits that are 1 in the mask, and keeps all the others.',
    {table: {head: ['Address', 'A store of a mask there'], rows: [
      ['0xd0000018', 'Sets the bits of the mask: GPIO_OUT_SET'],
      ['0xd0000020', 'Clears the bits of the mask: GPIO_OUT_CLR'],
      ['0xd0000028', 'Flips the bits of the mask: GPIO_OUT_XOR'],
    ]}},
    'GPIO_OE has the same three at 0x38, 0x40 and 0x48. Most other parts, such as RESETS and PADS_BANK0, have copies of each register too.',
    'There a copy 0x2000 past a register sets bits, and one 0x3000 past clears them. So one store at 0x40023000 lets parts out of reset.',
    {head: 'In C'},
    'The Pico SDK\u2019s `gpio_put` stores the mask of the pin at GPIO_OUT_SET or at GPIO_OUT_CLR. So it never changes another pin.',
  ],
  tries: ['Add a store of `t1` at 0x20 past SIO after line 9, and run again. Which register does that store change, and what does the LED do?'],
  takeaway: 'A store of a mask at GPIO_OUT_SET, GPIO_OUT_CLR or GPIO_OUT_XOR changes only the bits of the mask, and keeps the other pins as they are.',
  fix: {
    goal: [
      'The LED should come on and stay on. The program also sets the output bit of pin 16, ready for a later step, but then the LED goes off.',
      'Set the bit of pin 16 and keep the LED on. Each store should change one pin alone.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a1, 0xd0000000 # SIO
    li a2, 1 << 25 # pin 25
    sw a2, 0x18(a1) # sets
    li a3, 1 << 16 # pin 16
    sw a3, 0x10(a1) # GPIO_OUT
stop:
    j stop
${setup(RELEASE, FUNCTION, PAD, OUTPUT)}`,
    registers: ['a2', 'a3'],
    expect: {board: {led: true, out16: true, out14: false, out15: false}},
    hints: [
      {phase: 'board', board: {led: false, out16: true}, text: 'Bit 16 is on, but the store at GPIO_OUT cleared bit 25, so the LED went off. Use the copy of GPIO_OUT that only sets bits.'},
      {phase: 'board', board: {led: true, out16: false}, text: 'The LED stays on, but bit 16 of GPIO_OUT is 0. Store the mask of pin 16 at GPIO_OUT_SET.'},
      {phase: 'board', board: {led: true, out16: true}, text: 'Pins 25 and 16 are on, but so are other bits of GPIO_OUT. Store only the mask of pin 16, with bit 16 alone.'},
      {phase: 'board', text: 'Both bits, 25 and 16, should be on in GPIO_OUT at the end. Store each mask at GPIO_OUT_SET, 0x18 past SIO.'},
      {phase: 'crash', text: 'A load or a store stops the program. Keep `setup.s` as it is, and call `setup` first.'},
      ...ENDS,
    ],
    general: 'A store at GPIO_OUT writes every pin. The store of pin 16 should go to GPIO_OUT_SET, which sets only the bits of its mask.',
    solution: {change: [['    sw a3, 0x10(a1) # GPIO_OUT\n', '    sw a3, 0x18(a1) # sets\n']], why: 'A store at GPIO_OUT_SET sets bit 16 and keeps bit 25, so the LED stays on.'},
    pass: 'Each store changes one pin alone: the bit of pin 16 is on, and the LED stays on.',
  },
};
