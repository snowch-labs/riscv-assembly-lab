# Chapter 24: Reacting on a real board

**Replaced.** Issue 128 made chapters 23 and 24 one chapter, "Your programs on a real board". `plans/real-board.md`
is its plan. This file stays as the record of the model and the facts it was built on.

Part 7, "Without an operating system". Folder `pico-interrupts`. Built on chapter 23 ("A real board", folder
`pico`), its model of the board (`src/pico.mjs`) and its file for the board (`src/uf2.mjs`). Runtime-riscv
v0.1.0-rc.6 builds each program for the Pico 2 (`machine: 'pico2'`); the page's model runs it.

**The learner can:** make the Pico 2 react without a loop that keeps asking: a timer that ticks, an interrupt
from the timer, an interrupt from a pin, one handler for both, and a program on the second core.

## What the model of the board needs, and the facts

Chapter 23's model leaves out time, traps, interrupts and the second core. This chapter adds them to
`src/pico.mjs`, so that chapter 23 runs as before (its programs never set `mtvec`, so a fault still stops them).
Every address, bit and value below comes from the Pico SDK's `hardware_regs` for the RP2350 (`sio.h`,
`ticks.h`, `io_bank0.h`, `intctrl.h`), Hazard3's manual (`doc/sections/csr.adoc`), the SDK's
`pico_multicore/multicore.c` and the boot ROM's `riscv_bootrom_rt0.S` and `varm_boot_path.c`.

- **Time.** The model counts cycles: one instruction is one cycle of `clk_sys`. After the boot ROM, `clk_sys`
  runs from the ring oscillator at about 48 MHz, and `clk_ref` at a quarter of that, about 12 MHz
  (`varm_boot_path.c`). The ring oscillator is not exact, so the page says "about" for every time.
- **The tick.** SIO's `MTIME` (0xd00001b0, high half 0xd00001b4) goes up by 1 at each tick of the RISC-V tick
  generator. Nothing on a boot from flash starts it, so a program does: TICKS (0x40108000) `RISCV_CYCLES`
  (+0x40) = 12, then `RISCV_CTRL` (+0x3c) = 1. Then a tick is 12 cycles of `clk_ref`, about one microsecond,
  and the model adds 1 to `MTIME` every 48 instructions. `MTIME_CTRL` (0xd00001a4, reset 0xd): EN (bit 0) and
  FULLSPEED (bit 1, a tick at every cycle of `clk_sys`) are modelled. A program may write `MTIME`.
- **The timer's interrupt.** `MTIMECMP` (0xd00001b8) and `MTIMECMPH` (0xd00001bc) are each core's own, and
  both start at 0xffffffff. `mip` bit 7 is 1 while the 64 bits of `MTIME` are at `MTIMECMP` or past it. So a
  program must store 0 in `MTIMECMPH` before the low half means anything: a lesson says so.
- **Traps** on Hazard3: `mtvec` (direct, or vectored with bit 0: an interrupt goes to the base and 4 bytes for
  each number of its cause), `mepc`, `mcause` (bit 31 for an interrupt), `mstatus` MIE (bit 3) and MPIE
  (bit 7), `mret`. An exception goes to the handler too, once `mtvec` is not 0; with `mtvec` 0 it stops the
  model, as in chapter 23.
- **A pin's interrupt.** IO_BANK0 keeps 4 bits a pin, 8 pins a register: `INTR0` to `INTR5` (0x40028230 on;
  LEVEL_LOW, LEVEL_HIGH, EDGE_LOW, EDGE_HIGH), `PROC0_INTE0` to `5` (0x40028248 on) for core 0 and
  `PROC1_INTE0` (0x40028290 on) for core 1, and `PROC0_INTS` (0x40028278 on). Pin 15's EDGE_LOW is bit 30 of
  `INTR1`; a store of 1 there clears it (access "WC"). IO_BANK0's interrupt is IRQ 21 (`IO_IRQ_BANK0`).
