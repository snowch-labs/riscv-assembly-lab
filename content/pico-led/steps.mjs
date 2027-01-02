// SPDX-License-Identifier: MIT
// The steps that get pin 25, the LED, ready, each as the learner writes it in this chapter. A lesson's program puts the
// steps of the lessons before it in a second file, `setup.s`, so that every line there is one the learner has written.
// The copies of RESETS and PADS_BANK0 that clear bits come only in the last lesson, so these steps load, clear and store.
// Addresses and bits are the RP2350's (src/pico.mjs): RESETS 0x40020000, IO_BANK0 0x40028000, PADS_BANK0 0x40038000, SIO 0xd0000000.

// IO_BANK0 (bit 6) and PADS_BANK0 (bit 9) out of reset, and a wait until RESET_DONE shows both ready.
export const RELEASE = `    # Out of reset: IO_BANK0
    # and PADS_BANK0
    li t0, 0x40020000 # RESETS
    li t1, 0x240 # bits 6, 9
    lw t2, 0(t0) # RESET
    not t3, t1
    and t2, t2, t3
    sw t2, 0(t0) # let go
wait:
    lw t2, 8(t0) # RESET_DONE
    and t2, t2, t1
    bne t2, t1, wait
`;
// Pin 25's function: 5, SIO.
export const FUNCTION = `    # Pin 25's function: SIO
    li t0, 0x40028000 # IO_BANK0
    li t1, 5 # SIO
    sw t1, 0xcc(t0) # GPIO25_CTRL
`;
// Pin 25's pad: ISO (bit 8) cleared, the other bits kept.
export const PAD = `    # Pin 25's pad: ISO off
    li t0, 0x40038000 # PADS
    lw t1, 0x68(t0) # GPIO25
    li t2, 0x100 # ISO
    not t2, t2
    and t1, t1, t2
    sw t1, 0x68(t0)
`;
// Pin 25 an output.
export const OUTPUT = `    # Pin 25: an output
    li t0, 0xd0000000 # SIO
    li t1, 1 << 25
    sw t1, 0x30(t0) # GPIO_OE
`;
// The file `setup.s` with the steps so far.
export const setup = (...steps) => `#file setup.s
# Your set-up so far.
.text
.globl setup
setup:
${steps.join('')}    ret
`;
