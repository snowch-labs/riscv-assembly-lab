// SPDX-License-Identifier: MIT
// The project of Part 8. A reaction game on the Pico 2: the LED lights after half a second, and the player presses
// the button as fast as they can. The program measures the time in ticks of MTIME, about microseconds. It counts the
// presses that come too early, and then plays round after round and keeps the best time. One program goes through
// all the steps: each step begins with the program that passed the step before. The programs run on the page's model
// of the board (src/pico.mjs), as in chapter 23.
import {asm} from '../system.mjs';
import {BUTTON, CRASH, FAULT, IRQ, PIN, SETUP} from '../pico/setup.mjs';

// Times in cycles of the board, about 48 MHz: a second is 48000000 cycles, and 1000000 ticks of MTIME.
const S = seconds => Math.round(seconds * 48000000);
const press = (at, length = 0.1) => [[S(at), true], [S(at + length), false]];
// The page's presses. Step 2: one press at 0.8 s, 0.3 s after the light. Step 3: a press too early at 0.2 s first.
// Step 4: three rounds, the lights at 0.5, 1.3 and 2.0 s and the presses at 0.8, 1.5 and 2.4 s.
const ONE = press(0.8), EARLY = [...press(0.2), ...press(0.8)], ROUNDS = [...press(0.8), ...press(1.5), ...press(2.4)];
// A check of presses watches the board for this long after the last change, about 0.1 s.
const SETTLE = S(0.1);
// The time of a press, as the handler reads it, is a few ticks after the press. A tick is 48 cycles.
const near = ticks => ({atLeast: ticks - 20, atMost: ticks + 200});

const START = `#file main.s
.text
.globl _start
_start:
    call setup
`;
const REGISTERS = `    li s0, 0 # time of the light
    li s1, 0 # reaction, in ticks
`;
const MORE = `    li s2, -1 # best time
    li s3, 0 # early presses
    li s4, 0 # rounds
`;
// The handler's address in mtvec.
const VECTOR = `    la t0, handler
    csrw mtvec, t0
`;
// The light is due at 500000 ticks, about half a second.
const DUE = `    li t0, 0xd0000000 # SIO
    sw x0, 0x1bc(t0) # high half
    li t1, 500000
    sw t1, 0x1b8(t0) # MTIMECMP
`;
const PINS = `    li t0, 0x4002824c # INTE1
    li t1, 1 << 30 # pin 15 falls
    sw t1, 0(t0)
    li t1, 0x00200001 # IRQ 21
    csrs 0xbe0, t1 # meiea
`;
const ON = bits => `    li t1, ${bits}
    csrs mie, t1
    csrsi mstatus, 8 # MIE, bit 3
`;
const SLEEP = `sleep:
    wfi
    j sleep
`;
// The timer's part: the LED on, the time in s0, and the timer off. With the high half of MTIMECMP at 0, 0xffffffff is more than an hour away.
const LIGHT = `    li t0, 0xd0000000 # SIO
    li t1, 1 << 25 # pin 25
    sw t1, 0x18(t0) # sets
    lw s0, 0x1b0(t0) # MTIME
    li t1, -1
    sw t1, 0x1b8(t0) # MTIMECMP
    mret
`;
// The first lines of the handler with both interrupts: which one came.
const WHICH = `    csrr t0, mcause
    li t1, 0x80000007 # the timer
    beq t0, t1, light
`;
// The press: clear it in INTR1 first.
const CLEAR = `    li t0, 0x40028234 # INTR1
    li t1, 1 << 30 # pin 15 fell
    sw t1, 0(t0)
`;
const EARLY_TEST = `    beq s0, x0, early
`;
// The reaction: MTIME now, less the time of the light. Then the LED off, and s0 back to 0.
const MEASURE = `    li t0, 0xd0000000 # SIO
    lw t1, 0x1b0(t0) # MTIME
    sub s1, t1, s0
    li t2, 1 << 25 # pin 25
    sw t2, 0x20(t0) # clears
    li s0, 0
`;
const ROUND = `    addi s4, s4, 1
    bgeu s1, s2, slower
    mv s2, s1
slower:
    li t2, 500000
    add t1, t1, t2
    sw t1, 0x1b8(t0) # MTIMECMP
`;
const EARLY_PART = `early:
    addi s3, s3, 1
    mret
`;

const ONE_ANSWER = `${START}${REGISTERS}${VECTOR}${DUE}${ON('0x80 # timer, bit 7')}${SLEEP}.balign 4
handler:
${LIGHT}${SETUP}`;
const TWO_ANSWER = `${START}${REGISTERS}${VECTOR}${DUE}${PINS}${ON('0x880 # timer and pins')}${SLEEP}.balign 4
handler:
${WHICH}${CLEAR}${MEASURE}    mret
light:
${LIGHT}${SETUP}`;
const THREE_ANSWER = TWO_ANSWER.replace('    li s1, 0 # reaction, in ticks\n', '    li s1, 0 # reaction, in ticks\n    li s3, 0 # early presses\n')
  .replace(`${CLEAR}${MEASURE}    mret\n`, `${CLEAR}${EARLY_TEST}${MEASURE}    mret\n${EARLY_PART}`);
const FOUR_ANSWER = TWO_ANSWER.replace(REGISTERS, REGISTERS + MORE).replace(`${CLEAR}${MEASURE}    mret\n`, `${CLEAR}${EARLY_TEST}${MEASURE}${ROUND}    mret\n${EARLY_PART}`);

const GIVEN = asm`
${START}${REGISTERS}
    # Set up the timer here

${SLEEP}.balign 4
handler:
    # Your handler here
${SETUP}`;

// Hints on the set-up, from what the model of the board saw: the LED's pin, the tick and the interrupts. A check
// looks at the registers before the board, so the same hints come first in the phase `registers` too.
const SET_UP = (phase, which) => [PIN.reset, PIN.sio, PIN.iso, PIN.oe, ...IRQ({...which, armed: false}).filter(item => item.phase === 'board')].map(item => ({...item, phase}));
// A trap while `mtvec` is 0 stops the board.
const NO_VECTOR = IRQ().filter(item => item.phase === 'crash');
const EMPTY = text => [
  {phase: 'registers', source: String.raw`handler:\s*#file`, text},
  {phase: 'crash', source: String.raw`handler:\s*#file`, text},
];
// The timer's interrupt went to the press's part: the LED never came on.
const WRONG_WAY = ['registers', 'board'].map(phase => ({phase, board: {changes: 0, timerTraps: {atLeast: 10}}, source: String.raw`0x18\(`,
  text: 'The LED never comes on, so the timer\u2019s interrupt went to the press\u2019s part. Does the handler test `mcause` for 0x80000007, and go to `light` only then?'}));
