// SPDX-License-Identifier: MIT
import {asm} from '../system.mjs';
import {BUTTON, CRASH, PIN} from '../pico/setup.mjs';
import {FAULT, IRQ, SETUP, STORM, TWICE, WRONG_WAY} from './setup.mjs';

// The main program: both interrupts to the handler at `label`, with the blink's time in s0.
const MAIN = (label, a = 't0', b = 't1') => `    la ${a}, ${label}
    csrw mtvec, ${a}
    li s0, 500000 # blink time
    li ${a}, 0xd0000000 # SIO
    sw x0, 0x1bc(${a}) # MTIMECMPH
    sw s0, 0x1b8(${a}) # MTIMECMP
    li ${a}, 0x4002824c # INTE1
    li ${b}, 1 << 30 # pin 15 falls
    sw ${b}, 0(${a})
    li ${b}, 0x00200001 # IRQ 21
    csrs 0xbe0, ${b} # meiea
    li ${b}, 0x880 # timer and pins
    csrs mie, ${b}
    csrsi mstatus, 8 # MIE, bit 3
sleep:
    wfi
    j sleep
`;
// The two parts of the handler after the test of mcause: the timer's, at `timer`, and the pin's.
const TIMER = (a, b) => `    li ${a}, 0xd0000000 # SIO
    li ${b}, 1 << 25 # pin 25
    sw ${b}, 0x28(${a}) # OUT_XOR
    lw ${b}, 0x1b8(${a}) # MTIMECMP
    add ${b}, ${b}, s0
    sw ${b}, 0x1b8(${a}) # MTIMECMP
    mret
`;
const PRESS = (a, b) => `    srli s0, s0, 1 # halve it
    li ${a}, 0x40028234 # INTR1
    li ${b}, 1 << 30 # pin 15 fell
    sw ${b}, 0(${a})
    mret
`;
// One press at 0.3 seconds.
const ONE_PRESS = [[14400000, true], [19200000, false]];

