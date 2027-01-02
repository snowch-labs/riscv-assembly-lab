// SPDX-License-Identifier: MIT
// The chapter's task: the whole set-up of pin 25 in `setup.s`, written by the learner, with the copies that set and
// clear bits. The page also starts the board with IO_BANK0 and PADS_BANK0 held in reset (`held`), so the program must
// let them go and wait itself. The answer is the set-up that the later pages give as `setup.s` (content/pico/setup.mjs).
import {asm} from '../system.mjs';
import {ENDS} from '../pico/setup.mjs';

export default {
  id: 'task',
  title: 'Your own set-up',
  objective: 'Write the whole set-up of the LED\u2019s pin yourself, with one store for each step where you can.',
  intro: ['This time you write all of `setup.s` yourself. Everything you need is in lessons {out-of-reset} to {set-clear-flip}.'],
  action: 'run',
  registers: ['t0', 't1', 't2'],
  hex: true,
  board: {own: true, see: 'The green LED next to the USB socket comes on and stays on, with a set-up that is all yours.'},
  fix: {
    goal: ['The main program lights the LED. Write the function `setup` that gets pin 25 ready first, in its four steps:', {list: [
      'Let IO_BANK0 and PADS_BANK0 out of reset, and wait until RESET_DONE shows both ready',
      'Give pin 25 the function 5, SIO',
      'Clear ISO in the pad of pin 25, and keep its other bits',
      'Make pin 25 an output, and keep the other pins as they are',
    ]}, 'Use the copies that set or clear bits where you can. The page also starts the board with both parts held in reset.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25
    sw t1, 0x18(t0) # sets
stop:
    j stop
#file setup.s
# Get pin 25 ready, in 4 steps.
.text
.globl setup
setup:
    # Your code here

    ret
`,
    expect: {board: {led: true, pad25: 0x16}},
    again: [{name: 'held', held: true, expect: {board: {led: true, pad25: 0x16}}}],
    hints: [
      {phase: 'board', board: {func25: 31}, text: 'Pin 25 still has function 31, so no part drives it. Store 5 at GPIO25_CTRL, 0xcc past IO_BANK0.'},
      {phase: 'board', board: {iso25: true}, text: 'The pad of pin 25 is still cut off. Store 0x100 at the copy of its register that clears bits, 0x3000 past it.'},
      {phase: 'board', board: {oe25: false}, text: 'Pin 25 is not an output. Store its mask at GPIO_OE_SET, 0x38 past SIO, which keeps the other pins as they are.'},
      {phase: 'board', board: {func25: 5, iso25: false, oe25: true}, text: 'ISO is off, but the store changed the pad\u2019s other bits too. Clear bit 8 alone, with the copy of the pad register that clears bits.'},
      {phase: 'board', text: 'The LED stays off. Go through the four steps of the goal in `setup` one by one, and step through it.'},
      {phase: 'again', fails: ['held'], text: 'When the board starts with both parts held in reset, the LED stays off or the page stops. Let both go in `setup` first, and wait until RESET_DONE shows them ready.'},
      {phase: 'endless', source: String.raw`\b8\(`, text: 'The program never comes to its loop at `stop` at the end. Does the wait for RESET_DONE compare only bits 6 and 9 with 0x240?'},
      {phase: 'crash', text: 'A load or a store stops the program. Is each address that `setup` stores to one of the four parts, at the offset the lessons gave?'},
      ...ENDS,
    ],
    general: 'Store 0x240 at the copy of RESET that clears bits, and wait for RESET_DONE. Then store the function, clear ISO with the copy of the pad, and set the bit of GPIO_OE.',
    solution: {change: [['    # Your code here\n', `    li t0, 0x40023000 # RESET clr
    li t1, 0x240 # bits 6, 9
    sw t1, 0(t0)
    li t0, 0x40020000 # RESETS
wait:
    lw t2, 8(t0) # RESET_DONE
    and t2, t2, t1
    bne t2, t1, wait
    li t0, 0x40028000 # IO_BANK0
    li t1, 5 # SIO
    sw t1, 0xcc(t0) # GPIO25_CTRL
    li t0, 0x4003b000 # PADS clr
    li t1, 0x100 # ISO
    sw t1, 0x68(t0) # GPIO25
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25
    sw t1, 0x38(t0) # GPIO_OE_SET
`]], why: 'Each step is one store to a copy that sets or clears bits, and the wait makes the program work however the board started.'},
    pass: 'The LED lights with a set-up that is all yours. The page also started the board with both parts held in reset.',
  },
};
