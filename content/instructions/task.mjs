// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Read an instruction',
  objective: 'Take an `addi` apart and find its registers and its number.',
  intro: ['An `addi` is in memory as a number, and your program finds out what the `addi` does. Everything you need is in lessons {find-registers} and {number-inside}.'],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  hex: true,
  memory: {code: 'instructions'},
  whole: true,
  fix: {
    goal: ['The register `t0` holds the address of the instruction. Read the instruction, and leave three numbers in the registers:', {list: [
      'In `t1` the register where the sum goes, 28 for the instruction here',
      'In `t2` the register that the `addi` reads, 6 for the instruction here',
      'In `t3` the number that the `addi` adds, -12 for the instruction here',
    ]}, {table: {head: ['Bits', 'What they say'], rows: [['20 to 31', 'the number, signed'], ['15 to 19', 'the register that the `addi` reads'], ['7 to 11', 'where the sum goes']]}}],
    program: asm`
.data
code:
    # addi t3, t1, -12
    .word 0xff430e13

.text
.globl _start
_start:
    la t0, code

    # Your code here


${ENDING}`,
    expect: {t1: 28, t2: 6, t3: -12},
    again: [
      {name: 'positive', set: {code: {words: [0x06438393]}}, expect: {t1: 7, t2: 7, t3: 100}},
      {name: 'largest', set: {code: {words: [0x7fff8093]}}, expect: {t1: 1, t2: 31, t3: 2047}},
      {name: 'smallest', set: {code: {words: [0x80008f93]}}, expect: {t1: 31, t2: 1, t3: -2048}},
      {name: 'moved', address: 0x40000, expect: {t1: 28, t2: 6, t3: -12}},
    ],
    hints: [
      {phase: 'endless', text: 'The program never ends. This task needs no loop, because there is only one instruction to read.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. The address in `t0` is needed for the load. Does another line change `t0` before the load runs?'},
      {phase: 'registers', regs: {t1: 0, t2: 0, t3: 0}, text: 'Nothing is in the three registers yet. Begin with a load of 4 bytes from the address in `t0` and then cut out one part at a time.'},
      {phase: 'registers', regs: {t3: 4084}, text: 'The sign of the number in `t3` is lost, and 4084 came out for -12. The load and the shift both have to keep the sign.'},
      {phase: 'registers', regs: {t3: '17592186044404'}, text: 'The number in `t3` is very large, because the shift put zeros in the places on the left. Which shift keeps the sign?'},
      {phase: 'registers', regs: {t1: 6, t2: 28}, text: 'The two registers are the wrong way round. The sum goes to register 28, and that number belongs in `t1` here.'},
      {phase: 'registers', regs: {t1: 28, t2: 6}, text: 'The two registers are right. The number that the `addi` adds is in the top 12 bits, and that number is signed. The number should come out as -12.'},
      {phase: 'registers', regs: {t1: 28, t3: -12}, text: 'Two parts are right, but not `t2` yet. The register that the `addi` reads is in bits 15 to 19. Move bit 15 to the right end, and keep 5 bits.'},
      {phase: 'registers', regs: {t2: 6, t3: -12}, text: 'Two parts are right, but not `t1` yet. The register where the sum goes is in bits 7 to 11. Move bit 7 to the right end, and keep 5 bits.'},
      {phase: 'start', text: 'Nearly. Your program works only if some register holds 0 before you put a number there. Which register does your program read first?'},
      {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)`, text: 'The page puts other instructions at `code` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'The three numbers are right for this instruction, but not for every `addi` that the page tried. Does each number come from the bits in memory? Do you keep exactly 5 bits for a register, and the sign of the number?'},
    ],
    general: 'Load the instruction, and make three numbers from the same 32 bits. For a register, move its bits to the right end and keep 5 of them. For the number, one shift that keeps the sign is enough.',
    solution: {change: [['# Your code here', `lw t0, 0(t0)
    srli t1, t0, 7
    andi t1, t1, 31
    srli t2, t0, 15
    andi t2, t2, 31
    srai t3, t0, 20`]],
      why: 'Each part of an `addi` always stands at the same bits, so three shifts find all of them.'},
    pass: 'You can read an `addi` without its words. The page also tried other registers, and the largest and the smallest number.',
  },
};