export default {
  id: 'which-interrupt',
  title: 'Which interrupt came',
  objective: 'Let the timer and the button share one handler, which reads `mcause` to tell them apart.',
  intro: [
    'A core has one `mtvec` for its traps, so the timer and the button come to the same handler. The handler reads `mcause` to know which one came.',
    'Here the timer blinks the LED, and a press of the button halves the time of the blink. The register `s0` keeps that time, and nothing else changes it.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${MAIN('handler')}.balign 4
handler:
    csrr t0, mcause
    li t1, 0x80000007 # the timer
    beq t0, t1, timer
${PRESS('t0', 't1')}timer:
${TIMER('t0', 't1')}${SETUP}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 's0'],
  hex: true,
  endless: true,
  board: {time: true, button: true, presses: ONE_PRESS},
  csrs: ['mepc', 'mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
  runTo: {line: 27, file: 'main.s', label: 'Run to line 27'},
  question: {
    // Run stops after line 27. Step 3 is done once Step has come to the timer's part of the handler.
    file: 'main.s', line: 27, until: 35,
    text: 'The page presses the button at about 0.3 seconds, before the timer is due. What does `t0` hold when Run stops after line 27?',
    choices: [
      {value: 'A', label: '0x8000000b', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The top bit says interrupt, and 11, 0xb, is an interrupt from outside the core. Here that is IO_BANK0, for the button.'},
      {value: 'B', label: '0x80000007',
        mistake: 'Every interrupt has cause 7',
        head: 'You chose B, but 7 is the timer\u2019s cause.',
        text: 'The timer is not due until 500000 ticks. The button\u2019s interrupt comes from outside the core, which is cause 11, 0xb.'},
      {value: 'C', label: '0x80000015',
        mistake: 'mcause has the number of the IRQ',
        head: 'You chose C, but `mcause` holds 11, not 21.',
        text: 'IRQ 21 is the number that `meiea` enables. The core sees all of them as one cause, 11, and `meipa` says which ones wait.'},
    ],
    none: {head: 'The register `t0` holds 0x8000000b, as in A.', text: 'An interrupt from outside the core has cause 11.'},
  },
  run: 'Choose Run to line 27. The page presses the button at about 0.3 seconds.',
  follow: 'Choose Step until the timer\u2019s interrupt comes, at about 0.5 seconds. Step starts the program again, without a press, so the handler goes on at `timer` this time.',
  why: [
    'Line 24 copies `mcause` into `t0` for the test. Line 26 goes to `timer` when it is the timer\u2019s interrupt, with the top bit and 7.',
    'Otherwise it was the button. Line 27 shifts `s0` right by 1, which halves it, and lines 28 to 30 clear the press in INTR1.',
    'The timer\u2019s part flips the LED and moves MTIMECMP on by `s0` ticks. After the press, the blink is twice as fast.',
    {head: 'One handler, several causes'},
    'Hazard3 can also go to a different place for each cause: with bit 0 of `mtvec` on, an interrupt goes 4 bytes on for each number of its cause. One handler that reads `mcause` is often simpler.',
    'Both parts of the handler change `t0` and `t1` as they go. Here the main program only sleeps, so it loses nothing. Chapter 22 shows how a handler saves the registers that it uses.',
  ],
  tries: ['Choose Hold the button and let it go a few times between Steps. How small does `s0` get?'],
  takeaway: 'One handler can serve several interrupts. It reads `mcause` for the cause: the top bit and 7 for the timer, and the top bit and 11 for a pin.',
  fix: {
    goal: ['The LED should blink every half second, and twice as fast after the button is pressed. Now it never blinks. Mend the handler.',
      'The page presses the button once, after about 2.6 seconds.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
${MAIN('handler', 'a0', 'a1')}.balign 4
handler:
    csrr a0, mcause
    li a1, 7 # the timer
    beq a0, a1, timer
${PRESS('a0', 'a1')}timer:
${TIMER('a0', 'a1')}${SETUP}`,
    registers: ['a0', 's0'],
    button: [[124800000, true], [129600000, false]],
    settle: 120000000,
    maxSteps: 20000,
    expect: {forever: true, board: {window0: {atLeast: 4, atMost: 6}, window1: 0, window2: {atLeast: 8, atMost: 12}}},
    hints: [
      PIN.reset, PIN.sio, PIN.iso, PIN.oe,
      ...IRQ({timer: true, pins: true}),
      ...BUTTON('board'),
      {phase: 'board', board: {window0: 0}, source: String.raw`\bli\s+a1\s*,\s*(?:0x)?7\b`, text: 'The handler takes the timer\u2019s interrupt for the button\u2019s, so it halves `s0` and never flips the LED. For an interrupt, `mcause` also has its top bit on.',
        more: 'Compare `a0` with 0x80000007 in place of 7.'},
      ...FAULT,
      ...WRONG_WAY,
      TWICE,
      {phase: 'board', board: {window0: 0}, text: 'The LED never flips. When `mcause` holds 0x80000007 the handler should go to `timer` and flip bit 25 with a store at 0x28 past SIO.'},
      {phase: 'board', board: {window0: {atLeast: 1, atMost: 3}}, text: 'The LED flips too seldom before the press. Each time the timer comes, its part should move MTIMECMP on by `s0` from where it was.'},
      {phase: 'board', board: {window2: {atMost: 7}}, text: 'After the press, the blink should be twice as fast. A press should halve `s0` and the timer\u2019s part should move MTIMECMP on by `s0` ticks each time.'},
      {phase: 'board', board: {window2: {atLeast: 13}}, text: 'After the press, the blink is more than twice as fast. A press should halve `s0` once, with a shift right by 1.'},
      ...STORM('Each time the timer comes, its part should move MTIMECMP on by the blink time in `s0` from where it was.'),
      {phase: 'board', board: {window1: {atLeast: 1}}, text: 'The LED changes at the press. The button\u2019s part should only halve `s0` and clear INTR1, and end with `mret` before the timer\u2019s part.'},
      {phase: 'board', text: 'The LED should flip every half second, and every quarter second after the press. The handler tells the two apart by `mcause` and its top bit.'},
      CRASH,
    ],
    general: 'For the timer\u2019s interrupt, `mcause` holds 0x80000007: the top bit says interrupt, and 7 is the timer. Compare with that number.',
    solution: {change: [['    li a1, 7 # the timer\n', '    li a1, 0x80000007 # the timer\n']], why: 'With the top bit, the comparison matches the timer\u2019s interrupt, so the handler flips the LED then.'},
    pass: 'The LED blinks every half second, and every quarter second after the press.',
  },
};
