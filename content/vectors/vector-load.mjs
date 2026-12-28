// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const CRASH = 'The program broke off at a vector load or store. Does the register in brackets still hold an address that a `la` line put there?';

export default {
  id: 'vector-load',
  title: 'A vector load',
  objective: 'Load numbers that stand side by side in memory into a vector register, and store them again.',
  intro: [
    'A `vle64.v` loads numbers of 8 bytes that stand side by side in memory into a vector register. It loads as many as `vl` says, from the address in brackets.',
    'A `vse64.v` stores them in the same way. Here the list holds three numbers, and the `vsetvli` asks for 3 places.',
  ],
  program: asm`
.option arch, +v  # use vectors
.data
nums:
    .dword 4, 9, 7
copy:
    .dword 0, 0, 0
.text
.globl _start
_start:
    li a0, 3
    vsetvli t0, a0, e64
    la t1, nums
    vle64.v v1, (t1)
    la t2, copy
    vse64.v v1, (t2)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 't1', 't2'],
  vectors: ['v1'],
  memory: true,
  question: {
    line: 13,
    until: 13,
    text: 'The list holds 3 numbers, and `vl` is 2 here. What does `v1` hold after the `vle64.v` on line 13?',
    choices: [
      {value: 'A', label: 'The 4 alone, the first number',
        mistake: 'A load reads one number, as an ld does',
        head: 'You chose A, but `v1` holds 4 and 9.',
        text: 'A vector load fills as many places as `vl` says. Here that is 2, so it loads the first two numbers.'},
      {value: 'B', label: 'The 4 and the 9', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The `vsetvli` gave back 2, so `vl` is 2. The `vle64.v` loaded 2 numbers that stand side by side, the 4 and the 9.'},
      {value: 'C', label: 'All three numbers',
        mistake: 'A vector load reads all the numbers that the program asked for',
        head: 'You chose C, but `v1` holds 4 and 9.',
        text: 'The program asked for 3, but only 2 numbers of 8 bytes fit. So `vl` is 2, and the load fills 2 places.'},
    ],
    none: {head: 'The register `v1` holds 4 and 9.', text: 'The `vsetvli` gave back 2, so `vl` is 2. The `vle64.v` loaded 2 numbers that stand side by side, the 4 and the 9.'},
  },
  run: 'Choose Run. Look at `v1` under Vector registers, and at `copy` in the Memory table.',
  follow: 'Choose Step to go one line at a time. Watch the places of `v1` and the rows of `copy` change.',
  why: [
    'The `vsetvli` on line 11 asked for 3 places but got 2, because 2 numbers of 8 bytes fill 16 bytes. So `vl` is 2.',
    'The `vle64.v` on line 13 read 16 bytes from the address in `t1` here. Those are the 4 and the 9, side by side.',
    'The `vse64.v` on line 15 wrote the same 2 numbers to `copy` in memory. The last place of `copy` kept its 0.',
    'The 64 in the name says that each number has 64 bits. The .v at the end says that it works on a vector.',
  ],
  tries: ['Change the 3 on line 10 to 1. Which numbers reach `copy` now? Decide first, then run the program.'],
  takeaway: 'A `vle64.v` loads as many numbers as `vl` says, side by side from memory. A `vse64.v` stores them in the same way.',
  fix: {
    goal: ['This program should copy the last two of the four numbers to `two` in memory. It copies the first two.', {list: [
      'The memory at `two` should hold 6 and 5',
      'The page also tries other numbers in `nums`',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
nums:
    .dword 3, 8, 6, 5
two:
    .dword 0, 0
.text
.globl _start
_start:
    li a0, 2
    vsetvli t0, a0, e64
    la t1, nums
    vle64.v v1, (t1)
    la t2, two
    vse64.v v1, (t2)

${ENDING}`,
    expect: {memory: {two: [6, 5]}},
    again: [{name: 'nums', set: {nums: [1, 2, 30, 40]}, expect: {memory: {two: [30, 40]}}}],
    hints: [
      {phase: 'build', message: 'illegal operands `vle64\\.v', source: String.raw`\bvle64\.v[^\n]*\d\s*\(`, text: 'A vector load takes only a register in round brackets, with no number before them. Move the address on with an `addi` before the load.'},
      {phase: 'crash', source: String.raw`^(?![\s\S]*\bvsetvli\b)`, text: 'The program broke off at a vector instruction. No `vsetvli` ran before it, so the vector registers are not set up yet.'},
      {phase: 'crash', source: String.raw`\bvsetvli\b[^\n]*\be(?:8|16|32)\b`, text: 'The program broke off at a vector instruction. The `vsetvli` asks for numbers of fewer than 8 bytes, but the loads and stores are for numbers of 8 bytes.'},
      {phase: 'crash', text: CRASH},
      {phase: 'memory', holds: {two: [3, 8]}, text: 'The memory at `two` holds the first two numbers. The `vle64.v` loads from the address in `t1` here, which is the first number. Move it on before the load.',
        more: 'Two numbers of 8 bytes lie before the 6. Add their bytes to `t1` before the `vle64.v` line.'},
      {phase: 'memory', holds: {two: [8, 6]}, text: 'The memory at `two` holds the second and the third number. The address moved on by one number only, and each number has 8 bytes.',
        more: 'Two numbers of 8 bytes lie before the 6. Add their bytes to `t1` before the `vle64.v` line.'},
      {phase: 'memory', holds: {two: [5, 0]}, text: 'The memory at `two` starts with the last number. The address moved on by three numbers, one too many.'},
      {phase: 'memory', holds: {two: [6, 0]}, text: 'Only the 6 reached `two` in memory. Does the `vsetvli` still ask for 2 places?'},
      {phase: 'memory', holds: {two: [0, 0]}, regs: {t0: 0}, text: 'The memory at `two` still holds 0, and `t0` holds 0. So the `vsetvli` got 0 places, and the load and the store did nothing. Does it ask for the 2 in `a0` here?'},
      {phase: 'memory', holds: {two: [0, 0]}, text: 'The memory at `two` still holds 0. Does the store write the register that was loaded, at the address of `two` here? Does the load start inside the list?'},
      {phase: 'again', text: 'The memory at `two` is right for these numbers only. The page put other numbers in `nums` here, and your program did not follow. Load them from memory with the `vle64.v` line.'},
    ],
    general: 'Move the address in `t1` on by two numbers before the `vle64.v` line. Each number has 8 bytes.',
    solution: {change: [['    vle64.v v1, (t1)', '    addi t1, t1, 16\n    vle64.v v1, (t1)']], why: 'Two numbers of 8 bytes stand before the 6, so the load starts 16 bytes further on.'},
    pass: 'The memory at `two` holds 6 and 5. The page also put other numbers in `nums` here, and the copy followed.',
  },
};
