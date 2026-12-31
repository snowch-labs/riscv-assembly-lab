// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Two names to give',
  objective: 'Optional. Mend a program whose files need two names from each other.',
  intro: [
    'The function `clip` gives back the smaller of two numbers. The file `limit.s` holds the limit, and `main.s` uses both.',
  ],
  action: 'run',
  whole: true,
  registers: ['a0', 'a1', 't2'],
  fix: {
    goal: ['The program clips 75 to the limit 60, so at the end `t2` should hold 60. The files could not be joined. Change the files `limit.s` and `clip.s` only.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la t0, limit
    ld a1, 0(t0)
    li a0, 75
    call clip
    mv t2, a0
${ENDING}#file limit.s
.data
limit:
    .dword 60
#file clip.s
.text
clip:
    blt a0, a1, keep
    mv a0, a1
keep:
    ret
`,
    expect: {t2: 60},
    again: [
      {name: 'limit', set: {limit: [100]}, expect: {t2: 75}},
      {name: 'number', register: 'a0', from: 75, to: -3, expect: {t2: -3}},
    ],
    hints: [
      {phase: 'build', message: "undefined reference to `limit'", text: 'The line `la` in the main file needs the name `limit` from another file. Which file has that label, and does it give the name to the others?'},
      {phase: 'build', message: "undefined reference to `clip'", text: 'The call in `main.s` needs the name `clip` from another file. Which file has that label, and does it give the name to the others?'},
      {phase: 'again', text: 'The answer is right for these numbers only. Let `clip` compare the two numbers it gets each time.'},
    ],
    general: 'Give both names to the others with lines `.globl` and leave the rest of the files as they were. The function `clip` keeps the smaller of two numbers.',
    solution: {change: [['.data\nlimit:', '.data\n.globl limit\nlimit:'], ['.text\nclip:', '.text\n.globl clip\nclip:']],
      why: 'Each file gives the label that `main.s` uses to the others with a line `.globl` so the linker can join both names.'},
    pass: 'Both files now give their names to `main.s` and the linker joined them. The page also tried other numbers.',
  },
};
