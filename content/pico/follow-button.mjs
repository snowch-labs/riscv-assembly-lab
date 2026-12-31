// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, CRASH, PIN, SETUP_BUTTON} from './setup.mjs';

export default {
  id: 'follow-button',
  title: 'Follow the button',
  objective: 'Read the button\u2019s bit again and again, and copy it to the LED.',
  intro: [
    'On a board, wire a push button from the pin GP15 to a pin GND. The panel The board has the same button, for the page\u2019s model.',
    'The button is bit 15 of the input bits at 0xd0000004. This loop reads it again and again, and sets or clears the LED to match.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000000
    li t1, 1 << 25 # the LED
loop:
    lw t2, 4(t0) # inputs
    srli t2, t2, 15
    andi t2, t2, 1 # the button
    bne t2, x0, free
    sw t1, 0x18(t0) # set
    j loop
free:
    sw t1, 0x20(t0) # clear
    j loop
${SETUP_BUTTON}`,
  action: 'run',
  stepIn: 'why',
  endless: true,
  registers: ['t1', 't2'],
  hex: true,
  board: {button: true, see: 'With a push button from GP15 to GND, the green LED is on while you hold the button, and off when you let go.'},
  question: {
    file: 'main.s', line: 11, until: 'end',
    text: 'Nobody holds the button. Is the LED on or off when Run stops the program?',
    choices: [
      {value: 'A', label: 'Off', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'A free button reads 1, because the given set-up pulls its pin up. So line 11 goes to `free` and line 15 clears the LED.'},
      {value: 'B', label: 'On',
        mistake: 'A button that nobody holds reads 0',
        head: 'You chose B, but the LED is off.',
        text: 'A free button reads 1, not 0, because the given set-up pulls its pin up. A held button joins the pin to ground, and then it reads 0.'},
      {value: 'C', label: 'It flickers',
        mistake: 'The loop changes the LED each time round',
        head: 'You chose C, but the LED stays off.',
        text: 'Each time round, the loop clears bit 25 again while the button is free. To clear a bit that is 0 already changes nothing.'},
    ],
    none: {head: 'The LED is off, as in A.', text: 'A free button reads 1, so the loop clears the LED each time round.'},
  },
  run: 'Choose Run. The program never ends, so the page stops it after many instructions. The panel says what the button read.',
  follow: 'Choose Step until line 10 has run, and watch the bits of `t2` after each line. Then choose Hold the button, and step round once more.',
  why: [
    'Line 8 loads the input bits. Line 9 moves bit 15 to the bottom, and line 10 keeps only that bit.',
    'The given set-up pulls the button\u2019s pin up, so it reads 1 while nobody holds the button. A held button joins the pin to ground, so it reads 0.',
    'While `t2` is 1, line 11 goes to `free` and line 15 clears bit 25. While it is 0, line 12 sets bit 25.',
    {head: 'Again and again'},
    'Both ways end with a jump back to `loop` there. So the program reads the button again and again, and the LED follows it at once.',
    'Many boards wire their buttons this way: from the pin to ground, with the pin pulled up. So held reads 0.',
  ],
  tries: ['Choose Hold the button in the panel, and run the program again. Is the LED on now?'],
  takeaway: 'A free button reads 1, and a held one reads 0. A loop that reads it again and again can copy it to the LED.',
  fix: {
    goal: ['The LED should be on while someone holds the button, and off while nobody does, for ever. Now it comes on at the first press, and never goes off again. Mend the loop.',
      'The page holds the button and lets it go twice, and looks at the LED each time.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li a0, 0xd0000004 # inputs
    li a1, 1 << 25 # the LED
    li a3, 0xd0000018 # sets
    li a4, 0xd0000020 # clears
loop:
    lw a2, 0(a0)
    srli a2, a2, 15
    andi a2, a2, 1
    bne a2, x0, loop
    sw a1, 0(a3)
    j loop
${SETUP_BUTTON}`,
    registers: ['a1', 'a2'],
    // Far apart, so that a loop with a wait between its reads works too, as it would on a board.
    button: [[300000, true], [600000, false], [900000, true], [1200000, false]],
    maxSteps: 1500000,
    expect: {forever: true, board: {follows: true, changes: {atMost: 4}}},
    hints: [
      {phase: 'ended', text: 'The program comes to a loop that does nothing, so it stops reading the button. Each way through the loop should end with a jump back to `loop` there.'},
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...BUTTON('board'),
      {phase: 'board', source: String.raw`\bli\s+(\w+)\s*,\s*(?:1[5-9]\d{4}|[2-9]\d{5}|[1-9]\d{6,})\b[^]*\baddi\s+\1\s*,\s*\1\s*,\s*-1\b`, text: 'The page holds the button for 300,000 instructions at a time. A wait of 150000 rounds or more between two reads can miss that, so make the wait shorter.'},
      {phase: 'board', board: {changes: 0}, source: String.raw`^(?![^]*\bsw\s+\w+\s*,\s*0\(\s*a3\s*\))(?![^]*0x18\s*\()`, text: 'The LED never comes on. While the button is held, set bit 25 with a store through `a3` there, at 0xd0000018.'},
      {phase: 'board', board: {changes: 0}, text: 'The LED never changes. Each time round, the loop should load the input bits and keep bit 15, with no long wait. The register `a1` should still hold bit 25 for the stores.'},
      {phase: 'board', board: {changes: 1}, source: String.raw`^(?![^]*\bsw\s+\w+\s*,\s*0\(\s*a4\s*\))(?![^]*0x20\s*\()`, text: 'The LED comes on, but never goes off again. While the button is free, clear bit 25 with a store through `a4` each time round.',
        more: 'Let the branch go to a new label in place of `loop` there. Under that label, store `a1` through `a4` and then jump back to the loop.'},
      {phase: 'board', board: {changes: 1}, text: 'The LED comes on, but never goes off again. Each time round, the loop should load the input bits at 0xd0000004, and clear bit 25 while bit 15 is 1.'},
      {phase: 'board', board: {led: true}, text: 'The LED is on while nobody holds the button. A free button reads 1 at bit 15, and a held one 0. Is the branch the right way round?'},
      {phase: 'board', board: {changes: {atLeast: 5}}, text: 'The LED changes again and again, more often than the button. While the button is held, the loop should only set bit 25, and while it is free only clear it.'},
      {phase: 'board', text: 'The LED does not follow the button. Each time round, the loop should read bit 15, then set or clear bit 25 to match it.'},
      {phase: 'crash', text: 'The program stopped at a fault, perhaps only while the page held the button. Choose Run, and again with Hold the button chosen in the panel. The page marks the line.'},
    ],
    general: 'The loop reads bit 15 of the inputs again and again. While it is 0, it sets bit 25 at 0xd0000018, and otherwise clears it at 0xd0000020.',
    solution: {change: [['    bne a2, x0, loop\n    sw a1, 0(a3)\n    j loop\n', '    bne a2, x0, free\n    sw a1, 0(a3)\n    j loop\nfree:\n    sw a1, 0(a4)\n    j loop\n']], why: 'While the button is free the branch goes to a store that clears bit 25, so the LED goes off when you let go.'},
    pass: 'The LED is on exactly while the button is held. The page held it twice, and let it go twice.',
  },
};
