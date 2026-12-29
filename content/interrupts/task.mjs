// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';
import {CRASH, HANDLER_FAULT, NO_HANDLER, NO_MRET, NO_SP, OFF_GONE, STACK} from './scripts.mjs';

export default {
  id: 'task',
  title: 'A counter of ticks',
  objective: 'Start the timer, and write a handler that counts its interrupts at a steady beat.',
  intro: [
    'Here you put the chapter together, with what lessons {read-clock} to {save-registers} showed. The handler counts the timer\u2019s interrupts at `ticks` in memory. The main program sends each new count through the serial port.',
  ],
  action: 'run',
  registers: ['s1', 'a0', 'sp'],
  memory: {period: 'numbers', ticks: 'numbers', next: 'numbers'},
  csrs: ['mtime', 'mtimecmp', 'mie', 'mstatus'],
  fix: {
    goal: [
      'The timer\u2019s interrupt should come every `period` ticks, 100 here. The main program sends 1, 2 and 3. Then it keeps the last time in `mtimecmp` at `next` for the check. Two pieces are missing:',
      {list: [
        'In the start code, start the timer: store the time of the first interrupt in `mtimecmp` first. Then turn on bit 7 of `mie` and bit 3 of `mstatus` too.',
        'The handler adds 1 to `ticks` and moves `mtimecmp` on by the period. It saves the registers that it changes, and loads them back before its last line.',
      ]},
      'At the end `ticks` should hold 3 and `next` 400. The page also tries another period. Output should show exactly this:',
      {code: '123'},
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la sp, stack_top
    la t0, handler
    csrw mtvec, t0
    # Start the timer here
    li s1, 0
show:
    la t0, ticks
    ld a0, 0(t0)
    beq a0, s1, show
    mv s1, a0
    addi a0, a0, 48
    call put
    li t0, 3
    blt s1, t0, show
    li t0, 0x02004000
    ld t1, 0(t0)
    la t0, next
    sd t1, 0(t0)
${OFF}
# Send the byte in a0
put:
    li t0, 0x10000000
wait:
    lbu t1, 5(t0)
    andi t1, t1, 0x20
    beq t1, x0, wait
    sb a0, 0(t0)
    ret

# Count each timer interrupt
handler:
    # Your handler here
    mret

.data
period:
    .dword 100
ticks:
    .dword 0
next:
    .dword 0
#file link.ld
${STACK}`,
    expect: {out: '123', sp: 0x80100000, memory: {ticks: [3], next: [400]}},
    again: [{name: 'another period', set: {period: [150]}, expect: {out: '123', sp: 0x80100000, memory: {ticks: [3], next: [600]}}}],
    hints: [
      ...FAULTS.slice(0, -1),
      NO_HANDLER,
      OFF_GONE,
      NO_MRET,
      NO_SP,
      {phase: 'endless', source: String.raw`^(?![^]*\bcsr(?:s|w|si|wi)\s+mie\b)|^(?![^]*\bcsr(?:s|w|si|wi)\s+mstatus\b)`, text: 'No interrupt comes, so the main program waits for ever for a new count. Starting the timer needs `mtimecmp` and two bits. Bit 7 of `mie` is one of them, and bit 3 of `mstatus` the other.',
        more: 'Before the loop `show` set bit 7 of `mie` with the number 0x80. Then set bit 3 of `mstatus` with 8, with a `csrs` line both times.'},
      {phase: 'endless', source: String.raw`^(?![^]*\bhandler:[^]*\bsd\s+\w+\s*,\s*0\s*\(\s*\w+\s*\)[^]*\bmret\b)`, text: 'The program never ends. Does the handler store anything? It should store the new count in `ticks` and a later time in `mtimecmp` at 0x02004000.'},
      {phase: 'endless', text: 'The program never ends. Do the given lines still run as they were? Does the first interrupt come at the time that `period` holds? Before it goes back, the handler should add 1 to `ticks` and move the time on.'},
      {phase: 'output', text: 'Output is not 123 yet. Do the given lines that send each count still run as they were? Does the handler add exactly 1 to `ticks` each time, and keep each register that it changes?'},
      {phase: 'registers', wrong: ['sp'], text: 'Output is right, but `sp` is not where it was at the start. Before its last line the handler should add back to `sp` exactly what it took.'},
      {phase: 'memory', text: 'Output is right, but `next` is not 4 times the period. Does the first interrupt come at the time that `period` holds? The handler should add the period to `mtimecmp` each time. The given lines after the loop keep that time at `next` for the check.'},
      {phase: 'again', text: 'Nearly. With another period, the program went wrong. Does it load the number at `period` with an `ld` line, both to start the timer and in the handler?'},
      HANDLER_FAULT,
      CRASH,
    ],
    general: 'Start the timer with the time in `mtimecmp` and the two bits that let it interrupt. Then let the handler count in `ticks` and move the time on by `period` each time. Output should show exactly this:',
    solution: {change: [
      ['    # Start the timer here\n', `    la t0, period
    ld t1, 0(t0)
    li t0, 0x02004000
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
`],
      ['    # Your handler here\n', `    addi sp, sp, -24
    sd t0, 0(sp)
    sd t1, 8(sp)
    sd t2, 16(sp)
    la t0, ticks
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
    la t0, period
    ld t2, 0(t0)
    li t0, 0x02004000
    ld t1, 0(t0)
    add t1, t1, t2
    sd t1, 0(t0)
    ld t2, 16(sp)
    ld t1, 8(sp)
    ld t0, 0(sp)
    addi sp, sp, 24
`],
    ], why: 'The start code sets the first time and the two bits, and the handler counts, moves `mtimecmp` on and keeps the registers of the main program.'},
    pass: 'The timer now interrupts at a steady beat, and the handler counts each interrupt and leaves the main program\u2019s registers as they were. The page also tried another period.',
  },
};
