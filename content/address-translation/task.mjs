// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Do the last step of the walk',
  objective: 'Turn an address of a program into a real one from the entry at level 0, as the processor does.',
  intro: ['The register `a0` holds an address of a program, and `a1` the entry at level 0 that the processor found for it. In these entries the bits above bit 53 are 0. Everything you need is in lessons {real-address} to {page-rights}.'],
  action: 'run',
  registers: ['a0', 'a1', 'a2'],
  hex: true,
  fix: {
    goal: ['Write the lines that put the real address in `a2` here. An entry that is not valid gives no real address. Then `a2` should hold 0 here.', {list: [
      'The register `a2` should end with 0x81516108',
      'The page also tries other addresses and other entries, one with a bit for Linux, and one without V',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li a0, 0x11108    # address
    li a1, 0x205458d7 # entry
    # Put the real address in a2,
    # or 0 if the entry has no V.

${ENDING}`,
    expect: {a2: 0x81516108},
    again: [
      {name: 'another address', register: 'a0', from: 0x11108, to: 0x2a9e5, expect: {a2: 0x815169e5}},
      {name: 'another entry', register: 'a1', from: 0x205458d7, to: 0x2004c8c7, expect: {a2: 0x80132108}},
      {name: 'an entry with a bit for Linux', register: 'a1', from: 0x205458d7, to: 0x20545bd7, expect: {a2: 0x81516108}},
      {name: 'an entry that is not valid', register: 'a1', from: 0x205458d7, to: 0x205458d6, expect: {a2: 0}},
    ],
    hints: [
      {phase: 'build', message: 'illegal operands `andi', text: 'An `andi` takes a number from -2048 to 2047, and a mask with the 12 lowest bits all 1 is larger. Put it in a register with an `li` first.'},
      {phase: 'registers', regs: {a2: 0, a1: 0x205458d7}, source: String.raw`\bb(?:eq|ne|lt|ge)\w*\s`, text: 'The register `a2` holds 0, but this entry is valid: its bit 0, V, is 1. Does the branch test bit 0 of `a1` here, and does the sum go into `a2` here?'},
      {phase: 'registers', regs: {a2: 0, a1: 0x205458d7}, text: 'The register `a2` still holds 0. Write the lines that work out the real address from `a0` and `a1` here.'},
      {phase: 'registers', regs: {a2: 0x81516000}, text: 'The register `a2` holds the real page, without the place in the page. Add the 12 lowest bits of the address in `a0` here.'},
      {phase: 'registers', regs: {a2: 0x81527108}, text: 'The register `a2` holds the real page plus the whole address of the program. Add only the 12 lowest bits of the address.'},
      {phase: 'registers', regs: {a2: 0x8161e}, text: 'The register `a2` holds the number of the real page plus the place, and not its address. A page has 4096 bytes, so shift the number left by 12 bits first.'},
      {phase: 'registers', regs: {a2: 0x20545108}, text: 'The register `a2` is too small. The number of the real page starts at bit 10 of the entry, not bit 12. Below it are the bits V to D and two bits for Linux.'},
      {phase: 'registers', regs: {a2: 0x81516464}, text: 'The register `a2` holds the whole entry shifted, with its bits V to D. Shift right by 10 first, so that only the number of the page is left.'},
      {phase: 'registers', text: 'The register `a2` should hold the real address. Bits 10 to 53 of the entry hold the number of the real page, and the bits above are 0 here. Shift it to the address of the page, and add the place in the page.'},
      {phase: 'again', fails: ['an entry with a bit for Linux'], text: 'With bits 8 and 9 of the entry set, `a2` is wrong. Bits 8 and 9 are for Linux, and they are not part of the number of the page. Shift right by 10.'},
      {phase: 'again', fails: ['another address'], text: 'For another address `a2` is wrong, so the place in the page is not whole. Keep all 12 lowest bits of the address.'},
      {phase: 'again', fails: ['an entry that is not valid'], text: 'For an entry without V the register `a2` should hold 0, because the entry is not valid. Test bit 0 of `a1` here, and jump past the sum when it is 0.'},
      {phase: 'again', text: 'The register `a2` is right for these numbers only. The page put another address or entry here, and the sum did not follow. Work it out from `a0` and `a1` here.'},
    ],
    general: 'Shift the entry right by 10 and left by 12 to get the real page. Add the 12 lowest bits of the address. If bit 0 of the entry is 0, put 0 in `a2` instead.',
    solution: {change: [['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', `    li a2, 0
    andi t0, a1, 1  # V
    beq t0, x0, done
    srli t1, a1, 10 # page number
    slli t1, t1, 12 # real page
    li t2, 4095
    and t2, a0, t2  # place
    add a2, t1, t2
done:
`]], why: 'Bits 10 to 53 of the entry give the real page, and the 12 lowest bits of the address give the place in it.'},
    pass: 'The register `a2` holds the real address, and 0 for an entry without V. The page also tried other addresses and entries.',
  },
};