// The LED never came on, and only the press came: the timer was never due.
const NEVER = ['registers'].map(phase => ({phase, board: {changes: 0, traps: {atMost: 9}},
  text: 'The LED never comes on, because the timer\u2019s interrupt never came. Look again at the set-up of MTIMECMP and `mie` in the main program.'}));
// A press that is not cleared in INTR1 comes again as soon as the handler goes back.
const AGAIN = ['registers', 'board'].flatMap(phase => [
  {phase, board: {pinTraps: {atLeast: 10}, changes: {atLeast: 1}}, source: String.raw`^(?![^]*0x40028234[^]*\bsw\s+\w+\s*,\s*0\()`,
    text: 'The press\u2019s interrupt comes again and again, because its bit in INTR1 stays on. In the press\u2019s part, store bit 30 at INTR1, 0x40028234, to clear it.'},
  {phase, board: {pinTraps: {atLeast: 10}, changes: {atLeast: 1}},
    text: 'The press\u2019s interrupt comes again and again, so its bit in INTR1 stays on. Does the press reach its own part, and does that part clear bit 30 of INTR1?'},
]);
const LIGHT_HINTS = [
  {phase: 'registers', board: {led: false, changes: 0}, source: String.raw`^(?![^]*0x18\()`, text: 'The LED never comes on. In the timer\u2019s part, store bit 25 at 0x18 past SIO, which sets output bits.'},
  {phase: 'board', board: {led: false, changes: 0}, source: String.raw`^(?![^]*0x18\()`, text: 'The LED never comes on. In the timer\u2019s part, store bit 25 at 0x18 past SIO, which sets output bits.'},
];
// The LED stays on after the press.
const LED_OFF = [
  {phase: 'board', board: {led: true, changes: 1}, source: String.raw`^(?![^]*0x20\()`, text: 'The LED stays on after the press. In the press\u2019s part, store bit 25 at 0x20 past SIO, which clears output bits.'},
  {phase: 'board', board: {led: true, changes: 1}, text: 'The LED stays on after the press. Does the handler go to `light` only for 0x80000007, and does the press\u2019s part store bit 25 at 0x20 past SIO?'},
  {phase: 'registers', board: {led: true, changes: 1}, source: String.raw`^(?![^]*0x20\()`, text: 'The LED stays on after the press. In the press\u2019s part, store bit 25 at 0x20 past SIO, which clears output bits.'},
  {phase: 'registers', board: {led: true, changes: 1}, text: 'The LED stays on after the press. Does the handler go to `light` only for 0x80000007, and does the press\u2019s part store bit 25 at 0x20 past SIO?'},
];
// Every press counted as early, and the LED stayed on: `s0` was never set at the light.
const UNSET = {phase: 'registers', wrong: ['s3', 's4'], board: {led: true, changes: 1}, source: String.raw`^(?![^]*\blw\s+s0\s*,\s*0x1b0\()`,
  text: 'Every press counted as early, and the LED stayed on after the light. The timer\u2019s part should load MTIME into `s0` when it lights the LED.'};
// A fault once `mtvec` is set: its trap goes to the handler again and again, and the board then looks like a wrong way.
// A check looks at the registers first, so the hints of the interrupts come in both phases. Step 1's handler has no
// test of `mcause`, so its own words speak of any load or store, in the set-up or the handler.
const FAULTS = ['registers', 'board'].flatMap(phase => FAULT.map(item => ({...item, phase})));
// A store can fault once, through a register that still holds the handler's address. The handler then puts SIO in `t0`,
// and the return runs the store again. So the trap does not come again and again.
const FAULTS_ONE = ['registers', 'board'].flatMap(phase => [
  {phase, board: {faults: {atLeast: 1, atMost: 9}, faultCause: {atLeast: 4, atMost: 7}}, text: 'A load or store faults once, and its trap runs the handler as if the timer came. Does each load and store use a register that holds an address, such as SIO?'},
  {phase, board: {faults: {atLeast: 1}, faultCause: {atLeast: 4, atMost: 7}}, text: 'A load or store faults, and its trap goes to the handler again and again. Does each load and store use a register that holds an address, such as SIO?'},
  {phase, board: {faults: {atLeast: 1}}, text: 'An instruction faults, and its trap goes to the handler again and again. Look at each line that runs once `mtvec` holds the handler\u2019s address.'},
]);
// A load or store of the set-up that faults once `mtvec` is set: its trap goes to the handler again and again, and
// `csrsi` never runs. The hint on bit 3 of `mstatus` would then ask for a line that is there already.
const SET_UP_FAULT = ['registers', 'board'].map(phase => ({phase, board: {faults: {atLeast: 1}, faultCause: {atLeast: 4, atMost: 7}, enabled: 0},
  text: 'A load or store faults before `csrsi` turns on interrupts, and its trap goes to the handler again and again. Does each store of the set-up use a register that holds an address, such as SIO?'}));
// The LED came on long before half a second: the press then measures from too soon. A fair round is lit for 0.4 s at most.
const SOON = {phase: 'registers', wrong: ['s1'], board: {litLongest: {atLeast: S(0.6)}},
  text: 'The LED came on long before half a second, so `s1` is too large. Does the main program store 500000 at MTIMECMP, at 0x1b8 past SIO?'};
// In step 3 such a light makes the press at 0.2 seconds look fair, and it turns the LED off after 0.2 s at most.
const SOON_EARLY = {phase: 'registers', wrong: ['s1'], board: {litLongest: {atMost: S(0.25)}},
  text: 'The LED came on long before half a second, so the press at 0.2 seconds counted as fair. Does the main program store 500000 at MTIMECMP, at 0x1b8 past SIO?'};
