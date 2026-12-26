// SPDX-License-Identifier: MIT
import {PRODUCTS} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (first, second, lines) => asm`
.data
stock:
    .word ${first}
    .word ${second}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'parts',
  title: 'Keep related numbers together',
  objective: 'Reach every number of a product from one address.',
  intro: [
    'A shop sells two products. For each product the program keeps two numbers: how many are left, and the price in cents. Line 3 is about the first product, with 12 left for 250 each. Line 4 is about the second product.',
    'A `.word` puts numbers of 32 bits in memory, so each of the four numbers takes 4 bytes. The instruction `lw` is short for load word, and loads 4 bytes.',
    PRODUCTS,
  ],
  program: program('12, 250', '30, 400', `    la t0, stock
    lw t1, 12(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: {stock: 'words'},
  whole: true,
  question: {
    line: 10,
    text: 'Which number does line 10 load?',
    choices: [
      {value: 'A', label: 'The 30',
        mistake: 'A distance says where a number ends, not where it begins',
        head: 'You chose A, but line 10 loads the 400.',
        text: 'The first number is at distance 0, not at distance 4. So the four numbers are at 0, 4, 8 and 12, and the 30 is at 8.'},
      {value: 'B', label: 'The 400', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first number is at distance 0. So the four numbers are at 0, 4, 8 and 12.'},
      {value: 'C', label: 'Half of the 250',
        mistake: 'Every number in memory takes 8 bytes',
        head: 'You chose C, but line 10 loads the 400.',
        text: 'Line 10 would load half of the 250 if each number took 8 bytes. A `.word` puts only 4 bytes in memory for each number, so the four numbers are at 0, 4, 8 and 12.'},
    ],
    none: {head: 'Line 10 loads the 400, as in B.', text: 'The first number is at distance 0. So the four numbers are at 0, 4, 8 and 12.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step two times. Then find the address in `t0` in the Memory table, and count 12 bytes on from there.',
  why: [
    'Each product takes 8 bytes here: 4 for the count and 4 for the price. So the second product begins at distance 8, and its price is 4 bytes further on.',
    'One address is enough for all four numbers, because every product has its count first and its price second. In the language C such a group of values is called a struct.',
    'An `lw` fills the rest of the register with copies of the leftmost bit, so a negative number stays negative. For unsigned numbers there is `lwu` as well. This line stores the lower 4 bytes of `t1` at the address that `t0` holds:', {code: 'sw t1, 0(t0)'},
    'The name `sw` is short for store word.',
    'Many programs keep a number of 4 bytes at an address that is a multiple of 4. Some processors are slow with other addresses, or stop the program. In this course other addresses work too.',
  ],
  tries: ['Change the 12 in line 10 so that the program loads how many are left of the second product. Decide on the distance first.'],
  takeaway: 'Keep the numbers of one product side by side in memory. The address says which product, and the distance says which number.',
  fix: {
    goal: ['In another shop the first product has 8 left for 120 each. The price should go up by 10, so memory should hold 8, 130, 3 and 990 at the end. But the program changes how many are left.'],
    program: program('8, 120', '3, 990', `    la t1, stock
    lw t2, 4(t1)
    addi t2, t2, 10
    sw t2, 0(t1)`),
    registers: ['t1', 't2'],
    expect: {memory: {stock: {words: [8, 130, 3, 990]}}},
    again: [
      {name: 'numbers', set: {stock: {words: [70, 131066, 6, 81]}}, expect: {memory: {stock: {words: [70, 131076, 6, 81]}}}},
      {name: 'moved', address: 0x40000, expect: {memory: {stock: {words: [8, 130, 3, 990]}}}},
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the first product when the line runs?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bstock\s*:)`, text: 'The name `stock` is gone, so the page cannot find the numbers. Put the name back in front of the numbers.'},
      {phase: 'memory', holds: {stock: {words: [130, 120, 3, 990]}}, text: 'The new price 130 stands where the 8 was. The count is at distance 0, and the `sw` stores over the count. At which distance is the price?'},
      {phase: 'memory', holds: {stock: {words: [18, 120, 3, 990]}}, text: 'Now the program adds 10 to the count, and the price stays 120. The price is the second number of the product. At which distance is it?'},
      {phase: 'memory', holds: {stock: {words: [8, 18, 3, 990]}}, text: 'The number 18 is the count and 10 more. So the program loads the count and stores the sum over the price. Which number should the `lw` load?'},
      {phase: 'memory', holds: {stock: {words: [8, 130, 0, 990]}}, text: 'The price is right now, but the 3 after the price is gone. An `sd` stores 8 bytes, and a price has only 4.'},
      {phase: 'memory', holds: {stock: {words: [8, 120, 130, 990]}}, text: 'The new price 130 stands at distance 8, where the second product begins. The price of the first product is not that far away.'},
      {phase: 'memory', holds: {stock: {words: [8, 120, 3, 130]}}, text: 'The new price went to the second product. Store the 130 where the 120 was.'},
      {phase: 'memory', holds: {stock: {words: [8, 120, 3, 1000]}}, text: 'The program raised the price of the second product. The first product begins at distance 0, and its price comes after its count.'},
      {phase: 'memory', holds: {stock: {words: [8, 120, 3, 990]}}, text: 'The four numbers in memory are as they were. Which line stores the new price, and at which distance?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', fails: ['numbers'], source: String.raw`\b(?:l[bh]u?|s[bh])\b`, text: 'Nearly. The page also tried the price 131066, and 131076 did not come out. A price takes 4 bytes. Does each load and each store move 4 bytes?'},
      {phase: 'again', text: 'The numbers are right for this shop only. The page put other numbers at `stock` and the price did not go up by 10. Load the price from memory, add 10 and store the sum.'},
    ],
    general: 'The price is the second number of the first product. Load the price, add 10, and store the sum at the same distance.',
    solution: {change: [['sw t2, 0(t1)', 'sw t2, 4(t1)']],
      why: 'The count is at distance 0 and the price at distance 4, so the new price has to go back to distance 4.'},
    pass: 'The price went up, and the other three numbers stayed. The page also tried another shop.',
  },
};
