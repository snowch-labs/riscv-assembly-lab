// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'cut-address',
  title: 'Three indexes from one address',
  objective: 'Optional. Find the index of each of the three levels for an address.',
  intro: ['The register `a0` holds an address of a program. The processor takes 9 bits of it for each level of the page table.'],
  action: 'run',
  registers: ['a0', 'a1', 'a2', 'a3'],
  hex: true,
  fix: {
    goal: ['Write the lines that put the index of each level in a register. Level 2 goes in `a1` here, and level 1 in `a2` here. Level 0 goes in `a3` here.', {list: [
      'At the end `a1` should hold 255, and `a2` should hold 5',
      'The register `a3` should end with 27',
      'The page also tries other addresses',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li a0, 0x3fc0a1b2c8 # address
    # Put the index of level 2
    # in a1, of level 1 in a2,
    # and of level 0 in a3.

${ENDING}`,
    expect: {a1: 255, a2: 5, a3: 27},
    again: [
      {name: 'another address', register: 'a0', from: 0x3fc0a1b2c8, to: 0x2b4d17f0c8, expect: {a1: 173, a2: 104, a3: 383}},
      {name: 'a small address', register: 'a0', from: 0x3fc0a1b2c8, to: 0x10e4, expect: {a1: 0, a2: 0, a3: 1}},
      {name: 'a third address', register: 'a0', from: 0x3fc0a1b2c8, to: 0x2b6597f0c8, expect: {a1: 173, a2: 300, a3: 383}},
    ],
    hints: [
      {phase: 'registers', regs: {a2: 130565}, text: 'The register `a2` holds 130565, too large for an index. After the shift, keep only 9 bits with an `andi` and 511.'},
      {phase: 'registers', regs: {a3: 66849307}, text: 'The register `a3` is too large for an index. After the shift, keep only 9 bits with an `andi` and 511.'},
      {phase: 'registers', wrong: ['a1'], text: 'The register `a1` should hold bits 30 to 38 of the address. Shift right by 30. Nothing above bit 38 is used.'},
      {phase: 'registers', wrong: ['a2'], text: 'The register `a2` should hold bits 21 to 29 of the address. Shift right by 21, then keep 9 bits.'},
      {phase: 'registers', wrong: ['a3'], text: 'The register `a3` should hold bits 12 to 20 of the address. Shift right by 12, then keep 9 bits.'},
      {phase: 'again', text: 'The indexes are not right for every address. The page put other addresses in `a0` here. Work each index out from the address, and keep all 9 bits with 511.'},
    ],
    general: 'For each level, shift the address right by 30, 21 or 12, and keep 9 bits with an `andi` and 511.',
    solution: {change: [['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', `    srli a1, a0, 30
    srli a2, a0, 21
    andi a2, a2, 511
    srli a3, a0, 12
    andi a3, a3, 511
`]], why: 'Each level has 9 bits of the address, just above the 12 bits of the place in the page.'},
    pass: 'The three registers hold the index of each level. The page also tried other addresses, and the indexes followed.',
  },
};
