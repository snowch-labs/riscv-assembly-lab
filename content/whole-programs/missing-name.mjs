// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'missing-name',
  title: 'A name that no file gives',
  objective: 'Give a label to the other files with `.globl` and mend a program whose files cannot be joined.',
  intro: [
    'This program is in two files, and the tabs above the program show them. The main file `main.s` calls the function `triple` in the other file.',
    'Each file is assembled on its own into an object file. Then a tool called the linker joins the object files into one program.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    li a0, 6
    call triple
    mv t1, a0
${ENDING}#file triple.s
.text
triple:
    slli t0, a0, 1
    add a0, a0, t0
    ret
`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  registers: ['a0', 't1'],
  question: {
    file: 'main.s', line: 5, until: 'build',
    text: 'Line 5 of `main.s` calls `triple` in the other file. What happens when you try to run it?',
    choices: [
      {value: 'A', label: 'The program runs, and `t1` holds 18.',
        mistake: 'A label is known in every file of the program',
        head: 'You chose A, but the files could not be joined.',
        text: 'A label is known only inside its own file. The file with `triple` does not give that name to the other files.'},
      {value: 'B', label: 'The assembler stops at line 5 of the main file.',
        mistake: 'The assembler checks every name while it reads a file',
        head: 'You chose B, but each file was assembled.',
        text: 'The assembler leaves a name that the file does not have to the linker. Then the linker stopped, because no file gives the name `triple` to the others.'},
      {value: 'C', label: 'Each file is assembled, but the linker stops.', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The assembler left the name `triple` to the linker. No file gives that name to the others, so the linker stopped.'},
    ],
    none: {head: 'Each file was assembled, but the linker stopped, as in C.', text: 'The assembler left the name `triple` to the linker. No file gives that name to the others, so the linker stopped.'},
  },
  run: 'Choose Run. The page says why the program did not build.',
  why: [
    'The assembler reads one file at a time. When the main file calls a name that this file does not have, the assembler does not stop. It leaves a note for the linker: fill in the place of `triple` here.',
    'A label is known only inside its file, unless a line says `.globl` and the name of the label. Then the file gives that name to the others. The line with `_start` in the main file does this for the start of the program.',
    'The second file has no such line for `triple` so the linker found no file that gives the name, and it stopped. Every file was read without a fault, but the files could not be joined.',
  ],
  tries: [{text: 'Choose the tab `triple.s` and add this line above the label of the function. Then run the program again. What does `t1` hold now?', code: '.globl triple'}],
  takeaway: 'A label is known only in its own file. A line `.globl` gives it to the other files, and the linker joins each name to the file that gives it.',
  fix: {
    goal: ['The function `half` halves the number in `a0` and the main file halves 40 with it. So at the end `t2` should hold 20. The files could not be joined. Mend it.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li a0, 40
    call half
    mv t2, a0
${ENDING}#file half.s
.text
.globl hlaf
half:
    srai a0, a0, 1
    ret
`,
    registers: ['a0', 't2'],
    expect: {t2: 20},
    again: [{name: 'number', register: 'a0', from: 40, to: -14, expect: {t2: -7}}],
    hints: [
      {phase: 'build', source: String.raw`\.globl\s+hlaf\b`, text: 'The call in the main file needs the name `half` from another file. Look at the line `.globl` in the other file, and read its name letter by letter.'},
      {phase: 'build', message: "undefined reference to `half'", text: 'No file gives the name `half` to the others yet. The file of the function needs a line `.globl` with the name of its label.'},
      {phase: 'again', text: 'The answer is right for 40 only. Let `half` halve the number that is in `a0` each time.'},
    ],
    general: 'The function should halve the number in `a0` and the main file should keep the answer in `t2` at the end. Look at both files.',
    solution: {change: [['.globl hlaf', '.globl half']], why: 'With the right name on its line `.globl` the file gives the label `half` to the others, so the linker joins the call to it.'},
    pass: 'The file of the function now gives the name `half` to the others, and the linker joined the call to it. The page also tried another number.',
  },
};
