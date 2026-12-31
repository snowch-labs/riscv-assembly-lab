// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, CAUSE, CRASH, FAULT, IRQ, PIN, SETUP_PRESS as SETUP, STORM, WRONG_WAY} from './setup.mjs';

// Presses at 0.5 and 3 seconds, each held for a tenth of a second.
const PRESSES = [[24000000, true], [28800000, false], [144000000, true], [148800000, false]];

export default {
  id: 'practice',
  title: 'A light for a second',
  objective: 'Light the LED at a press of the button, and let the timer put it out a second later.',
  intro: [
    'A light in a hall stays on for a while after someone presses its button. Here the button\u2019s interrupt lights the LED and sets the timer, and the timer\u2019s interrupt puts it out.',
    'As in the task, the given `setup` lets a press interrupt, with cause 11. A handler clears each press with a store of bit 30 at INTR1, 0x40028234.',
  ],
  action: 'run',
  registers: ['t0', 't1'],
  hex: true,
  board: {time: true, button: true, presses: PRESSES, see: 'With a push button from GP15 to GND, a press lights the green LED, and it goes out about a second later.'},
  csrs: ['mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
  fix: {
    goal: [
      'At each press, the LED should come on, and go off 1000000 ticks later, about a second. Write the handler:',
      {list: [
        'For the button, with `mcause` at 0x8000000b: set bit 25 at 0xd0000018, put MTIME plus 1000000 in MTIMECMP, and clear bit 30 of INTR1.',
        'For the timer, with `mcause` at 0x80000007: clear bit 25 at 0xd0000020, and put 0xffffffff in MTIMECMP so that the timer waits for the next press.',
        'End each part with `mret` to go back.',
      ]},
      'The main program has put 0 in the high half of MTIMECMP. The page presses the button twice.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    la t0, handler
    csrw mtvec, t0
    li t0, 0xd0000000 # SIO
    sw x0, 0x1bc(t0) # MTIMECMPH
    li t1, 0x880 # timer, press
    csrs mie, t1
    csrsi mstatus, 8 # MIE, bit 3
sleep:
    wfi
    j sleep
.balign 4
handler:
    # Your handler here
${SETUP}`,
    registers: ['t0', 't1'],
    button: PRESSES,
    settle: 96000000,
    maxSteps: 40000,
    expect: {forever: true, board: {strayRet: false, cmplow: 0xffffffff, window0: 0, window1: 1, window2: 1, window3: 1, window4: 1, litShortest: {atLeast: 46000000}, litLongest: {atMost: 50000000}}},
    hints: [
      {phase: 'board', source: String.raw`handler:\s*#file`, text: 'The handler is still empty, so the first interrupt runs into the next file. Write the handler under the label `handler` and end each part with `mret` there.'},
      {phase: 'crash', source: String.raw`handler:\s*#file`, text: 'The handler is still empty, so the first interrupt runs into the next file. Write the handler under the label `handler` and end each part with `mret` there.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...IRQ({timer: true, pins: true, given: true, armed: false}),
      ...BUTTON('board'),
      ...FAULT,
      CAUSE,
      ...WRONG_WAY,
      ...STORM('Each time the timer comes, its part should put 0xffffffff in MTIMECMP, so that the timer waits for the next press.'),
      {phase: 'board', board: {window1: 0}, text: 'The LED does not come on at the press. For `mcause` 0x8000000b the handler should store bit 25 at 0xd0000018, and clear bit 30 of INTR1.'},
      {phase: 'board', board: {litShortest: {atMost: 480000}, traps: {atMost: 2}}, text: 'The LED goes off at once, in the same interrupt as the press. Does the button\u2019s part end with `mret` before the timer\u2019s part?'},
      {phase: 'board', board: {litShortest: {atMost: 480000}, twice: false}, text: 'The LED goes off at once, because the timer comes just after the press. At the press, MTIMECMP should be MTIME plus 1000000.'},
      {phase: 'board', board: {litShortest: {atMost: 45999999}}, text: 'The LED goes off too soon. At the press, load MTIME from 0xd00001b0, add 1000000, and store that at MTIMECMP, 0xd00001b8.'},
      {phase: 'board', board: {window1: {atLeast: 2}}, text: 'The LED changes more than once during a press. Clear bit 30 of INTR1 in the button\u2019s part, and set MTIMECMP a second on from MTIME.'},
      // A time too long for the page: the timer is not due yet when the check stops.
      {phase: 'board', board: {window2: 0, timerTraps: 0, cmplow: {atMost: 0xfffffffe}}, text: 'The LED stays on too long, so the timer is not due yet when the page stops. At the press, MTIMECMP should be MTIME plus 1000000, about a second.'},
      {phase: 'board', board: {window2: 0}, text: 'The LED never goes off. Put MTIME plus 1000000 in MTIMECMP at the press, and clear bit 25 at 0xd0000020 when the timer comes.'},
      {phase: 'board', board: {litLongest: {atLeast: 50000001}}, text: 'The LED stays on too long. At the press, MTIMECMP should be MTIME plus 1000000, about a second.'},
      {phase: 'board', board: {window2: {atLeast: 2}}, text: 'The LED goes on and off again after it went off. In the timer\u2019s part, put 0xffffffff in MTIMECMP, so that the timer waits for the next press.'},
      {phase: 'board', board: {window0: 0, window1: 1, window2: 1, window3: 1, window4: 1}, text: 'The LED is right, but MTIMECMP does not end at 0xffffffff. The timer\u2019s part should put 0xffffffff there, so that the timer waits for the next press.'},
      {phase: 'board', text: 'At each press the LED should come on, and go off a second later. Tell the two causes apart by `mcause` and its top bit.'},
      CRASH,
    ],
    general: 'The button\u2019s part sets the LED, sets MTIMECMP to MTIME plus 1000000 and clears INTR1. The timer\u2019s part clears the LED and puts 0xffffffff in MTIMECMP.',
    solution: {change: [['    # Your handler here\n', `    csrr t0, mcause
    li t1, 0x80000007 # the timer
    beq t0, t1, timer
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x18(t0) # OUT_SET
    lw t1, 0x1b0(t0) # MTIME
    li t2, 1000000
    add t1, t1, t2
    sw t1, 0x1b8(t0) # MTIMECMP
    li t0, 0x40028234 # INTR1
    li t1, 1 << 30 # pin 15 fell
    sw t1, 0(t0)
    mret
timer:
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x20(t0) # OUT_CLR
    li t1, -1
    sw t1, 0x1b8(t0) # MTIMECMP
    mret
`]], why: 'A press lights the LED and sets the timer a second on, and the timer puts the LED out and waits for the next press.'},
    pass: 'The LED comes on at each press, and goes off about a second later.',
  },
};
