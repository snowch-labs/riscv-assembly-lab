// SPDX-License-Identifier: MIT
// The service numbers that programs use to ask the system for something. They are
// Linux's numbers for RISC-V. Lessons take them from here and never type them, so
// they can change in one place.
export const WRITE = 64;
export const EXIT = 93;

// A program as text. Backslashes stay as they are typed: asm`.ascii "Hi\n"`.
export const asm = (parts, ...values) => String.raw(parts, ...values).replace(/^\n/, '');

// The last lines of every program.
export const ENDING = `    # End the program
    li a0, 0
    li a7, ${EXIT}
    ecall
`;

// The serial port and the test device of the machine without Linux (Part 7). Its devices are those of
// QEMU's virt machine, at the same addresses.
export const PORT = '0x10000000';
export const POWER = '0x100000';
// The last lines of a program without Linux: the test device turns the machine off.
export const OFF = `    # Turn the machine off
    li t6, ${POWER}
    li t5, 0x5555
    sw t5, 0(t6)
`;
// The hint for a fault on the machine without Linux, when no hint of the page fits better: there is
// no Linux to end the program, so a load or store at an address with nothing there stops the machine.
// The first two name a cause and go before a page's own hints for a fault. The last one goes after them.
export const FAULTS = [
  {phase: 'crash', source: String.raw`\becall\b`, text: 'An `ecall` asks Linux for something, but there is no Linux here to answer it, so the machine stops at a fault. End the program with the three lines that turn the machine off.'},
  {phase: 'crash', source: String.raw`^(?![^]*\bsw\s+t5\s*,\s*0\s*\(\s*t6\s*\))`, text: 'The program ran past its last line into left-over bytes, and stopped at a fault there. Its last three lines turn the machine off. Put those three lines back.'},
  {phase: 'crash', text: 'The machine stopped at a fault, and nothing handles a fault here. Choose Run to see which line, and why: an address with nothing there, or a jump to bytes that are no instructions.'},
];
// The linker script of the simplest program without Linux: the code where the memory starts.
export const SCRIPT = `ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  .data : { *(.data) }
}
`;
// Calls of Chapter 20: `clone` makes a copy of the program, and `wait4` waits until a copy has ended.
// Linux sends CHILD_ENDED, signal 17, to the first program when the copy ends.
export const CLONE = 220;
export const WAIT = 260;
export const CHILD_ENDED = 17;
