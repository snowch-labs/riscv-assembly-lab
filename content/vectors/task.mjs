// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// The vector answer runs 34 instructions for 7 numbers, and a loop of one pair in each round runs 61 or more.
const MOST = 45;

export default {
  id: 'task',
  title: 'Add two lists of any length',
  objective: 'Rewrite a loop with vector instructions, so that one instruction adds several pairs of numbers.',
  intro: ['Two lists of numbers of 4 bytes and their length are in memory. The loop adds one pair in each round. Everything you need is in lessons {how-many} to {use-vl}.'],
  action: 'run',
  registers: ['a0', 't1', 't2', 't3'],
  vectors: ['v1', 'v2', 'v3'],
  memory: {count: 'numbers', first: 'words', second: 'words', sums: 'words'},
  fix: {
    goal: ['Rewrite the inside of this loop with vector instructions, so that one instruction adds several pairs. The sums should stay as they are now.', {list: [
      'The memory at `sums` should hold 9, 7, 11, 10, 9, 12 and 12',
      'The page also tries other numbers, and the lengths 3 and 0 in `count`',
      `For these 7 numbers the program may run at most ${MOST} instructions. The loop as it is runs 75`,
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
count:
    .dword 7
first:
    .word 5, 1, 9, 2, 8, 3, 7
second:
    .word 4, 6, 2, 8, 1, 9, 5
sums:
    .word 0, 0, 0, 0, 0, 0, 0
.text
.globl _start
_start:
    la t0, count
    ld a0, 0(t0)
    la t1, first
    la t2, second
    la t3, sums
    beq a0, x0, done
loop:
    # One pair in each round
    lw t4, 0(t1)
    lw t5, 0(t2)
    add t4, t4, t5
    sw t4, 0(t3)
    addi t1, t1, 4
    addi t2, t2, 4
    addi t3, t3, 4
    addi a0, a0, -1
    bne a0, x0, loop
done:

${ENDING}`,
    expect: {memory: {sums: {words: [9, 7, 11, 10, 9, 12, 12]}}, steps: {atMost: MOST}},
    again: [
      {name: 'numbers', set: {first: {words: [1, 2, -3, 4, 5, 6, 7]}, second: {words: [10, 20, 30, 40, 50, 60, 70]}}, expect: {memory: {sums: {words: [11, 22, 27, 44, 55, 66, 77]}}}},
      {name: 'three', set: {count: [3]}, expect: {memory: {sums: {words: [9, 7, 11, 0, 0, 0, 0]}}}},
      {name: 'none', set: {count: [0]}, expect: {memory: {sums: {words: [0, 0, 0, 0, 0, 0, 0]}}}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\bvsetvli\b[^\n]*\be32\b[\s\S]*\bv[ls]e64\.v\b`, text: 'The program broke off at a vector instruction. The `vsetvli` says numbers of 4 bytes, but the loads and stores are for 8 bytes. Use the loads and stores for 4 bytes.'},
      {phase: 'crash', source: String.raw`\baddi\s+a0\s*,\s*a0\s*,\s*-\d`, text: 'The program broke off past the end of the lists. The `addi` takes a typed number from the count, so the count passes 0. Take away what the `vsetvli` gave back.'},
      {phase: 'crash', text: 'The program broke off at a load or a store. Does each address stay inside its list? Each number has 4 bytes here.'},
      {phase: 'endless', text: 'The program does not end. Does the count in `a0` reach exactly 0? Take away what the `vsetvli` gave back.'},
      {phase: 'memory', holds: {sums: {words: [9, 7, 11, 10, 0, 0, 0]}}, source: String.raw`\bslli\s+\w+\s*,\s*\w+\s*,\s*3\b`, text: 'The first four sums are right, and the rest are 0. The addresses moved on too far, because each number has 4 bytes here and not 8.'},
      {phase: 'memory', holds: {sums: {words: [9, 7, 11, 10, 0, 0, 0]}}, text: 'The first four sums are right, and the rest are 0. After the first round, did all three addresses move on by 4 numbers of 4 bytes? Does the loop go round again?'},
      {phase: 'memory', source: String.raw`\b(?:e64|vle64\.v|vse64\.v)\b`, text: 'The numbers here have 4 bytes, but the vector instructions work on numbers of 8. Use e32 in the `vsetvli` and the loads and stores for 4 bytes.'},
      {phase: 'memory', holds: {sums: {words: [10, 2, 18, 4, 16, 6, 14]}}, text: 'Each sum is twice a number of `first` here. Does the `vadd.vv` add the numbers of both lists?'},
      {phase: 'memory', holds: {sums: {words: [5, 1, 9, 2, 8, 3, 7]}}, text: 'The memory at `sums` holds the numbers of `first` here. Does the store write the register with the sums?'},
      {phase: 'memory', holds: {sums: {words: [0, 0, 0, 0, 0, 0, 0]}}, text: 'The memory at `sums` still holds only zeros. Does `a0` hold the count from memory? Does the loop store the register with the sums at the address in `t3` here?'},
      {phase: 'memory', text: 'Each number at `sums` should be the sum of the two numbers at the same place in the lists above it. Follow one round with Step, and watch the three addresses.'},
      {phase: 'again', source: String.raw`\b(?:e64|vle64\.v|vse64\.v)\b`, text: 'The numbers here have 4 bytes, but the vector instructions work on numbers of 8. So the sums go wrong for a negative number or another length. Use e32 and the loads and stores for 4 bytes.'},
      {phase: 'again', fails: ['numbers'], text: 'The sums are right for these numbers only. The page put other numbers in `first` and `second` here, and your program did not follow.'},
      {phase: 'again', fails: ['three'], text: 'The sums are right for 7 numbers only. The page put 3 in `count` here, and your program did not follow. Let each round take what it did away from the count.'},
      {phase: 'again', fails: ['none', 'three'], text: 'The sums are right for 7 numbers only. The page put 3 and 0 in `count` here, and your program did not follow. Let each round take what it did away from the count.'},
      {phase: 'again', text: 'The sums are right for these numbers only. The page put other numbers and other lengths in memory, and your program did not follow.'},
      {phase: 'steps', text: `The sums are right, but one instruction adds one pair, so the program ran more than ${MOST} instructions. Load several pairs into vector registers in each round, and add them with one \`vadd.vv\` here.`},
    ],
    general: 'In each round, ask the `vsetvli` how many numbers of 4 bytes to do. Load that many from each list, add them with one `vadd.vv` and store the sums.',
    solution: {change: [['    # One pair in each round\n    lw t4, 0(t1)\n    lw t5, 0(t2)\n    add t4, t4, t5\n    sw t4, 0(t3)\n    addi t1, t1, 4\n    addi t2, t2, 4\n    addi t3, t3, 4\n    addi a0, a0, -1\n',
      '    vsetvli t6, a0, e32\n    vle32.v v1, (t1)\n    vle32.v v2, (t2)\n    vadd.vv v3, v1, v2\n    vse32.v v3, (t3)\n    slli t4, t6, 2\n    add t1, t1, t4\n    add t2, t2, t4\n    add t3, t3, t4\n    sub a0, a0, t6\n']],
      why: 'Each round adds as many pairs as the `vsetvli` gives back, and moves all three addresses on by that many numbers.'},
    pass: 'The sums are right, also for other numbers and for 3 and 0 numbers. Each round added several pairs with one instruction.',
  },
};
