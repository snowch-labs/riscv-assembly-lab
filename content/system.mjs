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
