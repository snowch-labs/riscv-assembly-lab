// SPDX-License-Identifier: MIT
// The parts of the chip at their addresses: a load there reaches a register of the part, not memory. SIO's CPUID names
// the core, and RESETS' RESET has a bit for each part, 1 while the part is held in reset. The boot ROM leaves most parts
// held, and lets IO_BANK0 (bit 6) and PADS_BANK0 (bit 9) go, with a few others (src/pico.mjs, Board).
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'chip-parts',
  title: 'The chip\u2019s parts at their addresses',
  objective: 'Find a part of the chip by its address, read one of its registers with a load, and test a bit of it.',
  intro: [
    'The chip has parts for its pins, its clocks and more. Each part has registers of 4 bytes at addresses of its own, and a load there reaches the part.',
    'At 0x40020000, the part RESETS has the register RESET, with one bit for each part. A bit that is 1 holds its part in reset, switched off.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 0xd0000000 # SIO
    lw t1, 0(t0) # CPUID
    li t0, 0x40020000 # RESETS
    lw t2, 0(t0) # RESET
stop:
    j stop
`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2'],
  hex: true,
  question: {
    line: 7, until: 'end',
    text: 'Bit 6 of RESET is for IO_BANK0, the part that joins the pins to the rest of the chip. What is bit 6 of `t2` after line 7?',
    choices: [
      {value: 'A', label: '0, so IO_BANK0 is out of reset', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The boot ROM let IO_BANK0 out of reset before it started your program. Most other parts are still held.'},
      {value: 'B', label: '1, so IO_BANK0 is still held',
        mistake: 'Every part is held in reset until your own program lets it go',
        head: 'You chose B, but bit 6 is 0.',
        text: 'The boot ROM let IO_BANK0 out of reset before it started your program. Most other parts are still held.'},
      {value: 'C', label: '0 or 1, like the left-over bytes of SRAM',
        mistake: 'A register of a part holds left-over bits, as SRAM does',
        head: 'You chose C, but bit 6 is 0, on every start.',
        text: 'A register of a part is not memory. RESET holds what the chip and the boot ROM set, the same on every start.'},
    ],
    none: {head: 'Bit 6 of `t2` is 0, as in A.', text: 'The boot ROM let IO_BANK0 out of reset before it started your program.'},
  },
  run: 'Choose Run, and read `t2` as bits. The page stops the program at its loop.',
  follow: 'Choose Step for each line. Watch what each load brings from the chip.',
  why: [
    'Line 5 loads from 0xd0000000, the first register of SIO. It holds the number of the core that loads it, so `t1` is 0: core 0 runs your program.',
    'Line 7 loads RESET. Its bits that are 1 hold a part in reset: switched off, with its registers at their first values. The board starts with most parts held.',
    'Bit 6, IO_BANK0, and bit 9, PADS_BANK0, are 0. The boot ROM let both go, and a few more, before it started your program.',
    {table: {head: ['Address', 'Part', 'What it does'], rows: [
      ['0x40020000', 'RESETS', 'Holds each part in reset, or lets it go'],
      ['0x40028000', 'IO_BANK0', 'Chooses which part drives each pin'],
      ['0x40038000', 'PADS_BANK0', 'Sets up the pad of each pin: in, out, pulled up or down'],
      ['0xd0000000', 'SIO', 'Reads and drives pins from a core, and much more'],
    ]}},
    {head: 'Registers, not memory'},
    'A load from a part gives what the part holds now, and a store there makes the part do something. That is how a program without an operating system works the chip.',
    'The model in the page has only the parts that this course uses. A load from another part stops the page, and says so.',
    'Nothing shows on the board here, because no pin is ready yet. The next chapter uses these parts to light the LED.',
  ],
  tries: ['Load from 0x40020008 into `t1` too, after line 7. That is RESET_DONE: a bit of 1 says that its part is out of reset and ready.'],
  takeaway: 'Each part of the chip has registers at its own addresses, and a load there reads the part. A bit of 1 in RESET holds its part in reset.',
  fix: {
    goal: [
      'Bit 9 of RESET is for PADS_BANK0. Put 1 in `a0` if PADS_BANK0 is held in reset, and 0 if it is not. Then `a0` holds only that bit.',
      'The page also tries other numbers in RESET.',
    ],
    program: asm`
.text
.globl _start
_start:
    li a1, 0x40020000 # RESETS
    lw a2, 0(a1) # RESET
    andi a0, a2, 9
stop:
    j stop
`,
    registers: ['a0', 'a2'],
    expect: {a0: 0},
    again: [
      {name: 'held', register: 'a2', from: 0x0d5df93f, to: 0x0d5dfb3f, expect: {a0: 1}},
      {name: 'alone', register: 'a2', from: 0x0d5df93f, to: 0x200, expect: {a0: 1}},
      {name: 'others', register: 'a2', from: 0x0d5df93f, to: -513, expect: {a0: 0}},
    ],
    hints: [
      {phase: 'registers', source: String.raw`\bandi\s+a0\s*,\s*a2\s*,\s*9\b`, wrong: ['a0'], text: 'The number 9 in `andi` keeps bits 0 and 3, not bit 9. Move bit 9 down to bit 0 first, and then keep bit 0 alone.'},
      {phase: 'again', source: String.raw`\bandi\s+a0\s*,\s*a2\s*,\s*(?:0x200|512)\b`, text: 'With `andi` and 0x200, `a0` holds 0x200 when the bit is 1, not 1. Shift the bit down to bit 0.'},
      {phase: 'again', text: 'The register `a0` is right only for the number that RESET holds here. Work it out from `a2` with instructions.'},
      {phase: 'registers', wrong: ['a0'], text: 'The register `a0` should hold bit 9 of `a2` and nothing else: 0 here, because PADS_BANK0 is out of reset.'},
      ...ENDS,
    ],
    general: 'Shift `a2` right by 9, so that bit 9 comes to bit 0. Then keep only bit 0, with `andi` and 1.',
    solution: {change: [['    andi a0, a2, 9\n', '    srli a0, a2, 9\n    andi a0, a0, 1\n']], why: 'The shift brings bit 9 down to bit 0, and `andi` with 1 keeps that bit alone.'},
    pass: 'The register `a0` holds bit 9 of RESET: 1 when PADS_BANK0 is held, and 0 when it is not.',
  },
};
