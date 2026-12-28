// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'nearest-fraction',
  title: 'A fraction that does not fit',
  objective: 'See which number a fraction becomes when it is stored in 4 or in 8 bytes.',
  intro: [
    'A `.float` stores a number with a fraction in 4 bytes, and a `.double` in 8. An `flw` loads 4 bytes into a register for fractions, and an `fld` loads 8.',
    'The page shows 9 digits of a number of 4 bytes, and 17 of a number of 8 bytes.',
  ],
  program: asm`
.data
small:
    .float 0.1
wide:
    .double 0.1
.text
.globl _start
_start:
    la t0, small
    flw ft0, 0(t0)
    la t0, wide
    fld ft1, 0(t0)

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['ft0', 'ft1'],
  memory: {small: 'floats', wide: 'doubles', kept: 'doubles', price: 'floats'},
  question: {
    line: 12,
    until: 12,
    text: 'Both lines of data store 0.1. Which register holds exactly 0.1 when line 12 has run?',
    choices: [
      {value: 'A', label: 'Both of them',
        mistake: 'A short decimal such as 0.1 fits in any number of bytes',
        head: 'You chose A, but neither holds exactly 0.1.',
        text: 'In binary 0.1 never ends, as 1/3 never ends in decimal. So the assembler stored the number nearest to 0.1 that the bytes can hold.'},
      {value: 'B', label: 'Only ft1, which has 8 bytes',
        mistake: 'Eight bytes are enough to hold 0.1 exactly',
        head: 'You chose B, but neither holds exactly 0.1.',
        text: 'The register `ft1` is nearer to 0.1, but not exact. In binary 0.1 never ends, so no number of bytes holds it exactly.'},
      {value: 'C', label: 'Neither of them', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The register `ft0` holds 0.100000001, and `ft1` holds 0.10000000000000001. Each is the number nearest to 0.1 that its bytes can hold.'},
    ],
    none: {head: 'Neither register holds exactly 0.1.', text: 'The register `ft0` holds 0.100000001, and `ft1` holds 0.10000000000000001. Each is the number nearest to 0.1 that its bytes can hold.'},
  },
  run: 'Choose Run. Look at the digits of `ft0` and `ft1` under Registers.',
  follow: 'Choose Step to load the two numbers one at a time. Compare the digits of each with 0.1.',
  why: [
    'In binary, 0.1 is 0.000110011001100 and so on for ever, as 1/3 is 0.333 and so on in decimal. No number of bytes holds all of it.',
    'So the assembler stores the nearest number that the bytes can hold. With 4 bytes that is 0.100000001, which is right to about 7 digits.',
    'With 8 bytes it is 0.10000000000000001, which is right to about 16 digits. That is why most programs use `.double` for fractions.',
    'A fraction such as 2.5 or 0.75 is a sum of halves, quarters and eighths. Such a number fits exactly.',
  ],
  tries: ['Change 0.1 to 0.75 on both lines of data. Does each register hold exactly 0.75 now? Decide first, then run the program.'],
  takeaway: 'A number with a fraction is stored as the nearest number that its bytes can hold. With 8 bytes it is right to about 16 digits, and with 4 bytes to about 7.',
  fix: {
    goal: ['A shop keeps the price 123456.78 and copies it into `kept` as a number of 8 bytes. Yet `kept` holds 123456.78125, and that is not the price.', {list: [
      'The memory at `kept` should hold 123456.78',
      'It should be a number of 8 bytes, as `kept` is now',
    ]}],
    program: asm`
.data
kept:
    .double 0
price:
    .float 123456.78
.text
.globl _start
_start:
    la t0, price
    flw ft0, 0(t0)
    fcvt.d.s ft1, ft0   # 8 bytes
    la t1, kept
    fsd ft1, 0(t1)

${ENDING}`,
    registers: ['ft0', 'ft1'],
    expect: {memory: {kept: {doubles: [123456.78]}}},
    again: [{name: 'price', set: {price: {doubles: [98765.43]}}, expect: {memory: {kept: {doubles: [98765.43]}}}}],
    hints: [
      {phase: 'build', message: 'illegal operands', text: 'An instruction for fractions names registers for fractions, such as `ft1` here. The others name registers for whole numbers, such as `t1` here. Look at each register on the lines you changed.'},
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'memory', holds: {kept: {doubles: [123456.78125]}}, source: String.raw`\.float`, text: 'The 4 bytes of the `.float` already hold 123456.78125, the nearest number that they can. Making that number 8 bytes long later does not bring back what was lost.',
        more: 'Store the price in 8 bytes from the start with `.double` in the data. Then load it with `fld` as 8 bytes.'},
      {phase: 'memory', source: String.raw`\.double\s+123456\.78[\s\S]*\bflw\b`, text: 'The price has 8 bytes now, but the `flw` loads only 4 of them. Which load reads 8 bytes?'},
      {phase: 'memory', source: String.raw`\.double\s+123456\.78[\s\S]*\bfld\s+ft0\b[\s\S]*\bfcvt\.d\.s\b`, text: 'The `fcvt.d.s` reads a number of 4 bytes, and `ft0` now holds one of 8. The price needs no change of size now, so store it as it was loaded.'},
      {phase: 'memory', source: String.raw`\.double\s+123456\.78[\s\S]*\bfld\b`, text: 'The price is stored and loaded as 8 bytes now. Does the `fsd` store the register that the `fld` loaded? Its address should be that of kept.'},
      {phase: 'memory', text: 'The memory at `kept` should hold 123456.78. Store the price with `.double` and load it with `fld` so that it has 8 bytes all the way.'},
      {phase: 'again', text: 'The memory at `kept` is right for this price only. The page put another price in memory, and your program did not follow. Let it load the price and store it.'},
    ],
    general: 'Store the price with `.double` so that it has 8 bytes from the start. Load it with `fld` as 8 bytes. Then store that register at `kept` in memory.',
    solution: {change: [['    .float 123456.78', '    .double 123456.78'], ['    flw ft0, 0(t0)\n    fcvt.d.s ft1, ft0   # 8 bytes', '    fld ft1, 0(t0)']],
      why: 'With 8 bytes from the start the price is stored right to about 16 digits, so its cents stay.'},
    pass: 'The memory at `kept` holds 123456.78. Stored in 8 bytes from the start, the price keeps its cents.',
  },
};