- **Hazard3's interrupt controller.** CSR 0xbe0 (`meiea`): the bits 31:16 of a write go to the window of 16
  IRQs that bits 4:0 choose, so `csrs 0xbe0` with 0x00200001 enables IRQ 21. 0xbe1 (`meipa`) shows what is
  pending, the same way. `mie` bit 11 (MEIE) and `mstatus` bit 3 let it come; `mcause` is then 0x8000000b.
  The assembler does not know these names, so the programs write the numbers, with a comment.
- **`wfi`** waits until an enabled interrupt is pending. The model moves time on to the next one that can
  come (the timer reaching `MTIMECMP`, or the next change of the button in a check). If none can, the core
  sleeps for ever, and the model ends there, as in chapter 23.
- **The second core.** Core 1 waits in the boot ROM. Core 0 sends it 0, 0, 1, a value for `mtvec`, the stack
  pointer and the address to start at, through SIO's FIFO (`FIFO_ST` 0xd0000050: VLD bit 0, RDY bit 1;
  `FIFO_WR` 0xd0000054, `FIFO_RD` 0xd0000058; 4 words deep). Core 1 sends each number back; a wrong one starts
  the sequence again. The model runs core 1's side of the boot ROM as that rule, not as ROM code, and then runs
  the two cores in turn, one instruction each. `CPUID` (0xd0000000) and `mhartid` read 1 on core 1. The output
  register, `MTIME` and the memory are shared; the FIFOs, `MTIMECMP` and the interrupts are each core's own.
  Core 1's boot ROM runs `h3.block` before each read of its FIFO. So it takes a word only after core 0 has run
  `h3.unblock` (`slt x0, x0, x1`), and `send` runs one after each store to `FIFO_WR`. An earlier unblock is latched.

What the model still leaves out, and the page says so: the clocks' set-up (and so exact times), the other
parts of the chip, priorities and nesting of interrupts, and `h3.block` in the learner's own programs.

## The task first

"A blink you can pause": the timer's interrupt flips the LED every 250,000 ticks. A press of the button on pin 15
pauses the blink, and the next press starts it again. The main program sets up both interrupts, then waits
with `wfi` for ever. The check presses the button at set times, and looks at how often the LED changed in each
part: it changes while the blink runs, and not while it is paused.

It needs: the tick, `MTIMECMP` with its high half, `mtvec`, `mie` bits 7 and 11, `mstatus` bit 3, IO_BANK0's
`PROC0_INTE1` and `INTR1`, `meiea`, a handler that reads `mcause`, `mret`, and `wfi`.

## Lessons

| | Lesson | What it adds | Question |
| --- | --- | --- | --- |
| 24.1 | A clock that ticks | TICKS `RISCV_CYCLES` and `RISCV_CTRL`, SIO `MTIME`; a blink that waits for a time, not a count of rounds | The LED flips each time `MTIME` has gone up by another 1000. How long is that on the board? About a millisecond |
| 24.2 | The board's timer interrupts | `MTIMECMP` and `MTIMECMPH`, `mtvec`, `mie` bit 7, `mstatus` bit 3, a handler that flips the LED, moves `MTIMECMP` on and returns with `mret`; `wfi` | What is in `mcause` in the handler? The top bit and 7 |
| 24.3 | A button that interrupts | IO_BANK0 `PROC0_INTE1` (pin 15, EDGE_LOW), `meiea` for IRQ 21, `mie` bit 11; the handler clears the edge in `INTR1` | Without the store at `INTR1`, what would the LED do after the first press? Flip again and again |
| 24.4 | Which interrupt came | One handler: `mcause` tells the timer (7) from the pin (11); the button halves the blink's time | What is in `mcause` when the button's interrupt comes? The top bit and 11 |
| 24.5 | The second core | The FIFO, the six numbers that start core 1, its own stack; core 1 blinks while core 0 sleeps | Before it sends a 0, `send` empties the FIFO of core 0. Why? Core 1 may have sent a 0 before |
| Task | A blink you can pause | | |
| More practice | A light for a second | The button's interrupt lights the LED and sets `MTIMECMP` one second on; the timer's interrupt puts it out | |