// Bit 31 of PROC0_INTE1 is the rise of pin 15, as a program might have it. Then the press is measured when the
// button is let go, or, with the clear still on bit 30, the rise comes again and again. A right program has no bit 31.
const RISE = ['registers', 'board'].map(phase => ({phase, source: String.raw`0x4002824c[^\n]*\n(?:[^\n]*\n)?\s*li\s+\w+\s*,\s*(?:1\s*<<\s*31|0x80000000|-2147483648)\b`,
  text: 'Bit 31 of PROC0_INTE1 is for a rise of pin 15, and bit 30 for a fall. The press is the fall, so use bit 30 in PROC0_INTE1 and in INTR1.'}));
// Other bits in PROC0_INTE1, such as 30 in place of 1 << 30: another pin's level brings an interrupt from the start,
// no store to INTR1 clears it, and the timer's interrupt never gets in.
const OTHER_PIN = ['registers', 'board'].map(phase => ({phase, board: {inte15: false, pinTraps: {atLeast: 10}, changes: 0},
  text: 'Another pin\u2019s interrupt comes again and again from the start, so the LED never comes on. PROC0_INTE1 should hold bit 30 only, the fall of pin 15.'}));
// Bit 11 of `mie` off while another bit is on, as with 0x88 in place of 0x880. The shared hint on bit 11 holds only when `mie` is 0x80.
const NO_PINS = ['registers', 'board'].map(phase => ({phase, board: {mie: {atLeast: 0x80, atMost: 0x7ff}, pinTraps: 0},
  text: 'Bit 11 of `mie` is off, so a pin\u2019s interrupt cannot wake the core or reach the handler. Set it with 0x800.'}));
// A line other than the count writes a register that counts, as `mv s3, s1` in place of `mv s2, s1`.
const WRITES = (reg, what) => ({phase: 'registers', wrong: [reg],
  source: String.raw`\n[ \t]*(?!addi[ \t]+R[ \t]*,[ \t]*R[ \t]*,[ \t]*1\b|li[ \t]+R[ \t]*,[ \t]*(?:0|x0|zero)\b|s[bhw][ \t]|b[a-z]*[ \t])[a-z]+[ \t]+R[ \t]*,`.replaceAll('R', reg),
  text: `The register \`${reg}\` should only count ${what}, but another line writes it too. Which line other than the count puts a number into \`${reg}\` by mistake?`});
// The timer's part loads or stores through `t0` before it puts SIO there, so `t0` still holds the cause. Step 1 passes
// such a part, as `t0` still holds SIO from the main program there. Its fault comes once, and the press's part mends `t0`.
const CAUSE_T0 = ['registers', 'board'].map(phase => ({phase, board: {faults: {atLeast: 1}},
  source: String.raw`(?:\blight:|\bbne[ \t]+t0[ \t]*,[ \t]*t1[ \t]*,[ \t]*\w+)[ \t]*\n(?:(?![ \t]*(?:li|la|lui|mv|addi?|lw)[ \t]+t0\b)[^\n]*\n)*?[ \t]*[ls][bhw]u?[ \t]+\w+[ \t]*,[ \t]*-?\w*\(t0\)`,
  text: 'In the timer\u2019s part, a load or store goes through `t0` while `t0` still holds the cause of the interrupt. Put SIO\u2019s address in it first, as the press\u2019s part does.'}));
// A store of the set-up that faults once and then goes through: its trap runs the press's part, which loads SIO into
// `t0`, and `mret` runs the store again. The program then passes by chance, so a step expects no fault at all.
const FAULT_ONCE = ['registers', 'board'].map(phase => ({phase, board: {faults: {atLeast: 1, atMost: 9}},
  text: 'A load or store faults once, and its trap runs the handler as if an interrupt came. Does each load and store of the set-up and of the timer\u2019s part use a register that holds SIO?'}));
// The model cannot tell a time read from MTIME from a number written in, such as 500000. A right program loads `s0`.
// Without -1, the timer's part may store another number at MTIMECMP, such as 1 << 25. That timer is beyond the check's
// time, but a real board would light the LED again after half a minute. In steps 1 to 3 the board shows it: MTIMECMP
// should end at 0xffffffff. In step 4 a press moves MTIMECMP on, so a trial with one press watches until after the next light.
const STOP_TEXT = 'The timer\u2019s part should store -1 at MTIMECMP, so that the timer never comes again by itself. Put -1 in a register with `li` first.';
const STOPPED = {phase: 'board', board: {cmplow: {atMost: 0xfffffffe}}, text: STOP_TEXT};
const LOADS = {source: String.raw`^[ \t]*(?:lw[ \t]+s0[ \t]*,|mv[ \t]+s0[ \t]*,[ \t]*(?!x0\b|zero\b)|addi[ \t]+s0[ \t]*,[ \t]*(?!x0\b|zero\b)\w+[ \t]*,[ \t]*0\b)`,
  text: 'The register `s0` should hold the time read from MTIME at the light, not a number written in. Load it with `lw` from 0x1b0 past SIO.'};
// The goal does not name the early part's label, so a learner may call it `too_early` or another name. This finds the
// label that the test of `s0` goes to, with early as the default. Each source below names it by its first group.
const EARLY_FIND = String.raw`(?=(?:[^]*?\b(?:beq[ \t]+(?:s0[ \t]*,[ \t]*(?:x0|zero)|(?:x0|zero)[ \t]*,[ \t]*s0)|beqz[ \t]+s0)[ \t]*,[ \t]*|[^]*?\n[ \t]*(?=early[ \t]*:))(\w+))`;
const EARLY_LABEL = `^${EARLY_FIND}[^]*?`;
// The goal names the timer's part `light` but a learner may call it `timer` as in the lesson that step 2's help names.
// This finds the label that the test of 0x80000007 goes to, with light as the default. Only the hint below uses it.
const TIMER_FIND = String.raw`(?=(?:[^]*?\b0x80000007[ \t]*\n[ \t]*beq[ \t]+\w+[ \t]*,[ \t]*\w+[ \t]*,[ \t]*|[^]*?\n[ \t]*(?=light[ \t]*:))(\w+))`;
// The early part with no `mret`: it runs on into the timer's part below it, which lights the LED at the early press.
// The early part's label is the first group, and the timer's the second.
const RUNS_ON = ['registers', 'board', 'again'].map(phase => ({phase, source: `^${EARLY_FIND}${TIMER_FIND}[^]*?` + String.raw`\b\1:[ \t]*\n(?:(?![ \t]*(?:mret|ret|j|jal|b[a-z]*)\b)[^\n]*\n)*?[ \t]*\2[ \t]*:`,
  text: 'The part for an early press has no `mret` at its end. So it runs on into the timer\u2019s part and lights the LED at the early press.'}));
