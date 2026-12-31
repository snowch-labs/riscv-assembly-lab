// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'vector-add',
  title: 'One instruction, many sums',
  objective: 'Add two vector registers place by place with one instruction.',
  intro: [
    'A `vadd.vv` adds two vector registers place by place. It works on as many places as `vl` says, and puts each sum in the same place of the result.',
    'Here the loads fill `v1` with 1 and 2, and `v2` with 10 and 20.',
  ],
  program: asm`
.option arch, +v  # use vectors
.data
ones:
    .dword 1, 2
tens:
    .dword 10, 20
.text
.globl _start
_start:
    li a0, 2
    vsetvli t0, a0, e64
    la t1, ones
    vle64.v v1, (t1)
    la t1, tens
    vle64.v v2, (t1)
    vadd.vv v3, v1, v2
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['t0', 't1'],
  vectors: ['v1', 'v2', 'v3'],
  question: {
    line: 16,
    until: 16,
    text: 'What does `v3` hold after the `vadd.vv` on line 16?',
    choices: [
      {value: 'A', label: '11 and 22', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'Each place of `v3` got the sum of the same two places above it. Place 0 got 1 plus 10, and place 1 got 2 plus 20.'},
      {value: 'B', label: '33, the sum of all four',
        mistake: 'A vector add adds up every number into one',
        head: 'You chose B, but `v3` holds 11 and 22.',
        text: 'A `vadd.vv` keeps the places apart. Place 0 gets 1 plus 10, and place 1 gets 2 plus 20.'},
      {value: 'C', label: '11 alone, the first sum',
        mistake: 'An add makes one sum, as add does',
        head: 'You chose C, but `v3` holds 11 and 22.',
        text: 'One `vadd.vv` adds in every place up to `vl` at once. Here that is 2 places, so both sums come out.'},
    ],
    none: {head: 'The register `v3` holds 11 and 22.', text: 'Each place of `v3` got the sum of the same two places above it. Place 0 got 1 plus 10, and place 1 got 2 plus 20.'},
  },
  run: 'Choose Run. Compare the three rows under Vector registers, place by place.',
  follow: 'Choose Step to go one line at a time. Watch which places of `v3` change when the `vadd.vv` runs.',
  why: [
    'The two loads filled 2 places of `v1` and 2 places of `v2` here. Each place holds one number of 8 bytes.',
    'The `vadd.vv` on line 16 added place 0 to place 0, and place 1 to place 1. So `v3` got 11 and 22.',
    'It is one instruction, but it made two sums. On a processor with longer vector registers, the same line can make more sums at once when the `vsetvli` asks for more places.',
    'The .vv in its name says that both numbers come from vector registers.',
  ],
  tries: ['Change the 20 on line 6 to -20. What does place 1 of `v3` hold now? Decide first, then run the program.'],
  takeaway: 'A `vadd.vv` adds two vector registers place by place, with one sum in each place. One instruction makes as many sums as `vl` says.',
  fix: {
    goal: ['This program should add the tax to each price and store the totals at `total` in memory. But its `vadd.vv` adds the prices to themselves.', {list: [
      'The memory at `total` should hold 48 and 30',
      'The page also tries other prices and taxes',
    ]}],
    program: asm`
.option arch, +v  # use vectors
.data
price:
    .dword 40, 25
tax:
    .dword 8, 5
total:
    .dword 0, 0
.text
.globl _start
_start:
    li a0, 2
    vsetvli t0, a0, e64
    la t1, price
    vle64.v v4, (t1)
    la t1, tax
    vle64.v v5, (t1)
    vadd.vv v6, v4, v4
    la t1, total
    vse64.v v6, (t1)

${ENDING}`,
    memory: true,
    vectors: ['v4', 'v5', 'v6'],
    expect: {memory: {total: [48, 30]}},
    again: [{name: 'numbers', set: {price: [7, 100], tax: [1, 20]}, expect: {memory: {total: [8, 120]}}}],
    hints: [
      {phase: 'build', message: 'illegal operands `vadd\\.vv', text: 'A `vadd.vv` takes three vector registers: the result first, then the two to add. Check that each name starts with a v.'},
      {phase: 'crash', source: String.raw`^(?![\s\S]*\bvsetvli\b)`, text: 'The program broke off at a vector instruction. No `vsetvli` ran before it, so the vector registers are not set up yet.'},
      {phase: 'crash', source: String.raw`\bvsetvli\b[^\n]*\be(?:8|16|32)\b`, text: 'The program broke off at a vector instruction. The `vsetvli` asks for numbers of fewer than 8 bytes, but the loads and stores are for numbers of 8 bytes.'},
      {phase: 'crash', text: 'The program broke off at a vector load or store. Does the register in brackets still hold an address that a `la` line put there?'},
      {phase: 'memory', holds: {total: [80, 50]}, text: 'Each total is twice a price. Which register holds the taxes, and does the `vadd.vv` add that register?',
        more: 'In the `vadd.vv` line, make the last register the one that the taxes were loaded into.'},
      {phase: 'memory', holds: {total: [16, 10]}, text: 'Each total is twice a tax. Add the prices in `v4` to the taxes.'},
      {phase: 'memory', holds: {total: [40, 25]}, text: 'The totals are the prices alone. Does the `vadd.vv` add the taxes, and does the store write `v6` here?'},
      {phase: 'memory', holds: {total: [8, 5]}, text: 'The totals are the taxes alone. Does the `vadd.vv` add the prices to them, and does the store write the sums?'},
      {phase: 'memory', holds: {total: [48, 0]}, text: 'Only the first total is right. Does the `vsetvli` still ask for 2 places?'},
      {phase: 'memory', holds: {total: [0, 0]}, regs: {t0: 0}, text: 'The memory at `total` still holds 0, and `t0` holds 0. So the `vsetvli` got 0 places, and the vector instructions did nothing. Does it ask for the 2 in `a0` here?'},
      {phase: 'memory', holds: {total: [0, 0]}, text: 'The memory at `total` still holds 0. Does the `vse64.v` store the register with the sums, at the address of `total` here?'},
      {phase: 'memory', source: String.raw`\bv[ls]e32\.v\b`, text: 'The loads and stores for 4 bytes do not fit numbers of 8 bytes. Use `vle64.v` and `vse64.v` here.'},
      {phase: 'again', text: 'The totals are right for these numbers only. The page put other prices and taxes in memory, and your program did not follow.'},
    ],
    general: 'The `vadd.vv` should add the prices in `v4` to the taxes. Change the last register of that line.',
    solution: {change: [['    vadd.vv v6, v4, v4', '    vadd.vv v6, v4, v5']], why: 'The taxes are in `v5` here, so each place of the sum is a price plus its tax.'},
    pass: 'The memory at `total` holds 48 and 30. The page also tried other prices and taxes, and the totals followed.',
  },
};
