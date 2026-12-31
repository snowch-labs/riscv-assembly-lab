// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {PIN} from '../pico/setup.mjs';
import {SETUP_TICK as SETUP} from './setup.mjs';

// A second file, `fifo.s`, with the function `send`: it sends `a0` to core 1 through SIO's FIFO, and puts the number
// that comes back in `a0`. Before it sends a 0 it empties the FIFO that it reads, as the Pico SDK does. After each word
// it runs h3.unblock (slt x0, x0, x1), as the SDK's __sev() does on RISC-V: core 1's boot ROM sleeps in h3.block
// before each read of its FIFO, and only that wakes it.
export const FIFO = `#file fifo.s
# send a0 to core 1, answer in a0
.text
.globl send
send:
    li t0, 0xd0000000 # SIO
    bne a0, x0, room
empty:
    lw t1, 0x50(t0) # FIFO_ST
    andi t1, t1, 1 # VLD
    beq t1, x0, room
    lw t1, 0x58(t0) # FIFO_RD
    j empty
room:
    lw t1, 0x50(t0) # FIFO_ST
    andi t1, t1, 2 # RDY
    beq t1, x0, room
    sw a0, 0x54(t0) # FIFO_WR
    slt x0, x0, x1 # h3.unblock
answer:
    lw t1, 0x50(t0) # FIFO_ST
    andi t1, t1, 1 # VLD
    beq t1, x0, answer
    lw a0, 0x58(t0) # FIFO_RD
    ret
`;
// The main program: core 0 sends the words at `words` until core 1 has sent each one back, and then sleeps.
const MAIN = `    la s0, words
    li s1, 0 # words sent
next:
    slli t2, s1, 2
    add t2, s0, t2
    lw a0, 0(t2)
    mv s2, a0
    call send
    addi s1, s1, 1
    beq a0, s2, sent
    li s1, 0 # wrong: again
sent:
    li t2, 6
    bne s1, t2, next
sleep:
    wfi
    j sleep
`;
// Core 1 blinks the LED: a flip each 1000 ticks of MTIME.
const CORE1 = (label, a, b, c, d) => `.balign 4
${label}:
    li ${a}, 0xd0000000 # SIO
    li ${b}, 1 << 25 # pin 25
    li ${c}, 1000
flip:
    sw ${b}, 0x28(${a}) # OUT_XOR
wait:
    lw ${d}, 0x1b0(${a}) # MTIME
    bltu ${d}, ${c}, wait
    addi ${c}, ${c}, 1000
    j flip
`;

