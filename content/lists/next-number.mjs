// SPDX-License-Identifier: MIT
import {LIST} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

const program = (name, values, lines) => asm`
.data
${name}:
    .dword ${values}

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'next-number',
  title: 'Reach the next number',
  objective: 'Get the second and the third number of a list.',
  intro: [
    'A `.dword` line can hold several numbers with commas between them. Numbers in a row like this are called a list, or an array.',
    'Memory is numbered in bytes. A byte has 8 bits, so a number of 64 bits takes 8 bytes. The number before the brackets is a distance in bytes, and the processor adds that distance to the address in the register.',
    LIST,
  ],
  program: program('heights', '110, 98, 125', `    la t0, heights
    ld t1, 8(t0)
    ld t2, 16(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: true,
  whole: true,
  question: {
    line: 10,
    text: 'The list has the numbers 110, 98 and 125 in this order. Which number does line 10 load?',
    choices: [
      {value: 'A', label: 'The 98',
        mistake: 'The first number is at distance 8, so the second is at 16',
        head: 'You chose A, but line 10 loads the 125.',
        text: 'The first number is at distance 0, because the list begins there. The second is 8 bytes further on, and the third is 16 bytes from the start.'},
      {value: 'B', label: 'The 125', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The first number is at distance 0, the second is 8 bytes further on, and the third is 16 bytes from the start.'},
      {value: 'C', label: 'None of these, because the list has no place 16',
        mistake: 'The distance counts numbers, and not bytes',
        head: 'You chose C, but line 10 loads the 125.',
        text: 'The 16 counts bytes, and each number takes 8 of them. So 16 bytes are two numbers, and after two numbers comes the third.'},
    ],
    none: {head: 'Line 10 loads the 125, as in B.', text: 'The first number is at distance 0, the second is 8 bytes further on, and the third is 16 bytes from the start.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step three times. Then look at the addresses in the Memory table. How much larger is each address than the one above it?',
  why: [
    'Each address in the table is 8 more than the one above it, because each number takes 8 bytes. Only the first number has a name. You reach the others by their distance from that name.',
    'The register `t0` held the address of the first number the whole time. Line 10 added 16 to that address only to find its place, and the sum went nowhere else.',
    'An address between two rows is not an error for this processor. An `ld` from there takes some bytes of one number and some of the next, and the result is neither of the two.',
  ],
  tries: ['Change the 16 in line 10 to 0. Which number does `t2` hold at the end? Decide first, then run the program.'],
  takeaway: 'In a list of numbers of 64 bits, each number is 8 bytes after the one before it. The first number is at distance 0.',
  fix: {
    goal: ['The list `pair` holds 3 and 8, and the program should swap the two numbers. At the end memory should hold 8 first and then 3. But the first number becomes a very large one.'],
    program: program('pair', '3, 8', `    la t0, pair
    ld t1, 0(t0)
    ld t2, 1(t0)
    sd t2, 0(t0)
    sd t1, 8(t0)`),
    registers: ['t1', 't2'],
    expect: {memory: {pair: [8, 3]}},
    again: [
      {name: 'numbers', set: {pair: [20, -7]}, expect: {memory: {pair: [-7, 20]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {pair: [8, 3]}}},
    ],
    hints: [
      {phase: 'crash', text: 'An instruction used an address where the program has no memory. Look at the register in brackets. Does it hold the address of the list when the line runs?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bpair\s*:)`, text: 'The name `pair` is gone, so the page cannot find the list. Put the name back in front of the numbers.'},
      {phase: 'memory', holds: {pair: ['576460752303423488', 3]}, text: 'The number from the second load is neither the 3 nor the 8. So this load is from a place between the two numbers. How many bytes further on does the second number begin?'},
      {phase: 'memory', source: String.raw`\bld\s+\w+\s*,\s*0?\(t0\)[^]*\bld\s+\w+\s*,\s*0?\(t0\)`, holds: {pair: [3, 3]}, text: 'Now both numbers are 3. The second load reads the first number again. How far is the second number from the first?'},
      {phase: 'memory', source: String.raw`^(?=(?:(?!\bsd\b)[^])*\bld\s+\w+\s*,\s*0?\(t0\))(?:(?!\bsd\b)[^])*\bld\b(?:(?!\bsd\b)[^])*\bld\b`, holds: {pair: [8, 8]}, text: 'Now both numbers are 8. Your program loaded the 3, but no line stores the 3 at the place of the second number. How far is that place from the address in `t0`?'},
      {phase: 'memory', holds: {pair: [8, 8]}, text: 'Now both numbers are 8. The 3 is lost, because the program stored over it before it was safe in a register. Which lines should load before anything is stored?'},
      {phase: 'memory', source: String.raw`\bld\s+\w+\s*,\s*(?:1[6-9]|[2-9]\d|\d{3,})\(t0\)`, text: 'The program loads from a place after the list. The list has two numbers, so the second one is only one number away from the first. How many bytes is that?'},
      {phase: 'memory', source: String.raw`\baddi\s+t0\s*,\s*t0\b`, text: 'Your program changes the address in `t0` and every distance after that line counts from the new address. Reach the second number with a distance, and leave `t0` as it is.'},
      {phase: 'memory', holds: {pair: [3, 8]}, text: 'The two numbers stand in memory as they did at the start. Look at the distances in the two stores. Which number should go to distance 0?'},
      {phase: 'memory', source: String.raw`\bld\s+\w+,\s*(?:[2-7]|9|1[0-5])\(t0\)`, text: 'An `ld` still loads from an address where no row of the Memory table begins. Each number takes 8 bytes. How far is the second number from the first?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The order is right for 3 and 8 only. The page put other numbers in the list, and your program did not swap those. Load both numbers from memory, and then store both.'},
    ],
    general: 'Load both numbers first. Then store each number at the place of the other. Compare every distance with the rows of the Memory table.',
    solution: {change: [['1(t0)', '8(t0)']],
      why: 'The second number begins 8 bytes after the first, because each number takes 8 bytes.'},
    pass: 'The two numbers have changed places. The page also swapped another pair, and that was right too.',
  },
};
