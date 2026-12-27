// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fill-call',
  title: 'The linker fills in a call',
  objective: 'Say what the linker puts into a call to another file, and find a call that goes to the wrong label.',
  intro: [
    'When the assembler makes `main.o` it does not know where the function `square` will be. It leaves the place of the call to be filled in. The table of instructions shows what the linker put there.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    li a0, 7
    call square
    mv t1, a0
${ENDING}#file square.s
.text
.globl square
square:
    mul a0, a0, a0
    ret
`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['a0', 't1'],
  instructions: 'distance',
  inspect: 'relocations',
  question: {
    file: 'main.s', line: 5, until: 'end',
    text: 'In the program the line `call` becomes two instructions, an `auipc` and a jalr after it. What number does the linker put into them?',
    choices: [
      {value: 'A', label: 'The address of `square`',
        mistake: 'A call holds the address of the function',
        head: 'You chose A, but the linker put in a distance.',
        text: 'The two instructions hold how far it is from the `auipc` to `square` in bytes. That is 24 here.'},
      {value: 'B', label: 'How far it is from the call to `square`', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The two instructions hold how far it is from the `auipc` to `square` in bytes. That is 24 here.'},
      {value: 'C', label: 'Nothing. The processor finds `square` by its name when the call runs.',
        mistake: 'The names of labels are still there when the program runs',
        head: 'You chose C, but the linker put in a number.',
        text: 'The processor knows no names. The linker put in how far it is from the `auipc` to `square` in bytes, which is 24 here.'},
    ],
    none: {head: 'The linker put in a distance, as in B.', text: 'The two instructions hold how far it is from the `auipc` to `square` in bytes. That is 24 here.'},
  },
  run: 'Choose Run. Under the registers the page shows the instructions of the program and the places to fill in.',
  follow: 'Choose Step until the program ends. Each time, the page says which line of which file ran.',
  why: [
    'The table of places to fill in belongs to `main.o` and shows one row. At byte 4 of the code part the linker has to fill in a call to `square` of the kind `CALL_PLT` there.',
    'The linker places every part, so it knows where the call is and where `square` is. It puts the distance into the instructions: the `auipc` adds 0 to its own address, and the `jalr` jumps 24 bytes further.',
    {head: 'A label in the same file'},
    'When the file that calls has a label with the same name itself, the call goes to that label. The linker looks for the name in other files only when the file does not have it.',
  ],
  tries: [{text: 'Choose the tab `main.s` and add this line under the line `mv` there. It puts one more instruction between the call and the function. Then run again. Which distance does the `jalr` show now?', code: '    li t5, 0'}],
  takeaway: 'A call to another file holds no address. The linker fills in how far it is from the call to the function.',
  fix: {
    goal: ['The function `cube` in `cube.s` multiplies a number by itself three times. The program asks for 9 times 9 times 9, so `t2` should hold 729. Instead `t2` holds 81. Change the file `main.s` only.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li a0, 9
    call cube
    mv t2, a0
${ENDING}
# An old try
cube:
    mul a0, a0, a0
    ret
#file cube.s
.text
.globl cube
cube:
    mul t0, a0, a0
    mul a0, t0, a0
    ret
`,
    registers: ['a0', 't2'],
    expect: {t2: 729},
    again: [{name: 'number', register: 'a0', from: 9, to: -4, expect: {t2: -64}}],
    hints: [
      {phase: 'registers', regs: {t2: 81}, text: 'The answer is 9 times 9, so the call went to a function that multiplies once. Step into the call, and watch which file and which line run next.', more: 'The main file has its own label `cube` at its end, so its call goes there. Delete that old try, from its label to its line `ret` there.'},
      {phase: 'build', message: "undefined reference to `cube'", text: 'Now no file gives the name `cube` to the main file. The file `cube.s` gives it, so leave that file as it was.'},
      {phase: 'pass', source: String.raw`^(?![^]*call\s+cube\b)`, text: 'The answer is right, but `main.s` should still call the function `cube` of the other file.'},
    ],
    general: 'The call should go to the function `cube` in the other file. Step into the call and see where it goes.',
    solution: {change: [['\n# An old try\ncube:\n    mul a0, a0, a0\n    ret\n', '\n']], why: 'Without a label `cube` of its own the main file needs the name from another file, so the linker fills in the distance to that function.'},
    pass: 'The call now goes to the function `cube` in the other file. The page also tried another number.',
  },
};
