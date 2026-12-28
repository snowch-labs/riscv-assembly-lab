// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'rounded-flag',
  title: 'Ask whether a result was rounded',
  objective: 'Optional. Find out whether one calculation rounded its result.',
  intro: [
    'The processor notes in a flag when it rounds a result. An `frflags` copies the flags into a register such as `a1` here, and bit 0 is 1 after a rounded result.',
    'The flag stays 1 until a program clears it. An `fsflags` with `x0` clears all the flags.',
  ],
  action: 'run',
  registers: ['fa0', 'a1'],
  memory: {nums: 'doubles'},
  fix: {
    goal: ['This program should say in `a1` whether the division rounded its result. Here it did, because 1 divided by 3 never ends.', {list: [
      'The register `a1` should hold 1 if the `fdiv.d` rounded its result, and 0 if not',
      'With 4.0 in place of 3.0 the division is exact, and `a1` should then hold 0',
    ]}],
    program: asm`
.data
nums:
    .double 0.1, 0.2
    .double 1.0, 3.0
.text
.globl _start
_start:
    la t0, nums
    fld ft0, 0(t0)
    fld ft1, 8(t0)
    fadd.d ft2, ft0, ft1
    fld ft3, 16(t0)
    fld ft4, 24(t0)
    fdiv.d fa0, ft3, ft4
    frflags a1
    andi a1, a1, 1

${ENDING}`,
    expect: {a1: 1},
    again: [{name: 'exact', set: {nums: {doubles: [0.1, 0.2, 1, 4]}}, expect: {a1: 0}}],
    hints: [
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'registers', regs: {a1: 0}, source: String.raw`fdiv\.d[\s\S]*\bfsflags\b[\s\S]*\bfrflags\b`, text: 'The register `a1` holds 0, but 1 divided by 3 was rounded. Were the flags cleared after the division, and not before it?'},
      {phase: 'registers', text: 'The register `a1` should hold 1 here, because 1 divided by 3 was rounded. Copy the flags with `frflags` after the division, and keep bit 0.'},
      {phase: 'again', text: 'For 1 divided by 4 the register `a1` still says 1. The flag was set by the `fadd.d` before, and it stays set. Clear the flags just before the division.',
        more: 'Put a line with `fsflags` and the register x0 just before the `fdiv.d` line.'},
      {phase: 'pass', source: String.raw`^(?![\s\S]*\bfsflags\b)`, text: 'The register `a1` is right, because nothing before the division sets the flag now. In a longer program something usually does, so clear the flags with `fsflags` just before the division.'},
    ],
    general: 'The flag stays set from the `fadd.d` line. Clear the flags with `fsflags` just before the division, so that `a1` speaks of the division alone.',
    solution: {change: [['    fdiv.d fa0, ft3, ft4', '    fsflags x0\n    fdiv.d fa0, ft3, ft4']],
      why: 'The flag stays set from the `fadd.d` line, so the program clears it just before the division.'},
    pass: 'The register `a1` holds 1 for 1 divided by 3, and 0 for 1 divided by 4.',
  },
};
