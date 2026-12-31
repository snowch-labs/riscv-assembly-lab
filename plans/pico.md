# Chapter 23: A real board

**Replaced.** Issue 128 made chapters 23 and 24 one chapter, "Your programs on a real board". `plans/real-board.md`
is its plan. This file stays as the record of the model and the facts it was built on.

Part 7, "Without an operating system". Folder `pico`. Built on runtime-riscv v0.1.0-rc.6, which builds a
program for the Raspberry Pi Pico 2 (`build` with `machine: 'pico2'`) and gives back its bytes (`image`), but does
not run it.

**The learner can:** blink the LED of a Raspberry Pi Pico 2 and read a button, with stores and loads at the
chip's registers.

## How the page runs a program for the board

The runtime cannot run a program for the Pico 2, and this container has no board. So the page has a model of
the board, `src/pico.mjs`, which runs the bytes that the runtime built:

- an RV32 processor with what the assembler makes for the board: RV32IMC, Zcb, Zba, Zbb and Zbs, and the
  machine registers that a program can read. It counts instructions, not time;
- the flash at 0x10000000, which a store cannot change, and the SRAM at 0x20000000, with left-over bytes;
- the four parts of the RP2350 that switch a pin: RESETS (0x40020000), IO_BANK0 (0x40028000), PADS_BANK0
  (0x40038000) with the copies at +0x1000, +0x2000 and +0x3000 that flip, set and clear bits, and SIO
  (0xd0000000). A narrow store reaches a register as the same bytes over all four, as on the chip;
- the LED on pin 25, and a button from pin 15 to ground, which the learner holds in the panel.

Addresses, bits and values after reset come from the Pico SDK's `hardware_regs` for the RP2350
(`addressmap.h`, `sio.h`, `resets.h`, `io_bank0.h`, `pads_bank0.h`). A pad starts as 0x116: ISO on, no input,
pulled down. The boot ROM releases IO_BANK0 and PADS_BANK0 from reset before the program starts (pico-bootrom-rp2350,
`varm_boot_path.c`), and the model starts so; `setup` releases them again, as the SDK does. A pin's input reaches SIO whatever the pin's function, so only its pad needs setting for the button. A pin that
nothing pulls floats: the model reads 0, but the panel and the hints say that a board may read either number.

What the model leaves out, and the page says so: the clocks, the other parts of the chip, the second core,
interrupts and traps (a fault stops the model), and time. A program for the board ends in a loop that jumps to
itself; the model stops there and calls it the end. A program that runs for ever, as a blink does, stops after
1,000,000 instructions on Run, or after `maxSteps` in a check.

**The file for a board.** The panel's button "Make the file for your board" makes a UF2 file from the last build
(`src/uf2.mjs`):

- the boot ROM starts only an image with a block in its first 4 KB, so the page puts one after the program, as
  the SDK's `embedded_start_block.inc.S` makes it for RISC-V: IMAGE_TYPE 0x11010142 (EXE, RISC-V, RP2350),
  ENTRY_POINT with the program's entry and the stack at 0x20082000, LAST, a link to itself, and the end marker;
- 256 bytes in each UF2 block, family 0xe48bff5a (RP2350 RISC-V), and first the block that picotool adds for
  erratum RP2350-E10: family "absolute", at 0x10ffff00, with the extension that tells the boot ROM to ignore it.
  Checked against picotool's `elf2uf2.cpp` and the SDK's `boot/uf2.h` and `boot/picobin.h`.

Not checked on a real board: this container has none. The panel says so beside the button for the file.

## The task first

"A light while you hold the button": the LED is on exactly while someone holds the button on pin 15. The page
holds the button at instruction 300,000 and lets go at 600,000, holds again at 900,000 and lets go at 1,200,000, so
that a loop with a wait works too. It looks at the LED just before each change and 300,000 instructions after the
last one, and the LED may change at most 4 times.

It needs: a register of 32 bits, an output pin (OE and the output register), the set-up of a pin (reset,
function, pad), a loop that runs for ever, and an input with a pull-up.

## Lessons

| | Lesson | What it adds | Question |
| --- | --- | --- | --- |
| 23.1 | Registers of 32 bits | RV32: a register holds 32 bits, `lw`/`sw` move a whole one, a program ends in `stop: j stop` | 2,000,000,000 + 2,000,000,000 in `t2`: -294967296 |
| 23.2 | Switch the LED on | SIO's output register and OE; the copies that set bits | Is the LED on after the store to OUT_SET? No |
| 23.3 | Get a pin ready | RESETS, IO_BANK0's function 5, ISO in the pad; the copy that clears bits | The set-up without the pad: is the LED on? No |
| 23.4 | Blink | OUT_XOR, a wait, a loop for ever | Instructions between two flips: 9 |
| 23.5 | Read a button | GPIO_IN, the pad's IE and pull-up; held reads 0 | Free button, bit 15: 1 |
| Task | A light while you hold the button | | |
| More practice | A function for any pin | the addresses of pin n: 8 × n and 4 × n, and `sll` | |

The programs to mend: 23.1 the high half of a product (`mulhu`, also for a number of 2³¹ or more, so `mulh` fails); 23.2 OUT_CLR in place of OUT_SET; 23.3 a
second LED on pin 16, whose set-up still clears ISO in pin 25's pad (the learner works out 4 × 16 + 4); 23.4
OUT_SET in the loop, so the LED never goes off (the check takes a wait of 50,000 to 600,000 rounds, and the
goal says a board needs a few million); 23.5 a button on pin 14, read at bit 15. Each uses other registers than the example,
so that no line of step 3 mends it, and 23.3 and 23.5 need a number that step 3 does not show.

Each program has a second file `setup.s` with the function `setup`, so the lesson's own lines stay short. The
chapter's programs may have 43 lines in all; the phone shows one file at a time.

## New on the page

- **The panel "The board"** (`src/board.mjs`, `boardPanel` in `layout.mjs`): the LED, lit or not, and why it
  is off (the first missing piece of the set-up); the button to hold, and what pin 15 read; how often the LED
  changed; the last six stores to the chip's registers, each with its instruction number, its name, its part
  and what the store does; the button for the UF2 file. Looked at at 390 and 1280 px, light and dark.
- A Step says what it stored and whether the LED changed: "It stored 0x2000000 in SIO GPIO_OE_SET. The LED is
  on now."
- Checks: `expect.board` (the LED, how often it changed, the shortest gap, whether it followed the button,
  which pins are on), `expect.forever` for a program that should never end, and `button` for the presses of
  a check. A hint can name `board` facts, as `{iso25: true}`.
- The registers show the hexadecimal of 32 bits.

## Hints, checked

The breaking script of chapters 21 and 22, now also on the model and on every line of every file, broke each answer 695 times: 23.1 25, 23.2 98, 23.3 85, 23.4 113, 23.5 97, the task 140, the practice
137. Every group of hints was read. Untrue ones were fixed: hints that blamed the learner's lines when the
given set-up was broken now say which part of the set-up is missing first (`PIN` and `BUTTON` in
`content/pico/setup.mjs`), and the crash hint points to the words after Run.
