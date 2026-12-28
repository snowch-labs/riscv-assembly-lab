// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'use-vl',
  title: 'Use the number that comes back',
  objective: 'Move a vector loop on by the number that comes back, so that it works for any length of vector register.',
  intro: [
    'Other processors have longer vector registers, and there the same `vsetvli` may give back more. So a program never assumes 2. It moves on by what comes back.',
    'This processor has one length, but numbers of 4 bytes show the same thing. The loads and stores for them are `vle32.v` and `vse32.v` here.',
  ],
  program: asm`
.option arch, +v  # use vectors
.data
nums:
    .word 1, 2, 3, 4, 5
.text
.globl _start
_start:
    li a0, 5
    la t1, nums
loop:
    vsetvli t0, a0, e32
    vle32.v v1, (t1)
    vadd.vv v1, v1, v1
    vse32.v v1, (t1)
    slli t2, t0, 2
    add t1, t1, t2
    sub a0, a0, t0
    bne a0, x0, loop

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 't0', 't1'],
  vectors: ['v1'],
  memory: {nums: 'words'},
  runTo: {line: 11},
  question: {
    line: 11,
    until: 11,
    text: 'The list holds 5 numbers of 4 bytes, and the `vsetvli` says e32. What does `t0` hold after line 11 in the first round?',
    choices: [
      {value: 'A', label: '2, as in the lesson before',
        mistake: 'A vector register always holds 2 numbers',
        head: 'You chose A, but `t0` holds 4.',
        text: 'The 2 of the lesson before was for numbers of 8 bytes. Numbers of 4 bytes take half the room, so 4 of them fit in 16 bytes.'},
      {value: 'B', label: '4', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Numbers of 4 bytes take half the room of those before. So 4 of them fit in the 16 bytes of `v1` here.'},
      {value: 'C', label: '5, the whole list',
        mistake: 'With smaller numbers every number fits at once',
        head: 'You chose C, but `t0` holds 4.',
        text: 'Only 4 numbers of 4 bytes fit in 16 bytes. The fifth one waits for the second round.'},
    ],
    none: {head: 'The register `t0` holds 4.', text: 'Numbers of 4 bytes take half the room of those before. So 4 of them fit in the 16 bytes of `v1` here.'},
  },
  run: 'Choose Run to line 11. Look at `t0` under Registers, and at the places of `v1` under Vector registers.',
  follow: 'Choose Step until line 11 is next. Then choose Next round, and watch `t0` and `t1` in each round.',
  why: [
    'The `vsetvli` on line 11 asked for 5 numbers of 4 bytes. Four of them fit in 16 bytes, so it gave back 4.',
    'The `slli` on line 15 multiplies `t0` by 4, the bytes of one number. So `t1` moved on by 16 bytes in the first round.',
    'In the second round 1 number was left, and the `vsetvli` gave back 1. The loop never needed the length of a vector register.',
    'A processor with vector registers of 32 bytes would give back 8 here. The same program would still be right, because it uses what comes back.',
  ],
  tries: ['Change the 5 on line 8 to 3. How many rounds does the loop go now? Decide first, then run the program.'],
  takeaway: 'A vector loop moves the address on by the number that the `vsetvli` gives back. Then it is right for vector registers of any length.',
  fix: {
    goal: ['This loop should double the 7 numbers of 4 bytes at `nums` in memory. It was written for a processor that does 2 numbers in each round, so it moves on by 8 bytes.', {list: [
      'The memory at `nums` should hold 12, 2, 16, 6, 10, 4 and 14',
      'The page also puts 5 in `a2` here, and then only the first five should be doubled',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
nums:
    .word 6, 1, 8, 3, 5, 2, 7
.text
.globl _start
_start:
    li a2, 7
    la t1, nums
loop:
    vsetvli t3, a2, e32
    vle32.v v2, (t1)
    vadd.vv v2, v2, v2
    vse32.v v2, (t1)
    addi t1, t1, 8  # 2 numbers
    sub a2, a2, t3
    bne a2, x0, loop

${ENDING}`,
    registers: ['a2', 't1', 't3'],
    vectors: ['v2'],
    without: {source: String.raw`^\s*addi\s+t1\s*,\s*t1\s*,\s*-?\d+\s*$`, text: 'The `addi` moves `t1` on by a typed number of bytes. A round may do more or fewer numbers than that. Which register says how many the round did?'},
    expect: {memory: {nums: {words: [12, 2, 16, 6, 10, 4, 14]}}},
    again: [
      {name: 'length', register: 'a2', from: 7, to: 5, expect: {memory: {nums: {words: [12, 2, 16, 6, 10, 2, 7]}}}},
      {name: 'numbers', set: {nums: {words: [-1, 2, 3, 4, 5, -6, 7]}}, expect: {memory: {nums: {words: [-2, 4, 6, 8, 10, -12, 14]}}}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`\bslli\s+t3\s*,\s*t3\b`, text: 'The `slli` changed `t3` itself. So the count in `a2` goes down by 4 times too much, and never reaches 0. Put the bytes in another register.'},
      {phase: 'crash', source: String.raw`^(?![\s\S]*\bvsetvli\b)`, text: 'The program broke off at a vector instruction. No `vsetvli` ran before it, so the vector registers are not set up yet.'},
      {phase: 'crash', text: 'The program broke off at a vector load or store. Does `t1` start at the list, and stay inside it?'},
      {phase: 'endless', text: 'The program does not end. Does the count in `a2` go down in each round by what the `vsetvli` gave back?'},
      {phase: 'memory', holds: {nums: {words: [12, 2, 16, 6, 5, 2, 7]}}, source: String.raw`\bslli\s+\w+\s*,\s*t3\s*,\s*3\b`, text: 'The first four numbers are doubled, and the last three are not. The address moved on by 8 bytes for each number, but here each number has 4.',
        more: 'Multiply `t3` by 4 for the bytes. A shift left by 2 places does that.'},
      {phase: 'memory', holds: {nums: {words: [6, 1, 8, 3, 5, 2, 7]}}, text: 'No number is doubled. Does `a2` hold the count when the loop starts? Does each round double the loaded numbers and store them back?'},
      {phase: 'memory', text: 'Some numbers are doubled twice, or not at all. In each round `t1` should move on by the bytes of the numbers that the round did.',
        more: 'Multiply `t3` by 4 for the bytes. A shift left by 2 places does that.'},
      {phase: 'again', fails: ['numbers'], source: String.raw`\bvsetvli\b[^\n]*\be64\b`, text: 'The numbers here have 4 bytes, but the `vsetvli` asks for numbers of 8 bytes. The page put -1 in the list, and its double spilled into the next number. Use e32.'},
      {phase: 'pass', source: String.raw`\bv[ls]e64\.v\b`, text: 'Every number is doubled. But a `vle64.v` reads 8 bytes for each place, so the program also read and wrote past the list. Use the loads and stores for 4 bytes.'},
      {phase: 'again', fails: ['length'], text: 'The numbers are right for a list of 7 only. With 5 in `a2` here the loop doubled the wrong numbers.'},
      {phase: 'again', text: 'The numbers are right for these numbers only. The page put other numbers in `nums` here, and your program did not follow.'},
    ],
    general: 'Move `t1` on by the bytes of the numbers that the round did, which is `t3` times 4. Use a shift and an add.',
    solution: {change: [['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4']], why: 'Each round did `t3` numbers of 4 bytes, so the address moves on by 4 times that.'},
    pass: 'Every number is doubled, also for a list of 5 and for other numbers. The loop moves on by what the `vsetvli` gave back.',
  },
};
