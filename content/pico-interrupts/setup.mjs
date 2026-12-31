// SPDX-License-Identifier: MIT
// The set-up that the chapter's programs share, as a second file `setup.s`. As in chapter 23, `setup` lets SIO drive
// pin 25, the LED, and makes it an output. With the button, pin 15's pad lets the input in and pulls the pin up.
// With the tick, it starts the tick of the RISC-V cores in TICKS (0x40108000): one tick each 12 cycles of clk_ref,
// about a microsecond, so that SIO's MTIME counts it. The boot ROM has released IO_BANK0 and PADS_BANK0 from reset
// (chapter 23 shows how), so this set-up does not release them again, and the programs stay short.

const LED = `    # Pin 25: SIO (5), no ISO
    li t0, 0x40028000 # IO_BANK0
    li t1, 5
    sw t1, 0xcc(t0) # GPIO25_CTRL
    li t0, 0x4003b000 # clear
    li t1, 0x100 # ISO
    sw t1, 0x68(t0) # GPIO25
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25
    sw t1, 0x38(t0) # OE_SET
`;
const BUTTON = `    # Pin 15's pad: in, pulled up
    li t0, 0x40038000 # PADS
    li t1, 0x48 # IE, PUE
    sw t1, 0x40(t0) # GPIO15
`;
// The tick: 12 cycles of clk_ref each, then on.
export const TICK = `    li t0, 0x40108000 # TICKS
    li t1, 12
    sw t1, 0x40(t0) # CYCLES
    li t1, 1
    sw t1, 0x3c(t0) # CTRL
`;
const file = (head, lines) => `#file setup.s
${head}
.text
.globl setup
setup:
${lines}    ret
`;
// Without the tick, for the lesson that starts it in the main program.
export const SETUP_PINS = file('# Pin 25 for the LED, an output.', LED);
// The LED and the tick, without the button.
export const SETUP_TICK = file('# Pin 25 for the LED, and the\n# tick of about 1 microsecond.', LED + '    # The RISC-V tick\n' + TICK);
export const SETUP = file('# Pin 25 for the LED, pin 15 for\n# the button, and the tick.', LED + BUTTON + '    # The RISC-V tick\n' + TICK);

