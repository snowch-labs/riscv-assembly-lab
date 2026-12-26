// SPDX-License-Identifier: MIT
// The project of Part 1. One program goes through all its steps: each step begins with the
// program that passed the step before. README.md in content/ says what a project holds.
import {asm, ENDING} from '../system.mjs';

const START = `.text
.globl _start
_start:
`;
const NUMBERS = (one, two) => `    # The two numbers
    li t0, ${one}
    li t1, ${two}

    # The product so far
    li t2, 0
`;
const GIVEN = asm`
${START}${NUMBERS(13, 11)}
    # Your code here


${ENDING}`;
const BIT = `    # Is the last bit of t1 on?
    andi t3, t1, 1
    beq t3, x0, skip
    add t2, t2, t0
skip:
`;
const SHIFT = `    # Go on to the next bit
    slli t0, t0, 1
    srli t1, t1, 1
`;
const COUNT = `    # How many rounds
    li t4, 0
`;
const LOOP = more => `loop:
${more}${BIT}${SHIFT}    bne t1, x0, loop
`;
const COUNTED = LOOP('    addi t4, t4, 1\n');
const SWAP = `    # Smaller number goes to t1
    bgeu t0, t1, ready
    mv t3, t0
    mv t0, t1
    mv t1, t3
ready:
`;
const SIGNS = `    # Two negative numbers?
    bge t0, x0, signs
    bge t1, x0, signs
    sub t0, x0, t0
    sub t1, x0, t1
signs:
`;
const ONE = `${START}${NUMBERS(13, 11)}
${BIT}
${ENDING}`;
const TWO = `${START}${NUMBERS(13, 11)}
${BIT}${SHIFT}
${ENDING}`;
const THREE = `${START}${NUMBERS(13, 11)}
${LOOP('')}
${ENDING}`;
const FOUR = `${START}${NUMBERS(5, 1000)}
${COUNT}
${SWAP}
${COUNTED}
${ENDING}`;
const FIVE = `${START}${NUMBERS(-5, -1000)}
${COUNT}
${SIGNS}
${SWAP}
${COUNTED}
${ENDING}`;

const WITHOUT = {source: String.raw`^\s*(?:\w+:\s*)?mul\w*\s`, text: 'Your program has an instruction that multiplies. In this project you build the multiplication yourself, from shifts, additions and branches.'};
const NOT_MOVED = 'The loop never ends. It should end when nothing is left in `t1` but does that register change in each round?';

const ENDLESS = 'The loop never ends. It should stop when `t1` holds 0. Use the Next round button and watch that register. If it never becomes 0, does a line fill it again, or skip the shift? If it does become 0, look at what your branch asks.';
// The first run is right, so the general text of a step would find nothing wrong.
const OTHERS = 'Your program is right for these two numbers. The page also tried other numbers in `t0` and `t1` and then the result was wrong. Which line is right for these two numbers only?';
const COUNTING = 'The product is right, but the count is not 3. The register `t4` should be 0 before the loop, and go up by 1 in every round, also when the addition is skipped. And 5 should be in `t1` when the loop begins.';
const swapped = (one, two) => ({phase: 'again', source: String.raw`\bli\s+t0\s*,\s*${two}\b[^]*\bli\s+t1\s*,\s*${one}\b`,
  text: `Your program works. But put ${one} in \`t0\` and ${two} in \`t1\` in this order. The page changes these numbers to test your lines before the loop.`});

