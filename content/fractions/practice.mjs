// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fraction-bits',
  title: 'The bits of a fraction',
  objective: 'Optional. Read the three parts of a number of 4 bytes, and change one of them.',
  intro: [
    'A `.float` has 32 bits in three parts. The leftmost bit is the sign, 1 for a negative number. The next 8 bits are the exponent, and the last 23 bits the fraction.',
    'The number is 1 and the fraction in binary, times 2 to the power of the exponent minus 127. So 3.0 is 1.1 in binary times 2, and its exponent is 128.',
  ],
  action: 'run',
  registers: ['fa0'],
  memory: {bits: 'instructions', copy: 'floats'},
  fix: {
    goal: ['The `.word` holds the bits of 3.0, in hexadecimal. Change only that number, so that the program loads 6.0 and stores it at `copy` in memory.', {list: [
      'The memory at `copy` should hold 6.0',
      'Twice a number has the same fraction, and an exponent that is 1 larger',
    ]}],
    program: asm`
.data
bits:
    .word 0x40400000
copy:
    .float 0
.text
.globl _start
_start:
    la t0, bits
    flw fa0, 0(t0)
    fsw fa0, 4(t0)

${ENDING}`,
    expect: {memory: {copy: {floats: [6]}}},
    hints: [
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'memory', source: String.raw`\.word\s+0x40[cC]00000\b`, text: 'The bits are right, but 6.0 does not reach `copy` in memory. Does the `fsw` store the register that the `flw` loaded?'},
      {phase: 'memory', holds: {copy: {floats: [-3]}}, text: 'The number turned negative, because the leftmost bit is the sign. Which part of the bits says how large the number is?'},
      {phase: 'memory', holds: {copy: {floats: [-1.1754943508222875e-38]}}, text: 'Twice the bits is not twice the number. The sign bit became 1, and the exponent fell apart. Add 1 to the exponent part only.',
        more: 'The exponent starts at the second bit from the left. Adding 1 there adds 0x00800000 to the bits.'},
      {phase: 'memory', holds: {copy: {floats: [4.5]}}, text: 'The fraction changed, and the number became 4.5. Keep the fraction as it is, and change the exponent part.',
        more: 'The exponent starts at the second bit from the left. Adding 1 there adds 0x00800000 to the bits.'},
      {phase: 'memory', text: 'The memory at `copy` should hold 6.0. Keep the sign and the fraction of the bits, and make the exponent 1 larger.',
        more: 'The exponent starts at the second bit from the left. Adding 1 there adds 0x00800000 to the bits.'},
      {phase: 'pass', source: String.raw`\.float\s+6`, text: 'The memory at `copy` holds 6.0, and the assembler worked out the bits for you. Try it with the bits too: they are 0x40c00000.'},
    ],
    general: 'Twice 3.0 keeps the sign and the fraction, and has an exponent that is 1 larger. Change only the exponent part of the bits.',
    solution: {change: [['.word 0x40400000', '.word 0x40c00000']],
      why: 'Twice 3.0 has the same fraction and an exponent of 129 in place of 128, so 0x00800000 is added to the bits.'},
    pass: 'The memory at `copy` holds 6.0. Only the exponent part of the bits changed, from 128 to 129.',
  },
};
