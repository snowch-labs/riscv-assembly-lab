// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, CAUSE, CRASH, FAULT, IRQ, PIN, SETUP_PRESS as SETUP, STORM, TWICE, WRONG_WAY} from './setup.mjs';

// Presses of the button, in cycles of about 48 MHz: at 1.3 and 3.3 seconds, each held for a tenth of a second.
const PRESSES = [[62400000, true], [67200000, false], [158400000, true], [163200000, false]];

export default {
  id: 'pause',
  title: 'A blink you can pause',
  objective: 'Write one handler for the timer and the button: the timer blinks the LED, and each press pauses or resumes the blink.',
  intro: [
    'Here you put the chapter together. The main program sets up both interrupts and sleeps. The register `s0` is 0 while the blink runs, and 1 while it is paused.',
    'The given `setup` also lets a press of the button interrupt, with cause 11. A handler clears each press with a store of bit 30 at INTR1, 0x40028234.',
  ],
  action: 'run',
  registers: ['s0'],
  hex: true,
  board: {time: true, button: true, presses: PRESSES, see: 'With a push button from GP15 to GND, the green LED blinks about twice a second. A press stops the blink, and the next press starts it again. A real button may bounce, so now and then a press seems to do nothing.'},
  csrs: ['mepc', 'mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
  fix: {
    goal: [
      'Every 250000 ticks, about a quarter of a second, the LED should flip, unless the blink is paused. Each press of the button pauses the blink, or resumes it. Write the handler:',
      {list: [
        'Read `mcause` first. For the timer, the top bit and 7: flip the LED unless `s0` is 1, and move MTIMECMP on by 250000 either way.',
        'For the button, the top bit and 11: flip `s0` between 0 and 1, and clear bit 30 of INTR1 at 0x40028234.',
        'End each part with `mret` to go back.',
      ]},
      'The page presses the button twice, and counts the changes of the LED before, between and after the presses.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li s0, 0 # 0 runs, 1 paused
    la t0, handler
    csrw mtvec, t0
    li t0, 0xd0000000 # SIO
    sw x0, 0x1bc(t0) # high half
    li t1, 250000
    sw t1, 0x1b8(t0) # MTIMECMP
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
    registers: ['s0'],
    button: PRESSES,
    settle: 91200000,
    maxSteps: 40000,
    expect: {forever: true, board: {strayRet: false, window0: {atLeast: 4, atMost: 6}, window1: 0, window2: 0, window3: 0, window4: {atLeast: 6}, gap: {atLeast: 11500000, atMost: 12500000}}},
    hints: [
      {phase: 'board', source: String.raw`handler:\s*#file`, text: 'The handler is still empty, so the first interrupt runs into the next file. Write the handler under the label `handler` and end each part with `mret` there.'},
      {phase: 'crash', source: String.raw`handler:\s*#file`, text: 'The handler is still empty, so the first interrupt runs into the next file. Write the handler under the label `handler` and end each part with `mret` there.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...IRQ({timer: true, pins: true, given: true}),
      ...BUTTON('board'),
      ...FAULT,
      CAUSE,
      ...WRONG_WAY,
      ...STORM('Each time the timer comes, its part should move MTIMECMP on by 250000, paused or not.'),
      TWICE,
      {phase: 'board', board: {window0: 0}, text: 'The LED never flips before the first press. For the timer\u2019s interrupt, with `mcause` at 0x80000007, flip bit 25 at 0xd0000028 while `s0` is 0.'},
      {phase: 'board', board: {window0: 1, changes: 1, timerTraps: {atLeast: 6}}, text: 'The LED changes only once, though the timer comes again and again. Its part should flip bit 25 with a store at 0xd0000028.'},
      {phase: 'board', board: {window0: {atLeast: 1, atMost: 3}}, text: 'The LED flips too seldom before the first press. Each time the timer comes, move MTIMECMP on by 250000 from where it was.'},
      // A button's part that also changes the LED: a change at the first press, none while paused. Before the gap's
      // hint, since a change at the press comes soon after a tick.
      {phase: 'board', board: {window1: {atLeast: 1}, window2: 0}, text: 'The LED changes at the first press. The button\u2019s part should only flip `s0` and clear INTR1, and leave the LED to the timer\u2019s part.'},
      // The LED changes in a press's interrupt: the button's part changes it, or runs on into the timer's part.
      {phase: 'board', board: {pinLed: true}, text: 'The LED changes in the button\u2019s interrupt. That part should only flip `s0` and clear INTR1, and end with `mret` before the timer\u2019s part.'},
      {phase: 'board', board: {gap: {atMost: 11499999}}, text: 'Some flips come too close together. Each time the timer comes, move MTIMECMP on by 250000, from where it was, paused or not.'},
      {phase: 'board', board: {window0: {atLeast: 7}}, text: 'The LED flips too often before the first press. Move MTIMECMP on by 250000 each time, about a quarter of a second.'},
      {phase: 'board', board: {window3: {atLeast: 1}}, text: 'The LED flips at the second press. The button\u2019s part should only flip `s0` and clear INTR1, and end with `mret` before the timer\u2019s part.'},
      {phase: 'board', board: {window2: {atLeast: 1}}, text: 'The LED still blinks after the first press. A press should flip `s0` to 1, and the timer\u2019s part should not flip the LED while `s0` is 1.'},
      {phase: 'board', board: {window4: {atMost: 5}}, text: 'The LED does not blink again after the second press. A press should flip `s0` back to 0, and clear bit 30 of INTR1 each time.'},
      {phase: 'board', board: {gap: {atLeast: 12500001}}, text: 'The LED flips too seldom. Each time the timer comes, move MTIMECMP on by 250000 from where it was.'},
      {phase: 'board', text: 'The LED should blink before the first press, stay as it is until the second, and blink again after it. The timer\u2019s part looks at `s0` each time, and a press flips it.'},
      CRASH,
    ],
    general: 'The handler reads `mcause` first. For 0x80000007 it flips the LED unless `s0` is 1, and moves MTIMECMP on by 250000. For 0x8000000b it flips `s0` and clears bit 30 of INTR1.',
    solution: {change: [['    # Your handler here\n', `    csrr t0, mcause
    li t1, 0x80000007 # the timer
    beq t0, t1, timer
    xori s0, s0, 1 # flip s0
    li t0, 0x40028234 # INTR1
    li t1, 1 << 30 # pin 15 fell
    sw t1, 0(t0)
    mret
timer:
    li t0, 0xd0000000 # SIO
    bne s0, x0, later
    li t1, 1 << 25 # pin 25
    sw t1, 0x28(t0) # flips
later:
    lw t1, 0x1b8(t0) # MTIMECMP
    li t2, 250000
    add t1, t1, t2
    sw t1, 0x1b8(t0) # MTIMECMP
    mret
`]], why: 'The timer flips the LED only while `s0` is 0 and always moves MTIMECMP on, and each press flips `s0` and clears its bit in INTR1.'},
    pass: 'The LED blinks, stays still after the first press, and blinks again after the second.',
  },
};
