// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'finished-file',
  title: 'What Linux loads',
  objective: 'Say which parts of the finished program may change, and put a number where the program may store to it.',
  intro: [
    'The linker writes the finished program as a file. Linux loads that file into memory in pieces, and it gives each piece rights: read, write and run.',
    'In this program the label `total` has no line `.data` above it. So that label is in the code part `.text` of its file.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, total
    li t1, 9
    sd t1, 0(t0)
    ld t2, 0(t0)
${ENDING}#file total.s
.globl total
total:
    .dword 0
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  status: true,
  inspect: 'segments',
  question: {
    file: 'main.s', line: 6, until: 'crash',
    text: 'Line 6 of `main.s` stores 9 at the label `total` there. What happens?',
    choices: [
      {value: 'A', label: 'The 9 is stored, and later `t2` holds 9.',
        mistake: 'A program can store to any of its memory',
        head: 'You chose A, but the system stopped the program.',
        text: 'The piece of memory with the part `.text` may be read and run, but not written. So the store broke a rule.'},
      {value: 'B', label: 'The linker stops, because `total` is not in `.data` there.',
        mistake: 'The tools check where a program will store',
        head: 'You chose B, but the program was built.',
        text: 'The tools do not check what a program will store. When it ran, the system stopped it at the store.'},
      {value: 'C', label: 'The system stops the program at line 6.', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The piece of memory with the part `.text` may be read and run, but not written. So the store broke a rule.'},
    ],
    none: {head: 'The system stopped the program at line 6, as in C.', text: 'The piece of memory with the part `.text` may be read and run, but not written. So the store broke a rule.'},
  },
  run: 'Choose Run. Under the registers the page shows what Linux loads.',
  follow: 'Choose Step until the program stops. Each time, the page says which line of which file ran.',
  why: [
    'The table shows one piece. Linux loads it at address 65536 with the rights read and run. The code parts of both files are in it, and so is the label `total` here.',
    'Line 4 could find `total` and line 6 tried to store there. A piece without the right to write ends a program that stores to it, so the system stopped the program.',
    {head: 'A piece for numbers that change'},
    'With a line `.data` above the label the linker puts the number in the data part of the program. Linux loads that part in a second piece, which may be read and written.',
  ],
  tries: [{text: 'Choose the tab `total.s` and add this line at its top. Then run again. How many pieces does Linux load now, with which rights?', code: '.data'}],
  takeaway: 'Linux loads the part `.text` so that it can be read and run but not written. A number that changes belongs in a part `.data` that may be written.',
  fix: {
    goal: ['Each call of `bump` adds 1 to the number at `uses` here. The program calls it two times, so at the end `t2` should hold 2. Instead the system stops the program. Change the file `bump.s` only.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call bump
    call bump
    la t0, uses
    ld t2, 0(t0)
${ENDING}#file bump.s
.text
.globl bump
bump:
    la t0, uses
    ld t1, 0(t0)
    addi t1, t1, 1
    sd t1, 0(t0)
    ret
.text
.globl uses
uses:
    .dword 0
`,
    registers: ['t1', 't2'],
    expect: {t2: 2},
    again: [{name: 'start', set: {uses: [40]}, expect: {t2: 42}}],
    hints: [
      {phase: 'crash', source: String.raw`ret\s+\.text\s+\.globl\s+uses`, text: 'The program broke a rule of Linux. Look at the part that the label `uses` is in.', more: 'The second line `.text` puts `uses` in the part that may not be written. Name the part `.data` there.'},
      {phase: 'crash', text: 'The program still breaks a rule of Linux. Check that the number at `uses` is in a data part. Each load and store should use its address.'},
      {phase: 'again', text: 'The answer is right when `uses` starts at 0 only. Let `bump` add 1 to the number that is there.'},
    ],
    general: 'The number at `uses` should go up by 1 at each call. Look at the part that each label of `bump.s` is in.',
    solution: {change: [['    ret\n.text\n', '    ret\n.data\n']], why: 'The line `.data` puts the number in a part that Linux loads with the right to write, and the function stays in the code part.'},
    pass: 'The number at `uses` is now in a part that may be written, so `bump` can store there. The page also started it at another number.',
  },
};
