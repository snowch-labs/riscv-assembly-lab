// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'jump',
  title: 'Jump, and come back',
  objective: 'Use the same lines from two places.',
  hex: true,
  intro: [
    'A program can use the same lines more than once. The program jumps to those lines, and afterwards it has to come back to where it was.',
    'The name `jal` is short for jump and link. A `jal` jumps to a label, and the link is the way back that `jal` keeps in a register. The name `jr` is short for jump register. Later a `jr` jumps to the address that a register holds. An address is a number that says where something is in memory.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t1, 7
    jal t0, twice
    addi t1, t1, 1
    j done

    # Makes t1 twice as large
twice:
    add t1, t1, t1
    jr t0

done:
${ENDING}`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {line: 12},
  registers: ['t0', 't1'],
  question: {
    line: 12,
    text: 'Line 12 jumps to the address in `t0` and line 5 put that address there. Which line runs after line 12?',
    choices: [
      {value: 'Line 5',
        mistake: 'The program comes back to the jump',
        head: 'You chose line 5, but line 6 runs.',
        text: 'Coming back to line 5 would jump again, and again after that. So line 5 keeps the way back to the instruction after the jump.'},
      {value: 'Line 6', right: true,
        head: 'You chose line 6. Your guess is right.',
        text: 'Line 5 kept the address of line 6 in `t0` because the program has to go on after the jump.'},
      {value: 'Line 11',
        mistake: 'The register holds where the jump goes',
        head: 'You chose line 11, but line 6 runs.',
        text: 'The jump on line 5 itself knows where `twice` is. The register `t0` keeps the way back, the address of line 6.'},
    ],
    none: {head: 'Line 6 runs.', text: 'Line 5 kept the address of line 6 in `t0` because the program has to go on after the jump.'},
  },
  run: 'Choose Run to line 12. The page stops the program after the `jr` and says which line is next.',
  follow: 'Choose Step until the program ends. Watch which line is next after each jump.',
  why: [
    'Line 5 jumped to line 11. When line 12 jumped to the address in `t0` the program went on with line 6. So `t1` became 14 and then 15.',
    'The address in `t0` is a large number, and you do not need to know that number.',
    'The `j` on line 7 jumps too, but it keeps no way back.',
  ],
  tries: ['Add the line below after line 5 and step through the program again. How many times does line 11 run, and what is in `t1` at the end?', {code: '    jal t0, twice'}],
  takeaway: 'Use `jal` to jump and keep the way back. Then `jr` with the same register comes back.',
  fix: {
    goal: ['This program should make the 3 in `t1` twice as large, two times, and then add 1. The answer should be 13, but the program breaks off.'],
    program: asm`
.text
.globl _start
_start:
    li t1, 3
    j twice
    jal t0, twice
    addi t1, t1, 1
    j done

    # Makes t1 twice as large
twice:
    add t1, t1, t1
    jr t0

done:
${ENDING}`,
    registers: ['t0', 't1'],
    expect: {t1: 13},
    again: [{name: 't1', register: 't1', from: 3, to: 10, expect: {t1: 41}}],
    hints: [
      {phase: 'crash', source: String.raw`\bjal\s+(?:x0|zero)\b`, text: 'A jump that names `x0` keeps no way back. The `jr` looks for the way back in `t0` every time.'},
      {phase: 'crash', source: String.raw`\bret\b|\bjr\s+(?!t0\b)`, text: 'The `jr` was right as it stood, because the second jump puts the way back in `t0` too. Put the `jr` back, and look at the first jump.'},
      {phase: 'crash', source: String.raw`\bjal\s+(?!t[01]\b)\w+`, text: 'The way back is in another register now. The `jr` looks for the way back in `t0` only.'},
      {phase: 'crash', source: String.raw`\bjal\s+t1\b`, text: 'The way back is in `t1` now, and that register holds the number. The `jr` looks for the way back in another register.'},
      {phase: 'crash', text: 'The `jr` goes to the address in `t0` but that register holds no address yet. What does the second jump to `twice` do that the first jump does not?'},
      {phase: 'endless', text: 'The program goes round and round. Each time the `jr` runs, `t0` still holds the same way back. Every jump to `twice` has to keep a new way back.'},
      {phase: 'registers', regs: {t1: 7}, text: 'The number was made twice as large only once. The program has to go to `twice` two times, so two lines have to jump there and keep a way back.'},
      {phase: 'registers', regs: {t1: 4}, text: 'Nothing was made twice as large. The program has to go to `twice` two times.'},
      {phase: 'registers', regs: {t1: 12}, text: 'The 1 is missing. The `addi` adds the 1 after the program has come back for the second time.'},
      {phase: 'registers', regs: {t1: 25}, text: 'The number was made twice as large three times. The program has to go to `twice` only two times.'},
      {phase: 'again', text: 'The answer 13 is right for 3 only. The page put 10 in `t1` and the answer did not follow. Let the program do the sums.'},
    ],
    general: 'The program should go to `twice` two times, come back both times, and then add 1. Step through the program and see which way back `t0` holds.',
    solution: {change: [['    j twice', '    jal t0, twice']],
      why: 'A jump with `jal` keeps the way back in `t0` and line 13 needs that address.'},
    pass: 'Both jumps keep the way back, so the program can use the same lines from two places.',
  },
};