export default {
  id: 'second-core',
  title: 'The second core',
  objective: 'Start core 1 with the six numbers that the boot ROM waits for, and let it blink the LED while core 0 sleeps.',
  intro: [
    'The RP2350 has two cores. At the start only core 0 runs your program. Core 1 waits in the boot ROM, the program that the chip keeps for its start.',
    'SIO has two FIFOs between the cores, short for first in, first out: each holds up to 4 numbers. A core writes to the other\u2019s at 0xd0000054, and reads its own at 0xd0000058. The boot ROM of core 1 waits for six numbers: 0, 0, 1, a value for `mtvec` and then the stack and the address to start at. It sends each one back.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${MAIN}${CORE1('core1', 't0', 't1', 't2', 't3')}.section .rodata
.balign 4
words:
    .word 0, 0, 1, core1
    .word 0x20081000, core1
${FIFO}${SETUP}`,
  action: 'run',
  stepIn: 'why',
  registers: ['s1', 'a0', 's2'],
  hex: true,
  board: {time: true, cores: true},
  endless: true,
  question: {
    file: 'fifo.s', line: 8, until: 'end',
    text: 'Before it sends a 0, `send` reads the FIFO of core 0 until it is empty. Why?',
    choices: [
      {value: 'A', label: 'Core 1 may have sent a 0 before', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The boot ROM of core 1 sends a 0 when it starts. That old 0 must not count as the answer to this one.'},
      {value: 'B', label: 'A full FIFO takes no number',
        mistake: 'The emptying makes room to send',
        head: 'You chose B, but core 0 sends into the FIFO of core 1, not its own.',
        text: 'The loop at `room` waits until the FIFO of core 1 has room. The emptying reads the FIFO of core 0, so that an old number does not count as the answer.'},
      {value: 'C', label: 'The 0 clears the FIFO of core 1',
        mistake: 'A 0 empties the FIFOs',
        head: 'You chose C, but a 0 is a number like any other.',
        text: 'A 0 makes core 1 start the sequence afresh. The emptying is so that an old number in the FIFO of core 0 does not count as the answer.'},
    ],
    none: {head: 'Core 1 may have sent a 0 before, as in A.', text: 'An old number in the FIFO must not count as the answer.'},
  },
  run: 'Choose Run. The panel The board says what core 1 does, and how often the LED changed.',
  follow: 'Choose Step until line 12 has run twice. After each call, compare `a0` with `s2` in the panel.',
  why: [
    'Lines 5 to 18 send the six numbers at `words` with the function `send` from the second file. Each answer comes back in `a0` for the test. Line 14 counts a number as sent when the same one comes back. Otherwise line 15 starts again from the first.',
    'The first two zeros let core 1 start the sequence afresh. The 1 says that the start follows. Core 1 puts the address of `core1` in `mtvec` and takes the fifth number as its stack. Then it jumps to `core1` too.',
    'Core 1 takes no trap here, so any address will do for `mtvec` but 0. A 0 after the first three numbers would make core 1 start the sequence again.',
    'Before it sends a 0, `send` empties the FIFO that core 0 reads. Core 1 sends a 0 itself when it starts, and that 0 must not count as an answer.',
    'After each store to FIFO_WR, `send` runs an `slt` with x0, x0 and x1 as well. It writes nothing, but Hazard3 takes it as `h3.unblock` and wakes the other core.',
    'Core 1\u2019s boot ROM sleeps before each read of its FIFO, until core 0 wakes it. Without the wake, core 1 would never see the number.',
    {head: 'Two cores, one LED'},
    'Core 1 runs the lines from `core1` on its own. It blinks the LED by MTIME, as in lesson {board-tick}. Core 0 sleeps in its `wfi` meanwhile.',
    'Both cores share the memory, SIO\u2019s output register and MTIME. The registers and the CSRs are each core\u2019s own. The page runs the two cores in turn, an instruction each.',
  ],
  tries: ['Change the 1 of the six numbers to 2, and run again. What does the panel say of core 1 now?'],
  takeaway: 'Core 0 starts core 1 through SIO\u2019s FIFO with 0, 0, 1, a value for `mtvec` and then the stack and the address to start at. Core 1 sends each number back.',
  fix: {
    goal: ['Core 1 should start at `blinker` and blink the LED each millisecond. Now it never starts. Mend the numbers that core 0 sends.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${MAIN}${CORE1('blinker', 'a2', 'a3', 'a4', 'a5')}.section .rodata
.balign 4
words:
    .word 0, 0, 1, 0
    .word 0x20081000, blinker
${FIFO}${SETUP}`,
    registers: ['s1', 'a0'],
    maxSteps: 400000,
    expect: {forever: true, board: {core1: 'running', core1Faults: 0, changes: {atLeast: 3}}},
    hints: [
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...['board', 'ended'].map(phase => ({phase, board: {core1: 'rom', unblocks: 0}, text: 'Core 1 sleeps in the boot ROM, so it never reads the numbers. After each store to FIFO_WR, run an `slt` with x0, x0 and x1 to wake it.',
        more: 'Hazard3 takes that `slt` as `h3.unblock` for the other core. Core 1\u2019s boot ROM sleeps before each read of its FIFO, until core 0 runs one.'})),
      {phase: 'board', board: {core1: 'rom'}, source: String.raw`\.word\s+0\s*,\s*0\s*,\s*1\s*,\s*0\s*\n`, text: 'Core 1 still waits in the boot ROM. Its fourth number is the value for `mtvec` and it is 0. A 0 there makes core 1 start the sequence again.',
        more: 'In place of the last 0 of the first line `.word` put an address, such as `blinker` itself.'},
      {phase: 'board', board: {core1: 'rom'}, text: 'Core 1 still waits in the boot ROM. Core 0 should send 0, 0, 1, a value for `mtvec` and then the stack and the address of `blinker` in that order.'},
      {phase: 'board', board: {core1Faults: {atLeast: 1}}, text: 'Core 1 faulted at an address with no program, and its trap went to the address in `mtvec` instead. Send the stack fifth, then the address of `blinker` as the sixth number.'},
      {phase: 'board', board: {changes: {atMost: 2}}, text: 'Core 1 runs, but the LED does not blink. Core 1 should start at `blinker` and its loop there flips bit 25 each 1000 ticks of MTIME.'},
      {phase: 'ended', board: {core1: 'rom'}, text: 'Core 0 sleeps, and core 1 still waits in the boot ROM for the rest of its six numbers. Core 0 should send 0, 0, 1, a value for `mtvec` and then the stack and the address of `blinker` last.'},
      {phase: 'ended', board: {core1: 'stopped'}, text: 'Core 1 came to a loop that does nothing, and core 0 sleeps, so nothing runs any more. The loop of core 1 should flip the LED and wait for MTIME again and again.'},
      {phase: 'crash', board: {core1: 'rom'}, text: 'Core 0 stopped at a fault, while core 1 still waits in the boot ROM. Choose Run: the page marks the line, and says what is at its address.'},
      {phase: 'crash', text: 'The board stopped at a fault. Choose Run: the page marks the line, and says what is at its address. Core 1 should start at `blinker` with the stack at 0x20081000.'},
    ],
    general: 'After the first three numbers, a 0 makes core 1 start again. So the value for `mtvec` should be an address, such as `blinker` itself.',
    solution: {change: [['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, blinker\n']], why: 'With an address for `mtvec` in place of 0, core 1 takes all six numbers and starts at `blinker` to blink the LED.'},
    pass: 'Core 1 starts at `blinker` and blinks the LED, while core 0 sleeps.',
  },
};
