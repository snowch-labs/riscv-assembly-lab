// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// Optional, so it does not count in the chapter's progress.
export default {
  id: 'zero-register',
  title: 'A register that keeps nothing',
  objective: 'Optional. Send an answer to `x0` and see that it is lost.',
  intro: [
    'The register `x0` always holds 0. A line may still name `x0` first, as the register that gets the answer. The line runs, and its answer is lost.',
  ],
  action: 'run',
  registers: ['x0', 't0', 't1', 't2'],
  fix: {
    goal: ['This program should put 7 + 5 in `t1` and then that number added to itself in `t2` as well. At the end `t1` should hold 12 and `t2` should hold 24. Instead both hold 0.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 7
    # t1 gets t0 + 5
    addi x0, t0, 5
    # t2 gets t1 + t1
    add t2, x0, x0

${ENDING}`,
    expect: {t1: 12, t2: 24},
    again: [
      {name: 'other', register: 't0', from: 7, to: 20, expect: {t1: 25, t2: 50}},
      {name: 'negative', register: 't0', from: 7, to: -9, expect: {t1: -4, t2: -8}},
    ],
    hints: [
      {phase: 'registers', regs: {t1: 0, t2: 0}, source: String.raw`\baddi\s+x0\b`, text: 'The `addi` names `x0` first, so its answer was lost there. Which register should get the 12?'},
      {phase: 'registers', regs: {t1: 12, t2: 0}, source: String.raw`\badd\s+t2\s*,\s*x0\s*,\s*x0\b`, text: 'Now `t1` holds 12. The `add` reads `x0` twice, and that register always gives 0. Which register holds the number to add?'},
      {phase: 'registers', regs: {t1: 12, t2: 0}, source: String.raw`\badd\s+x0\b`, text: 'Now `t1` holds 12. The `add` names `x0` first, so the 24 was lost there. Which register should get it?'},
      {phase: 'registers', regs: {t1: 5}, text: 'The register `t1` holds 5, so the `addi` added 5 to 0. Which register holds the 7?'},
      {phase: 'registers', regs: {t2: 14}, text: 'The register `t2` holds 14, twice the 7 in `t0` and not twice the 12. Which register holds the 12?'},
      {phase: 'registers', regs: {t1: 0, t2: 24}, text: 'The answer in `t2` is right, but `t1` holds 0. The goal wants the 12 in `t1` too.'},
      {phase: 'registers', regs: {t1: 12, t2: 12}, text: 'The register `t2` holds 12 and not 24. The `add` should add `t1` to itself.'},
      {phase: 'again', text: 'The answers are right for 7 only. The page put other numbers in `t0` and the answers did not follow. Work both answers out from the number in `t0` with no typed answer.'},
    ],
    general: 'The register `x0` always gives 0, and an answer that goes there is lost. The 12 belongs in `t1` and the 24 in `t2` at the end.',
    solution: {change: [['    addi x0, t0, 5', '    addi t1, t0, 5'], ['    add t2, x0, x0', '    add t2, t1, t1']],
      why: 'The `addi` now keeps its answer in `t1` and the next line reads that answer twice.'},
    pass: 'Both answers are kept now. The page also put other numbers in `t0` to try it.',
  },
};
