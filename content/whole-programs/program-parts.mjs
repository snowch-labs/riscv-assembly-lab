// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'program-parts',
  title: 'Parts that join',
  objective: 'Say where the linker puts the numbers of two files, and put a label into the right part.',
  intro: [
    'This program is in two files, and each file has a tab above the program. Each file is assembled on its own into an object file. Then a tool called the linker joins the object files into one program.',
    'Each file has a data part `.data` for numbers and a code part `.text` for instructions. A line `.globl` and then a name lets the other file use that label, as lesson {missing-name} shows.',
  ],
  program: asm`
#file main.s
.data
first:
    .dword 5
.text
.globl _start
_start:
    la t0, first
    la t1, second
    sub t2, t1, t0
${ENDING}#file numbers.s
.data
.globl second
second:
    .dword 7
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: true,
  inspect: 'parts',
  question: {
    file: 'main.s', line: 9, until: 'end',
    text: 'Line 9 of `main.s` works out how many bytes lie from the 5 to the 7 in the program. What does `t2` hold when it has run?',
    choices: [
      {value: 'A', label: '8, because the 7 comes right after the 5', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The linker put the data part of the second file right after the data part of `main.s` in the program.'},
      {value: 'B', label: '0, because each file starts its numbers at the same place',
        mistake: 'Each file has memory of its own in the program',
        head: 'You chose B, but `t2` holds 8.',
        text: 'The two files share the memory of one program. The linker put the data part of the second file right after the data part of `main.s` in it.'},
      {value: 'C', label: 'A large number, because each file gets memory far from the other',
        mistake: 'The numbers of each file are kept far apart',
        head: 'You chose C, but `t2` holds 8.',
        text: 'The linker packs the parts of the same kind together. It put the data part of the second file right after the data part of `main.s` in the program.'},
    ],
    none: {head: 'The register `t2` holds 8, as in A.', text: 'The linker put the data part of the second file right after the data part of `main.s` in the program.'},
  },
  run: 'Choose Run. The page shows the registers, the Memory table, and the parts of each file.',
  follow: 'Choose Step until the program ends. Each time, the page says which line of which file ran.',
  why: [
    'A label belongs to the part that the last line `.data` or `.text` above it names. So both labels with numbers are in data parts, one in each file.',
    'Look at the tables of parts. In each object file the data part holds 8 bytes and starts at 0. In the program the data part holds 16 bytes.',
    {head: 'What the linker did'},
    'The linker took the parts of the same kind from every object file and put them one after another, in the order of the files. The two code parts `.text` joined in the same way.',
  ],
  tries: ['Choose the tab `numbers.s` and delete its line `.data` there. Run the program again. Where is the 7 now, and what does `t2` hold?'],
  takeaway: 'A label belongs to the part named above it. The linker joins the parts of the same kind from all files, one after another.',
  fix: {
    goal: ['The file `more.s` holds one number, 30. It should be the second number of the list `scores` in the program, right after the 20. So at the end `t2` should hold 30. Instead `t2` holds a number that no file put there. Change the file `more.s` only.'],
    program: asm`
#file main.s
.data
scores:
    .dword 20
.text
.globl _start
_start:
    la t1, scores
    ld t2, 8(t1)
${ENDING}#file more.s
.globl extra
extra:
    .dword 30
`,
    registers: ['t1', 't2'],
    expect: {t2: 30},
    again: [{name: 'number', set: {extra: [-6]}, expect: {t2: -6}}],
    hints: [
      {phase: 'registers', source: String.raw`#file more\.s\s+\.globl`, text: 'The number 30 is not right after the 20. Look at the file `more.s` and find which part the label `extra` belongs to.', more: 'With no line `.data` above it, the label `extra` is in the code part of its file. Put a line `.data` at the top of that file.'},
      {phase: 'crash', text: 'The program broke off. The goal changes only the file `more.s` here. So put the main file back as it was.'},
      {phase: 'pass', source: String.raw`^(?![^]*ld\s+t2\s*,\s*8\(t1\))`, text: 'The answer is right, but the main file should still load the second number of the list. Change only the file `more.s` here.'},
    ],
    general: 'The 30 should be the second number of the list `scores` in the program. So it has to be in a data part, as the 20 is. Look at the file `more.s` again.',
    solution: {change: [['#file more.s\n', '#file more.s\n.data\n']], why: 'The line `.data` puts the label `extra` into a data part, which the linker joins right after the 20.'},
    pass: 'The 30 now stands in the data part of its file, and the linker joined that part right after the 20. The page also tried another number there.',
  },
};
