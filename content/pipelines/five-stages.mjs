// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';
import {STAGES} from '../pictures.mjs';

export default {
  id: 'five-stages',
  title: 'Five instructions at once',
  objective: 'Count the cycles of instructions that go through the stages together.',
  intro: [
    STAGES,
    'A processor does not carry out an instruction in one go. It goes through five stages, and each stage takes one tick of the clock, called a cycle.',
    'The page counts cycles on a model of a simple processor. Many real processors also start several instructions in one cycle, or change their order, so their numbers differ.',
  ],
  program: asm`
.text
.globl _start
_start:
    li t0, 1
    li t1, 2
    li t2, 3
    li t3, 4
    li t4, 5

${ENDING}`,
  action: 'run',
  // Run shows all that the question needs, and stepping would show nothing more.
  noStep: true,
  model: true,
  registers: ['t0', 't2', 't4'],
  question: {
    until: 'end',
    text: 'Each of these five instructions goes through five stages, one cycle each. How many cycles do the five instructions take together?',
    choices: [
      {value: '25', label: '25 cycles',
        mistake: 'An instruction starts only when the one before it has finished',
        head: 'You chose 25, but they take 9 cycles.',
        text: 'The next instruction does not wait until the last one has finished. It is fetched while the one before it is in the second stage.'},
      {value: '9', label: '9 cycles', right: true,
        head: 'You chose 9. Your guess is right.',
        text: 'A new instruction starts in each cycle. The first one ends after 5 cycles, and each one after it ends one cycle later.'},
      {value: '5', label: '5 cycles',
        mistake: 'All instructions go through the stages at the same time',
        head: 'You chose 5, but they take 9 cycles.',
        text: 'Two instructions are never in the same stage at once. So the second one starts one cycle after the first, and ends one cycle later.'},
    ],
    none: {head: 'They take 9 cycles.', text: 'A new instruction starts in each cycle. The first one ends after 5 cycles, and each one after it ends one cycle later.'},
  },
  run: 'Choose Run. Under the registers, the grid shows the stage of each instruction in each cycle.',
  why: [
    'Read the grid down one column. In cycle 5 all five instructions are inside the processor, and each one is in another stage.',
    'The first instruction needs 5 cycles. Each instruction after it ends one cycle later. So five instructions take 5 and 4 more, which is 9 cycles.',
    'This way of working is called a pipeline. While one instruction is decoded, the next one is fetched.',
  ],
  tries: ['Add a sixth `li` line. How many cycles do you expect now? Decide first, then run the program.'],
  takeaway: 'In a pipeline a new instruction starts in each cycle. On the model processor, instructions that never wait and never jump take their number and 4 more cycles.',
  fix: {
    goal: ['This program puts 10 in `t0` with seven instructions, and takes 11 cycles on the model processor. Two of its lines change nothing at all.', {list: [
      'Take out the lines that change nothing',
      'The register `t0` should still end with 10',
      'The program should take at most 9 cycles',
    ]}],
    program: asm`
.text
.globl _start
_start:
    li t0, 2
    addi t0, t0, 3
    addi t0, t0, 0
    addi t0, t0, 2
    mv t0, t0
    addi t0, t0, 2
    addi t0, t0, 1

${ENDING}`,
    registers: ['t0'],
    expect: {t0: 10, model: {cycles: {atMost: 9}}},
    again: [{name: 'start', register: 't0', from: 2, to: 7, expect: {t0: 15}}],
    hints: [
      {phase: 'registers', text: 'Now `t0` does not end with 10. Take out only lines that leave `t0` as it was: one that adds 0, and one that copies `t0` to itself.'},
      {phase: 'again', text: 'The 10 is right when `t0` starts with 2 only. The page put 7 there, and your program did not follow. Keep the additions that change `t0` as they are.'},
      {phase: 'model', model: {cycles: 10}, source: String.raw`\bmv\s+t0\s*,\s*t0\b`, text: 'One line that changes nothing is gone. One more line leaves `t0` as it was. Which one copies `t0` to itself?'},
      {phase: 'model', model: {cycles: 10}, text: 'One line that changes nothing is gone. One more line leaves `t0` as it was. Which one adds 0?'},
      {phase: 'model', text: 'Each instruction adds a cycle. Which lines leave the number in `t0` as it was?'},
    ],
    general: 'Every instruction adds one cycle, also one that changes nothing. Take out the line that adds 0 and the line that copies `t0` to itself.',
    solution: {change: [['    addi t0, t0, 0\n', ''], ['    mv t0, t0\n', '']],
      why: 'Each instruction takes a cycle of its own, so five instructions that do the work take 9 cycles.'},
    pass: 'Five instructions now take 9 cycles on the model processor. The page also put 7 in `t0` at the start, and the sum followed.',
  },
};
