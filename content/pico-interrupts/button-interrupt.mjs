// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, CRASH, PIN} from '../pico/setup.mjs';
import {IRQ, SETUP, TWICE} from './setup.mjs';

// Presses of the button, in cycles of about 48 MHz: held at 0.2 s and let go at 0.4 s, held at 0.8 s and let go at 1 s.
export const PRESSES = [[9600000, true], [19200000, false], [38400000, true], [48000000, false]];
// The part of main.s that lets pin 15 interrupt core 0 when it falls, with the handler at `label`.
export const PIN_IRQ = (label, a = 't0', b = 't1', bits = '1 << 30', what = 'falls') => `    la ${a}, ${label}
    csrw mtvec, ${a}
    li ${a}, 0x4002824c # INTE1
    li ${b}, ${bits} # pin 15 ${what}
    sw ${b}, 0(${a})
    li ${b}, 0x00200001 # IRQ 21
    csrs 0xbe0, ${b} # meiea
    li ${b}, 0x800 # pins, bit 11
    csrs mie, ${b}
    csrsi mstatus, 8 # MIE, bit 3
sleep:
    wfi
    j sleep
`;

export default {
  id: 'button-interrupt',
  title: 'A button that interrupts',
  objective: 'Let a press of the button on pin 15 interrupt the core, and clear the press in the handler.',
  intro: [
    'In chapter 23 the core read the button again and again. With an interrupt, it can sleep until someone presses the button.',
    'IO_BANK0 sees each change of a pin. It keeps 4 bits for each pin: the pin is low, the pin is high, the pin fell, the pin rose. For pin 15 those are bits 28 to 31 of INTR1, at 0x40028234. Bit 30 says the pin fell, as it does when someone presses a button to ground.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${PIN_IRQ('press')}.balign 4
press:
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x28(t0) # OUT_XOR
    li t0, 0x40028234 # INTR1
    li t1, 1 << 30 # pin 15 fell
    sw t1, 0(t0)
    mret
${SETUP}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  board: {time: true, button: true, presses: PRESSES},
  csrs: ['mtvec', 'mepc', 'mcause', 'mie', 'mip', 'mstatus'],
  question: {
    file: 'main.s', line: 25, until: 'end',
    text: 'Line 25 clears the bit that says pin 15 fell. If it were not there, what would the LED do after the first press?',
    choices: [
      {value: 'A', label: 'Flip again and again', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The bit would stay on, so the interrupt would come again as soon as `mret` returns. The LED would flicker for ever.'},
      {value: 'B', label: 'Flip once, and wait for the next press',
        mistake: 'An interrupt comes once',
        head: 'You chose B, but the interrupt would come again at once.',
        text: 'The interrupt comes while the bit is on. Only a store of 1 at that bit clears it, so without line 25 it would come again and again.'},
      {value: 'C', label: 'Stay off',
        mistake: 'The handler would not run',
        head: 'You chose C, but the handler would run, and flip the LED.',
        text: 'The first press brings the interrupt, and the handler flips the LED. Without line 25 the bit stays on, so it comes again at once.'},
    ],
    none: {head: 'The LED would flip again and again, as in A.', text: 'Line 25 clears the bit, so the interrupt waits for the next press.'},
  },
  run: 'Choose Run. The page presses the button twice during the run, and the panel shows how often the LED changed.',
  follow: 'Choose Step until the core sleeps in its `wfi` on line 16. Then choose Hold the button in the panel, and Step again.',
  why: [
    'Lines 7 to 9 set bit 30 of PROC0_INTE1, the enables of core 0. So the fall of pin 15 makes the interrupt of IO_BANK0, which is IRQ 21 of the RP2350. IRQ is short for interrupt request.',
    'The cores of the RP2350, called Hazard3, have their own register for such numbers at 0xbe0. Its name `meiea` is short for machine external interrupt enable array, and the assembler does not know it.',
    'Bits 0 to 4 of the number in line 10 choose 16 interrupts: 1 means numbers 16 to 31. Bit 21 of the number enables the one 5 places on, number 21.',
    'For interrupts from outside the core, line 13 sets bit 11 of `mie` too. The handler then comes with the top bit and 11 in `mcause` each time.',
    {head: 'Clear the cause'},
    'The handler flips the LED. Then lines 23 to 25 store 1 at bit 30 of INTR1, which clears it, so the interrupt waits for the next press.',
    'A real button bounces: as it closes, it may join and part a few times. Then the LED may flip more than once for one press. The button of the page does not bounce.',
  ],
  tries: ['Delete line 25, and run again. How often does the LED change now?'],
  takeaway: 'Bit 30 of PROC0_INTE1 and IRQ 21 in `meiea` let a fall of pin 15 interrupt core 0. The handler clears the fall with a store of 1 at bit 30 of INTR1.',
  fix: {
    goal: ['The LED should flip each time someone presses the button, at the moment of the press. Now it flips when the button is let go. Mend it.',
      'The page presses the button twice, and looks at the LED in between.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${PIN_IRQ('flip', 'a0', 'a1', '1 << 31', 'rises')}.balign 4
flip:
    li a0, 0xd0000000 # SIO
    li a1, 1 << 25 # pin 25
    sw a1, 0x28(a0) # OUT_XOR
    li a0, 0x40028234 # INTR1
    li a1, 1 << 31 # pin 15 rose
    sw a1, 0(a0)
    mret
${SETUP}`,
    registers: ['a0', 'a1'],
    button: PRESSES,
    settle: 19200000,
    maxSteps: 20000,
    expect: {forever: true, board: {strayRet: false, window0: 0, window1: 1, window2: 0, window3: 1, window4: 0}},
    hints: [
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...IRQ({pins: true}),
      TWICE,
      ...BUTTON('board'),
      {phase: 'board', board: {window1: 0, window2: 1}, source: String.raw`0x4002824c[^]*1\s*<<\s*31`, text: 'The LED flips when the button is let go. Bit 31 of PROC0_INTE1 is for a rise of pin 15, and bit 30 for a fall.',
        more: 'In the main program store 1 << 30 at PROC0_INTE1. In the handler, clear bit 30 of INTR1 too.'},
      {phase: 'board', board: {window2: {atLeast: 2}}, text: 'The LED flickers after a press. The handler should clear the same bit of INTR1 that brought the interrupt, so that it waits for the next press.'},
      {phase: 'board', board: {window1: {atLeast: 2}}, text: 'The LED flips more than once for a press. The handler should clear bit 30 of INTR1, at 0x40028234, with a store of 1 there.'},
      {phase: 'board', board: {window1: 0, traps: {atLeast: 1}}, text: 'The press brings the interrupt, but the LED does not flip. The handler should flip bit 25 with a store at 0x28 past SIO.'},
      {phase: 'board', board: {window1: 0}, text: 'The LED does not flip when the button is pressed. A press makes pin 15 fall, which is bit 30 in PROC0_INTE1 and in INTR1.'},
      {phase: 'board', text: 'The LED should flip once at each press, and not when the button is let go. Use bit 30 for pin 15, in PROC0_INTE1 and in INTR1.'},
      CRASH,
    ],
    general: 'A press makes pin 15 fall, which is bit 30. Use 1 << 30 at PROC0_INTE1, and to clear INTR1 in the handler.',
    solution: {change: [['    li a1, 1 << 31 # pin 15 rises\n', '    li a1, 1 << 30 # pin 15 falls\n'], ['    li a1, 1 << 31 # pin 15 rose\n', '    li a1, 1 << 30 # pin 15 fell\n']], why: 'Bit 30 is the fall of pin 15, so the interrupt comes when the button is pressed, and the handler clears it.'},
    pass: 'The LED flips at each press of the button, and not when it is let go.',
  },
};