// A line straight after `mret`, with no label above it, never runs, as with step 4's lines put below the press's `mret`.
// The hints on a part with no `mret` would then be untrue, as the part has one. A label may stand indented too.
// A line of code may also start at the left edge, as a learner on a phone may type it.
const DEAD = ['registers', 'board'].map(phase => ({phase, source: String.raw`\bmret[ \t]*(?:#[^\n]*)?\n(?:[ \t]*(?:#[^\n]*)?\n)*[ \t]*(?!#|\w+[ \t]*:)[a-z]`,
  text: 'A line comes straight after `mret` with no label above it, so it never runs. Move that line above the `mret` of its part.'}));
// 3 in place of 8 for bit 3 of `mstatus`: `csrsi` sets bits 0 and 1.
const MIE_VALUE = ['registers', 'board'].map(phase => ({phase, board: {enabled: 0}, source: String.raw`\bcsrsi[ \t]+mstatus[ \t]*,[ \t]*3\b`,
  text: 'Bit 3 of `mstatus` is still off, as the number 3 sets bits 0 and 1. Bit 3 has the value 8, so `csrsi` needs 8 and not 3.'}));
// The last part of the handler with no `mret`: it runs on into `setup`, whose `ret` starts the main program again.
// Its last line may also start at the left edge, so only a label, a directive or a comment is passed over.
const TAIL = ['registers', 'board'].map(phase => ({phase, source: String.raw`\n[ \t]*(?!mret\b|ret\b|j\b|jal\b|b[a-z]*\s|#|\.|\w+[ \t]*:)\S[^\n]*\n(?:[ \t]*(?:#[^\n]*)?\n)*#file setup\.s`,
  text: 'The last part of the handler has no `mret` at its end. So it runs on into `setup` and its `ret` starts the main program again.'}));
// The press's part with no `mret` just above the early part: every press then counts as early.
const INTO_EARLY = ['registers', 'board'].map(phase => ({phase, source: EARLY_LABEL + String.raw`\n[ \t]*(?!mret\b|ret\b|j\b|jal\b|b[a-z]*\s|#|\.|\w+[ \t]*:)\S[^\n]*\n(?:[ \t]*(?:#[^\n]*)?\n)*[ \t]*\1[ \t]*:`,
  text: 'The press\u2019s part has no `mret` at its end. So it runs on into the early part, and every press counts as early.'}));
// The test of `s0` after `s0` goes back to 0, so that every press counts as early.
const LATE_TEST = {phase: 'registers', wrong: ['s3'], source: String.raw`handler:[^]*\bli\s+s0\s*,\s*(?:0|x0|zero)\b[^]*\b(?:beq\s+s0\s*,\s*(?:x0|zero)|beqz\s+s0)\b`,
  text: 'The test of `s0` comes after `s0` goes back to 0, so every press counts as early. Test it straight after the clear.'};
// The timer's part with no `mret` above the press's part: the LED goes off as soon as it lights.
const BLINK = {phase: 'registers', board: {litLongest: {atMost: S(0.01)}}, text: 'The LED goes off as soon as it lights, so the timer\u2019s part runs on into the press\u2019s part. End the timer\u2019s part with `mret` as its last line.'};
// Step 1: the timer never came, though `mie` is not 0, as with 8 in place of 0x80.
const NEVER_ONE = ['registers', 'board'].map(phase => ({phase, board: {changes: 0, timerTraps: 0},
  text: 'The LED never comes on, because the timer\u2019s interrupt never came. Look again at the set-up of MTIMECMP and `mie` in the main program.'}));
// The LED never came on, though the timer came: the store at 0xd0000018 did not light it.
const LED_ON = {phase: 'board', board: {changes: 0}, text: 'The LED never comes on. In the timer\u2019s part, put bit 25 in a register, and store it at 0x18 past SIO, which sets output bits.'};
// The timer should come once only: after it, MTIMECMP holds 0xffffffff.
const ONCE = {board: {cmplow: {atMost: 0xfffffffe}, timerTraps: {atLeast: 2}}, text: 'The timer\u2019s interrupt comes again and again, because MTIME is still past MTIMECMP after `mret` each time. In the timer\u2019s part, store 0xffffffff at MTIMECMP, from `li` with -1 first.'};
// The timer comes again and again in the last step, where MTIMECMP moves on: the timer's part no longer stores -1 there.
const ONCE_MORE = ['registers', 'board'].map(phase => ({phase, ...ONCE, board: {timerTraps: {atLeast: 10}}, source: String.raw`^(?![^]*\bli\s+(\w+)\s*,\s*-1\b[^]*\bsw\s+\1\s*,\s*0x1b8\()`}));

