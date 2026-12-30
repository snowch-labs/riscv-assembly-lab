// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, PIN} from '../pico/setup.mjs';
import {SETUP_PINS} from './setup.mjs';

export default {
  id: 'board-tick',
  title: 'A clock that ticks',
  objective: 'Start the tick of the RISC-V cores, and wait for a time on SIO\u2019s timer in place of a count of rounds.',
  intro: [
    'In chapter 23 a blink waited for a number of rounds, so its time depended on the speed of the clock. The RP2350 also has a timer that counts time itself.',
    'SIO keeps a number of 64 bits called MTIME, for machine time. It goes up by 1 at each tick, and the low half is at 0xd00001b0. The ticks come from a part called TICKS, at 0x40108000. A program that starts from flash has to switch them on itself.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    # Tick: 12 cycles of clk_ref
    li t0, 0x40108000 # TICKS
    li t1, 12
    sw t1, 0x40(t0) # CYCLES
    li t1, 1
    sw t1, 0x3c(t0) # CTRL
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    li t2, 1000 # next flip
blink:
    sw t1, 0x28(t0) # OUT_XOR
wait:
    lw t3, 0x1b0(t0) # MTIME
    bltu t3, t2, wait
    addi t2, t2, 1000
    j blink
${SETUP_PINS}`,
  action: 'run',
  stepIn: 'why',
  endless: true,
  registers: ['t2', 't3'],
  board: {time: true},
  question: {
    file: 'main.s', line: 15, until: 'end',
    text: 'The LED flips each time MTIME has gone up by another 1000. How long is that on the board?',
    choices: [
      {value: 'A', label: 'About a millisecond', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Each tick is 12 cycles of a clock of about 12 MHz, so about a microsecond. 1000 ticks are about a millisecond.'},
      {value: 'B', label: '1000 instructions',
        mistake: 'MTIME counts instructions',
        head: 'You chose B, but MTIME counts ticks, not instructions.',
        text: 'A tick is about a microsecond, and in that time the core runs about 48 instructions. So 1000 ticks are about a millisecond.'},
      {value: 'C', label: 'About a second',
        mistake: 'A tick is a millisecond',
        head: 'You chose C, but 1000 ticks are about a millisecond.',
        text: 'A tick is about a microsecond, not a millisecond. For a second, the wait would be 1000000 ticks.'},
    ],
    none: {head: '1000 ticks are about a millisecond, as in A.', text: 'Each tick is about a microsecond.'},
  },
  run: 'Choose Run. The panel The board shows MTIME, and how often the LED changed.',
  follow: 'Choose Step again and again in the loop of lines 17 and 18. The core runs about 48 instructions in a tick, so `t3` goes up by 1 only about every 24 rounds.',
  why: [
    'Lines 6 to 10 start the tick. Line 8 says how many cycles of the reference clock `clk_ref` make one tick. Line 10 switches the tick on.',
    'After the boot ROM, `clk_ref` runs at about 12 MHz, so 12 of its cycles are about a microsecond. The clock is a ring oscillator, which is not exact, so every time here is about right.',
    'Line 17 loads the low half of MTIME. While it is below `t2` as an unsigned number, line 18 goes back to the load.',
    {head: 'A wait for a time'},
    'The loop ends when MTIME reaches the number in `t2` at last. Line 19 adds 1000 to `t2` so that the next flip comes 1000 ticks after this one, however long the flip itself took.',
    'The core runs about 48 instructions in a tick, so the page goes round the wait many times. A blink that you can see needs about 500000 ticks.',
  ],
  tries: ['Change both numbers 1000 to 2000, and run again. How far apart are the flips in the panel now?'],
  takeaway: 'TICKS makes a tick of about a microsecond once `RISCV_CTRL` is 1. MTIME at 0xd00001b0 counts the ticks, so a loop can wait for a time.',
  fix: {
    goal: ['The LED should flip each millisecond, but it never does. Mend the program, so that the LED flips each time MTIME has gone up by 1000.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a0, 0x40108000 # TICKS
    li a1, 12
    sw a1, 0x40(a0) # CYCLES
    li a0, 0xd0000000 # SIO
    li a1, 1 << 25 # pin 25
    li a2, 1000 # next flip
again:
    sw a1, 0x28(a0) # OUT_XOR
until:
    lw a3, 0x1b0(a0) # MTIME
    bltu a3, a2, until
    addi a2, a2, 1000
    j again
${SETUP_PINS}`,
    registers: ['a2', 'a3'],
    maxSteps: 400000,
    expect: {forever: true, board: {ticking: true, changes: {atLeast: 3}, gap: {atLeast: 40000, atMost: 56000}}},
    hints: [
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      {phase: 'board', board: {ticking: false, tickOn: 1}, text: 'The tick is on, but `RISCV_CYCLES` holds 0, so MTIME never counts. Store 12 there first, at 0x40 past TICKS.'},
      {phase: 'board', board: {ticking: false}, source: String.raw`0x3c\s*\(`, text: 'The tick is still off, so MTIME stays 0. The store at `RISCV_CTRL` should put 1 there, with `a0` still at TICKS.'},
      {phase: 'board', board: {ticking: false}, text: 'MTIME stays 0, so the wait never ends. The tick needs one more store: 1 in `RISCV_CTRL` at 0x3c past TICKS.',
        more: 'After the store at `RISCV_CYCLES` put 1 in `a1` again. Store it at 0x3c past `a0` before the lines that set `a0` to SIO.'},
      {phase: 'board', board: {tickCycles: {atLeast: 1, atMost: 11}}, text: 'The tick is faster than it should be, because `RISCV_CYCLES` holds fewer than 12 cycles. Store 12 there, at 0x40 past TICKS.'},
      {phase: 'board', board: {tickCycles: {atLeast: 13}}, text: 'The tick is slower than it should be, because `RISCV_CYCLES` holds more than 12 cycles. Store 12 there, at 0x40 past TICKS.'},
      {phase: 'board', board: {gap: {atMost: 39999}}, text: 'The LED flips too often. Each flip should come 1000 ticks after the last one, about 48000 instructions on the page.'},
      {phase: 'board', board: {gap: {atLeast: 56001}}, text: 'The LED flips too seldom. Each flip should come 1000 ticks after the last one, so each tick should be 12 cycles of `clk_ref` and no more.'},
      {phase: 'board', board: {changes: {atMost: 2}}, text: 'The LED changes too seldom while the page watches. After each flip, the wait should end once MTIME reaches the next time.'},
      {phase: 'ended', text: 'The program comes to a loop that does nothing. For the next flip, the last line should jump back to `again` each time.'},
      CRASH,
    ],
    general: 'The tick needs both stores: 12 at `RISCV_CYCLES` and then 1 at `RISCV_CTRL` 0x3c past 0x40108000.',
    solution: {change: [['    sw a1, 0x40(a0) # CYCLES\n', '    sw a1, 0x40(a0) # CYCLES\n    li a1, 1\n    sw a1, 0x3c(a0) # CTRL\n']], why: 'With 1 in `RISCV_CTRL` the tick runs, so MTIME counts, and each wait ends after 1000 ticks.'},
    pass: 'The LED flips each millisecond: MTIME counts, and each wait ends 1000 ticks after the last.',
  },
};
