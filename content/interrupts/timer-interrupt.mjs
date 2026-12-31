// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {CRASH, NO_HANDLER, OFF_GONE} from './scripts.mjs';

export default {
  id: 'timer-interrupt',
  title: 'The timer interrupts',
  objective: 'Turn on the timer\u2019s interrupt, and read in `mcause` why the handler runs.',
  intro: [
    'The timer can stop the program between two instructions and jump to the handler. That is an interrupt. It comes when `mtime` reaches the number in `mtimecmp` at 0x02004000. The name `mtimecmp` is short for machine time compare.',
    'Two bits must be 1 as well. Bit 7 of `mie` lets the timer interrupt, and bit 3 of `mstatus` lets any interrupt come. The name `mie` is short for machine interrupt enable, and `mstatus` for machine status.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, handler
    csrw mtvec, t0
    li t0, 0x02004000
    li t1, 2
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
loop:
    j loop
handler:
    csrr a1, mcause
${OFF}#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 'a1'],
  hex: true,
  csrs: ['mtime', 'mtimecmp', 'mip', 'mcause'],
  question: {
    file: 'main.s', line: 16, until: 'end',
    text: 'The main program only goes round its loop. The handler copies `mcause` into `a1` and turns the machine off. What does `a1` hold?',
    choices: [
      {value: 'A', label: '7', mistake: 'An interrupt has a cause like any trap, with no mark of its own',
        head: 'You chose A, but `a1` holds 0x8000000000000007.',
        text: 'The cause is 7, the timer. The top bit of `mcause` is 1 as well, which says that an interrupt came, and no instruction caused it.'},
      {value: 'B', label: 'The top bit and 7', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The top bit says that an interrupt came. The 7 says which one: the timer.'},
      {value: 'C', label: '11, as for an ecall', mistake: 'Every jump to the handler has the same cause',
        head: 'You chose C, but `a1` holds 0x8000000000000007.',
        text: 'No `ecall` ran. The timer interrupted the loop, so the cause is 7 with the top bit set.'},
    ],
    none: {head: 'The register `a1` holds 0x8000000000000007, as in B.', text: 'The top bit says that an interrupt came, and the 7 says that it was the timer.'},
  },
  run: 'Choose Run. Look at `a1` in Registers, and at the panel Machine registers.',
  follow: 'Choose Step until the loop on line 14 runs, then Step on about 20 times. Watch `mtime` count up to `mtimecmp` while the loop goes round.',
  why: [
    'Lines 6 to 8 store 2 in `mtimecmp` at 0x02004000. Lines 9 to 12 set bit 7 of `mie` and bit 3 of `mstatus` as well. The instruction `csrs` sets bits. Its name is short for control and status register set.',
    'The loop on line 14 then goes round. When `mtime` reaches 2, bit 7 of `mip` turns on, and the timer\u2019s interrupt waits. The name `mip` is short for machine interrupt pending.',
    'Both bits are on, so the processor goes to the handler before the next instruction. It keeps that instruction\u2019s address in `mepc` for the `mret` line.',
    'Line 16 copies the cause from `mcause` into `a1` before the end. Its top bit says that an interrupt came, not a fault. The low bits say 7, the timer.',
    {head: 'Three switches'},
    {list: ['The time in `mtimecmp` says when the timer\u2019s interrupt comes. Here it starts at the largest number, so the interrupt never comes by itself. On other machines it may start at any number, so a program sets it before the two bits.', 'Bit 7 of `mie` lets the timer interrupt.', 'Bit 3 of `mstatus` lets any interrupt come at all.']},
  ],
  tries: ['Take out lines 11 and 12. Run again. What happens now?'],
  takeaway: 'The timer interrupts when `mtime` reaches `mtimecmp` and two bits are 1. Bit 7 of `mie` is one of them, and bit 3 of `mstatus` the other.',
  fix: {
    goal: ['The timer\u2019s interrupt should come when `mtime` reaches the number that `t1` holds. The handler then copies the time into `a2` and turns the machine off. At the end `a2` should hold 20. The program never ends now.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, handler
    csrw mtvec, t0
    li t0, 0x02004000
    li t1, 20
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    csrs mstatus, t0
loop:
    j loop
handler:
    li t0, 0x0200bff8
    ld a2, 0(t0)
${OFF}#file link.ld
${SCRIPT}`,
    registers: ['t1', 'a2'],
    expect: {a2: 20},
    again: [{register: 't1', from: 20, to: 45, expect: {a2: 45}}],
    hints: [
      ...FAULTS.slice(0, -1),
      NO_HANDLER,
      OFF_GONE,
      {phase: 'endless', source: String.raw`^(?![^]*\bcsrs\s+mstatus\b)`, text: 'The timer reaches `mtimecmp` and the interrupt waits, but no interrupt may come at all yet. One more bit must be 1. Which register holds it?',
        more: 'Before the loop, set bit 3 of `mstatus` with `csrs` and a register that holds 8.'},
      {phase: 'endless', source: String.raw`\bli\s+(\w+)\s*,\s*(?!8\b|0x0*8\b)\S+[ \t]*\n(?:(?![ \t]*li\s+\1\b).*\n)*?[ \t]*csrs\s+mstatus\s*,\s*\1\b`, text: 'The program sets a bit of `mstatus` already, but not the one that lets any interrupt come. Which bit is that, and which number sets it?',
        more: 'Bit 3 has the number 8. Before the line that sets bits of `mstatus` runs, put 8 in its register.'},
      {phase: 'endless', text: 'The program never ends now. Before the loop, does the program still store `t1` in `mtimecmp` as given? Does it set bit 7 of `mie` and bit 3 of `mstatus` with 0x80 and 8?'},
      {phase: 'registers', text: 'The handler runs, but `a2` is not the number that `t1` holds. Does the program store `t1` in `mtimecmp` first, and wait in its loop until the interrupt comes? Does the handler load `mtime` into `a2` as given?'},
      CRASH,
    ],
    general: 'Before the loop, the program should set bit 3 of `mstatus` so that the timer\u2019s interrupt may come. That bit has the number 8.',
    solution: {change: [['    csrs mie, t0\n    csrs mstatus, t0\n', '    csrs mie, t0\n    li t0, 8\n    csrs mstatus, t0\n']], why: 'The number 8 sets bit 3 of `mstatus` so that interrupts may come, and the timer\u2019s interrupt stops the loop.'},
    pass: 'Bit 3 of `mstatus` now lets the interrupt come. The handler then runs at the time that `mtimecmp` holds. The page also tried another time.',
  },
};
