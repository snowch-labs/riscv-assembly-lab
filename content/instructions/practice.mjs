// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'more-practice',
  title: 'Count the branches',
  objective: 'Optional. Go through a list of instructions.',
  intro: [
    'The rightmost 7 bits of an instruction say what kind it is, and for every branch those bits are 99.',
    'The list ends with a 0, as a text does. The number 0 is not an instruction.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: {code: 'instructions'},
  whole: true,
  fix: {
    goal: ['Count the branches in the list, and leave the count in `t2` at the end. The address of the first instruction is in `t0` at the start. This list has two branches.'],
    program: asm`
.data
code:
    .word 0x00500293, 0x00628663
    .word 0x00130313, 0xfe629ce3
    .word 0x00c0006f, 0

.text
.globl _start
_start:
    la t0, code

    # Your code here


${ENDING}`,
    expect: {t2: 2},
    again: [
      {name: 'none', set: {code: {words: [0x00500293, 0x00c0006f, 0]}}, expect: {t2: 0}},
      {name: 'empty', set: {code: {words: [0]}}, expect: {t2: 0}},
      {name: 'all', set: {code: {words: [0x00628663, 0xfe629ce3, 0x00000663, 0x8062c0e3, 0]}}, expect: {t2: 4}},
      {name: 'near', set: {code: {words: [0x0002b383, 0x00628e33, 0x06300293, 0x00073e63, 0x00c000ef, 0]}}, expect: {t2: 1}},
      {name: 'like', set: {code: {words: [0x00630313, 0x00000073, 0x00008067, 0x00628663, 0, 0]}}, expect: {t2: 1}},
      {name: 'moved', address: 0x40000, expect: {t2: 2}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the address in `t0` has to go up by 4, also when the instruction is not a branch. The loop has to leave at the 0.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. Does the loop leave when it has loaded the 0 at the end of the list?'},
      {phase: 'registers', regs: {t2: 0}, text: 'The count is 0 at the end. Keep the rightmost 7 bits of each instruction, and compare those bits with 99. Does the program come to the line that adds 1?'},
      {phase: 'registers', regs: {t2: 5}, text: 'The program counted all five instructions. Only two of them have 99 in the rightmost 7 bits.'},
      {phase: 'registers', regs: {t2: 3}, text: 'The program counted three instructions, and two is right. Which instruction is counted although its rightmost 7 bits are not 99? It can also be the wrong branch that leads to the line that adds 1.'},
      {phase: 'registers', regs: {t2: 1}, text: 'The program found only one branch. Does the loop go on after the first one? One of the two branches has a 1 as its leftmost bit, so its number may be negative.'},
      {phase: 'start', text: 'Nearly. Your program works only if some register holds 0 before you put a number there. The count has to begin at 0.'},
      {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)`, text: 'The page puts other lists at `code` to check your program, and that name is gone. Put the name back in front of the numbers.'},
      {phase: 'again', fails: ['empty'], text: 'Nearly. The page also tried a list with no instructions, and then `t2` should be 0. Memory holds only the 0 there.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'The 2 is right for this list, but not for every list that the page tried. Does the address go up by 4 in each round? Does the loop stop at the 0? Do you compare exactly 7 bits with 99? Does the count begin at 0?'},
    ],
    general: 'Go through the list until you load the 0. Keep the rightmost 7 bits of each instruction, and add 1 to the count if those bits are 99.',
    solution: {change: [['# Your code here', `li t2, 0
    li t3, 99
loop:
    lwu t1, 0(t0)
    beq t1, x0, done
    addi t0, t0, 4
    andi t1, t1, 127
    bne t1, t3, loop
    addi t2, t2, 1
    j loop
done:`]],
      why: 'The mask 127 keeps 7 bits, and only a branch has 99 there.'},
    pass: 'The count is right. The page also tried a list without branches, a list of branches only, and an empty list.',
  },
};
