// SPDX-License-Identifier: MIT
import {BACK_FROM_ABOVE} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'take-away',
  title: 'When the lower part is too large',
  objective: 'Find out what to do when the lower part does not fit in an `addi` either.',
  intro: [
    'A number such as 5000 takes two instructions: a `lui` loads a multiple of 4096, and an `addi` adds the rest. But an `addi` can add 2047 at most.',
    'The program loads 7000, and 7000 is 4096 plus 2904. So one `addi` cannot add the rest. The assembler still needs only two instructions.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 7000

${ENDING}`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  runTo: {steps: 1, label: 'Run one instruction', done: 'The first instruction has run'},
  registers: ['t0'],
  hex: true,
  instructions: true,
  question: {
    line: 4,
    text: 'Line 4 is a `lui` and one more instruction. What does `t0` hold after the `lui` has run?',
    choices: [
      {value: 'A', label: '4096',
        mistake: 'The upper part is never larger than the whole number',
        head: 'You chose A, but `t0` holds 8192.',
        text: 'From 4096 the next instruction would have to add 2904, and 2047 is the most that it can add. So the `lui` loads 8192, and the next instruction adds -1192.'},
      {value: 'B', label: '4953, the smallest number from which one `addi` can reach 7000',
        mistake: 'A lui can load any large number',
        head: 'You chose B, but `t0` holds 8192.',
        text: 'A `lui` loads only multiples of 4096. So the assembler goes past 7000 to 8192, and the next instruction adds -1192.'},
      {value: 'C', label: '8192', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The `lui` loads more than 7000, and the next instruction adds -1192.'},
    ],
    none: {head: 'The register `t0` holds 8192, as in C.', text: 'The `lui` loads more than 7000, and the next instruction adds -1192.'},
  },
  run: 'Choose Run one instruction. The page stops the program after the `lui` and shows what `t0` holds.',
  follow: 'Choose Step two times, and look at `t0` after each step.',
  why: [
    BACK_FROM_ABOVE,
    'The number in an `addi` goes from -2048 to 2047. When the lower part is larger than 2047, the number of the `lui` becomes 1 larger. Then the second instruction adds a negative number.',
    'The second instruction of line 4 has the name `addiw` when it runs. An `addiw` is an `addi` that keeps only 32 bits. For 7000 both give the same answer.',
    {table: {head: ['Number', '`lui`', '`addi`'], rows: [['5000', '1, for 4096', '904'], ['7000', '2, for 8192', '-1192']]}},
  ],
  tries: ['Change 7000 to 6143 and step through the program. Then try 6144. What does the `lui` load each time?'],
  takeaway: 'When the lower part is larger than 2047, the `lui` loads 4096 more and the `addi` adds a negative number.',
  fix: {
    goal: ['This program should add 15000 to the number in `t0` and leave the answer in `t2` at the end. The answer should be 15020 because `t0` holds 20. Instead `t2` holds 10924.'],
    program: asm`
.text
.globl _start
_start:
    li t0, 20

    # Put 15000 in t1
    lui t1, 3
    addi t1, t1, -1384
    add t2, t0, t1

${ENDING}`,
    registers: ['t0', 't1', 't2'],
    expect: {t2: 15020},
    again: [
      {name: 'other', register: 't0', from: 20, to: 5000, expect: {t2: 20000}},
      {name: 'negative', register: 't0', from: 20, to: -15000, expect: {t2: 0}},
    ],
    hints: [
      {phase: 'registers', regs: {t2: 10924}, text: 'The `lui` loads 12288, and that is less than 15000 already. Then the `addi` takes 1384 away. From which multiple of 4096 is it right to take 1384 away?'},
      {phase: 'registers', regs: {t2: 13692}, text: 'The program adds 1384 to 12288 now, and that gives 13672. But 15000 is 2712 more, and one `addi` cannot add so much. So start above 15000 and take some away.'},
      {phase: 'registers', regs: {t2: 17788}, text: 'The `lui` loads 16384 now, and that is more than 15000. The `addi` has to take 1384 away, and not add it.'},
      {phase: 'registers', regs: {t2: 15000}, text: 'The 15000 is right, but the 20 is not added. The answer should be the sum of both numbers.'},
      {phase: 'again', text: 'The answer is right for 20 only. The page put other numbers in `t0` and the answer did not follow. Let the program add to the number in `t0` itself.'},
    ],
    general: 'The register `t1` should hold 15000 before the `add` runs. Load the next multiple of 4096 above 15000 and let the `addi` take away what is too much.',
    solution: {change: [['lui t1, 3', 'lui t1, 4']],
      why: 'The `lui` loads 4 times 4096, which is 16384, and 1384 less is 15000.'},
    pass: 'The program adds 15000. The page also tried other numbers, one of them negative.',
  },
};
