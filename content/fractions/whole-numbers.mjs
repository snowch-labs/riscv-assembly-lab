// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'whole-numbers',
  title: 'From a fraction to a whole number',
  objective: 'Turn a number with a fraction into a whole number, and choose how it is rounded.',
  intro: [
    'An `fcvt.l.d` turns a number with a fraction into a whole number in a register such as `t1` here. It has to do something with the fraction.',
    'An `fcvt.d.l` turns a whole number back into a number with a fraction.',
  ],
  program: asm`
.data
nums:
    .double 2.5, 3.5
.text
.globl _start
_start:
    la t0, nums
    fld ft0, 0(t0)
    fld ft1, 8(t0)
    fcvt.l.d t1, ft0
    fcvt.l.d t2, ft1
    fcvt.d.l ft2, t1

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2', 'ft2'],
  memory: {nums: 'doubles', price: 'doubles'},
  question: {
    line: 11,
    until: 11,
    text: 'Lines 10 and 11 turn 2.5 and 3.5 into whole numbers. What do `t1` and `t2` hold then?',
    choices: [
      {value: 'A', label: '2 and 3',
        mistake: 'Turning a fraction into a whole number cuts the fraction off, as C does',
        head: 'You chose A, but `t1` holds 2 and `t2` holds 4.',
        text: 'The `fcvt.l.d` rounds to the nearest whole number, and does not cut off. A half goes to the even neighbour, so 3.5 becomes 4.'},
      {value: 'B', label: '3 and 4',
        mistake: 'A half always goes up, as at school',
        head: 'You chose B, but `t1` holds 2 and `t2` holds 4.',
        text: 'A half goes to the even neighbour, and not always up. So 2.5 becomes 2, and 3.5 becomes 4.'},
      {value: 'C', label: '2 and 4', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The `fcvt.l.d` rounds to the nearest whole number. A half goes to the even neighbour, so 2.5 becomes 2 and 3.5 becomes 4.'},
    ],
    none: {head: 'The register `t1` holds 2, and `t2` holds 4.', text: 'The `fcvt.l.d` rounds to the nearest whole number. A half goes to the even neighbour, so 2.5 becomes 2 and 3.5 becomes 4.'},
  },
  run: 'Choose Run. Look at the three registers under Registers.',
  follow: 'Choose Step to go one line at a time. Watch what each conversion puts in its register.',
  why: [
    'An `fcvt.l.d` rounds to the nearest whole number, so 2.7 would become 3. When the fraction is exactly a half, it goes to the even neighbour.',
    'So 2.5 became 2 and 3.5 became 4. Halves go up as often as they go down, so a long sum of rounded numbers does not drift.',
    'To cut the fraction off, as C does, write a comma and `rtz` at the end of the line. It means round towards zero, so 2.7 becomes 2 and -2.7 becomes -2.',
    'The `fcvt.d.l` on line 12 turned the whole number 2 into a number with a fraction, so `ft2` shows 2.',
  ],
  tries: ['Change 2.5 on line 3 to 2.7, and add a comma and `rtz` at the end of line 10. What does `t1` hold now? Decide first, then run the program.'],
  takeaway: 'An `fcvt.l.d` rounds to the nearest whole number, and a half to the even one. With `rtz` it cuts the fraction off.',
  fix: {
    goal: ['A shop gives one point for each whole euro of a price, and none for a part of a euro. This program works out the points for 7.8 euros in `a1` but gives 8.', {list: [
      'The register `a1` should hold the points, which are 7 here',
      'A price of 12.9 euros should give 12 points',
    ]}],
    program: asm`
.data
price:
    .double 7.8
.text
.globl _start
_start:
    la t0, price
    fld fa0, 0(t0)
    fcvt.l.d a1, fa0

${ENDING}`,
    registers: ['fa0', 'a1'],
    expect: {a1: 7},
    again: [{name: 'price', set: {price: {doubles: [12.9]}}, expect: {a1: 12}}],
    hints: [
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'build', source: String.raw`\bfcvt\.l\.d[ \t]+\w+[ \t]*,[ \t]*\w+[ \t]+\w+`, text: 'The word for rounding needs a comma before it, as the other parts of the line have.'},
      {phase: 'build', source: String.raw`\bf(?:ld|sd)\b[^\n]*\)\s*,`, text: 'A load takes no word for rounding. Only the line with `fcvt.l.d` gets `rtz` in this program.'},
      {phase: 'build', message: 'illegal operands', source: String.raw`fcvt\.l\.d\s+\w+\s*,\s*\w+\s*,\s*(?!(?:rtz|rdn|rup|rne|rmm|dyn)\b)\w+`, text: 'The word after the last comma names how to round. To cut the fraction off it is `rtz` for round towards zero.'},
      {phase: 'registers', regs: {a1: 8}, text: 'The register `a1` holds 8, because the `fcvt.l.d` rounds 7.8 to the nearest whole number. Which word at the end of that line makes it cut the fraction off?',
        more: 'Add a comma and `rtz` at the end of the line with `fcvt.l.d` in it.'},
      {phase: 'registers', text: 'The register `a1` should hold 7, the whole euros of 7.8. Let the `fcvt.l.d` turn the price in `fa0` into a whole number, with the fraction cut off.'},
      {phase: 'again', text: 'The points are right for 7.8 only. The page put 12.9 in memory, and your program did not give 12. Let the `fcvt.l.d` cut the fraction off any price.'},
    ],
    general: 'The `fcvt.l.d` should cut the fraction off, and not round. Add a comma and `rtz` at the end of its line.',
    solution: {change: [['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0, rtz']],
      why: 'With `rtz` the conversion cuts the fraction off, so 7.8 gives 7.'},
    pass: 'The register `a1` holds 7. The page also tried 12.9, which gives 12 points.',
  },
};
