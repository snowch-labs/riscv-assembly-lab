// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ANSWER = `slli t2, t1, 3
    add t2, t0, t2
loop:
    addi t2, t2, -8
    bgeu t0, t2, done
    ld t3, 0(t0)
    ld t4, 0(t2)
    sd t4, 0(t0)
    sd t3, 0(t2)
    addi t0, t0, 8
    j loop
done:`;

export default {
  id: 'more-practice',
  title: 'Turn a list round',
  objective: 'Optional. Go through a list from both ends.',
  intro: [
    'You can turn a list round without a second list. Take one address at each end of the list, and swap the two numbers there. Then move both addresses towards the middle.',
    'You can compare two addresses in the same way as two numbers. An address is never below 0, so use the unsigned branches `bltu` and `bgeu` for addresses.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: true,
  whole: true,
  answer: ANSWER,
  fix: {
    goal: ['Turn the list round. At the end memory should hold 5, 4, 3, 2 and 1 in this order.', {list: [
      'The address of the list is in `t0`',
      'The length of the list is in `t1` and is at least 1',
      'You may change every register',
    ]}],
    program: asm`
.data
list:
    .dword 1, 2, 3, 4, 5

.text
.globl _start
_start:
    la t0, list
    li t1, 5

    # Your code here


${ENDING}`,
    expect: {memory: {list: [5, 4, 3, 2, 1]}},
    again: [
      {name: 'numbers', set: {list: [9, -8, 70, 6, 55]}, expect: {memory: {list: [55, 6, 70, -8, 9]}}},
      {name: 'four', register: 't1', from: 5, to: 4, expect: {memory: {list: [4, 3, 2, 1, 5]}}},
      {name: 'one', register: 't1', from: 5, to: 1, expect: {memory: {list: [1, 2, 3, 4, 5]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {list: [5, 4, 3, 2, 1]}}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the two addresses have to come 8 bytes closer to the middle from both sides. Then the branch has to notice that they have met.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. Step through the first round and compare both addresses with the rows of the Memory table.'},
      {phase: 'memory', source: String.raw`^(?![^]*\blist\s*:)`, text: 'The name `list` is gone, so the page cannot find your numbers. Put the name back in front of the numbers.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsd\b)`, holds: {list: [1, 2, 3, 4, 5]}, text: 'The list is as it was. First find the address of the last number. Then load both ends, and store each number at the other end.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bsd\b[^]*\bsd\b)`, text: 'There is only one `sd` in your program. To swap two numbers takes two stores, one at each end. Which store is missing?'},
      {phase: 'memory', source: String.raw`\bld\s+(\w+)\s*,\s*0?\((\w+)\)[^]*\bsd\s+\1\s*,\s*0?\(\2\)`, holds: {list: [1, 2, 3, 4, 5]}, text: 'The list is as it was, because each `sd` puts a number back at the address where that number came from. Which register holds the number for the other end?'},
      {phase: 'memory', holds: {list: [1, 2, 3, 4, 5]}, text: 'At the end the list is as it was. Perhaps your loop swapped every pair twice. The loop should end when the two addresses meet in the middle.'},
      {phase: 'memory', holds: {list: [5, 2, 3, 4, 1]}, text: 'The two ends have changed places. Now move both addresses 8 bytes towards the middle, and go round again.'},
      {phase: 'memory', holds: {list: [5, 4, 3, 4, 5]}, text: 'The second half was copied to the first half, and the 1 and the 2 are lost. Load both numbers of a pair before you store one of them.'},
      {phase: 'again', source: String.raw`\b(?:beq|bne)\s+(?!x0\b|zero\b)\w+\s*,\s*(?!x0\b|zero\b)\w+\s*,`, fails: ['four'], text: 'Nearly. The page also tried a count of 4, and then the loop did not stop in the middle. With an even count the two addresses are never equal, because they pass each other.'},
      {phase: 'again', fails: ['four'], text: 'Nearly. The page also tried a count of 4, and the middle of the list went wrong. With an even count the two addresses are never equal, because they pass each other.'},
      {phase: 'again', fails: ['one'], text: 'Nearly. The page also tried a count of 1, and then the list should stay as it is. Where could the test stand, so that nothing is swapped then?'},
      {phase: 'again', fails: ['four', 'one'], text: 'Nearly. The page also tried counts of 4 and 1 in `t1` and the list went wrong. Work out the last address from `t1` and test before you swap.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'The order is right for these five numbers only. The page tried other lists, and yours did not follow. Load the numbers from memory and swap them there.'},
    ],
    general: 'The last of 5 numbers is at place 4. Work out its address from `t1` first. As long as the first address is smaller than the last one, swap the two numbers and move both addresses towards the middle.',
    solution: {change: [['# Your code here', ANSWER]],
      why: 'One address goes up and the other goes down, and the loop ends as soon as the two meet or pass each other.'},
    pass: 'You turned the list round in its own place. The page also tried other numbers, an even count and a list with one number.',
  },
};
