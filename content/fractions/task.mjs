// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Degrees for a thermometer',
  objective: 'Write a function that calculates with fractions and gives back a number with a fraction.',
  intro: ['A thermometer gives whole degrees Celsius. This program turns each into degrees Fahrenheit, but its function `fahrenheit` is empty. Everything you need is in lessons {fraction-register}, {whole-numbers} and {fraction-call}.'],
  action: 'run',
  registers: ['a0', 'fa0', 'ft0', 'ft1'],
  memory: {celsius: 'numbers', factor: 'doubles', base: 'doubles', out: 'doubles'},
  fix: {
    without: {source: String.raw`^(?<![\s\S])(?![\s\S]*\bcall\s+fahrenheit\s*\n\s*fsd\s+fa0\s*,\s*0\(s1\))`, text: 'Write only the function `fahrenheit` itself. The program should call it and then store `fa0` as it did at first, so the answer has to come back in `fa0` here.'},
    goal: ['Write the function `fahrenheit` for this program. It gets whole degrees Celsius in `a0` and gives back degrees Fahrenheit, with the fraction, in `fa0` here.', {list: [
      'Fahrenheit is Celsius times `factor` plus `base` in memory. Here they are 1.8 and 32',
      'The program stores each answer at `out` in memory. So it should hold 32, 98.6, 212 and -40',
      'Calculate with 8 bytes, so that each answer is as near as it can be',
    ]}],
    program: asm`
.data
celsius:
    .dword 0, 37, 100, -40
factor:
    .double 1.8
base:
    .double 32.0
out:
    .zero 32
.text
.globl _start
_start:
    la s0, celsius
    la s1, out
    li s2, 4
next:
    ld a0, 0(s0)
    call fahrenheit
    fsd fa0, 0(s1)
    addi s0, s0, 8
    addi s1, s1, 8
    addi s2, s2, -1
    bne s2, x0, next

${ENDING}
fahrenheit:
    # Your code here
    ret
`,
    expect: {memory: {out: {doubles: [32, 98.60000000000001, 212, -40], within: 1e-9}}},
    again: [
      {name: 'degrees', set: {celsius: [10, 25, -5, 20]}, expect: {memory: {out: {doubles: [50, 77, 23, 68], within: 1e-9}}}},
      {name: 'factor', set: {factor: {doubles: [2]}, base: {doubles: [0.5]}}, expect: {memory: {out: {doubles: [0.5, 74.5, 200.5, -79.5], within: 1e-9}}}},
    ],
    hints: [
      {phase: 'crash', source: String.raw`fahrenheit:(?![\s\S]*\bsd\s+s\d+\s*,\s*-?\d*\(sp\))[\s\S]*\n\s*(?!sd\b|ld\b)[a-z.]+\s+s\d+\s*,`, text: 'The function writes to an s register, and the loop uses `s0` to `s2` to find each number. A function may change the t and ft registers, but it must leave the s registers as it found them.'},
      {phase: 'endless', source: String.raw`fahrenheit:(?![\s\S]*\bsd\s+s\d+\s*,\s*-?\d*\(sp\))[\s\S]*\n\s*(?!sd\b|ld\b)[a-z.]+\s+s\d+\s*,`, text: 'The function writes to an s register, and the loop uses `s0` to `s2` to find each number. A function may change the t and ft registers, but it must leave the s registers as it found them.'},
      {phase: 'memory', source: String.raw`fahrenheit:(?![\s\S]*\bsd\s+s\d+\s*,\s*-?\d*\(sp\))[\s\S]*\n\s*(?!sd\b|ld\b)[a-z.]+\s+s\d+\s*,`, text: 'The function writes to an s register, and the loop uses `s0` to `s2` to find each number. A function may change the t and ft registers, but it must leave the s registers as it found them.'},
      {phase: 'crash', source: String.raw`fahrenheit:(?![\s\S]*\bret\b)`, text: 'The program broke off. Does `fahrenheit` still end with its `ret` line?'},
      {phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets hold an address that `la` put there? The function may use `t0` for that, but not the s registers.'},
      {phase: 'endless', text: 'The program does not end. The loop counts down `s2` so `fahrenheit` should leave the s registers alone.'},
      {phase: 'memory', holds: {out: {doubles: [32, 98.6, 212, -40], within: 1e-4}}, text: 'The answers are near, but not exact: 37 should give 98.600000000000009. Somewhere the calculation uses 4 bytes. Load with `fld` and use the instructions that end in .d all the way.'},
      {phase: 'memory', holds: {out: {doubles: [0, 37, 100, -40]}}, text: 'The memory at `out` holds the degrees Celsius, unchanged. Multiply them by `factor` and add `base` before the function gives its answer back.'},
      {phase: 'memory', holds: {out: {doubles: [0, 66.6, 180, -72], within: 1e-9}}, text: 'Each answer lacks the 32 of `base` in memory. Add it after the product.'},
      {phase: 'memory', holds: {out: {doubles: [32, 32, 32, 32]}}, source: String.raw`^(?![\s\S]*\bfcvt\.d\.l\s+\w+\s*,\s*a0\b)`, text: 'Every answer is 32, so the product was 0. Turn the whole number in `a0` into a fraction with `fcvt.d.l` before you multiply.'},
      {phase: 'memory', holds: {out: {doubles: [0, 0, 0, 0]}}, text: 'The memory at `out` still holds only zeros. The function should leave its answer in `fa0` where the program looks for it.'},
      {phase: 'memory', text: 'Each number at `out` should be Celsius times 1.8 plus 32. Turn `a0` into a fraction and multiply it by `factor` in memory. Then add `base` and leave the result in `fa0` here.'},
      {phase: 'again', fails: ['factor'], text: 'The answers are right for 1.8 and 32 only. The page put other numbers in `factor` and `base` this time, and the answers did not follow. Load both from memory.'},
      {phase: 'again', text: 'The answers are right for these temperatures only. The page put other numbers in `celsius` this time, and the answers did not follow. Let the function use the degrees in `a0` here.'},
    ],
    general: 'In `fahrenheit` turn `a0` into a fraction first. Load `factor` and `base` from memory, then multiply and add. Leave the result in `fa0` here.',
    solution: {change: [['    # Your code here\n', '    fcvt.d.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fld ft2, 8(t0)\n    fmul.d ft0, ft0, ft1\n    fadd.d fa0, ft0, ft2\n']],
      why: 'The function turns the whole number into a fraction, multiplies it by 1.8 and adds 32, all with 8 bytes.'},
    pass: 'Each answer at `out` is right. The page also tried other temperatures, and another factor and base.',
  },
};
