// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fill-address',
  title: 'The linker fills in an address',
  objective: 'Say what the linker puts into the two instructions of a line `la` and keep a program right wherever it is in memory.',
  intro: [
    'The line `la` becomes two instructions. An `auipc` adds the upper part of a distance to its own address, and an `addi` adds the lower part. The table of instructions shows the numbers that the linker put into both.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, count
    ld t1, 0(t0)
    la t2, count
${ENDING}#file count.s
.data
.globl count
count:
    .dword 42
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  instructions: 'distance',
  inspect: 'relocations',
  question: {
    file: 'main.s', line: 6, until: 'end',
    text: 'Lines 4 and 6 of `main.s` both put the address of `count` in a register. Does the linker put the same numbers into both lines?',
    choices: [
      {value: 'A', label: 'Yes, because both lines are about the same address',
        mistake: 'The instructions of la hold the address itself',
        head: 'You chose A, but the numbers are not the same.',
        text: 'Each `la` holds how far it is from its own `auipc` to the number. The second auipc is 12 bytes further on, so its addi adds 12 less.'},
      {value: 'B', label: 'No, because each line is at another place', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Each `la` holds how far it is from its own `auipc` to the number. The second auipc is 12 bytes further on, so its addi adds 12 less.'},
      {value: 'C', label: 'No. Line 4 gets numbers, and line 6 gets none.',
        mistake: 'The linker fills in each name only once',
        head: 'You chose C, but both lines got numbers.',
        text: 'Each `la` holds how far it is from its own `auipc` to the number. The second auipc is 12 bytes further on, so its addi adds 12 less.'},
    ],
    none: {head: 'The numbers are not the same, as in B.', text: 'Each `la` holds how far it is from its own `auipc` to the number. The second auipc is 12 bytes further on, so its addi adds 12 less.'},
  },
  run: 'Choose Run. Compare the two rows with `addi` in the table of instructions. Then compare the registers `t0` and `t2` here.',
  follow: 'Choose Step until the program ends. Each time, the page says which line of which file ran.',
  why: [
    'Both registers end with the same address, but the two lines hold different numbers. Each `auipc` adds 1 times 4096 to its own address. Then the first `addi` adds 32, and the second adds 20.',
    'The table of places to fill in shows two rows for each `la` in `main.o` here. A row `PCREL_HI20` is for the upper part in the auipc. A row `PCREL_LO12_I` is for the lower part in the addi.',
    {head: 'Why a distance helps'},
    'A distance stays right when the whole program moves to another address, because the line and `count` move together. An address that is typed as a number would be wrong after such a move.',
  ],
  tries: [{text: 'Add this line above line 4 of the main file. Then run again. Which numbers do the two rows with `addi` show now?', code: '    li t5, 0'}],
  takeaway: 'An `la` holds no address. The linker fills in how far it is from the `auipc` to the label, so each `la` gets its own numbers.',
  fix: {
    goal: ['The program loads the number at `limit` into `t1` here. It works, but only while the program is at its usual address. The page also moves the whole program to another address, and then the load goes wrong. Make it work at any address. Change the main file only.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    # The address of limit
    li t0, 69888
    ld t1, 0(t0)
${ENDING}#file limit.s
.data
.globl limit
limit:
    .dword 250
`,
    registers: ['t0', 't1'],
    expect: {t1: 250},
    again: [{name: 'moved', address: 0x40000, expect: {t1: 250}}, {name: 'another limit', set: {limit: [77]}, expect: {t1: 77}}],
    hints: [
      {phase: 'again', source: String.raw`\bli\s+t0\s*,\s*\d`, text: 'The program is right at its usual address only. The `li` puts a typed address into `t0` and that address does not move with the program.', more: 'Let the linker fill in a distance to `limit` here. Put a line `la` in place of the line `li` there.'},
      {phase: 'again', fails: ['another limit'], text: 'The number 250 is right for this limit only. The page put 77 in memory at `limit` and your answer did not follow. Load the number from memory.'},
      {phase: 'crash', text: 'The load used an address where the program has no numbers. Put the address of `limit` into `t0` with a line that moves with the program.'},
    ],
    general: 'The register `t0` should hold the address of `limit` wherever the program is. Look at how `main.s` puts it there.',
    solution: {change: [['    li t0, 69888', '    la t0, limit']], why: 'The `la` holds a distance to `limit` that the linker filled in, and that distance stays right when the program moves.'},
    pass: 'The `la` holds a distance, so the program finds `limit` at its usual address and after the move.',
  },
};
