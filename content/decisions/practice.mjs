// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ANSWER = 'mulw t0, t0, t1\n    addw t0, t0, t2\n    li t3, 52\n    remuw t3, t0, t3\n    addi t3, t3, 1';

export default {
  id: 'more-practice',
  title: 'Draw a card',
  objective: 'Optional. Multiply and divide numbers of 32 bits.',
  hex: true,
  intro: [
    'A program has no cards to mix. So a simple game works out its next number from the last one, and the numbers only look like chance.',
    'The instruction `mulw` multiplies the lower 32 bits of two registers, and keeps 32 bits of the product. For unsigned numbers of 32 bits there are `divuw` and `remuw` too.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  answer: ANSWER,
  fix: {
    goal: ['Draw a card. Put its number from 1 to 52 in `t3` and work with 32 bits all the way.', {list: [
      'Multiply `t0` by `t1`',
      'Add `t2` to the product',
      'Read the sum as an unsigned number and divide it by 52. What is left is from 0 to 51',
      'Add 1, so that the first card is 1',
    ]}],
    program: asm`
.text
.globl _start
_start:
    # The last number of the game
    li t0, 26

    # Numbers to multiply and add
    li t1, 1103515245
    li t2, 12345

    # Your code here


${ENDING}`,
    expect: {t3: 20},
    again: [
      {name: 'other', register: 't0', from: 26, to: 7, expect: {t3: 33}},
      {name: 'positive', register: 't0', from: 26, to: 12, expect: {t3: 46}},
      {name: 'long', register: 't0', from: 26, to: 123, expect: {t3: 9}},
    ],
    hints: [
      {phase: 'registers', regs: {t3: 0}, text: 'Nothing is in `t3` yet. Begin with the product.'},
      {phase: 'registers', regs: {t3: 19}, text: 'Your answer is what is left, from 0 to 51. The first card should be 1 and not 0.'},
      {phase: 'registers', regs: {t3: 51}, text: 'Your answer comes only from the product. The number in `t2` has to be added to the product too.'},
      {phase: 'registers', regs: {t3: -28}, text: 'A card below 0! The leftmost of the 32 bits is 1 here, so a signed division reads a negative number.'},
      {phase: 'registers', regs: {t3: 56184711}, text: 'Your answer says how many times 52 fits. The card needs what is left. Which instruction gives what is left?'},
      {phase: 'registers', regs: {t3: 40}, text: 'Nearly. The division read the whole register, and the upper half is full of ones. Which form of the division reads only the lower half?'},
      {phase: 'registers', regs: {t3: 48}, text: 'Your answer comes from a number with more than 32 bits. Which form of each instruction keeps to 32?'},
      {phase: 'again', text: 'The card is right for 26 only. The page began with other numbers, and the card did not follow. Work the card out from `t0` each time.'},
    ],
    general: 'Do the four parts one after the other, and step through your lines. After the sum, the page shows a number of 32 bits.',
    solution: {change: [['# Your code here', ANSWER]],
      why: 'The product and the sum wrap at 32 bits, and `remuw` gives what is left when the sum is read as unsigned.'},
    pass: 'You drew a card, and the page drew some more. Put the sum in `t0` and the next card can come from it.',
  },
};
