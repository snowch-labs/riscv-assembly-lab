// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';

// The script of 21.3: the code, and the name stack_top for the address just past the end of the memory.
const STACK = `ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  stack_top = 0x80100000;
}
`;

export default {
  id: 'own-stack',
  title: 'A stack of your own',
  objective: 'Point `sp` at room for the stack before the first call.',
  intro: [
    'On Linux, `sp` already held the address of a stack when a program began. Here every register starts at 0, also `sp` itself.',
    'The function `send` saves `ra` on the stack, as a function that calls others must.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call send
${OFF}send:
    addi sp, sp, -16
    sd ra, 0(sp)
    li t0, 0x10000000
    li t1, 83
    sb t1, 0(t0)
    ld ra, 0(sp)
    addi sp, sp, 16
    ret
#file link.ld
${STACK}`,
  action: 'run',
  stepIn: 'why',
  registers: ['sp', 'ra'],
  hex: true,
  question: {
    file: 'main.s', line: 11, until: 'crash',
    text: 'The program calls `send` with `sp` at 0. What happens at line 11?',
    choices: [
      {value: 'A', label: 'The machine stops at a fault, because there is no memory at that address', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Line 10 takes 16 from 0, so `sp` holds 0xfffffffffffffff0. There is no memory there, so the store at line 11 is a fault.'},
      {value: 'B', label: 'It works, and Output shows S',
        mistake: 'A stack is always there',
        head: 'You chose B, but the machine stops at a fault.',
        text: 'No one set up a stack. Line 10 takes 16 from 0, and the store at line 11 goes to an address where there is no memory.'},
      {value: 'C', label: 'Linux ends the program with signal 11',
        mistake: 'Linux is always there to end a program that breaks a rule',
        head: 'You chose C, but there is no Linux here.',
        text: 'The machine itself stops at the fault. Line 10 takes 16 from 0, and there is no memory at the address in `sp` then.'},
    ],
    none: {head: 'The machine stops at a fault, as in A.', text: 'Line 10 takes 16 from 0, and the store at line 11 goes to an address where there is no memory.'},
  },
  run: 'Choose Run. The page shows the registers in hexadecimal, and says where the machine stopped.',
  follow: 'Choose Step until the machine stops. Watch `sp` when line 10 runs.',
  why: [
    'Line 10 takes 16 from `sp` to make room. With `sp` at 0, the result wraps round to 0xfffffffffffffff0, the highest addresses there are.',
    'This machine has memory only from 0x80000000. So the store at line 11 finds nothing there, and the processor raises a fault. Nothing handles it yet, so the machine stops.',
    {head: 'Room of your own'},
    'The memory runs for 1 MB from 0x80000000, so it ends just before 0x80100000. Line 6 of the script names that address `stack_top` here.',
    'A stack grows down, so `sp` can start at the top of the memory, far above the code. The start code puts that address in `sp` before any call:',
    {code: '    la sp, stack_top'},
  ],
  tries: [{text: 'Put this line before line 4, the call. Then run again. What does Output show, and what does `sp` hold at the end?', code: '    la sp, stack_top'}],
  takeaway: 'Without an operating system nobody sets up a stack. The start code points `sp` at the top of room that the linker script names.',
  fix: {
    goal: ['The function `say` saves two registers on the stack, but the machine stops at a fault. Give the program a stack first.', 'Output should show exactly this:', {code: 'Up'}],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li a0, 85
    call say
${OFF}
say:
    addi sp, sp, -16
    sd ra, 0(sp)
    sd s0, 8(sp)
    li s0, 0x10000000
    sb a0, 0(s0)
    li t1, 112
    sb t1, 0(s0)
    ld s0, 8(sp)
    ld ra, 0(sp)
    addi sp, sp, 16
    ret
#file link.ld
${STACK}`,
    registers: ['sp', 'ra'],
    expect: {out: 'Up'},
    again: [{name: 'letter', register: 'a0', from: 85, to: 117, expect: {out: 'up'}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'crash', source: String.raw`\bcall\s+say\b[^]*\bla\s+sp\b`, text: 'The line that sets `sp` comes after the call, so `say` still has no stack when it runs. Put that line before the call.'},
      {phase: 'crash', source: String.raw`^(?![^]*\b(?:la|li|mv)\s+sp\b)`, text: 'The machine still stops at the first store to the stack, because `sp` is 0 there. Which address should `sp` hold before the call?',
        more: 'Right after the label `_start` in the file, let an `la` line put the address of the top of the stack in the stack pointer.'},
      {phase: 'crash', source: String.raw`\bla\s+sp\s*,\s*stack_top[^]*\n_start:`, text: 'The line that sets `sp` comes before `_start` in the file, so it never runs. The machine begins at that label. Put the line after it.'},
      {phase: 'crash', text: 'The machine still stops at a fault. When `say` saves its registers, `sp` must hold an address inside the memory. Use the label that the script makes.'},
      {phase: 'start', text: 'Nearly. The program works only while a register holds 0 at the start. On a board every register can hold left-over bits. Set `sp` from the script\u2019s label.'},
      FAULTS.at(-1),
    ],
    general: 'The program needs a stack before it calls `say` here. The script names the top of the room. Output should show exactly this:',
    solution: {change: [['_start:\n    li a0, 85', '_start:\n    la sp, stack_top\n    li a0, 85']], why: 'The start code points `sp` at the top of the room that the script made, so the function can save its registers there.'},
    pass: 'The program now has a stack of its own before the call. The page also tried another first letter, and other left-over numbers in every register.',
  },
};
