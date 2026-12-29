// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';
import {CRASH, HANDLER_FAULT, NO_HANDLER, NO_MRET, NO_SP, OFF_GONE, STACK} from './scripts.mjs';

export default {
  id: 'results-on-a-beat',
  title: 'Results on a beat',
  objective: 'Optional. Write a handler that calls a function, and sends one result at each tick of the timer.',
  intro: [
    'The main program finds the sum, the smallest and the largest number of a list, and keeps them in memory at `results` in that order. Then it starts the timer, and the function `idle` waits.',
    'At each tick a handler should send the next of the three results through the serial port.',
  ],
  action: 'run',
  registers: ['sp', 'ra', 'a0'],
  memory: {sent: 'numbers', last: 'numbers'},
  csrs: ['mtime', 'mtimecmp', 'mepc'],
  fix: {
    goal: [
      'Write the handler. At each interrupt it calls `digits` to send the result whose number `sent` holds. The sum has the number 0. Then it adds 1 to the number at `sent` in memory. It moves `mtimecmp` on by `period` as well.',
      'The handler calls a function, so it saves `ra` too. It saves every register that it or `digits` changes, and loads each one back before its last line.',
      'At the end the main program keeps the time in `mtimecmp` at `last` for the check. It should be 4 times the period. For the list here, Output should show exactly this:',
      {code: '40\n3\n12'},
      'The page also tries another list and another period.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la sp, stack_top
    la a0, list
    li a1, 6
    call stats
    la t0, results
    sd a0, 0(t0)
    sd a1, 8(t0)
    sd a2, 16(t0)
    la t0, handler
    csrw mtvec, t0
    la t0, period
    ld t1, 0(t0)
    li t0, 0x02004000
    sd t1, 0(t0)
    li t0, 0x80
    csrs mie, t0
    li t0, 8
    csrs mstatus, t0
    call idle
    li t0, 0x02004000
    ld t1, 0(t0)
    la t0, last
    sd t1, 0(t0)
${OFF}
# Wait until all 3 are sent
idle:
    la a0, sent
    li t2, 3
again:
    ld t1, 0(a0)
    blt t1, t2, again
    ret

# a0 gets the sum, a1 the least
# and a2 the largest of the a1
# numbers at the address in a0
stats:
    mv t0, a0
    ld t3, 0(t0)
    mv a2, t3
    li a0, 0
next:
    ld t1, 0(t0)
    add a0, a0, t1
    bge t1, t3, big
    mv t3, t1
big:
    bge a2, t1, more
    mv a2, t1
more:
    addi t0, t0, 8
    addi a1, a1, -1
    bne a1, x0, next
    mv a1, t3
    ret

# Send a0 (0 to 999) as digits
digits:
    addi sp, sp, -32
    sd ra, 0(sp)
    sd s0, 8(sp)
    sd s1, 16(sp)
    mv s0, a0
    li s1, 100
    blt s0, s1, tens
    divu a0, s0, s1
    addi a0, a0, 48
    call put
tens:
    li s1, 10
    blt s0, s1, ones
    li t2, 100
    remu a0, s0, t2
    divu a0, a0, s1
    addi a0, a0, 48
    call put
ones:
    li s1, 10
    remu a0, s0, s1
    addi a0, a0, 48
    call put
    li a0, 10
    call put
    ld s1, 16(sp)
    ld s0, 8(sp)
    ld ra, 0(sp)
    addi sp, sp, 32
    ret

# Send the byte in a0
put:
    li t0, 0x10000000
wait:
    lbu t1, 5(t0)
    andi t1, t1, 0x20
    beq t1, x0, wait
    sb a0, 0(t0)
    ret

# Send a result at each tick
handler:
    # Your handler here
    mret

.data
period:
    .dword 60
list:
    .dword 7, 3, 9, 4, 12, 5
results:
    .dword 0, 0, 0
sent:
    .dword 0
last:
    .dword 0
#file link.ld
${STACK}`,
    expect: {out: '40\n3\n12', sp: 0x80100000, memory: {sent: [3], last: [240]}},
    again: [
      {name: 'another list', set: {list: [80, 250, 7, 99, 31, 2]}, expect: {out: '469\n2\n250', sp: 0x80100000, memory: {sent: [3], last: [240]}}},
      {name: 'another period', set: {period: [90]}, expect: {out: '40\n3\n12', sp: 0x80100000, memory: {sent: [3], last: [360]}}},
    ],
    hints: [
      ...FAULTS.slice(0, -1),
      NO_HANDLER,
      OFF_GONE,
      NO_MRET,
      NO_SP,
      {phase: 'endless', source: String.raw`^(?![^]*\bhandler:[^]*\b0x0?2004000\b)`, text: 'The handler never moves `mtimecmp` on, so the interrupt comes again at once, and the main program never runs. Before the last line, add `period` to `mtimecmp` at 0x02004000.',
        more: 'In the handler load `period` and the time at 0x02004000. Add them, and store the sum at 0x02004000 before the `mret` line.'},
      {phase: 'endless', source: String.raw`^(?![^]*\bhandler:[^]*\bla\s+\w+\s*,\s*sent\b)`, text: 'The function `idle` waits until `sent` holds 3, but the handler never changes it. At each interrupt add 1 to `sent` and store it back there.'},
      {phase: 'endless', text: 'The program never ends now. Do the given lines still run as they were? Does the handler store the new count in `sent` each time? Does it move `mtimecmp` on by `period` too? The function `idle` also needs `ra` and its other registers as it left them.'},
      {phase: 'output', out: '^$', source: String.raw`^(?![^]*\bhandler:[^]*\bcall\s+digits\b)`, text: 'Output is empty. At each interrupt the handler should call `digits` to send a result.'},
      {phase: 'output', out: String.raw`^40\n40\n40$`, text: 'Output shows the sum three times. The handler should send the result whose number `sent` holds. To the address of `results` add 8 times the count.'},
      {phase: 'output', text: 'Output is not right yet. Do the given lines still run as they were? Does the handler send the result whose number `sent` holds, and add exactly 1 to `sent` each time? Does it load back each register that it saved?'},
      {phase: 'registers', wrong: ['sp'], text: 'Output is right, but `sp` is not where it was at the start. Before its last line the handler should add back to `sp` exactly what it took.'},
      {phase: 'memory', text: 'Output is right, but `last` is not 4 times the period. Does the handler add the number at `period` to `mtimecmp` each time?'},
      {phase: 'again', fails: ['another period'], text: 'Nearly. With another period the program went wrong. Does the handler load the number at `period` with an `ld` line, and not use a number that you typed?'},
      {phase: 'again', text: 'Nearly. With another list Output was wrong. Does the handler send the numbers that `results` holds? Do `stats` and `digits` still work as they were given?'},
      HANDLER_FAULT,
      CRASH,
    ],
    general: 'At each interrupt the handler saves `ra` and the registers that it changes. It sends the result whose number `sent` holds, and adds 1 to that count. It moves `mtimecmp` on as well. Output should show exactly this:',
    solution: {change: [['    # Your handler here\n', `    addi sp, sp, -48
    sd ra, 0(sp)
    sd a0, 8(sp)
    sd t0, 16(sp)
    sd t1, 24(sp)
    sd t2, 32(sp)
    la t0, sent
    ld t1, 0(t0)
    addi t2, t1, 1
    sd t2, 0(t0)
    slli t1, t1, 3
    la t0, results
    add t0, t0, t1
    ld a0, 0(t0)
    call digits
    la t0, period
    ld t1, 0(t0)
    li t0, 0x02004000
    ld t2, 0(t0)
    add t2, t2, t1
    sd t2, 0(t0)
    ld t2, 32(sp)
    ld t1, 24(sp)
    ld t0, 16(sp)
    ld a0, 8(sp)
    ld ra, 0(sp)
    addi sp, sp, 48
`]], why: 'The handler sends the next result and counts it, moves the time on, and keeps on the stack each register that it or `digits` changes.'},
    pass: 'The handler now sends one result at each tick, while the main program waits. The page also tried another list and another period.',
  },
};
