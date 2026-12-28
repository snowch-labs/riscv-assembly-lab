// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'fraction-call',
  title: 'Fractions in a function call',
  objective: 'Give a function numbers with a fraction, and find its answer.',
  intro: [
    'A function gets numbers with a fraction in the registers from `fa0` on. Whole numbers still go in the registers from `a0` on.',
    'The function `area` multiplies a width by a height. An `fmul.d` works as `mul` does, for fractions.',
  ],
  program: asm`
.data
sides:
    .double 2.5, 4.0
.text
.globl _start
_start:
    la t0, sides
    fld fa0, 0(t0)
    fld fa1, 8(t0)
    call area

${ENDING}
area:
    fmul.d fa0, fa0, fa1
    ret
`,
  action: 'run',
  stepIn: 'why',
  registers: ['a0', 'fa0', 'fa1'],
  memory: {sides: 'doubles', rate: 'doubles', total: 'doubles'},
  question: {
    line: 10,
    until: 10,
    text: 'Line 10 calls `area` with 2.5 and 4.0. Where is the answer when the call has come back?',
    choices: [
      {value: 'A', label: 'In a0, as for whole numbers',
        mistake: 'A function always gives its answer back in a0',
        head: 'You chose A, but the answer is in `fa0` here.',
        text: 'An answer with a fraction comes back in a register for fractions. The register `a0` still holds 0.'},
      {value: 'B', label: 'In fa0', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The function put the product, 10, in `fa0` here. That is where an answer with a fraction comes back.'},
      {value: 'C', label: 'On the stack, in memory',
        mistake: 'A number with a fraction is too large to come back in a register',
        head: 'You chose C, but the answer is in `fa0` here.',
        text: 'A register for fractions holds 8 bytes, so the answer fits in one. It comes back in `fa0` here.'},
    ],
    none: {head: 'The answer is in `fa0` here.', text: 'The function put the product, 10, in `fa0` here. That is where an answer with a fraction comes back.'},
  },
  run: 'Choose Run. Look at `a0` and `fa0` under Registers.',
  follow: 'Choose Step to go one line at a time, into the function and back. Watch which register the `fmul.d` changes.',
  why: [
    'The calling rules name registers for fractions too. The first value goes into `fa0` and the next into `fa1` here.',
    'So the function read the width from `fa0` and the height from `fa1` here. It put the product, 10, in `fa0` again where the answer comes back.',
    'A function may change the registers whose names start with ft or fa. It must leave those that start with fs as it found them, as with the s registers.',
  ],
  tries: ['Change 4.0 on line 3 to 0.5. What does `fa0` hold after the call now? Decide first, then run the program.'],
  takeaway: 'A number with a fraction goes into a function in `fa0` and the registers after it. The answer comes back in `fa0` as well.',
  fix: {
    goal: ['The function `pay` gets the hours worked in `a0` here. It gets the pay for one hour in `fa0` as well. It should give back the pay for all the hours, and the program stores that at `total` in memory.', {list: [
      'The memory at `total` should hold 100, for 8 hours at 12.5',
      'Change only the function `pay`',
    ]}],
    program: asm`
.data
rate:
    .double 12.5
total:
    .double 0
.text
.globl _start
_start:
    la t0, rate
    fld fa0, 0(t0)
    li a0, 8
    call pay
    la t0, total
    fsd fa0, 0(t0)

${ENDING}
pay:
    fcvt.d.l ft0, a0
    fmul.d ft1, ft0, fa0
    ret
`,
    registers: ['a0', 'fa0', 'ft0', 'ft1'],
    expect: {memory: {total: {doubles: [100]}}},
    again: [
      {name: 'hours', register: 'a0', from: 8, to: 5, expect: {memory: {total: {doubles: [62.5]}}}},
      {name: 'rate', set: {rate: {doubles: [9.75]}}, expect: {memory: {total: {doubles: [78]}}}},
    ],
    hints: [
      {phase: 'build', message: 'illegal operands', text: 'An instruction for fractions names registers for fractions, such as `ft1` here. The others name registers for whole numbers, such as `t1` here. Look at each register on the lines you changed.'},
      {phase: 'crash', source: String.raw`pay:(?![\s\S]*\bret\b)`, text: 'The program broke off. Does `pay` still end with its `ret` line so that the call comes back?'},
{phase: 'crash', text: 'The program broke off at a load or a store. Does the register in brackets still hold the address that `la` put there?'},
      {phase: 'memory', source: String.raw`^(?![\s\S]*\bcall\s+pay\b[\s\S]*\bfsd\s+fa0\s*,\s*0\(t0\))`, text: 'The program should call `pay` and then store `fa0` as it did at first. Change only the function `pay` itself.'},
      {phase: 'memory', holds: {total: {doubles: [12.5]}}, text: 'The memory at `total` holds 12.5, the pay for one hour. The caller looks for the answer in `fa0` here. Does the function put the hours times the rate there?',
        more: 'Let the `fmul.d` put its product in `fa0` here.'},
      {phase: 'memory', holds: {total: {doubles: [8]}}, text: 'The memory at `total` holds 8, the hours. The function should multiply them by the rate before it gives its answer back in `fa0` here.'},
      {phase: 'memory', text: 'The memory at `total` should hold 100. In `pay` multiply the hours by the rate, and leave the product in `fa0` here.'},
      {phase: 'again', fails: ['hours'], text: 'The pay is right for 8 hours only. The page put 5 in `a0` this time, and your function did not follow. Let it use the hours in `a0` here.'},
      {phase: 'again', text: 'The pay is right for this rate only. The page put another rate in memory, and your function did not follow. Let it multiply by the rate in `fa0` here.'},
    ],
    general: 'The function should leave the hours times the rate in `fa0` where the caller looks for its answer.',
    solution: {change: [['fmul.d ft1, ft0, fa0', 'fmul.d fa0, ft0, fa0']],
      why: 'The caller looks for the answer in `fa0` so the product has to go there.'},
    pass: 'The memory at `total` holds 100. The page also tried 5 hours and another rate, and the pay followed.',
  },
};