export default {
  id: 'reaction-game',
  part: 7,
  title: 'A reaction game',
  objective: 'Build a reaction game for the Pico 2 from the timer\u2019s interrupt and the button\u2019s.',
  machine: 'pico2',
  board: {time: true, button: true, see: 'With a push button from GP15 to GND, the green LED lights after a wait. Press the button as soon as you see it, and the next round begins.'},
  intro: [
    'How fast can you react? In this game the LED lights after a wait, and you press the button as soon as you see it. The board measures the time in between.',
    'You build the program in four steps, with what chapters 22 and 25 taught: the timer\u2019s interrupt, and one handler for two causes. The given `setup` starts the clock of MTIME. The main program sets up the interrupts and sleeps, and the handler does the rest.',
    'The page runs your program on its model of the board, and presses the button at set times. Once the project is done, you can play the game on a Pico 2, with a button from GP15 to GND. On a real board only the LED shows, so the times stay in the registers. A real button may bounce, and a bounce counts as an early press.',
  ],
  finished: {
    text: 'Your finished game lights the LED half a second after the start, and again half a second after each press. It measures each reaction in ticks of MTIME, about microseconds, and keeps the best. A press before the light counts as too early.',
    table: {head: ['Press', 'Light came on', 'In s1', 'Best, in s2'], rows: [['0.8 s', '0.5 s', 'about 300000', 'about 300000'], ['1.5 s', '1.3 s', 'about 200000', 'about 200000'], ['2.4 s', '2.0 s', 'about 400000', 'about 200000']]},
  },
  steps: [{
    id: 'light',
    title: 'Light after half a second',
    registers: ['s0', 's1'],
    csrs: ['mtvec', 'mcause', 'mie', 'mtime', 'mtimecmp'],
    goal: [
      'The program begins as in lesson {board-timer}. Its given function `setup` gets the LED and the button ready, and starts the clock of MTIME. MTIME then counts about a million ticks a second.',
      'Let the timer light the LED once, at 500000 ticks:',
      {list: [
        'In the main program, put the handler\u2019s address in `mtvec` with `la` first. Then put 0 in the high half of MTIMECMP, and 500000 in its low half.',
        'Let the timer in: bit 7 of `mie` on, then bit 3 of `mstatus` on.',
        'In the handler, light the LED and load MTIME into `s0` as the time of the light. Then store 0xffffffff at MTIMECMP, so that the timer does not come again, and go back.',
      ]},
      'MTIME is at 0x1b0 past SIO, and MTIMECMP at 0x1b8. After the light the core sleeps, and the page stops after a while.',
    ],
    help: [
      'Lesson {board-timer} sets up the timer\u2019s interrupt. Here the handler stores -1 at MTIMECMP instead of moving it on.',
      'Bit 25 at 0xd0000018, which sets output bits, turns the LED on and leaves it on.',
    ],
    outline: ['the handler\u2019s address in mtvec', '0 in the high half of MTIMECMP, 500000 in MTIMECMP', '0x80 into mie, and bit 3 of mstatus', 'in the handler: bit 25 at 0xd0000018', 'MTIME into s0', '-1 into MTIMECMP', 'mret'],
    program: GIVEN,
    answer: ONE_ANSWER,
    why: 'The timer\u2019s interrupt comes once, at 500000 ticks, and the handler lights the LED, keeps the time in `s0` and moves MTIMECMP far away.',
    // No press, but a check with the button watches the board until 0.7 s, even when nothing more can come.
    button: [[S(0.7), false]],
    expect: {forever: true, s0: near(500000), board: {led: true, changes: 1, traps: 1, cmplow: 0xffffffff, masked: false}},
    hints: [
      {phase: 'registers', source: String.raw`^(?![^]*\bcsrw\s+mtvec\b)`, text: 'The main program sets up nothing yet, so no interrupt comes, and the core sleeps for ever. Put the handler\u2019s address in `mtvec` and 500000 in MTIMECMP. Then turn on bit 7 of `mie` and bit 3 of `mstatus` too.'},
      ...EMPTY('The handler is still empty, so the first interrupt runs into the next file. Write the handler under the label `handler` and end it with `mret` as its last line.'),
      ...SET_UP_FAULT,
      ...MIE_VALUE,
      ...SET_UP('registers', {timer: true}),
      ...FAULTS_ONE,
      ...DEAD,
      ...NEVER_ONE,
      {phase: 'registers', ...ONCE},
      ...SET_UP('board', {timer: true}),
      ...LIGHT_HINTS,
      {phase: 'board', ...ONCE},
      LED_ON,
      {phase: 'registers', wrong: ['s0'], source: String.raw`^(?![^]*\blw\s+s0\s*,\s*0x1b0\()`, text: 'The register `s0` should hold the time when the LED came on, about 500000. In the handler, load it from MTIME, at 0x1b0 past SIO.'},
      {phase: 'registers', wrong: ['s0'], text: 'The register `s0` should hold the time when the LED came on, about 500000. Is MTIMECMP 500000, and does the handler load MTIME into `s0` there?'},
      STOPPED,
      ...NO_VECTOR,
      CRASH,
    ],
    needs: [LOADS],
    general: 'The main program sets up the timer for 500000 ticks. The handler stores bit 25 at 0xd0000018 and loads MTIME into `s0` then. It stores -1 at MTIMECMP and ends with `mret` as its last line.',
    pass: 'The LED comes on at about half a second, and `s0` holds the time.',
  }, {
    id: 'measure',
    title: 'Measure the press',
    registers: ['s0', 's1'],
    csrs: ['mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
    presses: ONE,
    goal: [
      'Now the button. When pin 15 falls after the light, the handler should measure the reaction. That is MTIME at the press, less the time in `s0` at the light, into `s1` as ticks.',
      {list: [
        'Let pin 15\u2019s fall interrupt core 0. Store bit 30 at PROC0_INTE1, 0x4002824c. Set IRQ 21 in `meiea` with 0x00200001 at 0xbe0, and bit 11 of `mie` as well.',
        'At the start of the handler, read `mcause` into a register. The timer\u2019s cause is 0x80000007. For that cause, go to the timer\u2019s part, now under a label `light` of its own.',
        'For the press, clear bit 30 of INTR1 first. Then put the reaction in `s1` and turn the LED off at 0x20 past SIO. Last, set `s0` back to 0.',
      ]},
      'The page presses the button at 0.8 seconds. So `s1` should hold about 300000, a reaction of 0.3 seconds.',
    ],
    help: [
      'The task of chapter 23 has one handler for both interrupts. It reads `mcause` first, and each part ends with `mret` there.',
      'The assembler knows `meiea` only by its number. So write `csrs` with 0xbe0 and a register that holds 0x00200001.',
      'The reaction is a subtraction. Use `sub` with MTIME first and `s0` second.',
    ],
    outline: ['bit 30 into PROC0_INTE1, 0x00200001 into meiea', '0x880 into mie', 'handler: mcause into t0, go to light for 0x80000007', 'bit 30 of INTR1 cleared', 'MTIME less s0, into s1', 'bit 25 at 0xd0000020, 0 in s0', 'mret', 'light: the part from step 1'],
    program: ONE_ANSWER,
    answer: TWO_ANSWER,
    why: 'The press comes as IRQ 21, so `mcause` tells it from the timer, and its part subtracts the time of the light from MTIME.',
    button: ONE,
    settle: SETTLE,
    expect: {forever: true, s1: near(300000), board: {led: false, changes: 2, cmplow: 0xffffffff, masked: false, faults: 0}},
    again: [{name: 'later', button: press(1.2), expect: {s1: near(700000), board: {led: false, changes: 2}}}],
    hints: [
      ...SET_UP_FAULT,
      ...MIE_VALUE,
      ...CAUSE_T0,
      ...FAULT_ONCE,
      ...RISE,
      ...OTHER_PIN,
      ...NO_PINS,
      ...SET_UP('registers', {timer: true, pins: true}),
      ...FAULTS,
      ...DEAD,
      ...TAIL,
      BLINK,
      ...SET_UP('board', {timer: true, pins: true}),
      ...LIGHT_HINTS,
      ...NEVER,
      ...WRONG_WAY,
      LED_ON,
      ...BUTTON('registers'),
      {phase: 'registers', ...ONCE}, {phase: 'board', ...ONCE},
      ...AGAIN,
      ...LED_OFF,
      {phase: 'board', board: {changes: {atLeast: 3}}, text: 'The LED changed more than twice. The timer should light it once, and the press turn it off. Does each part end with `mret` as its last line? Does the timer\u2019s part still store -1 at MTIMECMP?'},
      SOON,
      {phase: 'registers', wrong: ['s1'], source: String.raw`\bsub\s+s1\s*,\s*s0\s*,`, text: 'The reaction in `s1` is the wrong way round. Subtract `s0` from MTIME, so that MTIME comes first in the subtraction.'},
      {phase: 'registers', wrong: ['s1'], source: String.raw`^(?![^]*\bsub\s+s1\b)`, text: 'The register `s1` should hold the reaction, about 300000. In the press\u2019s part, load MTIME and subtract `s0` from it into `s1` there.'},
      {phase: 'registers', wrong: ['s1'], text: 'The register `s1` should hold the reaction, about 300000 ticks. Load MTIME in the press\u2019s part, and subtract `s0` from it before `s0` goes back to 0.'},
      {phase: 'again', text: 'Your program is right for a press at 0.8 seconds. The page also pressed at 1.2 seconds, and `s1` was not about 700000. Does `s1` come from MTIME, read when the press comes?'},
      ...BUTTON('board'),
      STOPPED,
      ...NO_VECTOR,
      CRASH,
    ],
    needs: [LOADS],
    general: 'The press comes with 0x8000000b in `mcause` instead. Its part clears bit 30 of INTR1 and puts MTIME less `s0` into `s1` then. It turns the LED off at 0xd0000020 and puts 0 in `s0` last.',
    pass: 'The LED went off at the press, and `s1` holds the reaction.',
  }, {
    id: 'too-early',
    title: 'Too early',
    registers: ['s0', 's1', 's3'],
    csrs: ['mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
    presses: EARLY,
    goal: [
      'A player who presses before the light cheats. The page now presses at 0.2 seconds too, before the light.',
      {list: [
        'Count such presses in `s3` from 0 at the start.',
        'A press is early while `s0` is 0, because the LED is off. Then it only adds 1 to `s3` and goes back.',
        'Clear the press in INTR1 either way.',
      ]},
      'Then `s3` should hold 1, and `s1` still about 300000.',
    ],
    help: [
      'A branch with `beq` can test whether `s0` is 0. It goes to a part of its own for the early press.',
      'That part ends with `mret` as each part of a handler does.',
    ],
    outline: ['0 in s3 at the start', 'in the press\u2019s part, after the clear: go to early while s0 is 0', 'early: 1 more in s3', 'mret'],
    program: TWO_ANSWER,
    answer: THREE_ANSWER,
    why: 'While `s0` is 0 the LED is off, so a press then is early and only counts in `s3` before it goes back.',
    button: EARLY,
    settle: SETTLE,
    expect: {forever: true, s1: near(300000), s3: 1, board: {led: false, changes: 2, cmplow: 0xffffffff, masked: false, faults: 0}},
    again: [{name: 'fair', button: ONE, expect: {s1: near(300000), s3: 0, board: {led: false, changes: 2}}},
      {name: 'after', button: [...press(0.8), ...press(1.2)], expect: {s1: near(300000), s3: 1, board: {led: false, changes: 2}}},
      // Two early presses: a count that puts 1 in `s3`, from 0 or from `s0`, is right for one only.
      {name: 'twice', button: [...press(0.1), ...press(0.3), ...press(0.8)], expect: {s1: near(300000), s3: 2, board: {led: false, changes: 2}}}],
    hints: [
      ...SET_UP_FAULT,
      ...MIE_VALUE,
      ...CAUSE_T0,
      ...FAULT_ONCE,
      ...RISE,
      ...OTHER_PIN,
      ...NO_PINS,
      ...SET_UP('registers', {timer: true, pins: true}),
      ...FAULTS,
      {phase: 'registers', wrong: ['s3'], source: String.raw`\bmret[ \t]*\n[ \t]*addi[ \t]+s3\b`, text: 'In the early part, `mret` goes back before the count in `s3` can run. Put `mret` last in that part.'},
      ...DEAD,
      ...TAIL,
      BLINK,
      ...RUNS_ON,
      ...INTO_EARLY,
      // The test of `s0` goes to the timer's part: the early press lights the LED, and the timer never comes.
      {phase: 'registers', wrong: ['s3'], source: String.raw`\b(?:beq\s+s0\s*,\s*(?:x0|zero)|beqz\s+s0)\s*,\s*light\b`, text: 'The test of `s0` goes to the part `light` at the early press, so the LED comes on then. Let that test go to the early part instead.'},
      LATE_TEST,
      UNSET,
      ...SET_UP('board', {timer: true, pins: true}),
      ...NEVER,
      ...WRONG_WAY,
      LED_ON,
      ...LED_OFF.filter(item => item.phase === 'board' || item.source),
      ...BUTTON('registers'),
      {phase: 'registers', ...ONCE}, {phase: 'board', ...ONCE},
      ...AGAIN,
      // The clear above the test stores another number at INTR1: the early press comes again and again.
      {phase: 'registers', wrong: ['s3'], board: {pinTraps: {atLeast: 10}, changes: 0}, source: String.raw`0x40028234[^]*?\bsw\s+\w+\s*,\s*0\(\w+\)[^]*?\b(?:beq\s+s0|beqz\s+s0)\b`, text: 'The early press comes again and again, so its bit in INTR1 stays on. Does the clear store bit 30 at INTR1, from `li` with 1 << 30?'},
      {phase: 'registers', wrong: ['s3'], source: String.raw`\bli\s+s3\s*,\s*(?!0\b|x0\b|zero\b)\S`, text: 'The register `s3` should start at 0 in the main program, so that it counts only the early presses.'},
      {phase: 'registers', wrong: ['s3'], source: String.raw`^(?![^]*\baddi\s+s3\s*,\s*s3\s*,\s*1\b)`, text: 'The register `s3` should count the early press. Add 1 to it in the part for a press while `s0` is 0.'},
      WRITES('s3', 'the early presses'),
      {phase: 'registers', wrong: ['s3'], text: 'The register `s3` should hold 1, as the press at 0.2 seconds came while `s0` was 0. Test `s0` after the clear, and count only then.'},
      SOON_EARLY,
      {phase: 'registers', wrong: ['s1'], text: 'The register `s1` should hold about 300000, from the press at 0.8 seconds. Does the fair press still subtract `s0` from MTIME, while the early one leaves it alone?'},
      {phase: 'board', board: {changes: {atMost: 1}}, text: 'The LED did not go on and off once. An early press should not change the LED, and should not stop the timer from lighting it.'},
      {phase: 'again', fails: ['twice'], text: 'Your program is right with one early press. With two before the light, `s3` should be 2. Does the early part add 1 to `s3` itself?'},
      // The test of `s0` below the subtraction: a press after the fair one writes `s1` before it counts as early.
      {phase: 'again', fails: ['after'], source: String.raw`\bsub\s+s1\b[^]*?\b(?:beq\s+s0\s*,\s*(?:x0|zero)|beqz\s+s0)\b`, text: 'Your program is right with an early press. The page also pressed after the fair press, and `s1` changed at that press. Test `s0` straight after the clear, before the subtraction.'},
      {phase: 'again', fails: ['after'], text: 'Your program is right with an early press. The page also pressed again after the fair press, while the LED was off. That press should only add 1 to `s3` and change nothing else. Does `s0` go back to 0 at the fair press? Does the early part end with `mret` as its last line?'},
      {phase: 'again', text: 'Your program is right with an early press. Without one, `s3` should stay 0 and `s1` should be about 300000. Does `s3` start at 0, and is a press counted only while `s0` is 0?'},
      ...BUTTON('board'),
      STOPPED,
      ...NO_VECTOR,
      CRASH,
    ],
    needs: [LOADS],
    general: 'After the clear, the press\u2019s part goes to a part `early` while `s0` is 0. There it adds 1 to `s3` and ends with `mret` at once.',
    pass: 'The early press counts in `s3` and the fair one still measures the reaction.',
  }, {
    id: 'rounds',
    title: 'Round after round',
    registers: ['s1', 's2', 's3', 's4'],
    csrs: ['mcause', 'mie', 'mip', 'mtime', 'mtimecmp'],
    presses: ROUNDS,
    goal: [
      'One round is not a game. After each fair press, the next light should come 500000 ticks after the press. The page presses three times.',
      {list: [
        'Count the rounds in `s4` from 0 at the start.',
        'Keep the best time in `s2` too. It starts at -1, which `bgeu` sees as the largest number, so the first round is always best.',
        'After a fair press, store MTIME plus 500000 at MTIMECMP.',
      ]},
      'At the end `s4` should hold 3. The last reaction in `s1` is about 400000, and the best in `s2` about 200000.',
    ],
    help: [
      'Use the MTIME that the press\u2019s part loaded. The sum of it and 500000 goes to MTIMECMP, at 0x1b8 past SIO.',
      'A branch with `bgeu` can skip the copy into the best time. It skips when the new time in `s1` is not smaller.',
    ],
    outline: ['-1 in s2, 0 in s4 at the start', 'in the press\u2019s part, after the reaction: 1 more in s4', 'if s1 is not below s2, skip the next line', 's1 into s2', 'MTIME plus 500000 into MTIMECMP', 'mret'],
    program: THREE_ANSWER,
    answer: FOUR_ANSWER,
    why: 'Each fair press arms the timer for 500000 ticks later, so the game goes on, and `bgeu` keeps the smallest time in `s2` for you.',
    button: ROUNDS,
    settle: SETTLE,
    expect: {forever: true, s1: near(400000), s2: near(200000), s3: 0, s4: 3, board: {led: false, changes: 6, masked: false, faults: 0}},
    // Five early presses as well: two before the first light, one between two rounds, and two after the last fair press.
    again: [{name: 'best last', button: [...press(1.0), ...press(1.9), ...press(2.55)], expect: {s1: near(150000), s2: near(150000), s3: 0, s4: 3, board: {led: false, changes: 6}}},
      // One press, and the page watches until after the next light: MTIMECMP should then hold -1 again.
      {name: 'one round', button: [...press(0.8), [S(1.5), false]], expect: {s1: near(300000), s2: near(300000), s3: 0, s4: 1, board: {led: true, changes: 3, cmplow: 0xffffffff}}},
      // A round slower than the best, then another: the next light must come after a slower round too.
      {name: 'slower round', button: [...press(0.9), ...press(1.6), ...press(2.4), ...press(3.0)], expect: {s1: near(100000), s2: near(100000), s3: 0, s4: 4, board: {led: false, changes: 8}}},
      {name: 'early presses', button: [...press(0.1), ...press(0.3), ...press(0.8), ...press(1.0), ...press(1.5), ...press(2.4), ...press(2.55), ...press(2.68)], expect: {s1: near(400000), s2: near(200000), s3: 5, s4: 3, board: {led: false, changes: 6}}}],
    hints: [
      ...SET_UP_FAULT,
      ...MIE_VALUE,
      ...CAUSE_T0,
      ...FAULT_ONCE,
      ...RISE,
      ...OTHER_PIN,
      ...NO_PINS,
      ...SET_UP('registers', {timer: true, pins: true}),
      ...FAULTS,
      ...DEAD,
      ...TAIL,
      BLINK,
      ...RUNS_ON,
      ...INTO_EARLY,
      LATE_TEST,
      UNSET,
      ...SET_UP('board', {timer: true, pins: true}),
      ...NEVER,
      ...WRONG_WAY,
      LED_ON,
      ...ONCE_MORE,
      ...LED_OFF.filter(item => item.phase === 'board' || item.source),
      ...BUTTON('registers'),
      ...AGAIN,
      // A timer's part that stopped the timer through bit 7 of `mie` in place of -1 at MTIMECMP: no light can come again.
      {phase: 'registers', wrong: ['s4'], board: {mie: 0x800}, text: 'Only one round came, because bit 7 of `mie` is off after the light. Let the timer\u2019s part store -1 at MTIMECMP instead, and leave `mie` as it is.'},
      // The next light is due long after the press, as when a line between the load of MTIME and the sum wrote over its
      // register, such as `li t1, 1 << 25` for the LED. A right game's last light is due at 2.9 s, before 3,000,000 ticks.
      {phase: 'registers', wrong: ['s4'], board: {cmplow: {atLeast: 3000000, atMost: 0xfffffffe}}, text: 'The next light was due long after the press, so not every round came. Store MTIME of the press plus 500000 at MTIMECMP, and let no line between write over the register of MTIME.'},
      {phase: 'registers', wrong: ['s4'], board: {changes: 2}, text: 'Only one round came: the LED did not light again. After a fair press, store MTIME plus 500000 at MTIMECMP, at 0x1b8 past SIO.'},
      {phase: 'registers', wrong: ['s4'], source: String.raw`^(?![^]*\baddi\s+s4\s*,\s*s4\s*,\s*1\b)`, text: 'The register `s4` should count the rounds. Add 1 to it at each fair press.'},
      {phase: 'registers', wrong: ['s4'], source: String.raw`\bli\s+s4\s*,\s*(?!0\b|x0\b|zero\b)\S`, text: 'The register `s4` should start at 0 in the main program, so that it counts only the rounds.'},
      WRITES('s4', 'the rounds'),
      // The count between the test of the best time and its label: a slower round is not counted.
      {phase: 'registers', wrong: ['s4'], source: String.raw`\bb[a-z]+[ \t]+s[12][ \t]*,[ \t]*s[12][ \t]*,[ \t]*(\w+)[ \t]*\n(?:(?![ \t]*\1:)[^\n]*\n)*?[ \t]*addi[ \t]+s4\b`, text: 'The register `s4` should count every fair round, but the test of the best time skips the count after a slower round. Put the count above that test.'},
      {phase: 'registers', wrong: ['s4'], text: 'The register `s4` should hold 3, one for each fair press. Does it start at 0, and does only a fair press add 1?'},
      {phase: 'registers', wrong: ['s1'], board: {changes: 6, litShortest: {atLeast: S(0.199), atMost: S(0.201)}, litLongest: {atLeast: S(0.399), atMost: S(0.401)}}, text: 'The lights came at the right times, but `s1` is not the last reaction. Subtract `s0` from MTIME before `s0` goes back to 0. Does a later line write `s1` again?'},
      {phase: 'registers', wrong: ['s1'], text: 'The register `s1` should hold the last reaction, about 400000. Does the next light come 500000 ticks after the press, from the MTIME of the press?'},
      {phase: 'registers', wrong: ['s3'], source: String.raw`\bli\s+s3\s*,\s*(?!0\b|x0\b|zero\b)\S`, text: 'The register `s3` should start at 0 in the main program, so that it counts only the early presses.'},
      WRITES('s3', 'the early presses'),
      {phase: 'registers', wrong: ['s3'], board: {changes: 6, litShortest: {atLeast: S(0.199), atMost: S(0.201)}, litLongest: {atLeast: S(0.399), atMost: S(0.401)}}, text: 'The register `s3` should still be 0, but a fair press counted as early. Does a branch other than the test of `s0` go to the early part by mistake?'},
      {phase: 'registers', wrong: ['s3'], text: 'The register `s3` should still be 0, as no press came before its light. Does each light come 500000 ticks after the press before it?'},
      {phase: 'registers', wrong: ['s2'], source: String.raw`^(?![^]*\bli\s+s2\s*,\s*-1\b)`, text: 'The register `s2` should hold the best time, about 200000. Let it start at -1, so that the first round is always the best so far.'},
      {phase: 'registers', wrong: ['s2'], source: String.raw`\bbge\s+s1\s*,\s*s2\b`, text: 'The register `s2` still holds -1, because `bge` compares numbers with a sign. Use `bgeu` instead, which sees -1 as the largest number.'},
      {phase: 'registers', wrong: ['s2'], source: String.raw`\bbgeu\s+s2\s*,\s*s1\b`, text: 'The register `s2` keeps the slowest time, not the best. Copy `s1` to `s2` only when it is smaller. So the `bgeu` tests `s1` first.'},
      {phase: 'registers', wrong: ['s2'], text: 'The register `s2` should hold the best time, about 200000. After each reaction, copy `s1` to `s2` only when it is smaller.'},
      {phase: 'board', board: {changes: {atMost: 5}}, text: 'The LED did not go on and off three times. After a fair press, store MTIME plus 500000 at MTIMECMP.'},
      {phase: 'again', fails: ['slower round'], text: 'Your program is right for these presses. With a round slower than the best before another round, the next light did not come in time. Set the next light after every fair press, the best or not.'},
      {phase: 'again', fails: ['best last'], text: 'Your program is right for these presses. With other ones, the best time in `s2` was wrong. In every round, copy `s1` to `s2` whenever it is smaller.'},
      {phase: 'again', fails: ['one round'], text: 'Your program is right for these presses. With one press only, the page watched until after the next light. Then `s4` should be 1, and MTIMECMP should hold -1 again. Does only a fair press add 1 to `s4` there? The timer\u2019s part should store -1 at MTIMECMP each time it lights the LED.'},
      {phase: 'again', fails: ['early presses'], text: 'Your program is right for these presses. The page also pressed before the first light, and again between a fair press and the next light. Each such press should only add 1 to `s3` and change nothing else. The first light should still come at half a second.'},
      {phase: 'again', fails: ['one round', 'early presses'], text: 'Your program is right for these presses. The page also pressed before the first light, and again between a fair press and the next light. Each such press should only add 1 to `s3` and change nothing else. The first light should still come at half a second.'},
      {phase: 'again', text: 'Your program is right for these presses, but not for some other sets of presses. Look again at the best time in `s2` and at the early presses in `s3` there.'},
      ...BUTTON('board'),
      ...NO_VECTOR,
      CRASH,
    ],
    needs: [LOADS],
    general: 'After each fair press, add 1 to `s4` for the round. Copy `s1` to `s2` if it is smaller, then store MTIME plus 500000 at MTIMECMP.',
    pass: 'Your game plays round after round and keeps the best time. Try it on your Pico 2 with the card below.',
  }],
};