export default {
  id: 'multiply-without-mul',
  part: 0,
  title: 'Multiply without mul',
  objective: 'Build a multiplication from shifts and additions.',
  intro: [
    'A RISC-V processor can be so small that it has no instruction `mul` at all. A program for such a processor multiplies with shifts, additions and branches. In this project you write that program, with what you learned in Part 1.',
    'You build one program in five steps. After each step you run the program, and the page checks your work. The project is optional. You can stop at any time, because your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program multiplies the numbers in `t0` and `t1` and counts the rounds of its loop. It finds a way with few rounds, also for negative numbers.',
    table: {head: ['First', 'Second', 'Product', 'Rounds'], rows: [['13', '11', '143', '4'], ['5', '1000', '5000', '3'], ['-5', '-1000', '5000', '3']]},
  },
  steps: [{
    id: 'one-bit',
    title: 'Use one bit',
    registers: ['t0', 't1', 't2', 't3'],
    goal: [
      'Take 13 times 11. In bits, the number 11 is 1011. Each bit that is on gives a part of the answer:',
      {table: {head: ['Bit', 'It is worth', 'Part'], rows: [['0, on', '1', '13'], ['1, on', '2', '26'], ['2, off', '4', 'none'], ['3, on', '8', '104']]}},
      'The parts add up to 143. Each part is 13, shifted to the left by the number of the bit.',
      'Begin with the last bit only, which is bit 0. The product stands in `t2` and is 0 at first:',
      {list: ['When the last bit of `t1` is on, add `t0` to the product', 'When that bit is off, leave the product as it is', 'Do not change `t0` or `t1`']},
      'For 13 and 11 the program should put 13 in `t2` in this step.',
    ],
    help: [
      'Lesson {test-bit} shows how to look at one bit of a number. The mask for the last bit is 1.',
      'Lesson {branch} shows how to skip a line. The line to skip is the one that adds.',
    ],
    outline: ['keep only the last bit of t1, in t3', 'if t3 is 0, go to skip', 'add t0 to t2', 'the label skip'],
    program: GIVEN,
    expect: {t0: 13, t1: 11, t2: 13},
    again: [
      {name: 'off', register: 't1', from: 11, to: 10, expect: {t0: 13, t1: 10, t2: 0}},
      {name: 'other', register: 't0', from: 13, to: 20, expect: {t0: 20, t1: 11, t2: 20}},
    ],
    hints: [
      {phase: 'registers', regs: {t0: 13, t1: 11, t2: 0}, text: 'At the end `t2` holds 0. The last bit of 11 is on, so the program should have added `t0` here. Step through your lines and see whether the line that adds runs.'},
      {phase: 'registers', wrong: ['t0', 't1'], text: 'At the end `t0` should still hold 13 and `t1` should hold 11. Leave both numbers as they are, and use `t3` for the bit that you look at.'},
      {phase: 'again', fails: ['off'], text: 'Nearly. The page also tried 10 in `t1` and the last bit of 10 is off. Then nothing should be added to `t2` in this step. Look at the last bit alone, and skip the addition when it is 0.'},
      {phase: 'again', fails: ['other'], text: 'Nearly. The page also tried 20 in `t0` and then `t2` was not 20. Add the register, and not a number that you typed.'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'The program should put 13 in `t2` and leave the other two numbers as they are. Step through your lines and compare the registers.',
    answer: ONE,
    why: 'The mask keeps the last bit, and the branch skips the addition when that bit is 0.',
    pass: 'Your program uses the first bit. The page also tried a number whose last bit is off.',
  }, {
    id: 'next-bit',
    title: 'Go on to the next bit',
    registers: ['t0', 't1', 't2', 't3'],
    goal: [
      'The next bit of `t1` is worth twice as much. You can use the same lines again when you first change both numbers:',
      {list: ['Double `t0` so that it is ready for the next bit', 'Move all bits of `t1` one place to the right, with a 0 coming in on the left']},
      'Put these lines after the ones that you have. The program should then end with 26 in `t0` and 5 in `t1` and the product so far is still 13.',
    ],
    help: [
      'One shift to the left doubles a number. Lesson {shift} has the shifts.',
      'Both shifts belong after your label, because they have to run also when the addition is skipped.',
    ],
    outline: ['shift t0 to the left by 1', 'shift t1 to the right by 1'],
    expect: {t0: 26, t1: 5, t2: 13},
    again: [
      {name: 'off', register: 't1', from: 11, to: 10, expect: {t0: 26, t1: 5, t2: 0}},
      {name: 'sign', register: 't1', from: 11, to: -1, expect: {t0: 26, t1: '9223372036854775807', t2: 13}},
      {name: 'other', register: 't0', from: 13, to: 20, expect: {t0: 40, t1: 5, t2: 20}},
    ],
    hints: [
      {phase: 'registers', regs: {t0: 13, t1: 11, t2: 13}, text: 'Both numbers are as they were. After the addition, shift each of them by one place.'},
      {phase: 'registers', regs: {t0: 13, t1: 5, t2: 13}, text: 'The number in `t1` is ready for the next bit. Now double `t0` too.'},
      {phase: 'registers', regs: {t0: 26, t1: 11, t2: 13}, text: 'The number in `t0` is ready for the next bit. Now shift `t1` too, so that its next bit becomes the last one.'},
      {phase: 'registers', regs: {t0: 26, t1: 5, t2: 26}, text: 'The two numbers are right, but `t2` should be 13 and it holds 26. First add `t0` and only then double that register.'},
      {phase: 'registers', regs: {t0: 6, t1: 22}, text: 'At the end `t0` is half as large, and `t1` is twice as large. It should be the other way round.'},
      {phase: 'registers', regs: {t1: 22}, text: 'The number in `t1` is twice as large at the end. Its bits have to go to the right, so that the next bit becomes the last one.'},
      {phase: 'again', fails: ['off'], text: 'Nearly. The page also tried 10 in `t1` and the last bit of 10 is off. Then only the addition should be skipped, and both shifts should still run. They belong after the label.'},
      {phase: 'again', fails: ['sign'], text: 'Nearly. The page also tried a number in `t1` whose first bit on the left is on. After the shift a 0 should stand there. Which of the two shifts to the right puts a 0 there?'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end `t0` should be 26 and `t1` should be 5 and the product so far is still 13. Step through your lines and see which register goes wrong first.',
    answer: TWO,
    why: 'After the shifts the next bit of `t1` is the last one, and `t0` is worth twice as much.',
    pass: 'The two numbers are ready for the next bit. The same lines can now run again.',
  }, {
    id: 'every-bit',
    title: 'Do every bit',
    registers: ['t0', 't1', 't2', 't3'],
    goal: [
      'Now let your lines run once for each bit. Go round again as long as something is left in `t1` and stop when that register holds 0.',
      'At the end `t2` should hold the whole product, which is 143. The numbers in `t0` and `t1` no longer matter then.',
    ],
    help: [
      'The loop needs a label before the line that looks at the last bit. The branch back to that label comes after the two shifts.',
      'Lesson {loop} shows a loop. Here the branch can stand at the end, and go back as long as `t1` is not 0.',
    ],
    outline: ['the label loop', 'your lines for one bit', 'your two shifts', 'if t1 is not 0, go back to loop'],
    expect: {t2: 143},
    again: [
      {name: 'zero', register: 't1', from: 11, to: 0, expect: {t2: 0}},
      {name: 'one', register: 't1', from: 11, to: 1, expect: {t2: 13}},
      {name: 'gap', register: 't1', from: 11, to: 9, expect: {t2: 117}},
      {name: 'large', register: 't1', from: 11, to: 1000000, expect: {t2: 13000000}},
      {name: 'below', register: 't0', from: 13, to: -20, expect: {t2: -220}},
      {name: 'sign', register: 't1', from: 11, to: -3, expect: {t2: -39}},
    ],
    hints: [
      {phase: 'endless', source: String.raw`^(?![^]*\bsr[al]i?\s+t1\b)`, text: NOT_MOVED},
      {phase: 'endless', text: ENDLESS},
      {phase: 'registers', regs: {t2: 13}, text: 'At the end `t2` holds 13, as if only the first bit counted. After the two shifts the program should go back to the line that looks at the last bit.'},
      {phase: 'registers', regs: {t2: 0}, text: 'At the end `t2` holds 0. Use the Next round button and watch that register. Does something ever come into it, and is it lost again?'},
      {phase: 'registers', regs: {t2: 104}, text: 'The product is 104, which is only the last part. Each round should add to the number in `t2` and not begin again. Does a line in the loop put something new there?'},
      {phase: 'registers', regs: {t2: 195}, text: 'The product is 195, so the program added in all four rounds. But bit 2 of 11 is off, and that round should add nothing. Each round has to look at the last bit again.'},
      {phase: 'registers', regs: {t2: 39}, text: 'The product is 39 and it should be 143. Use the Next round button and count: there should be 4 rounds, and `t0` should double in each of them.'},
      {phase: 'again', source: String.raw`\bsrai?\s+t1\b[^]*$`, fails: ['sign'], text: 'Nearly. The page also tried a negative number in `t1` and the product was wrong. After each shift a 0 has to come in on the left. Only then nothing is left at some point.'},
      {phase: 'again', fails: ['sign'], text: 'Nearly. The page also tried a negative number in `t1` and the product was wrong. The loop should stop only when that register is exactly 0. What does your branch ask?'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'The product in `t2` should be 143. Use the Next round button and read the table. In each round `t0` should double and `t1` should lose its last bit.',
    answer: THREE,
    why: 'The loop ends when `t1` holds 0, because then no bit is left that could add a part.',
    pass: 'You built a multiplication. It also works for negative numbers, because the bits that do not fit are lost on the left, as in any addition.',
  }, {
    id: 'fewer-rounds',
    title: 'Take fewer rounds',
    registers: ['t0', 't1', 't2', 't4'],
    goal: [
      'Each round takes time. The loop runs until nothing is left in `t1` so a small number there is better. For 5 times 1000 it is better to have 5 there.',
      {list: ['Put 5 in `t0` and 1000 in `t1` at the top', 'Count the rounds of your loop in `t4`', 'When `t1` is the larger number, let the two numbers change places before the loop. Compare them as unsigned numbers']},
      'The product should be 5000 as before, and 3 rounds should be enough.',
    ],
    help: [
      'Write the count first and run the program. Without a swap it should be 10.',
      'To swap two numbers you need a third register, or the first number is lost.',
      'A branch can skip the swap when the numbers already stand well. The branch for unsigned numbers has a `u` at its end.',
    ],
    outline: ['0 in t4, once, before the loop', 'if t0 is at least t1, skip the swap', 'copy t0 to t3', 'copy t1 to t0', 'copy t3 to t1', 'in the loop: add 1 to t4'],
    expect: {t2: 5000, t4: 3},
    again: [
      {name: 'stay', register: 't1', from: 1000, to: 2, expect: {t2: 10, t4: 2}},
      {name: 'wide', register: 't0', from: 5, to: 300, expect: {t2: 300000, t4: 9}},
      {name: 'sign', register: 't1', from: 1000, to: -1000, expect: {t2: -5000, t4: 3}},
    ],
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'registers', regs: {t2: 143}, text: 'The product is still 143. First put the new numbers 5 and 1000 at the top of the program.'},
      {phase: 'registers', regs: {t2: 5000, t4: 0}, text: 'The product is right, but `t4` holds 0 at the end. One line in the loop should add 1 to it, and nothing in the loop should put 0 there.'},
      {phase: 'registers', regs: {t2: 5000, t4: 10}, text: 'The product is right, and the loop took 10 rounds. Now swap the two numbers before the loop, so that 5 is in `t1` then.'},
      {phase: 'registers', regs: {t2: 5000, t4: 1}, text: 'The product is right, but the count is 1 at the end. The line that puts 0 there belongs before the loop, and the line that adds 1 belongs in the loop.'},
      {phase: 'registers', regs: {t2: 25}, text: 'The product is 25, which is 5 times 5. The number 1000 was lost. A swap needs a third register that keeps one number, and three lines in the right order.'},
      {phase: 'registers', regs: {t2: 1000000}, text: 'The product is a million, which is 1000 times 1000. The number 5 was lost. A swap needs a third register that keeps one number, and three lines in the right order.'},
      {phase: 'start', text: 'Nearly. Your program is right only if a register holds 0 when it starts. Put 0 in `t2` and in `t4` yourself, before the loop.'},
      {phase: 'again', fails: ['stay'], text: 'Nearly. The page also tried 5 and 2 in this order. The smaller number is in the right place already, so then the swap should be skipped. The answer should be 10, in 2 rounds.'},
      {phase: 'again', fails: ['sign'], text: 'Nearly. The page also tried -1000 in `t1` and the product or the count was wrong. As an unsigned number this is very large. Use the branch for unsigned numbers.'},
      {phase: 'registers', regs: {t2: 5000}, text: COUNTING},
      swapped(5, 1000),
      {phase: 'again', text: OTHERS},
    ],
    general: 'The product in `t2` should be 5000 and the count in `t4` should be 3. Step through the lines before the loop, and see what the two numbers are when the loop begins.',
    answer: FOUR,
    why: 'The branch skips the swap when `t1` already holds the smaller number, and `t4` goes up by 1 in each round.',
    pass: 'The same product takes 3 rounds now, and not 10. The order of two numbers does not change their product.',
  }, {
    id: 'two-negative',
    title: 'Help two negative numbers',
    registers: ['t0', 't1', 't2', 't4'],
    goal: [
      'As an unsigned number, a negative number is very large. If only one number is negative, your swap already helps. If both are negative, the loop still takes 64 rounds.',
      'But -5 times -1000 is the same as 5 times 1000. So turn both signs round first:',
      {list: ['Put -5 in `t0` and -1000 in `t1` at the top', 'When both numbers are below 0, change both to their positive partners before the swap', 'In every other case leave both as they are']},
      'The product should be 5000 again, and 3 rounds should be enough.',
    ],
    help: [
      'Take a number away from 0, and you have the same number with the other sign. The register `x0` always holds 0.',
      'There are two questions, one for each number. If either number is not below 0, skip all the new lines.',
      'Now the numbers are signed, so use the branch for signed numbers here.',
    ],
    outline: ['if t0 is at least 0, skip these lines', 'if t1 is at least 0, skip these lines', 'take t0 away from 0', 'take t1 away from 0', 'then the swap, as before'],
    expect: {t2: 5000, t4: 3},
    again: [
      {name: 'first', register: 't0', from: -5, to: 5, expect: {t2: -5000, t4: 3}},
      {name: 'second', register: 't1', from: -1000, to: 1, expect: {t2: -5, t4: 1}},
      {name: 'wide', register: 't0', from: -5, to: -300, expect: {t2: 300000, t4: 9}},
      {name: 'stay', register: 't1', from: -1000, to: -2, expect: {t2: 10, t4: 2}},
    ],
    hints: [
      {phase: 'again', source: String.raw`^(?![^]*-5\b)`, text: 'First put the new numbers -5 and -1000 at the top of the program.'},
      {phase: 'endless', text: ENDLESS},
      {phase: 'registers', regs: {t2: 5000, t4: 64}, text: 'The product is right, but the loop took 64 rounds. Both numbers are still negative when the loop begins.'},
      {phase: 'registers', regs: {t2: 5000, t4: 10}, text: 'The product is right, but the loop took 10 rounds, one for each bit of 1000. When the loop begins, 5 should be in `t1` so the signs have to change before the swap.'},
      {phase: 'registers', regs: {t2: -5000}, text: 'The product is -5000, so one number was negative and the other was not. Are both -5 and -1000 at the top? If so, both signs have to change.'},
      {phase: 'again', fails: ['first', 'second'], text: 'Nearly. The page also tried one negative number with one positive number. Then no sign should change. Change the signs only when both numbers are below 0.'},
      {phase: 'again', fails: ['first'], text: 'Nearly. The page also tried 5 and -1000 in this order. Then no sign should change. Does your program ask about the first number too?'},
      {phase: 'again', fails: ['second'], text: 'Nearly. The page also tried -5 and 1 in this order. Then no sign should change. Does your program ask about both numbers before it changes a sign?'},
      {phase: 'registers', regs: {t2: 5000}, text: COUNTING},
      swapped(-5, -1000),
      {phase: 'again', text: OTHERS},
    ],
    general: 'The product in `t2` should be 5000 and the count in `t4` should be 3. Step through the lines before the loop, and see what the two numbers are when the loop begins.',
    answer: FIVE,
    why: 'Both branches skip the lines that change the signs, so those lines run only when both numbers are below 0.',
    pass: 'Your program multiplies any two numbers, and it finds a short way to do so. In a processor that has `mul` the hardware adds shifted copies too, but it often adds many of them at the same time.',
  }].map((step, i, all) => ({...step, program: step.program ?? all[i - 1].answer, without: WITHOUT})),
};
