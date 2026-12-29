// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {CRASH, NO_HANDLER, NO_MRET, OFF_GONE} from './scripts.mjs';

export default {
  id: 'trap-handler',
  title: 'A handler for a trap',
  objective: 'Name a handler in `mtvec` and let its `mret` go back to the right line.',
  intro: [
    'Without Linux, an `ecall` stops the machine at a fault. A program can name its own handler for that, in a machine register. Such a register belongs to machine mode, the mode that a program without Linux runs in. It controls the processor, or says what happened.',
    'The handler\u2019s address goes in the machine register `mtvec` first. The name `mtvec` is short for machine trap vector. A trap then jumps to the handler, which goes back with an `mret` line. The name `mret` is short for machine return.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, handler
    csrw mtvec, t0
    li a0, 1
    ecall
    li a0, 2
${OFF}handler:
    mret
#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  // The example never ends: Step goes on for ever, and the question’s line marks the end of going through it.
  endless: true,
  registers: ['t0', 'a0'],
  hex: true,
  csrs: ['mtvec', 'mepc', 'mcause'],
  runTo: {line: 14},
  question: {
    file: 'main.s', line: 14, until: 14,
    text: 'Line 7 jumps to the handler, and the `mret` on line 14 goes back. Which line runs after line 14?',
    choices: [
      {value: 'A', label: 'Line 8, after the ecall', mistake: 'A trap goes back to the next line, as a call does',
        head: 'You chose A, but line 7 runs next.',
        text: 'A trap keeps the address of the line that caused it, not of the next line. So `mret` goes back to the `ecall` itself.'},
      {value: 'B', label: 'Line 7, the ecall again', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The trap kept the address of the `ecall` in the machine register `mepc` for later. The name `mepc` is short for machine exception program counter. Then `mret` goes back to that address, so the `ecall` runs again.'},
      {value: 'C', label: 'Line 4, the start', mistake: 'After a trap the program starts again',
        head: 'You chose C, but line 7 runs next.',
        text: 'Nothing starts again. The trap kept the address of the `ecall` in the machine register `mepc` for later. The name `mepc` is short for machine exception program counter. The `mret` line goes back to that address.'},
    ],
    none: {head: 'Line 7 runs next, as in B.', text: 'The trap kept the address of the `ecall` itself, and `mret` goes back to it.'},
  },
  run: 'Choose Run to line 14. The next line is marked. The panel Machine registers shows `mtvec` and what the trap kept. The name `mepc` is short for machine exception program counter, and `mcause` for machine cause.',
  follow: 'Choose Step from the start. Watch `mepc` and `mcause` change when line 7 runs.',
  why: [
    'Line 5 puts the handler\u2019s address in `mtvec` with a `csrw` instruction. The name `csrw` is short for control and status register write. That longer name is the manual\u2019s name for a machine register. Line 7 is a trap, so the processor goes to the handler\u2019s address.',
    'The trap also keeps two things in other machine registers. In `mepc` it keeps the address of line 7. In `mcause` it keeps 11, the number for an `ecall` line. The name `mcause` is short for machine cause.',
    'The `mret` on line 14 jumps to the address that `mepc` holds. That is the `ecall` again, so the program goes round for ever.',
    {head: 'Go back past the trap'},
    'The handler can read `mepc` into a register with a `csrr` instruction. The name `csrr` is short for control and status register read. A `csrw` line writes the new address back. An instruction here takes 4 bytes, so adding 4 points at the next line:',
    {code: '    csrr t0, mepc\n    addi t0, t0, 4\n    csrw mepc, t0'},
    'When bit 0 of `mtvec` is 1, each interrupt has its own handler in a table. Every other trap still goes to the first address, an `ecall` too. This chapter leaves bit 0 at 0, so one handler takes every trap.',
  ],
  tries: ['Put the three lines that add 4 to `mepc` before the `mret` on line 14. Run again. Does the program end now, and what does `a0` hold?'],
  takeaway: 'A trap keeps the address of its own line in `mepc` and jumps to the handler. A handler that should go on past the trap adds 4 to `mepc` first.',
  fix: {
    goal: ['The `ecall` on line 7 jumps to the handler, which adds 10 to `t0` before it goes back. The program should then go on after the `ecall` line and end. At the end `a0` should hold 16. The program never ends now.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, handler
    csrw mtvec, t0
    li t0, 5
    ecall
    addi a0, t0, 1
${OFF}handler:
    addi t0, t0, 10
    mret
#file link.ld
${SCRIPT}`,
    registers: ['t0', 'a0'],
    expect: {a0: 16},
    again: [{register: 't0', from: 5, to: 7, expect: {a0: 18}}],
    hints: [
      ...FAULTS.slice(1, -1),
      NO_HANDLER,
      OFF_GONE,
      NO_MRET,
      {phase: 'endless', source: String.raw`^(?![^]*\bcsrw\s+mepc\b)`, text: 'The handler goes back to the `ecall` itself, which jumps to the handler again, and so on for ever. Before the `mret` line, move `mepc` on to the next line.',
        more: 'Read `mepc` with `csrr` into a register, and add 4. Write it back with `csrw` before the `mret` line.'},
      {phase: 'endless', text: 'The program never ends now. Does the handler add 4 to the address in `mepc` before its `mret` line?'},
      {phase: 'registers', source: String.raw`\bcsrr\s+t0\s*,\s*mepc\b`, text: 'The program ends, but `a0` does not hold 16. The handler reads `mepc` into `t0` as well, so the number of the main program is lost. Read `mepc` into another register instead.'},
      {phase: 'registers', text: 'The program ends, but `a0` does not hold 16. The trap, the handler\u2019s `addi` line and the line after the trap should each run once. Does the handler add exactly 4 to `mepc` before it goes back?'},
      CRASH,
    ],
    general: 'The handler should add 4 to `mepc` first, in a register that the main program does not need. Then its `mret` goes back to the line after the `ecall` line.',
    solution: {change: [['    addi t0, t0, 10\n    mret\n', '    addi t0, t0, 10\n    csrr t1, mepc\n    addi t1, t1, 4\n    csrw mepc, t1\n    mret\n']], why: 'The handler moves `mepc` on by 4 in another register, so it goes back past the trap and leaves `t0` as it was.'},
    pass: 'The handler now goes back to the line after the `ecall` line, and keeps the number in `t0` as well. The page also tried `t0` with another number.',
  },
};
