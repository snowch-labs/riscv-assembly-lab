// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {PORT_PLACES} from '../pictures.mjs';

export default {
  id: 'wait-port',
  title: 'Wait for the serial port',
  objective: 'Read the serial port\u2019s line status, and wait until it can take the next byte.',
  intro: [
    'The serial port needs time to send each byte. While it sends one byte, it can keep one more in a holding place.',
    'This program stores three letters at the port, one right after the other.',
    PORT_PLACES,
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    li t0, 0x10000000
    li t1, 72
    sb t1, 0(t0)
    li t1, 101
    sb t1, 0(t0)
    li t1, 121
    sb t1, 0(t0)
${OFF}#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  question: {
    file: 'main.s', line: 10, until: 'end',
    text: 'The three letters are H, e and y. What does Output show when the program has run?',
    choices: [
      {value: 'A', label: 'Hy', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The port sends H. The e waits in the holding place, and the y takes its place there before the port is ready for it.'},
      {value: 'B', label: 'Hey',
        mistake: 'A device takes every byte at once, as memory does',
        head: 'You chose B, but Output shows Hy.',
        text: 'A store at the port takes one instruction, but sending takes longer. The y comes while the e still waits, and takes its place.'},
      {value: 'C', label: 'H',
        mistake: 'A busy port takes no more bytes',
        head: 'You chose C, but Output shows Hy.',
        text: 'The port keeps one byte while it sends another. The e waits there, and then the y takes its place, so the port sends the y.'},
    ],
    none: {head: 'Output shows Hy, as in A.', text: 'The port sends H. The e waits in the holding place, and the y takes its place before the port is ready.'},
  },
  run: 'Choose Run. Output shows what the serial port sent.',
  follow: 'Choose Step until the program ends. Watch Output after each store.',
  why: [
    'Line 6 stores H, and the port starts to send it. Line 8 stores the e, which waits in the holding place. Line 10 stores the y over it, so the e is lost.',
    'A real 16550 serial port does the same while its FIFO is off, as after a reset. This one sends a byte in the time of about 160 instructions. QEMU\u2019s port never makes a program wait, so the loss does not show there.',
    {head: 'Ask the port first'},
    'The port has more than one address. The byte at 0x10000005 is its line status, and the port changes it by itself. Bit 5 is 1 when the holding place is free.',
    'So a program reads that byte before each store, and goes round until bit 5 is 1:',
    {code: 'wait:\n    lbu t2, 5(t0)\n    andi t2, t2, 0x20\n    beq t2, x0, wait'},
  ],
  tries: ['Put the four lines of the wait before line 10. Then run again. What does Output show now?'],
  takeaway: 'A device can change its own bytes, unlike memory. Before each byte, a program waits until bit 5 of the port\u2019s line status is 1.',
  fix: {
    goal: ['The loop sends every byte of the text at `text` in turn, but most of them are lost. Make the loop wait for the port.', 'Output should show exactly this:', {code: 'Ready'}],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la a0, text
    li t0, 0x10000000
next:
    lbu t1, 0(a0)
    beq t1, x0, done
    sb t1, 0(t0)
    addi a0, a0, 1
    j next
done:
${OFF}.data
text:
    .asciz "Ready"
#file link.ld
${SCRIPT}`,
    registers: ['a0', 't1'],
    expect: {out: 'Ready'},
    again: [{name: 'text', set: {text: 'Clear'}, expect: {out: 'Clear'}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'output', source: String.raw`\blbu\s+t1\s*,\s*5\s*\(`, text: 'The wait reads the line status into `t1` here, but that register holds the byte to send. So the store sends the status, not the letter. Use another register for the wait.'},
      {phase: 'output', source: String.raw`^(?![^]*\b5\s*\(\s*t0\s*\))`, text: 'The loop stores the next byte before the port can take it, so bytes are lost. Before the store, read the line status at 5 bytes past the port\u2019s address.',
        more: 'Add the four lines of the wait from the lesson right before the `sb` in the loop.'},
      {phase: 'output', source: String.raw`\bandi\s+t2\s*,\s*t2\s*,\s*0x20\s*\n\s*(?:beq|bne)\s+t2\s*,\s*x0\s*,\s*(?!wait\b)\w+`, text: 'The wait reads the line status, but the branch does not go back to read it again. It should go round until bit 5 is 1.'},
      {phase: 'output', source: String.raw`^(?![^]*\bandi\s+t2\s*,\s*t2\s*,\s*0x20[^]*\bandi\s)|^(?![^]*\blbu\s+t2\s*,\s*5\s*\(\s*t0)`, text: 'Some bytes are still lost. The wait reads the byte 5 past the port\u2019s address, keeps bit 5 with `andi` and 0x20, and goes round while it is 0.'},
      {phase: 'endless', text: 'The program never ends now. Does the wait go round only while bit 5 is 0, and does the loop stop at the 0 after the text?'},
      FAULTS.at(-1),
    ],
    general: 'Before each store, the program should wait until bit 5 of the line status at 0x10000005 is 1. Output should show exactly this:',
    solution: {change: [['    sb t1, 0(t0)\n    addi a0', 'wait:\n    lbu t2, 5(t0)\n    andi t2, t2, 0x20\n    beq t2, x0, wait\n    sb t1, 0(t0)\n    addi a0']], why: 'The loop now waits until the port can take a byte, so none is lost.'},
    pass: 'The loop now waits for the port before each byte, and no byte is lost. The page also tried another text.',
  },
};
