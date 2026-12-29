// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';
import {WHOLE} from './scripts.mjs';

export default {
  id: 'task',
  title: 'Hello from nothing',
  objective: 'Write the start code of a program without Linux, and send a text that nothing is lost of.',
  intro: [
    'Here you put the chapter together, with what lessons {no-linux} to {clear-bss} showed. The program sends the text at `msg` through the serial port, and counts the bytes that it sent.',
  ],
  action: 'run',
  registers: ['sp', 'a0', 's0'],
  hex: true,
  memory: {sent: 'numbers'},
  fix: {
    goal: [
      'The program should send the text at `msg` and count its bytes. So at the end `sent` should hold 5. Three things are missing:',
      {list: [
        'The start code after `_start` gives the program a stack and clears `.bss` first.',
        'The function `put` waits until the serial port can take the byte.',
        'The function `print` adds 1 to `sent` for each byte that it sends.',
      ]},
      'The page also tries another text, and other left-over bits in memory and in every register. Output should show exactly this:',
      {code: 'Ready'},
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    # Start code here
    call print
${OFF}
# Send the byte in a0
put:
    li t0, 0x10000000
    sb a0, 0(t0)
    ret

# Send each byte of msg
print:
    addi sp, sp, -16
    sd ra, 0(sp)
    sd s0, 8(sp)
    la s0, msg
next:
    lbu a0, 0(s0)
    beq a0, x0, done
    call put
    addi s0, s0, 1
    j next
done:
    ld s0, 8(sp)
    ld ra, 0(sp)
    addi sp, sp, 16
    ret

.data
msg:
    .asciz "Ready"
.bss
sent:
    .zero 8
#file link.ld
${WHOLE}`,
    expect: {out: 'Ready', memory: {sent: [5]}},
    again: [{name: 'text', set: {msg: 'Go'}, expect: {out: 'Go', memory: {sent: [2]}}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'crash', source: String.raw`^(?![^]*\bla\s+sp\b)`, text: 'The machine stops at a fault in `print` when it saves `ra` on the stack. Nothing has set up a stack yet. Which label of the script marks its top?',
        more: 'With `la` the start code first puts the address of `stack_top` in the stack pointer.'},
      {phase: 'output', source: String.raw`^(?![^]*\b5\s*\(\s*t0\s*\))`, text: 'Bytes of the text are lost, because `put` stores each byte before the port can take it. Make `put` wait until bit 5 of the line status is 1.',
        more: 'Put the four lines of the wait, with the byte at 5 past the port\u2019s address, before the `sb` there.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsent\b[^]*\bsent\b)`, text: 'The text arrives now, but `sent` does not count it. In the loop of `print` load the counter, add 1 and store it back after each byte.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bla\s+\w+\s*,\s*bss_end\b)`, text: 'The text arrives, but `sent` holds a number that nobody chose. Nothing cleared `.bss` before it was used. Clear it from one label of the script to the other.'},
      {phase: 'start', source: String.raw`^(?![^]*\bla\s+\w+\s*,\s*bss_end\b)`, text: 'Nearly. With other left-over bits in memory, `sent` did not start at 0. The start code should clear `.bss` from one label of the script to the other.'},
      {phase: 'start', text: 'Nearly. With other left-over bits in memory and registers, the program went wrong. Does the start code set `sp` and clear all of `.bss` before the call?'},
      {phase: 'memory', text: 'The text arrives, but `sent` does not hold the number of bytes. Does `print` add 1 for each byte, and does the start code clear `.bss` first?'},
      FAULTS.at(-1),
    ],
    general: 'The start code sets `sp` and clears `.bss` first. Then `put` waits for the port. And `print` counts each byte in `sent` too. Output should show exactly this:',
    solution: {change: [
      ['    # Start code here\n', '    la sp, stack_top\n    la t0, bss_start\n    la t1, bss_end\nclear:\n    bgeu t0, t1, cleared\n    sd x0, 0(t0)\n    addi t0, t0, 8\n    j clear\ncleared:\n'],
      ['    li t0, 0x10000000\n    sb a0, 0(t0)\n', '    li t0, 0x10000000\nwait:\n    lbu t1, 5(t0)\n    andi t1, t1, 0x20\n    beq t1, x0, wait\n    sb a0, 0(t0)\n'],
      ['    call put\n    addi s0, s0, 1\n', '    call put\n    la t0, sent\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n    addi s0, s0, 1\n'],
    ], why: 'The start code gives the program a stack and clears `.bss` first, and the two functions wait for the port and count each byte.'},
    pass: 'The program starts from nothing: it sets up its stack, clears `.bss` for itself, waits for the port and counts what it sent. The page also tried another text, with other left-over bits.',
  },
};
