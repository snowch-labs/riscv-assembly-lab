// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ROOM = 'table: .zero 16';

export default {
  id: 'fresh-page',
  title: 'Memory that comes when it is used',
  objective: 'See Linux give a page of memory when the program first needs it.',
  intro: [
    'Linux gives a program its memory in pages of 4096 bytes. Here `room` reaches into a second page, and `t0` points into that page.',
    'No instruction has used that page yet. Linux has not even given it.',
  ],
  program: asm`
.data
room: .zero 4200

.text
.globl _start
_start:
    la t0, room
    li t1, 4096
    add t0, t0, t1
    li t2, 7
    sd t2, 0(t0)
    ld t3, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 12},
  traps: true,
  hex: true,
  registers: ['t0', 't2', 't3'],
  question: {
    line: 12,
    until: 12,
    text: 'The store on line 11 is the first use of its page. What does `t3` hold when the load on line 12 has run?',
    choices: [
      {value: 'A', label: 'Nothing. Linux ends the program on line 11',
        mistake: 'Memory that no instruction has used yet is not there',
        head: 'You chose A, but the program goes on, and `t3` holds 7.',
        text: 'The page lies in the memory that the program was given, so Linux gave it when the store needed it. The store then ran again.'},
      {value: 'B', label: '7, after Linux gave the page', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The store gave a trap, Linux gave the page, and the store ran again. Then the load found the 7.'},
      {value: 'C', label: '0, because the store was lost',
        mistake: 'A trap skips the instruction that caused it',
        head: 'You chose C, but `t3` holds 7.',
        text: 'After Linux gave the page, the same store ran again. So the 7 is there, and the load found it.'},
    ],
    none: {head: 'The register `t3` holds 7.', text: 'The store gave a trap, Linux gave the page, and the store ran again. Then the load found the 7.'},
  },
  run: 'Choose Run to line 12. Compare the address in `t0` with the table Traps.',
  follow: 'Choose Step to go one line at a time. Watch the table Traps when the `sd` and the `ld` run.',
  why: [
    'The store on line 11 found no page at its address. The processor gave a page fault, cause 15, with the address in `t0` as its value.',
    'Linux looked at the address. It lies in a piece of the program that Linux loaded and that the program may change. So Linux gave the page, and the store ran again. Linux knows those pieces, not the labels.',
    'The program noticed nothing. The load on line 12 found the page there, so it gave no trap. The cause 8 after it is the system call of the last lines.',
    'The first row of the table, cause 12, has the same reason. The page of the first instruction came only when the processor needed it.',
  ],
  tries: ['Put a `nop` in place of line 11. A `nop` does nothing, so the load comes first. Then Step to the end. Which trap does the `ld` give, and what does `t3` hold?'],
  takeaway: 'A use of a page that Linux has not given yet gives a page fault. If the program may use the page that way, Linux gives it, and the instruction runs again.',
  fix: {
    goal: ['This loop stores 1000 numbers of 8 bytes in `table` here, which has room for 2. The loop soon runs past the program\'s memory, and Linux ends it. Give `table` room for all of them.', {list: [
      'The register `s1` should end with 1, the last number stored',
      'The page also runs the loop 700 times, and then `s1` should end with 1 too',
    ]}],
    program: asm`
.data
${ROOM}

.text
.globl _start
_start:
    la t0, table
    li t1, 1000
loop:
    sd t1, 0(t0)
    addi t0, t0, 8
    addi t1, t1, -1
    bne t1, x0, loop
    ld s1, -8(t0)

${ENDING}`,
    expect: {s1: 1},
    again: [{name: 'fewer', register: 't1', from: 1000, to: 700, expect: {s1: 1}}],
    hints: [
      {phase: 'crash', source: String.raw`\btable\s*:\s*\.zero\s+(?:[1-9]\d{0,2}|[1-7]\d{3})\s*(?:#|\n|$)`, text: 'Linux ended the program at the `sd` here, with a page fault past the end of the program\'s memory. Linux gives a page only where the program has memory. How many bytes do 1000 numbers of 8 bytes need?',
        more: 'Make the number after `.zero` at least 8000, the bytes of 1000 numbers of 8 bytes.'},
      {phase: 'crash', text: 'Linux ended the program, so an instruction used memory where the program may not store. Look at the table Traps. Keep `table` in `.data` here, with room for 1000 numbers.'},
      {phase: 'registers', text: 'The register `s1` should end with 1, the last number that the loop stored. Change only the number after `.zero` here, and leave the loop as it is.'},
      {phase: 'again', source: String.raw`\bli\s+t1\s*,\s*(?!\s)(?!1000\b)`, text: 'The page puts 700 in `t1` here only when it holds 1000 first. Put the 1000 back.'},
      {phase: 'again', text: 'With 700 numbers the program did not end as it should. Change only the number after `.zero` here, and leave the loop as it is.'},
    ],
    general: 'Linux gives pages only inside the program\'s memory. A thousand numbers of 8 bytes need 8000 bytes, so `table` needs that much room.',
    solution: {change: [[ROOM, 'table: .zero 8000']], why: 'Now all 1000 numbers lie in the memory of the program, so Linux gives each page when the loop first uses it.'},
    pass: 'All the numbers fit now. Linux gave each new page when the loop first used it.',
  },
};
