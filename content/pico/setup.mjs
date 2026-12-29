// SPDX-License-Identifier: MIT
// The set-up that the chapter's programs share, as a second file `setup.s`. Its function `setup` lets SIO drive
// pin 25, where the Pico 2 has its LED. With the button, it also lets pin 15 read the button: its pad lets the
// input in, and pulls the pin up. The addresses are the RP2350's: RESETS 0x40020000, IO_BANK0 0x40028000,
// PADS_BANK0 0x40038000, and 0x3000 past each the copy of its registers where a store clears bits.

// Releases IO_BANK0 (bit 6) and PADS_BANK0 (bit 9) from reset, and waits until both are out of it.
export const RELEASE = `    # Out of reset: IO_BANK0 and
    # PADS_BANK0 (bits 6 and 9)
    li t0, 0x40023000 # clear
    li t1, 0x240
    sw t1, 0(t0)
    li t0, 0x40020000 # RESETS
wait:
    lw t2, 8(t0) # RESET_DONE
    and t2, t2, t1
    bne t2, t1, wait
`;
// Pin 25: its function is SIO (5), and its pad is no longer cut off (ISO, bit 8).
export const LED_PIN = `    # Pin 25's function: SIO (5)
    li t0, 0x40028000 # IO_BANK0
    li t1, 5
    sw t1, 0xcc(t0) # GPIO25_CTRL
    # Pin 25's pad: clear ISO
    li t0, 0x4003b000 # clear
    li t1, 0x100 # ISO
    sw t1, 0x68(t0) # GPIO25
`;
const file = (head, lines) => `#file setup.s
${head}
.text
.globl setup
setup:
${lines}    ret
`;
export const SETUP = file('# Let SIO drive pin 25, the LED.', RELEASE + LED_PIN);
// Also pin 15: its pad lets the input in (IE, 0x40) and pulls the pin up (PUE, 0x08). The whole pad register is
// written, so ISO and the pull down are off. SIO reads a pin's input whatever the pin's function.
export const SETUP_BOTH = file('# Pin 25 for the LED, and pin 15\n# for the button.', `${RELEASE}    # Pin 25's function: SIO (5)
    li t0, 0x40028000 # IO_BANK0
    li t1, 5
    sw t1, 0xcc(t0) # GPIO25_CTRL
    # Pin 25's pad: clear ISO
    li t0, 0x4003b000 # clear
    li t1, 0x100 # ISO
    sw t1, 0x68(t0) # GPIO25
    # Pin 15's pad: in, pulled up
    li t0, 0x40038000 # PADS
    li t1, 0x48 # IE, PUE
    sw t1, 0x40(t0) # GPIO15
`);

// Hints on how far the set-up of the pins came, from what the model of the board saw. A page puts its own,
// more particular hints before them. `phase` is the kind of hint that the page needs: 'board' or 'registers'.
export const PIN = {
  reset: {phase: 'board', board: {reset: true}, text: 'IO_BANK0 or PADS_BANK0 is held in reset, so pin 25 is not ready. A store at RESETS holds a part in reset with a 1 in its bit.'},
  sio: {phase: 'board', board: {sio25: false}, text: 'Pin 25\u2019s function is not SIO, so SIO cannot drive it. Does `setup` run, and does it store 5 at 0x400280cc?'},
  iso: {phase: 'board', board: {iso25: true}, text: 'Pin 25\u2019s pad still cuts it off from the chip. Does `setup` run, and does it clear ISO at 0x4003b068?'},
  oe: {phase: 'board', board: {oe25: false}, text: 'Pin 25 is not an output, because its bit of OE is 0. Keep the store of bit 25 at 0xd0000038.'},
  out: {phase: 'board', board: {out25: false}, text: 'Pin 25 is an output, but its bit of the output register is 0. Keep the store of bit 25 at 0xd0000018.'},
};
export const BUTTON = phase => [
  {phase, board: {ie15: false}, text: 'Pin 15\u2019s pad lets no input in, so the pin always reads 0. Bit 0x40 of the pad, IE, lets the input in.'},
  {phase, board: {pue15: false, pde15: true}, text: 'Pin 15\u2019s pad pulls the pin down, so the free button should read 0, as a held one does. On some early chips it may read 1. Bit 0x08 pulls the pin up.'},
  {phase, board: {float15: true}, text: 'Nothing pulls pin 15 up or down, so on a board the free button could read either number. Bit 0x08 of the pad pulls the pin up.'},
];
export const CRASH = {phase: 'crash', text: 'The program stopped at a fault. Choose Run: the page marks the line, and says what is at its address.'};
export const ENDLESS = {phase: 'endless', text: 'The program never comes to its loop at `stop` that does nothing. Look for a loop that never ends, such as a wait for bits of RESET_DONE that never turn 1.'};
