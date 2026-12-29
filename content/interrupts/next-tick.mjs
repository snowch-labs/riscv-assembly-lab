// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {CRASH, NO_HANDLER, NO_MRET, OFF_GONE} from './scripts.mjs';

export default {
  id: 'next-tick',
  title: 'Again and again',
  objective: 'Move `mtimecmp` on in the handler, so that the timer\u2019s interrupt comes again at a steady beat.',
  intro: [
    'Here the handler does not turn the machine off. It adds 1 to `a0` and goes back with `mret` to where the interrupt came.',
    'The main program waits in a loop until `a0` is 3, and then turns the machine off.',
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
    li t2, 3
loop:
    blt a0, t2, loop
${OFF}handler:
    addi a0, a0, 1
    mret
#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  // The example never ends: Step goes on for ever, and the question’s line marks the end of going through it.
  endless: true,
  registers: ['a0', 't2'],
  csrs: ['mtime', 'mtimecmp', 'mip', 'mepc'],
  runTo: {steps: 164, label: 'Run to the second interrupt', done: 'The second interrupt came'},
  question: {
    file: 'main.s', line: 22, until: 22,
    text: 'The interrupt comes when `mtime` reaches 10. What happens after the `mret` on line 22?',
    choices: [
      {value: 'A', label: 'The loop goes on, until the next interrupt', mistake: 'The interrupt is over once the handler has run',
        head: 'You chose A, but the handler runs again at once.',
        text: 'The timer\u2019s interrupt still waits, because `mtime` is still at `mtimecmp` or past it. So it comes again before the loop can run.'},
      {value: 'B', label: 'The handler runs again at once', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Nothing moved `mtimecmp` on. The interrupt still waits, so it comes again before the next instruction of the loop.'},
      {value: 'C', label: 'The program ends', mistake: 'An mret ends the program',
        head: 'You chose C, but the handler runs again at once.',
        text: 'An `mret` goes back to the loop. The interrupt still waits there, so the handler runs again at once.'},
    ],
    none: {head: 'The handler runs again at once, as in B.', text: 'Nothing moved `mtimecmp` on, so the interrupt still waits and comes again.'},
  },
  run: 'Choose Run to the second interrupt. Then look at the line that is marked next, and at `mip` in the panel.',
  follow: 'Choose Step until the loop on line 15 runs, then Leave the loop. The loop never ends. Choose Step a few times then, and watch `a0` grow while the handler runs again and again.',
  why: [
    'When `mtime` reaches 10, bit 7 of `mip` turns on, and the handler runs. Its `mret` goes back to the loop, at the address that `mepc` holds.',
    'Bit 7 of `mip` stays on while the timer is at `mtimecmp` or past it. So the interrupt comes again before the loop can run, and again after that.',
    'So the loop\u2019s line never runs again, and `a0` grows for ever.',
    'In the handler no interrupt comes, because a trap turns bit 3 of `mstatus` off. The `mret` turns that bit on again, so the waiting interrupt comes at once.',
    {head: 'Move the time on'},
    'A handler that wants the next interrupt later moves `mtimecmp` on. Adding the period to the old time keeps a steady beat, even when a handler runs late:',
    {code: '    li t0, 0x02004000\n    ld t1, 0(t0)\n    addi t1, t1, 10\n    sd t1, 0(t0)'},
    'Then bit 7 of `mip` turns off, and the loop runs until `mtime` reaches the new time.',
  ],
  tries: ['Put the four lines that move `mtimecmp` before the `mret` on line 22. Run again. Does the program end now?'],
  takeaway: 'The timer\u2019s interrupt waits while `mtime` is at `mtimecmp` or past it. A handler moves `mtimecmp` on, or it runs again at once.',
  fix: {
    goal: ['The interrupt should come every 10 ticks, the number that `s0` holds. After 3 interrupts the loop ends, and the program copies the time into `a1` and turns the machine off. At the end `a1` should hold 30. The program never ends now.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li s0, 10
    la t0, handler
    csrw mtvec, t0
    li t0, 0x02004000
    sd s0, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
    li a0, 0
    li t2, 3
loop:
    blt a0, t2, loop
    li t0, 0x0200bff8
    ld a1, 0(t0)
${OFF}handler:
    addi a0, a0, 1
    mret
#file link.ld
${SCRIPT}`,
    registers: ['s0', 'a0', 'a1'],
    expect: {a0: 3, a1: 30},
    again: [{register: 's0', from: 10, to: 25, expect: {a0: 3, a1: 75}}, {register: 't2', from: 3, to: 5, expect: {a0: 5, a1: 50}}],
    hints: [
      ...FAULTS.slice(0, -1),
      NO_HANDLER,
      OFF_GONE,
      NO_MRET,
      {phase: 'endless', source: String.raw`\bhandler:(?![^]*\bsd\s)`, text: 'The handler goes back, but `mtimecmp` stays where it was, so the interrupt comes again at once. Before the `mret` line, store a later time in `mtimecmp` at 0x02004000.',
        more: 'In the handler load `mtimecmp` and add `s0` to it. Store it back before the `mret` line.'},
      {phase: 'endless', text: 'The program never ends now. Does the timer still interrupt? Before its `mret` line, does the handler store a later time in `mtimecmp` at 0x02004000?'},
      {phase: 'registers', text: 'The program ends, but `a1` is not 3 times the period. Does the handler add `s0` to `mtimecmp` each time? Does the main program wait for 3 interrupts, and then load `mtime` into `a1` as given?'},
      CRASH,
    ],
    general: 'The handler should add `s0` to `mtimecmp` before it goes back. Then the next interrupt comes one period later.',
    solution: {change: [['    addi a0, a0, 1\n    mret\n', '    addi a0, a0, 1\n    li t0, 0x02004000\n    ld t1, 0(t0)\n    add t1, t1, s0\n    sd t1, 0(t0)\n    mret\n']], why: 'The handler moves `mtimecmp` on by one period, so the interrupt stops waiting until then.'},
    pass: 'The handler now moves `mtimecmp` on by `s0` each time, so the interrupt comes at a steady beat. The page also tried another period and another count.',
  },
};
