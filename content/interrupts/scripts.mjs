// SPDX-License-Identifier: MIT
// The linker script of the chapter's programs that need a stack: the code, the data, and the name
// stack_top for the top of the memory, where the stack starts.
export const STACK = `ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  .data : { *(.data) }
  stack_top = 0x80100000;
}
`;

// Hints that every page of the chapter with a handler shares. A trap with nothing in `mtvec` stops the
// machine. A program that lost or changed one of its last three lines runs on into the handler, or its
// store faults and goes to the handler, so it never ends.
export const NO_HANDLER = {phase: 'crash', source: String.raw`^(?![^]*\bcsrw\s+mtvec\b)`, text: 'The machine stopped, because nothing in `mtvec` names a handler. The two lines at the start put the handler\u2019s address there. Put them back.'};
export const OFF_GONE = {phase: 'endless', source: String.raw`^(?![^]*\bli\s+t6\s*,\s*0x100000\s*\n\s*li\s+t5\s*,\s*0x5555\s*\n\s*sw\s+t5\s*,\s*0\s*\(\s*t6\s*\))`, text: 'The program never turns the machine off, so it runs on for ever. Its last three lines turn the machine off. Put those three lines back as they were.'};
export const NO_MRET = {phase: 'endless', source: String.raw`^(?![^]*\bmret\b)`, text: 'The handler never goes back, because its last line is not an `mret` line. Put that line back at the end of the handler.'};
// A line stores through `sp`, but no line gave `sp` a start: it is 0, so the store faults, and the fault
// comes back to the handler for ever. A line that moves `sp` by itself, as `addi sp, sp, -16`, gives it no start.
export const NO_SP = {phase: 'endless', source: String.raw`^(?![^]*\b(?:(?:la|li|lui|auipc)\s+sp\s*,|(?:mv|addi?|sub|ld)\s+sp\s*,\s*(?!sp\b)\w))(?=[^]*\bs[bhwd]\s+\w+\s*,\s*-?\d+\s*\(\s*sp\s*\))`, text: 'A line stores on the stack, but no line points `sp` at the stack first. So the store is a fault, and the fault jumps to the handler again. Put the line that sets `sp` back at the start.'};
// A handler whose first line stores on the stack. When `sp` points past the memory, or holds 0, that line
// faults, and the fault would only come back to it. So the machine stops there, with `mtvec` set.
export const HANDLER_FAULT = {phase: 'crash', source: String.raw`\bhandler:\s*\n\s*s[bhwd]\s+\w+\s*,\s*-?\d+\s*\(\s*sp\s*\)`, text: 'The machine stopped at a fault. Choose Run to see which line, and why. Does the handler move `sp` down before it stores there, with `sp` set at the start?'};
export const CRASH = {phase: 'crash', text: 'The machine stopped at a fault. Choose Run to see which line, and why. Before the first trap, does `mtvec` hold the handler\u2019s address? A fault on the handler\u2019s own first line stops the machine too.'};
