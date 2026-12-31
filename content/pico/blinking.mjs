// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {CRASH, PIN, SETUP_LED} from './setup.mjs';

// A store in the main program through `t0`, which only `setup` set: it holds SIO's address after the call.
const UNSET_T0 = String.raw`^(?![^]*\b(?:li|la|lui|mv|addi|auipc)\s+t0\b[^]*#file setup\.s)[^]*\bsw\s+\w+\s*,\s*\w+\s*\(\s*t0\s*\)(?=[^]*#file setup\.s)`;

export default {
  id: 'blinking',
  title: 'Make the LED blink',
  objective: 'Flip the LED in a loop with a wait, and count the instructions from one flip to the next.',
  intro: [
    'A store at 0xd0000028 flips the output bits that are 1 in the mask. With bit 25, one store turns the LED on, and the next one turns it off.',
    'You know the rest from chapter 3: a loop that waits by counting down.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000028 # flips
    li t1, 1 << 25 # the LED
again:
    sw t1, 0(t0)
    li t2, 3
wait:
    addi t2, t2, -1
    bne t2, x0, wait
    j again
${SETUP_LED}`,
  action: 'run',
  stepIn: 'why',
  endless: true,
  registers: ['t1', 't2'],
  hex: true,
  board: {see: 'The green LED next to the USB socket blinks about four times a second, until you unplug the board.'},
  question: {
    file: 'main.s', line: 8, until: 'end',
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
  follow: 'Choose Step until line 8 runs a second time. The panel lists each store with the number of its instruction.',
  why: [
    'Line 8 flips bit 25, so the LED goes on, and the next time off. Line 9 puts 3 in `t2` for the wait.',
    'Lines 11 and 12 go round 3 times, and each round takes 2 instructions. Line 13 jumps back to line 8.',
    'So from one flip to the next, 2 + 6 + 1 = 9 instructions run. The panel shows the stores 9 instructions apart.',
    {head: 'A blink that you can see'},
    'The board runs about 48 million instructions a second. With a wait of 3, the LED flips so fast that it looks dimly lit.',
    'With a wait of 3000000 rounds, a flip comes every 6000003 instructions, about an eighth of a second. Then you see the LED blink.',
    'The page counts instructions, not seconds. On a board the time also depends on its clock, so every time here is only about right.',
  ],
  tries: ['Change the 3 on line 9 to 4, and run again. How far apart are the stores in the panel now?'],
  takeaway: 'A store at 0xd0000028 flips the LED\u2019s bit. A loop around it, with a wait, makes the LED blink.',
  fix: {
    goal: ['The LED should blink: on, then off, then on again, for ever. The program switches it on, but never off again. Make it blink.',
      'Keep the wait of 3000000 rounds. On a board that is about an eighth of a second, so the LED blinks about four times a second.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a0, 0xd0000018 # sets
    li a1, 1 << 25 # the LED
again:
    sw a1, 0(a0)
    li a2, 3000000
pause:
    addi a2, a2, -1
    bne a2, x0, pause
    j again
${SETUP_LED}`,
    registers: ['a1', 'a2'],
    // Three flips, 6000003 instructions apart: the check watches a little longer than two waits.
    maxSteps: 13000000,
    expect: {forever: true, board: {changes: {atLeast: 3}, gap: {atLeast: 5000000}}},
    hints: [
      {phase: 'board', source: UNSET_T0, text: 'A store in the main program takes its address from `t0` without setting it. The function `setup` changed that register. In this program, `a0` holds the address.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      {phase: 'board', board: {changes: 1}, source: String.raw`^(?![^]*\bs[bhw]\s+\w+\s*,\s*(?:[1-9]\d*|0x[0-9a-f]*[1-9a-f][0-9a-f]*)\(\s*a0\s*\))(?=[^]*\bli\s+a0\s*,\s*0xd0000018\b)(?=[^]*\bsw\s+\w+\s*,\s*0\(\s*a0\s*\))`, text: 'The LED comes on once and stays on. The address in `a0` only sets bits, so a second store changes nothing. Which address flips them?',
        more: 'Put 0xd0000028 in `a0` in place of 0xd0000018. A store there flips bit 25 each time.'},
      {phase: 'board', board: {changes: 1}, text: 'The LED changes once, and then not again while the page watches, for 13,000,000 instructions. Each time round, a store should flip bit 25 at 0xd0000028, and the wait should be 3000000 rounds or fewer.'},
      {phase: 'board', board: {changes: 2}, text: 'The LED changes only twice while the page watches, for 13,000,000 instructions. Each time round, a store should flip bit 25, and the wait should be 3000000 rounds or fewer.'},
      {phase: 'board', board: {changes: {atMost: 1}}, text: 'The LED does not go on and off. Each time round the loop, the store should flip bit 25 of the output bits, at 0xd0000028.'},
      {phase: 'board', board: {gap: {atMost: 4999999}}, text: 'Some flips of the LED come so close together that it would blink faster than about four times a second. Wait 2500000 rounds or more between two flips.'},
      {phase: 'ended', text: 'The program comes to a loop that does nothing, and stays there, so the LED stops changing. The wait should count `a2` down, and the last line should jump back to `again` above.'},
      CRASH,
    ],
    general: 'Each time round, the loop should flip bit 25 with a store at 0xd0000028, and then wait.',
    solution: {change: [['    li a0, 0xd0000018 # sets', '    li a0, 0xd0000028 # flips']], why: 'A store at 0xd0000028 flips bit 25, so each time round the LED changes.'},
    pass: 'The LED blinks: it flips each time round the loop, with the wait between.',
  },
};