The programs to mend: 24.1 the tick is never started (`RISCV_CTRL` stays 0), so `MTIME` stays 0 and the LED
never flips; 24.2 the handler does not move `MTIMECMP` on, so the interrupt comes again at once and the LED
flickers; 24.3 the pin's interrupt is set for EDGE_HIGH (bit 31), so the LED flips when the button is let go,
not when it is pressed; 24.4 the handler tests `mcause` against 7 without its top bit, so the timer's interrupt
is taken for the button's; 24.5 core 0 sends 0 as the value for `mtvec`, and after the first three numbers a 0 makes
core 1 start the sequence again, so it never starts (the model found that this lesson's first draft did just that).
Each uses other registers than the example, so no line of step 3 mends it. (A first idea for 24.5, the stack and
the address swapped, was dropped: core 1 then runs left-over bytes of SRAM, so no hint could say what happens.)

As in chapter 23, each program has a second file `setup.s` with `setup` (pin 25 as an output, pin 15 where the
lesson uses the button, and the tick), so the lesson's own lines stay short. It does not release IO_BANK0 and
PADS_BANK0 from reset again: the boot ROM has done that, and chapter 23 shows how. Lesson 24.5 has a third file
`fifo.s` with `send`. The programs have up to 87 lines in all; the phone shows one file at a time.

## New on the page

- **The panel "The board"** gets a line for the time: "`MTIME`: 1,234 ticks (about 1.2 ms)", or "The tick is not
  started, so `MTIME` stays 0." With the second core, a line for it: "Core 1 waits in the boot ROM" or "Core 1
  runs line 31 of main.s".
- **The panel "Machine registers"** of chapter 22 shows the board's `mtvec`, `mepc`, `mcause`, `mie`, `mip`,
  `mstatus`, `mtime` and `mtimecmp`. `mie` and `mip` show bit 11 too, and `mcause` 11 means "a pin's interrupt,
  through IRQ 21" on this board.
- A Step that takes an interrupt says so, as in chapter 22: "The button's interrupt came before line 14 of
  main.s could run. The processor kept that line's address in `mepc` and went to the handler."
- Run presses the button at set times on the pages that need it (`board.presses`), and says so. Step uses the
  panel's button: a core that only the button could wake waits for it, and the words say to hold it.
- The table of stores goes by the cycle of the board once time has passed in a sleep or core 1 runs, and marks
  core 1's stores.
- Checks: a button list in cycles, as in chapter 23; `board` facts for the changes of the LED between the changes
  of the button (`window0`, `window1` and so on), the tick, MTIMECMP, `mtvec`, `mie`, `meiea` and core 1.
  Also the shortest and longest time the LED stays on, two changes in one interrupt, a level bit of pin 15,
  and a `ret` that leaves the handler before it set `ra` itself.
- Hints for the set-up of interrupts are shared (`IRQ` in `content/pico-interrupts/setup.mjs`): a missing `wfi`,
  `mret`, `.balign`, a bit of `mie` or `mstatus`, `meiea`, a level bit or no bit in PROC0_INTE1, the tick or a
  half of MTIMECMP.
- Pictures of the panels after Run at 390 and 1280 px, light and dark: `plans/pico-interrupts/` (the timer,
  the button with Run's presses, and both cores).

## Hints, checked

The breaking script of chapter 23, on the model and on every line of every file, broke the answers 1,586 times:
24.1 127, 24.2 179, 24.3 194, 24.4 254, 24.5 292, the task 271, the practice 269. Every group of hints was read.
Untrue ones were fixed: shared hints now say which piece of the set-up of interrupts is missing, and the facts
behind them look at what the program did (bit 3 of `mstatus` ever set, a trap at an address with no program),
not at a moment inside a handler.

## The file for a board

Each lesson and the task can make a UF2 file, as in chapter 23. The owner is asked once, through the parent
session, to try the task's file on a Pico 2, with the steps and what to look for.
