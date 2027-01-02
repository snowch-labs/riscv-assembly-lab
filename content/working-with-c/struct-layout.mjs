// SPDX-License-Identifier: MIT
import {STRUCT_BYTES} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';
import {ownComputer} from './own-computer.mjs';

// The lines of get_count and get_value do what the C code in the comments does and keep the calling convention.
// The page runs no C compiler and does not offer them as a compiler's output (CDG-203).
export default {
  id: 'struct-layout',
  title: 'A C struct in memory',
  objective: 'Put data where a C function looks for it.',
  intro: [
    'A struct in C keeps several values together in memory, such as a `char` of 1 byte and a `long` of 8 bytes. A C function finds each value at a fixed distance from the start.',
    'The lines of `get_count` do what a C function does to read the count of the struct whose address is in `a0` when it starts. This page runs no C compiler.',
  ],
  program: asm`
.data
item:
    .byte 3
    .dword 500
    .zero 8

.text
.globl _start
_start:
    la a0, item
    call get_count
    mv t1, a0

${ENDING}
# The C struct it reads:
# struct item { char kind;
#   long count; };
get_count:
    ld a0, 8(a0)
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  memory: {item: 'hex'},
  registers: ['a0', 't1'],
  question: {
    line: 12,
    text: 'The data puts the count 500 right after the kind 3. What does `t1` hold when line 12 has run?',
    choices: [
      {value: 'A', label: '500',
        mistake: 'The values of a struct stand right after each other',
        head: 'You chose A, but `t1` holds 0.',
        text: 'The function looks for the count 8 bytes after the start, and the data has it 1 byte after the start.'},
      {value: 'B', label: '3',
        mistake: 'The function reads from the start of the struct',
        head: 'You chose B, but `t1` holds 0.',
        text: 'The 3 stands at the start, but the function reads 8 bytes further on.'},
      {value: 'C', label: '0', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The function reads 8 bytes after the start, where the data holds the last byte of 500 and seven zeros.'},
    ],
    none: {head: 'The register `t1` holds 0, as in C.', text: 'The function reads 8 bytes after the start, where the data holds the last byte of 500 and seven zeros.'},
  },
  run: 'Choose Run. The page then shows the registers and the bytes at `item` in the Memory table.',
  follow: 'Choose Step until the program ends. Watch `a0` when the line with `ld` runs.',
  why: [
    'The function loads the count from 8 bytes after the start of the struct. In the data the count starts 1 byte after the start, so the load got the wrong 8 bytes.',
    {head: 'Why 8 and not 1'},
    'The calling convention puts a `long` in a struct at an address that 8 divides. So 7 empty bytes follow the `char` and the count starts at 8.',
    'These empty bytes are called padding. Data for a C function needs the same padding, or the function reads the wrong bytes.',
    STRUCT_BYTES,
    {head: 'On your own computer'},
    ...ownComputer('item.c', 'struct item { char kind;\n  long count; };\nlong get_count(\n  struct item *p)\n{ return p->count; }'),
  ],
  tries: ['Add a line with `.zero` and the number 7 after line 3. What does `t1` hold now? Decide first, then run the program.'],
  takeaway: 'In a C struct each value starts at a distance that its size divides, so empty bytes can stand between the values.',
  fix: {
    goal: ['The main program fills a struct and calls the function `get_value` to read it back. At the end `t1` should hold 1250, but it holds 0.'],
    program: asm`
.data
reading:
    .zero 16

.text
.globl _start
_start:
    la a0, reading
    li t2, 7
    sw t2, 0(a0)
    li t0, 1250
    sd t0, 4(a0)
    call get_value
    mv t1, a0

${ENDING}
# Does what this C does:
# struct reading {
#   int sensor; long value;
# };
# long get_value(
#   struct reading *r)
# { return r->value; }
get_value:
    ld a0, 8(a0)
    ret
`,
    registers: ['a0', 't0', 't1'],
    expect: {t1: 1250},
    again: [
      {name: 'other', register: 't0', from: 1250, to: 990, expect: {t1: 990}},
      {name: 'negative', register: 't0', from: 1250, to: -75, expect: {t1: -75}},
    ],
    hints: [
      {phase: 'crash', text: 'The program broke off. Does each store and load still use `a0` as its address?'},

      {phase: 'registers', regs: {t1: 0}, text: 'The function read 0. At which distance does the main program store the value, and at which distance does `get_value` look for it?', more: 'An `int` has 4 bytes, but the `long` after it starts at a distance that 8 divides.'},
      {phase: 'again', text: 'The page put another number in `t0` and the answer did not follow. Let the main program store all 8 bytes of the number from `t0` in the struct.'},
      {phase: 'pass', source: String.raw`\bld\s+a0\s*,\s*(?=\S)(?!8\()`, text: 'The answer is right, but the lines of `get_value` stand for the C function. C code everywhere reads this struct the same way, so leave `get_value` as it was and change the main program.'},
    ],
    general: 'Find the distance in the line of `get_value` that loads. The main program has to store the value at that same distance from the start.',
    solution: {change: [['sd t0, 4(a0)', 'sd t0, 8(a0)']],
      why: 'The convention leaves 4 empty bytes after the `int` so the `long` starts 8 bytes after the start.'},
    pass: 'The value now stands where the function `get_value` looks for it. The page also tried other numbers.',
  },
};
