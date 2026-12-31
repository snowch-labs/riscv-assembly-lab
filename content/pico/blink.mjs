// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, PIN, SETUP} from './setup.mjs';

export default {
  id: 'blink',
  title: 'Blink',
  objective: 'Flip the LED with the register that flips bits, and count the instructions between two flips.',
  intro: [
    'SIO has a third copy of its output register, at 0xd0000028. A store there flips the bits that are 1 in the number: a 1 becomes 0, and a 0 becomes 1.',
    'RESETS, IO_BANK0 and PADS_BANK0 have such copies too: 0x1000 further on a store flips bits, and 0x2000 further on it sets them. This program flips pin 25 again and again.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x38(t0) # OE_SET
blink:
    sw t1, 0x28(t0) # OUT_XOR
    li t2, 3
wait:
    addi t2, t2, -1
    bne t2, x0, wait
    j blink
${SETUP}`,
  action: 'run',
  stepIn: 'why',
  endless: true,
  registers: ['t1', 't2'],
  hex: true,
  board: true,
  question: {
    file: 'main.s', line: 9, until: 'end',
    text: 'How many instructions run from one flip of the LED to the next?',
    choices: [
      {value: 'A', label: '9', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The store and the `li` are 2, the wait goes round 3 times with 2 instructions, and the jump back is 1 more.'},
      {value: 'B', label: '3',
        mistake: 'Only the rounds of the wait take time',
        head: 'You chose B, but 9 instructions run between two flips.',
        text: 'The wait goes round 3 times, but each round is 2 instructions. The store, the `li` and the jump back run too.'},
      {value: 'C', label: '6',
        mistake: 'Only the instructions of the wait count',
        head: 'You chose C, but 9 instructions run between two flips.',
        text: 'The wait is 6 instructions. The store, the `li` and the jump back are 3 more.'},
    ],
    none: {head: '9 instructions run between two flips, as in A.', text: 'The store and the `li` are 2, the wait is 6, and the jump back is 1.'},
  },
  run: 'Choose Run. The program never ends, so the page stops it after many instructions. The panel counts the flips.',
  follow: 'Choose Step until line 9 runs a second time. The panel lists each store with the number of its instruction.',
  why: [
    'Line 9 flips bit 25, so the LED goes on, and the next time off. Line 10 puts 3 in `t2` for the wait.',
    'Lines 12 and 13 go round 3 times, and each round takes 2 instructions. Line 14 jumps back to line 9.',
    'So from one flip to the next, 2 + 6 + 1 = 9 instructions run. The panel shows the stores 9 instructions apart.',
    {head: 'A blink that you can see'},
    'A board runs millions of instructions each second. With a wait of 3, the LED flips so fast that it looks dimly lit. To see it blink, the wait needs millions of rounds.',
    'The page counts instructions, not seconds. On the board, the time of each round depends on the speed of its clock.',
  ],
  tries: ['Change the 3 on line 10 to 4, and run again. How far apart are the stores in the panel now?'],
  takeaway: 'A store at 0xd0000028 flips bits of the output register. A loop around it, with a wait, makes the LED blink.',
  fix: {
    goal: ['The LED should blink: on, then off, then on again, and so on for ever. The program switches it on, but never off again. Make it blink.',
      'For the check, the wait should be from 50000 to 600000 rounds. For a blink that you can see on a board, the wait needs a few million rounds.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a0, 0xd0000000 # SIO
    li a1, 1 << 25 # pin 25
    sw a1, 0x38(a0) # OE_SET
again:
    sw a1, 0x18(a0) # OUT_SET
    li a2, 50000
pause:
    addi a2, a2, -1
    bne a2, x0, pause
    j again
${SETUP}`,
    registers: ['a1', 'a2'],
    maxSteps: 2500000,
    expect: {forever: true, board: {changes: {atLeast: 3}, gap: {atLeast: 100000}}},
    hints: [
      {phase: 'board', source: String.raw`^(?![^]*\b(?:li|la|lui|mv|addi|auipc)\s+t0\b[^]*#file setup\.s)[^]*\bsw\s+\w+\s*,\s*\w+\s*\(\s*t0\s*\)(?=[^]*#file setup\.s)`, text: 'A store in the main program takes its address from `t0` without setting it. The function `setup` changed that register. In this program, `a0` holds the address of SIO and `a1` holds the bit.'},
      {phase: 'board', source: String.raw`^(?![^]*\b(?:li|la|lui|mv|addi|auipc)\s+t1\b[^]*#file setup\.s)[^]*\bsw\s+t1\s*,[^\n]*(?=[^]*#file setup\.s)`, text: 'A store in the main program stores `t1` without setting it. The function `setup` left 0x100 in that register. In this program, `a1` holds the bit.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      {phase: 'board', board: {changes: 1}, source: String.raw`0x18\s*\(\s*a0\s*\)`, text: 'The LED comes on once and stays on. The `sw` in the loop stores at 0xd0000018, which only sets bits. Which address flips them?',
        more: 'In the loop, store at 0x28 past the address in `a0` in place of 0x18. A store there flips bit 25 each time.'},
      {phase: 'board', board: {changes: 1}, text: 'The LED changes once, and then not again while the page watches, for 2,500,000 instructions. The last line should jump back to the store at `again` after a wait of at most 600000 rounds.'},
      {phase: 'board', board: {changes: 2}, text: 'The LED changes only twice while the page watches, for 2,500,000 instructions. For the check, make the wait at most 600000 rounds. A board can take a longer one.'},
      {phase: 'board', board: {changes: {atMost: 1}}, text: 'The LED does not go on and off. Each time round the loop, the store should flip bit 25 of the output register, at 0xd0000028.'},
      {phase: 'board', board: {gap: {atMost: 99999}}, text: 'Some flips of the LED come too close together, fewer than 100000 instructions apart. Each time round, flip bit 25 once, and then wait 50000 rounds or more.'},
      {phase: 'ended', text: 'The program comes to a loop that does nothing, and stays there, so the LED stops changing. The wait should count `a2` down, and the last line should jump back to the label `again` above.'},
      CRASH,
    ],
    general: 'Each time round, the loop should flip bit 25 with a store at 0xd0000028, and then wait.',
    solution: {change: [['    sw a1, 0x18(a0) # OUT_SET', '    sw a1, 0x28(a0) # OUT_XOR']], why: 'A store at 0xd0000028 flips bit 25, so each time round the LED changes.'},
    pass: 'The LED blinks: it flips each time round the loop, with the wait between.',
  },
};
