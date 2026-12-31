// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, IRQ, PIN, SETUP_TICK as SETUP, TWICE} from './setup.mjs';

// The part of main.s that sets up the timer's interrupt, with the handler at `label` and the registers `a` and `b`.
export const TIMER = (label, a = 't0', b = 't1') => `    la ${a}, ${label}
    csrw mtvec, ${a}
    li ${a}, 0xd0000000 # SIO
    sw x0, 0x1bc(${a}) # MTIMECMPH
    li ${b}, 500000
    sw ${b}, 0x1b8(${a}) # MTIMECMP
    li ${b}, 0x80 # timer, bit 7
    csrs mie, ${b}
    csrsi mstatus, 8 # MIE, bit 3
sleep:
    wfi
    j sleep
`;

export default {
  id: 'board-timer',
  title: 'Blink on a timer interrupt',
  objective: 'Let the board\u2019s timer interrupt the core, and blink the LED from the handler while the core sleeps.',
  intro: [
    'Chapter 22 let a timer interrupt a program. The cores of the Pico 2 have the same machine registers, and the board has MTIME and MTIMECMP too.',
    'Once `setup` has run, MTIME counts about a million ticks a second. MTIMECMP is at 0xd00001b8, and its high half 4 bytes on. When MTIME reaches it, the timer\u2019s interrupt comes.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${TIMER('tick')}.balign 4
tick:
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x28(t0) # OUT_XOR
    lw t1, 0x1b8(t0) # MTIMECMP
    li t2, 500000
    add t1, t1, t2
    sw t1, 0x1b8(t0) # MTIMECMP
    mret
${SETUP}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2'],
  hex: true,
  endless: true,
  board: {time: true, see: 'The green LED blinks about once a second: on for half a second, then off for half a second.'},
  csrs: ['mtvec', 'mepc', 'mcause', 'mie', 'mip', 'mstatus', 'mtime', 'mtimecmp'],
  runTo: {line: 19, file: 'main.s', label: 'Run to line 19'},
  question: {
    file: 'main.s', line: 19,
    text: 'Run stops after the first line of the handler. What is in `mcause` then?',
    choices: [
      {value: 'A', label: 'The top bit and 7', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The top bit says that an interrupt came, and 7 is the cause number of the timer\u2019s interrupt.'},
      {value: 'B', label: '7',
        mistake: 'mcause has the cause number alone',
        head: 'You chose B, but `mcause` also has its top bit on.',
        text: 'Cause 7 without the top bit would be a store fault. The top bit, bit 31 on these cores, says that it was an interrupt.'},
      {value: 'C', label: 'The address of line 16',
        mistake: 'mcause says where to go back',
        head: 'You chose C, but `mepc` keeps that address, not `mcause` here.',
        text: 'The register `mepc` keeps where to go back. The register `mcause` says why the handler runs.'},
    ],
    none: {head: 'The register `mcause` holds the top bit and 7, as in A.', text: 'The top bit says interrupt, and 7 is the timer.'},
  },
  run: 'Choose Run to line 19. The panel Machine registers shows what the processor kept when the interrupt came.',
  follow: 'Choose Step until the set-up has run and the core sleeps in its `wfi` on line 15. The next Step waits for the timer, and then the handler runs.',
  why: [
    'Lines 5 and 6 put the handler\u2019s address in `mtvec` for traps. The low 2 bits of `mtvec` choose its mode, so line 17 makes that address a multiple of 4.',
    'Both halves of MTIMECMP start at 0xffffffff, so line 8 puts 0 in the high half. Line 10 sets the low half to 500000 ticks, about half a second.',
    'Line 12 sets bit 7 of `mie` for the timer, and line 13 sets bit 3 of `mstatus` for all interrupts.',
    'Line 15, `wfi` for wait for interrupt, lets the core sleep. When the interrupt comes, the core goes to the handler, and `mepc` keeps line 16.',
    {head: 'The next tick'},
    'The handler flips the LED. Then it moves MTIMECMP on by 500000, so that the timer is no longer due. Its `mret` goes back to line 16.',
    'While it sleeps, the core runs nothing, so the page moves the time on to the next interrupt at once. A board uses less power while its core sleeps.',
  ],
  tries: ['Choose Step until the handler has run its `mret` and the core sleeps again. What does `mip` show then?'],
  takeaway: 'MTIMECMP at 0xd00001b8, with 0 in its high half, sets when the timer interrupts. The handler moves it on, and the core sleeps in a `wfi` between interrupts.',
  fix: {
    goal: ['The LED should blink, on for half a second and off for half a second. Now it flickers as fast as it can. Mend the handler.',
      'Leave the time at 500000 ticks.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${TIMER('flip', 'a0', 'a1')}.balign 4
flip:
    li a0, 0xd0000000 # SIO
    li a1, 1 << 25 # pin 25
    sw a1, 0x28(a0) # OUT_XOR
    mret
${SETUP}`,
    registers: ['a0', 'a1'],
    maxSteps: 20000,
    expect: {forever: true, board: {changes: {atLeast: 3}, gap: {atLeast: 23000000, atMost: 25000000}}},
    hints: [
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      // Before the shared hints, whose hint for the high half is more general.
      {phase: 'board', board: {cmphigh: 0xffffffff}, text: 'The high half of MTIMECMP still holds 0xffffffff, so the timer is never due. Keep the store of `x0` at 0x1bc past SIO.'},
      {phase: 'board', board: {cmphigh: {atLeast: 1}}, text: 'The high half of MTIMECMP is not 0, so the timer is not due for a very long time. Only `x0` should go there, at 0x1bc past SIO.'},
      // A fault in the handler: its trap comes back to the handler again and again, and looks like a storm.
      {phase: 'board', board: {lost: false, faults: {atLeast: 1}, faultCause: {atLeast: 4, atMost: 7}}, text: 'A load or store faults, and its trap goes to the handler again and again. Does each one go through `a0` there, with the right offset after 0xd0000000?'},
      {phase: 'board', board: {lost: false, faults: {atLeast: 1}}, text: 'An instruction faults, and its trap goes to the handler again and again. Look at each line of the handler before its `mret` there.'},
      ...IRQ({timer: true}),
      TWICE,
      {phase: 'board', board: {gap: {atMost: 1000}, timerDue: true}, text: 'MTIMECMP stays where it is, so the timer is still due when the handler returns. The interrupt comes again at once, and the LED flickers.',
        more: 'Before `mret` load MTIMECMP from 0x1b8 past `a0` and add 500000 to it. Then store it back there.'},
      {phase: 'board', board: {gap: {atMost: 22999999}}, text: 'The LED flips too often. The handler should move MTIMECMP on by 500000 each time, from where it was.'},
      {phase: 'board', board: {gap: {atLeast: 25000001}}, text: 'The LED flips too seldom. Move MTIMECMP on by 500000 each time, about half a second.'},
      {phase: 'board', board: {changes: {atMost: 2}}, text: 'The LED changes too seldom. The handler should flip bit 25 at 0x28 past SIO and move MTIMECMP on by 500000 from where it was. Then its `mret` goes back.'},
      CRASH,
    ],
    general: 'Before its `mret` the handler should load MTIMECMP, add 500000 and store it back. Then the next interrupt comes half a second later.',
    solution: {change: [['    sw a1, 0x28(a0) # OUT_XOR\n    mret\n', '    sw a1, 0x28(a0) # OUT_XOR\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n']], why: 'The handler moves MTIMECMP on by 500000, so the timer is no longer due until half a second later.'},
    pass: 'The LED blinks: each interrupt flips it, and moves the next one half a second on.',
  },
};
