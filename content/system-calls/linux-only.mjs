// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const KEEP = '    csrw sscratch, t0  # keep t0', BACK = '    csrr t1, sscratch';

export default {
  id: 'linux-only',
  title: 'Registers for Linux alone',
  objective: 'See what happens when a program uses a register that only Linux may use.',
  intro: [
    'Beside its ordinary registers, the processor has control registers that decide how it works. A `csrr` copies a control register into an ordinary one.',
    'Linux runs in supervisor mode and programs in user mode. The control registers of supervisor mode have names that start with s, such as `sstatus` here.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 5
    csrr t1, sstatus
    addi t0, t0, 1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  traps: true,
  registers: ['t0', 't1'],
  question: {
    line: 5,
    until: 'crash',
    text: 'The program runs in user mode. What happens when the `csrr` on line 5 reads `sstatus` here?',
    choices: [
      {value: 'A', label: 'The register `t1` gets the bits of `sstatus`',
        mistake: 'A program may read every register of the processor',
        head: 'You chose A, but Linux ended the program.',
        text: 'In user mode the processor refuses to touch a register of supervisor mode. Linux then ended the program.'},
      {value: 'B', label: 'The register `t1` gets 0',
        mistake: 'A forbidden read gives 0, and the program goes on',
        head: 'You chose B, but Linux ended the program.',
        text: 'The processor did not run the `csrr` at all. It gave a trap, and Linux ended the program.'},
      {value: 'C', label: 'Linux ends the program', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The processor refused the `csrr` and gave a trap. Linux ended the program with signal 4.'},
    ],
    none: {head: 'Linux ended the program.', text: 'The processor refused the `csrr` and gave a trap. Linux ended the program with signal 4.'},
  },
  run: 'Choose Run. Look at the table Traps and at the words under the buttons.',
  follow: 'Choose Step to go one line at a time. Which line is the last one that runs?',
  why: [
    'In user mode, the processor refuses every instruction that touches a register of supervisor mode. So line 5 did not run, and line 6 never came.',
    'In place of line 5 the processor gave a trap with cause 2, an illegal instruction. Its value is the 32 bits of the refused instruction.',
    'Linux did not run the instruction for the program either. It ended the program with signal 4, which stands for an illegal instruction.',
    'Some of these registers decide how Linux keeps programs apart. So a program may not read them or change them.',
  ],
  tries: ['Put a # at the start of line 5. Which lines run now? Decide first, then run the program.'],
  takeaway: 'A program in user mode may not use the control registers of supervisor mode. The processor gives a trap, and Linux ends the program.',
  fix: {
    goal: ['This program keeps a copy of `t0` in `sscratch` here, a control register for supervisor mode. Linux ends it. Keep the copy in an ordinary register instead.', {list: [
      'The register `t2` should end with 303',
      'The page also puts 400 in place of the 300, and then `t2` should end with 403',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 300
${KEEP}
    li t0, 3
${BACK}
    add t2, t0, t1

${ENDING}`,
    expect: {t2: 303},
    again: [{name: 'other', register: 't0', from: 300, to: 400, expect: {t2: 403}}],
    hints: [
      {phase: 'crash', source: String.raw`\bcsr[rw]\w*\s[^\n]*\bsscratch\b`, text: 'Linux ended the program at a line that uses `sscratch` here. In user mode no instruction may touch it. Keep the copy of the 300 in an ordinary register, such as `t3` here.',
        more: 'Copy `t0` into `t3` here with a move. Later, another move copies `t3` into `t1` here.'},
      {phase: 'crash', text: 'Linux ended the program. Which instruction did it stop at? Look at the table Traps and at the words under the buttons.'},
      {phase: 'registers', regs: {t2: 6}, text: 'The register `t2` holds 6, which is 3 and 3. So `t1` got the 3 too. Copy the 300 aside before the 3 goes into `t0` here.'},
      {phase: 'registers', regs: {t2: 3}, text: 'The register `t2` holds 3, so `t1` holds 0. Copy the kept 300 into `t1` here before the `add` here.'},
      {phase: 'registers', text: 'The register `t2` should end with 303, which is 3 and the 300. Keep the 300 in an ordinary register, and bring it back into `t1` here before the `add` here.'},
      {phase: 'again', text: 'The page put 400 in place of the 300, and `t2` did not follow. Do not type the 300. Copy it from `t0` here.'},
    ],
    general: 'A program may not touch `sscratch` here. Keep the copy of `t0` in an ordinary register such as `t3` here. Copy it into `t1` before the `add` here.',
    solution: {change: [[KEEP, '    mv t3, t0  # keep t0'], [BACK, '    mv t1, t3']], why: 'The copy now waits in `t3` here, which the program may use as it likes.'},
    pass: 'The register `t2` holds the sum, and the program kept its copy in a register of its own.',
  },
};