// Hints for the set-up of interrupts, from what the model of the board saw. A page puts the ones it needs before its
// own. `timer` and `pins` say which interrupts the program uses, and `armed` that the program sets MTIMECMP at the start. Each holds for the program that comes to sleep for ever
// (phase `ended`) and for the one that runs on (phase `board`). The hints of the pins hold only when no press came:
// a part that stores through a register still holding INTR1's address can turn PROC0_INTE1 off after a press.
const both = hint => [{...hint, phase: 'ended'}, {...hint, phase: 'board'}];
export function IRQ({timer = false, pins = false, armed = true} = {}) {
  return [
    {phase: 'board', board: {traps: 0}, source: String.raw`^(?![^]*\bwfi\b)`, text: 'The main program goes round without any `wfi` in its loop. A board would still take the interrupts, but the page runs only so many instructions. Let the core sleep with `wfi` in its loop.'},
    {phase: 'board', source: String.raw`\bwfi\s*\n\s*\.balign`, text: 'After its `wfi` the main program runs on into the handler. Keep the jump back to `sleep` after the `wfi` there.'},
    {phase: 'board', board: {strayRet: true}, source: String.raw`^(?:(?!#file setup\.s)[^])*\n\s*ret\b`, text: 'A part of the handler ends with `ret` and goes back to the address in `ra` then. A handler goes back with `mret` to the address in `mepc` instead.'},
    {phase: 'board', source: String.raw`^(?![^]*\bmret\b)`, text: 'The handler has no `mret` at its end. Only `mret` goes back to the address in `mepc` and lets interrupts come again.'},
    {phase: 'crash', board: {mtvec: 0, traps: {atLeast: 1}}, text: 'The register `mtvec` holds 0, so the interrupt went to address 0, where there is no program. Put the handler\u2019s address in `mtvec` with `csrw` first.'},
    ...both({board: {lost: true}, text: 'The core took a trap at an address with no program, again and again. The register `mtvec` should hold the address of the handler, from `la` with its label.'}),
    ...both({board: {mtvecLow: {atLeast: 1}}, text: 'The low 2 bits of `mtvec` are not 0, and they choose its mode. Store the handler\u2019s address as it is, with a line `.balign` with 4 before its label.'}),
    ...both({board: {masked: true, traps: {atMost: 499}}, text: 'After an interrupt, bit 3 of `mstatus` stays off, so no other interrupt reaches the handler. A part of the handler goes on without `mret` at its end.',
      more: 'Only `mret` turns the bit on again. End each part of the handler with it.'}),
    // A handler that waits in a loop of its own: the check stops in it, long after its trap.
    ...both({board: {handlerSteps: {atLeast: 2000}, traps: {atMost: 499}}, text: `The handler still runs when the page stops, long after its interrupt came. A handler should not wait in a loop: end each part with \`mret\` soon${timer ? ', and let the timer\u2019s interrupt do the waiting' : ''}.`}),
    ...both({board: {enabled: 0}, text: 'Bit 3 of `mstatus` is off, so no interrupt goes to the handler, though one may wake the `wfi` there. Set the bit with `csrsi` at the end of the set-up.'}),
    ...(timer ? [
      ...both({board: {mie: 0}, text: 'No bit of `mie` is on, so no interrupt can wake the core from its `wfi` or reach the handler. Bit 7 lets the timer in.'}),
      ...both({board: {ticking: false, tickOn: 1}, text: 'The tick is on, but its number of cycles is 0, so MTIME never counts. Does `setup` still store 12 at 0x40 past TICKS?'}),
      ...both({board: {tickCycles: {atLeast: 1, atMost: 11}}, text: 'The tick is faster than it should be, because `RISCV_CYCLES` holds fewer than 12 cycles. Does `setup` still store 12 at 0x40 past TICKS?'}),
      ...both({board: {tickCycles: {atLeast: 13}}, text: 'The tick is slower than it should be, because `RISCV_CYCLES` holds more than 12 cycles. Does `setup` still store 12 at 0x40 past TICKS?'}),
      ...both({board: {ticking: false}, text: 'MTIME does not count, so the timer is never due. Does `setup` still start the tick?'}),
      ...both({board: {cmphigh: 0xffffffff}, text: 'The high half of MTIMECMP holds 0xffffffff, so the timer is never due. It should hold 0, at 0x1bc past SIO, and only the low half at 0x1b8 should change.'}),
      ...armed ? both({board: {cmplow: 0xffffffff, timerTraps: 0}, text: 'The low half of MTIMECMP holds 0xffffffff, so the timer is not due for more than an hour. Store the time of the first interrupt there, at 0x1b8 past SIO.'}) : [],
    ] : []),
    ...(pins ? [
      // A level of pin 15 (bits 28 and 29) brings an interrupt for as long as it lasts, and no store to INTR1 clears it.
      ...both({board: {level15: true}, text: 'A level bit of PROC0_INTE1, 28 or 29, brings an interrupt for as long as pin 15 stays low or high. No store to INTR1 clears it, so use bit 30, the fall of the pin.'}),
      ...both({board: {mie: timer ? 0x80 : {atMost: 0x7ff}, pinTraps: 0}, text: 'Bit 11 of `mie` is off, so a pin\u2019s interrupt cannot wake the core or reach the handler. Set it with 0x800.'}),
      ...both({board: {inte15: false, pinTraps: 0}, text: 'No bit of pin 15 is on in PROC0_INTE1, at 0x4002824c, so a press brings no interrupt. Its fall is bit 30.'}),
      ...both({board: {meiea21: false, pinTraps: 0}, text: 'IRQ 21, the interrupt of IO_BANK0, is not on in `meiea` at 0xbe0. The number 0x00200001 chooses the IRQs 16 to 31, and sets the bit of 21 among them.'}),
    ] : []),
    {phase: 'ended', text: `The core sleeps in its \`wfi\` for ever, because no interrupt can come to wake it. Look again at the set-up of ${timer && pins ? 'MTIMECMP, PROC0_INTE1 and `mie` in it' : timer ? 'MTIMECMP and `mie` in it' : 'PROC0_INTE1, `meiea` and `mie` in it'}.`},
  ];
}

// The hint for a cause compared without the top bit of `mcause`: the register that `csrr` read from `mcause`, and a
// `li` of 7 or 11, before or after it, go to a `beq` or `bne` either way round. No line between them writes either
// register (a branch or a store writes none), so a handler that masks or shifts the cause first is right and does not match.
export const CAUSE = {phase: 'board', source: String.raw`\bcsrr\s+(\w+)\s*,\s*mcause\s*\n(?:(?!\s*(?!b\w*\s|j\s|s[bhw]\s)\w+\s+(?:\1)\b)[^\n]*\n)*?\s*li\s+(\w+)\s*,\s*(?:7|0x7|11|0xb)\s*\n(?:(?!\s*(?!b\w*\s|j\s|s[bhw]\s)\w+\s+(?:\1|\2)\b)[^\n]*\n)*?\s*b(?:eq|ne)\s+(?:\1\s*,\s*\2|\2\s*,\s*\1)\b|\bli\s+(\w+)\s*,\s*(?:7|0x7|11|0xb)\s*\n(?:(?!\s*(?!b\w*\s|j\s|s[bhw]\s)\w+\s+(?:\3)\b)[^\n]*\n)*?\s*csrr\s+(\w+)\s*,\s*mcause\s*\n(?:(?!\s*(?!b\w*\s|j\s|s[bhw]\s)\w+\s+(?:\3|\4)\b)[^\n]*\n)*?\s*b(?:eq|ne)\s+(?:\3\s*,\s*\4|\4\s*,\s*\3)\b`,
  text: 'The handler takes one cause for the other. For an interrupt, `mcause` also has its top bit on. So the timer\u2019s cause is 0x80000007, and the button\u2019s 0x8000000b.'};

