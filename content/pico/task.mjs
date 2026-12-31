// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, PIN, SETUP_BOTH} from './setup.mjs';

export default {
  id: 'task',
  title: 'A light while you hold the button',
  objective: 'Read the button again and again, and switch the LED to match it.',
  intro: [
    'Here you put the chapter together. The set-up gets pin 25 and pin 15 ready, and the main program makes pin 25 an output.',
  ],
  action: 'run',
  registers: ['t1', 't2'],
  hex: true,
  board: {button: true},
  fix: {
    goal: [
      'The LED should be on while someone holds the button on pin 15, and off while nobody does, for ever. Write the loop:',
      {list: [
        'Load the inputs from 0xd0000004, and keep bit 15. A held button reads 0.',
        'While the button is held, set bit 25 with a store at 0xd0000018. While it is free, clear bit 25 at 0xd0000020.',
        'Then go back to the start of the loop.',
      ]},
      'The page holds the button and lets it go several times, and looks at the LED each time.',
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
loop:
    # Your loop here
stop:
    j stop
${SETUP_BOTH}`,
    registers: ['t1', 't2'],
    // Far apart, so that a loop with a wait between its reads works too, as it would on a board.
    button: [[300000, true], [600000, false], [900000, true], [1200000, false]],
    maxSteps: 1500000,
    expect: {forever: true, board: {follows: true, changes: {atMost: 4}}},
    hints: [
      {phase: 'ended', source: String.raw`^(?![^]*\bj\s+loop\b)(?![^]*\b(?:beq|bne|blt|bge|bltu|bgeu)\s+\w+\s*,\s*\w+\s*,\s*loop\b)(?![^]*\b(?:beqz|bnez|blez|bgez|bltz|bgtz)\s+\w+\s*,\s*loop\b)`, text: 'The program comes to the loop that does nothing, so it reads the button only once. Jump back to `loop` at the end of your lines.'},
      {phase: 'ended', text: 'The program comes to the loop at `stop` that does nothing. The button can change at any time, so your loop should go round for ever.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...BUTTON('board'),
      {phase: 'board', source: String.raw`\bli\s+(\w+)\s*,\s*[1-9]\d{5,}\b[^]*\baddi\s+\1\s*,\s*\1\s*,\s*-1\b`, text: 'The page holds the button for 300,000 instructions at a time. A wait of 100000 rounds or more between two reads can miss that, so make the wait shorter.'},
      {phase: 'board', board: {changes: 0}, source: String.raw`^(?![^]*0x18\s*\()`, text: 'The LED never comes on. While the button is held, store bit 25 at 0x18 past `t0` to set it.'},
      {phase: 'board', board: {changes: 0}, text: 'The LED never changes. Each time round, the loop should load from 4 past `t0` and keep bit 15. The register `t1` should still hold bit 25 for the stores.'},
      {phase: 'board', board: {changes: 1}, source: String.raw`^(?![^]*0x20\s*\()`, text: 'The LED comes on, but never goes off again. While the button is free, clear bit 25 with a store at 0x20 past `t0` each time round.'},
      {phase: 'board', board: {led: true}, text: 'The LED is on while nobody holds the button. A free button reads 1 at bit 15, and a held one 0. Does the loop test bit 15, and is the branch the right way round?'},
      {phase: 'board', board: {changes: {atLeast: 5}}, text: 'The LED changes again and again, more often than the button. While the button is held, the loop should only set bit 25, and while it is free only clear it.'},
      {phase: 'board', text: 'The LED does not follow the button. Each time round, the loop should read bit 15, then set or clear bit 25 to match it.'},
      {phase: 'crash', text: 'The program stopped at a fault, perhaps only while the page held the button. Choose Run, and again with Hold the button chosen in the panel. The page marks the line.'},
    ],
    general: 'The loop reads bit 15 at 0xd0000004 again and again. While it is 0, it sets bit 25 at 0xd0000018, and otherwise clears it at 0xd0000020.',
    solution: {change: [['loop:\n    # Your loop here\nstop:\n    j stop\n', `loop:
    lw t2, 4(t0) # GPIO_IN
    srli t2, t2, 15
    andi t2, t2, 1
    bne t2, x0, free
    sw t1, 0x18(t0) # OUT_SET
    j loop
free:
    sw t1, 0x20(t0) # OUT_CLR
    j loop
`]], why: 'The loop reads the button each time round, and sets or clears bit 25 to match it.'},
    pass: 'The LED is on exactly while the button is held. The page held it twice, and let it go twice.',
  },
};
