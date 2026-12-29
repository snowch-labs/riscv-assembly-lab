// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {CRASH, HANDLER_FAULT, NO_HANDLER, NO_MRET, NO_SP, OFF_GONE, STACK} from './scripts.mjs';

export default {
  id: 'save-registers',
  title: 'Save what the handler uses',
  objective: 'Save the registers that a handler changes on the stack, and load them back before the `mret` line.',
  intro: [
    'The main program counts in `t0` up to 200. Every 10 ticks the timer\u2019s interrupt comes, and the handler moves `mtimecmp` on.',
    'The handler uses `t0` too, for the address of `mtimecmp` in memory.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, handler
    csrw mtvec, t0
    li t0, 0x02004000
    li t1, 10
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
    li t2, 200
loop:
    addi t0, t0, 1
    blt t0, t2, loop
${OFF}handler:
    li t0, 0x02004000
    ld t1, 0(t0)
    addi t1, t1, 10
    sd t1, 0(t0)
    mret
#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  hex: true,
  csrs: ['mtime', 'mtimecmp', 'mepc'],
  question: {
    file: 'main.s', line: 16, until: 'end',
    text: 'Line 11 leaves 8 in `t0` for the loop, so the count starts at 8. What does `t0` hold at the end?',
    choices: [
      {value: 'A', label: '200', mistake: 'A handler has registers of its own',
        head: 'You chose A, but `t0` holds 0x2004000.',
        text: 'There is only one set of registers. The handler put the address of `mtimecmp` in `t0` for its own use. The loop went on from that number.'},
      {value: 'B', label: 'Far more than 200', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The interrupt came in the middle of the count. The handler put the address 0x2004000 in `t0` for its own use. The loop stopped, because that is not less than 200.'},
      {value: 'C', label: 'None: the machine stops at a fault', mistake: 'A handler may not change a register that the main program uses',
        head: 'You chose C, but `t0` holds 0x2004000.',
        text: 'Nothing guards the registers. The handler and the main program share them all, so the handler put 0x2004000 in `t0` for its own use. The loop then stopped.'},
    ],
    none: {head: 'The register `t0` holds 0x2004000, as in B.', text: 'The handler left the address of `mtimecmp` in `t0` at each interrupt. The loop stopped, because that is not less than 200.'},
  },
  run: 'Choose Run, and look at `t0` in Registers.',
  follow: 'Choose Step until the loop on line 15 runs, then Leave the loop. The interrupt comes during the loop. Look at `t0` when the loop has ended.',
  why: [
    'The loop counted up in `t0` from 8. After 10 ticks the interrupt came between two lines of the loop. Line 22 then put 0x2004000 in `t0` for the handler.',
    'After the `mret` on line 26 the loop went on with that number. It was not less than 200, so the loop ended at once.',
    'The main program could not know. An interrupt can come between any two instructions, so the program never knows when to keep its registers safe.',
    {head: 'The handler keeps them'},
    'So a handler saves every register that it changes, and loads each one back before its `mret` line. The stack is a good place:',
    {code: '    addi sp, sp, -16\n    sd t0, 0(sp)\n    sd t1, 8(sp)'},
    'Before the `mret` line it loads both registers back, and adds 16 to `sp` again. Then the main program finds its registers as it left them.',
  ],
  tries: ['Change the 200 on line 13 to 50. Run again. What does `t0` hold now, and did the interrupt come during the loop?'],
  takeaway: 'An interrupt can come between any two instructions. So a handler saves every register that it changes, and loads it back before it goes back.',
  fix: {
    goal: ['The loop adds the numbers from 100 down to 1, so at the end `t2` should hold 5050. Then the program waits until the handler has counted 3 interrupts in `a2` for it.', 'The handler moves `mtimecmp` on. On the way it changes `t2` and `t3` as well. Make it save them and load them back.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la sp, stack_top
    la t0, handler
    csrw mtvec, t0
    li t0, 0x02004000
    li t1, 10
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
    li a2, 0
    li t2, 0
    li t3, 100
loop:
    add t2, t2, t3
    addi t3, t3, -1
    bne t3, x0, loop
    li t4, 3
wait:
    blt a2, t4, wait
${OFF}handler:
    addi a2, a2, 1
    li t3, 0x02004000
    ld t2, 0(t3)
    addi t2, t2, 10
    sd t2, 0(t3)
    mret
#file link.ld
${STACK}`,
    registers: ['t2', 't3', 'a2', 'sp'],
    expect: {t2: 5050, a2: 3, sp: 0x80100000},
    again: [{register: 't3', from: 100, to: 60, expect: {t2: 1830, a2: 3, sp: 0x80100000}}],
    hints: [
      ...FAULTS.slice(0, -1),
      NO_HANDLER,
      OFF_GONE,
      NO_MRET,
      NO_SP,
      {phase: 'endless', source: String.raw`^(?![^]*\bsd\s+t3\s*,\s*\d+\s*\(\s*sp\s*\))`, text: 'The program never ends. The handler leaves its own number in `t3` for the loop, and the loop counts down from that. Save that register on the stack at the start of the handler.'},
      {phase: 'registers', source: String.raw`^(?![^]*\bsd\s+t2\s*,\s*\d+\s*\(\s*sp\s*\))`, text: 'The sum is wrong, because the handler leaves its own number in `t2` each time. At the start of the handler save it on the stack. Load it back before the `mret` line.'},
      {phase: 'registers', source: String.raw`^(?![^]*\bld\s+t2\s*,\s*\d+\s*\(\s*sp\s*\)[^]*\bmret\b)`, text: 'The handler saves `t2` on the stack, but does not load it back before the `mret` line. So the main program finds the handler\u2019s number there.'},
      {phase: 'registers', regs: {t2: 5050}, wrong: ['a2'], text: 'The sum is right, but `a2` is not 3. Does the program still wait until the handler has run 3 times?'},
      {phase: 'registers', regs: {t2: 5050}, wrong: ['sp'], text: 'The sum is right, but `sp` is not where it was at the start. Before its `mret` line the handler should add back to `sp` exactly what it took.'},
      {phase: 'registers', text: 'The sum is not right yet. Do the lines of the sum run as given? Does the handler save `t2` and `t3` at its start, and load each from the same place?'},
      {phase: 'endless', text: 'The program never ends now. It waits until the handler has run 3 times. Does the timer still interrupt, and do the lines of the sum run as given? Does the handler load `t3` back from where it saved it, and put `sp` back?'},
      HANDLER_FAULT,
      CRASH,
    ],
    general: 'At its start the handler should save `t2` and `t3` on the stack. Before its `mret` line it loads both back.',
    solution: {change: [
      ['handler:\n    addi a2, a2, 1\n', 'handler:\n    addi sp, sp, -16\n    sd t2, 0(sp)\n    sd t3, 8(sp)\n    addi a2, a2, 1\n'],
      ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t3, 8(sp)\n    ld t2, 0(sp)\n    addi sp, sp, 16\n    mret\n'],
    ], why: 'The handler keeps `t2` and `t3` on the stack and loads them back, so the sum goes on with its own numbers.'},
    pass: 'The handler now leaves every register as it found it, so the sum is right however often the interrupt comes. The page also tried a shorter sum.',
  },
};