// The hint for an LED that one interrupt changes twice: the second change undoes the first, so the LED looks still.
export const TWICE = {phase: 'board', board: {twice: true}, text: 'The handler changes the LED twice in one interrupt, so the second change undoes the first. Each part should change the LED once at most.'};

// The hints for a fault after `mtvec` is set: its trap goes to the handler too, again and again. The likely one is a
// load or store through the register that `csrr` filled with `mcause`.
export const FAULT = [
  {phase: 'board', board: {faults: {atLeast: 1}, faultCause: {atLeast: 4, atMost: 7}}, text: 'A load or store faults, and its trap goes to the handler again and again. Does each part put the right address in its register, after `csrr` put `mcause` there?'},
  {phase: 'board', board: {faults: {atLeast: 1}}, text: 'An instruction faults, and its trap goes to the handler again and again. Look at each line of the handler after the test of `mcause` there.'},
];

// The hints for a handler that goes the wrong way, from what each cause's handler stored: a part with no `mret` that
// runs on into `setup` and its `ret`, the timer's interrupt that runs the button's part, and a press that never does.
export const WRONG_WAY = [
  {phase: 'board', board: {strayRet: true}, text: 'A part of the handler has no `mret` at its end, so it runs on into `setup.s` and goes back into the main program. End each part with `mret` there.'},
  {phase: 'board', board: {timerRunsOn: true}, text: 'The timer\u2019s interrupt moves MTIMECMP and then runs on into the button\u2019s part. Does the timer\u2019s part end with `mret` there?'},
  {phase: 'board', board: {timerTraps: {atLeast: 1}, timerMoves: false, timerClears: true}, text: 'The timer\u2019s interrupt runs the button\u2019s part: it clears INTR1 and never moves MTIMECMP. Look again at the branch after the test of `mcause` there.'},
  // A handler with no test of the cause: the timer's interrupt runs both parts, so it moves MTIMECMP and clears INTR1.
  {phase: 'board', board: {timerTraps: {atLeast: 1}, timerMoves: true, timerClears: true}, text: 'The timer\u2019s interrupt also runs the button\u2019s part, which clears INTR1. Read `mcause` first, and run that part only for 0x8000000b.'},
  {phase: 'board', board: {pinTraps: {atLeast: 1}, pinClears: false}, source: String.raw`0x40028234[^]*\bsw\s+\w+\s*,\s*0\(|\bsw\s+\w+\s*,\s*0x234\(`, text: 'A press never clears its bit in INTR1. Does the branch after the test of `mcause` send it to the button\u2019s part, and does that part store at 0x40028234?'},
];

// Hints for an interrupt that comes again and again, so that the check runs out of instructions: a timer that is still
// due after `mret`, or a press that is not cleared. `timer` says what the timer's part should do with MTIMECMP.
export const STORM = timer => [
  {phase: 'board', board: {traps: {atLeast: 500}, pinDue: true}, source: String.raw`^(?![^]*0x40028234[^]*\bsw\s+\w+\s*,\s*0\()(?![^]*\bsw\s+\w+\s*,\s*0x234\()`,
    text: 'The press\u2019s interrupt comes again and again, because its bit in INTR1 stays on. In the button\u2019s part, store bit 30 at INTR1, 0x40028234, to clear it.'},
  {phase: 'board', board: {traps: {atLeast: 500}, pinDue: true}, text: 'The press\u2019s interrupt comes again and again, because its bit in INTR1 stays on. Does the button\u2019s part store bit 30 at 0x40028234, which clears the fall of pin 15?'},
  {phase: 'board', board: {traps: {atLeast: 500}, timerDue: true}, text: `The timer\u2019s interrupt comes again and again, because it is still due after \`mret\` each time. ${timer}`},
  {phase: 'board', board: {traps: {atLeast: 500}}, text: 'An interrupt comes again and again, so the page ran out of instructions. Each part of the handler should clear its cause before its `mret` there.'},
];
