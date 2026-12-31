// SPDX-License-Identifier: MIT
import {DISTANCE} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'near-program',
  title: 'Find data near the program',
  objective: 'See how `la` finds an address.',
  intro: [
    'You use `la` to put the address of a name in a register. An address such as 69888 is too large for one instruction, so the processor gets two.',
    'The first of the two is an `auipc` and this name is short for add upper immediate to program counter. The program counter holds the address of the instruction that runs. So an `auipc` adds its number times 4096 to its own address, and puts the sum in a register.',
  ],
  program: asm`
.data
coins:
    .dword 25

.text
.globl _start
_start:
    la t0, coins
    ld t1, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  instructions: true,
  question: {
    line: 8,
    text: 'What do the two instructions of the `la` hold?',
    choices: [
      {value: 'A', label: 'The address of `coins`',
        mistake: 'An address is a fixed number in the instruction',
        head: 'You chose A, but the two instructions hold a distance.',
        text: 'The address of `coins` is 69888, and this number is in no instruction. The two instructions hold how far `coins` is from the `auipc` itself.'},
      {value: 'B', label: 'The 25',
        mistake: 'la loads the number in memory',
        head: 'You chose B, but the two instructions hold a distance.',
        text: 'The 25 comes only with the `ld` on line 9. The two instructions before it hold how far `coins` is from the `auipc` itself.'},
      {value: 'C', label: 'How far `coins` is from this place in the program', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The two instructions hold a distance. The `auipc` adds the first part to its own address, and the `addi` adds the rest.'},
    ],
    none: {head: 'The two instructions hold a distance, as in C.', text: 'The `auipc` adds the first part to its own address, and the `addi` adds the rest.'},
  },
  run: 'Choose Run. The page then shows the registers, and a table with the number of each instruction.',
  follow: 'Choose Step two times. In the table, find the address of the `auipc` and the numbers in the two instructions. Then work out `t0` from these numbers.',
  why: [
    DISTANCE,
    'The `auipc` is at the address 65768 and holds a 1. So `t0` becomes 65768 plus 4096, which is 69864. The `addi` adds 24, and that gives 69888, the address of `coins` in memory.',
    'The system can put a program at another place in memory. The data moves with the program, so the distance stays the same. An address that somebody typed would be wrong then.',
  ],
  tries: ['Add the line below just above the `la` and step through the program again. Which address does `t0` get now?', {code: '    li t2, 7'}],
  takeaway: 'An `la` finds an address by its distance from the program counter.',
  fix: {
    goal: ['Somebody typed the address of `price` in this program. Later the program got one more line, and the data moved. Three things at the price of 40 should cost 120, so `t3` should hold 120 at the end. Instead `t3` holds 515396075865.'],
    program: asm`
.data
price:
    .dword 40

.text
.globl _start
_start:
    li t0, 3

    # The address of price
    li t1, 69892
    ld t2, 0(t1)
    mul t3, t0, t2

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t3: 120},
    again: [
      {name: 'price', set: {price: [15]}, expect: {t3: 45}},
      {name: 'moved', address: 0x40000, expect: {t3: 120}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of `price` when the `ld` runs?'},
      {phase: 'registers', source: String.raw`\bli\s+t1\s*,\s*69892\b`, text: 'The number 69892 was the address of `price` before the program got longer. Which instruction finds the address by itself, also after the next change?'},
      {phase: 'registers', regs: {t3: 209688}, text: 'The program multiplies the address and not the price. Load the number at this address first.'},
      {phase: 'again', source: String.raw`^(?![^]*\bprice\s*:)`, text: 'The page puts another number at `price` to check your program, and that name is gone. Put the name back in front of the number.'},
      {phase: 'again', source: String.raw`\bli\s+\w+\s*,\s*(?:69896|0x11108)\b`, fails: ['moved'], text: 'This address is right until the program changes again or is at another place. The page moved the program, and the address was wrong there. Which instruction finds the address by itself?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 120 is right for a price of 40 only. The page put another price in memory and the answer did not follow. Let the program load the price.'},
    ],
    general: 'The register `t1` should hold the address of `price` when the program loads. Let the program find this address, and do not type a number.',
    solution: {change: [['li t1, 69892', 'la t1, price']],
      why: 'An `la` holds the distance to `price` and the assembler works that distance out again for every change.'},
    pass: 'The program finds the price, also after a change. The page also tried another price, and moved the program to another part of memory.',
  },
};
