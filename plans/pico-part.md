# A part of its own for the Pico 2: plan

Private: this file names lessons of the old course and pages as they are now. Status: **a plan for the owner to approve**,
from the owner's review on 2027-01-02. Nothing here is built yet. It follows [real-board.md](real-board.md) (chapter 23,
PRs 103 and 106), and it changes that chapter's place and outline.

## Why

The owner tried chapter 23 on a real Pico 2 on 2027-01-02:

- 23.1's file lit the LED. It is the first file of the course tried on a real board.
- 23.2 runs only in the page, and does nothing on the board.
- 23.3 to 23.5 and the task give a file only after the fix passes. A learner who wants to see something happen on the
  board first cannot.
- The chip itself is hidden in the given `setup.s`: resets, pin functions, pads, isolation, output enable, pulls. The
  second goal of the course is how a computer works, and the course teaches little about the one real computer it has.

## The rule for the part

- **A Pico 2 on its USB cable, and nothing else.** A learner drags a file onto the board, as in 23.1. No soldering, no
  probe, no install and no terminal. Every page also works with the model in the page alone.
- **Pages that need wiring are optional and say so:** the push button needs a Pico 2 H (headers fitted) or soldered
  headers, and wires. Whether the board's BOOTSEL button can replace it is to find out (below).
- **What needs more is named once, at the end:** a last page, "Where to go next". It says what serious work takes: a
  computer with the Pico SDK (Raspberry Pi's VS Code extension), MicroPython as the gentlest start, a debug probe with
  OpenOCD and gdb, and a soldering iron or a Pico 2 H. It links Raspberry Pi's guides and promises nothing the course
  does not do.
- **The model stays, as the way to see inside.** The board shows the real effect. The model steps, shows the registers
  and stores, and gives the hints. Its panel says that it is a model of the Pico 2 in the page, with no board connected.
  It stays in CI as the checker of every answer and every wrong attempt.

Considered and set aside on 2027-01-02: a debug probe as a prerequisite (soldering, OpenOCD built on the learner's
computer, RISC-V debugging of the RP2350 reported as unreliable); a monitor program on the Pico (hidden code on the
board, and it bends the interrupt lessons); other boards such as the ESP32-C3 or C6 (a second target and image format;
a possible later, separate part); xv6 (it needs RV64 with supervisor mode and page tables, which the Hazard3 cores do not
have).

## On every board page

- **See it first:** a Download at the top, for a ready-made file that does what the finished page does. The learner
  gets only a compiled file, so the fix stays a puzzle. The file is built from the page's answer, either when the site
  is built or in the page (to decide), and a test checks that it passes the page's own check on the model.
- **The card "Try it on your Pico 2"** after a pass stays, for the learner's own program. It gains one sentence: the
  file is the program that passed; change it, and choose Run and check again for a new file.
- **"In C":** a short note that shows the Pico SDK call next to the store the learner wrote. For example, `gpio_put`
  and `gpio_xor_mask` for the blink, `gpio_pull_up` and `gpio_get` for the button, a repeating timer for the timer, and
  `multicore_launch_core1` for the second core. It shows C to read only. Each call is checked against the SDK's source
  before it goes on a page.

## The part: "A real computer: the Pico 2" (Part 8)

Part 7, "Without an operating system", keeps chapters 21 and 22 on the `virt` machine. Chapter 23 moves out into this
part, with the reaction game. On 2026-12-31 the owner asked to keep the board in Part 7. This plan changes that, and it
needs the owner's approval. Chapter numbers below are working names. The old addresses of chapter 23's pages keep
leading to their new places, as in PR 103.

| Chapter | Lessons | Old lessons it covers (issue 71) |
| --- | --- | --- |
| **Meet the chip** | 23.1 as now; the memory map (flash at 0x10000000, SRAM at 0x20000000, the boot ROM, the chip's parts); how the chip starts (boot ROM, the image in flash, UF2); 32-bit registers as a short note, in place of today's 23.2; code copied from flash to SRAM at the start | board-led, rv32-sum (the sum of 4-byte elements), chapter 21's owed part loaded at one address and copied to another |
| **Pins** | resets; a pin's function (IO_BANK0); its pad (isolation, input enable, pull-up and pull-down, a free pin); SIO's output and output enable; the SET, CLR and XOR aliases; the blink; the button (optional page); a function for any pin, with `sll` | gpio-blink, button-polling, peripheral-call |
| **Time and interrupts** | a count-down wait compared with the timer; MTIME; the timer's interrupt; Hazard3's interrupt controller (`meiea`); a pin's interrupt and a button that bounces (optional); task "A blink you can pause", with the LED off while paused | timer-blink, button-irq, combined-events |
| **Two cores** | starting core 1 through the FIFO; two cores and one LED; spinlocks, and a counter that both cores update; a signal when core 1 is done | multicore-counter |
| **From assembly to C** | three lessons in the page, below | none: new |
| **Project** | the reaction game (PR 100), moved here | as now |

The learner writes, in Pins, what `setup.s` does today. After that chapter, later pages may give `setup.s` again,
because the learner knows what is in it.

Bare-board inputs that may give lessons with no wiring, each to check against the RP2350 datasheet first: the BOOTSEL
button, the temperature sensor through the ADC, the supply voltage (VSYS/3, believed to be on GP29), the true random
number generator, the core's cycle and instruction counters, the watchdog and its scratch registers. The LED can also be
dimmed through PWM.

## From assembly to C: C compiled in the page

Measured on 2027-01-02:

1. **Here:** `blink.c` flips the LED with `*(volatile uint32_t *)0xd0000028u = 1u << 25;`, and no Pico SDK. Clang 14
   with `--target=riscv32 -march=rv32imac -mabi=ilp32 -ffreestanding -fno-pic -fno-addrsig` and `-O2` or `-O0` writes
   32-bit RISC-V assembly. At `-O2` the store is `sw a1, 40(a0)` with `a0` = 0xd0000000. runtime-riscv rc.6 builds it
   with the given `setup.s` and a `main.s` that calls `setup` and then `blink`. On the model the LED changes every
   9,000,003 cycles at `-O2` and every 27,000,011 cycles at `-O0`, which keeps its counter on the stack.
2. **The owner's Pico 2:** both UF2 files blink, and `-O0` is slower.
3. **C Foundry's runtime** (runtime-linux v0.2.0-rc.5, hosted, in headless Chromium): the guest has Debian clang
   14.0.6 with the `riscv32` target. With the same flags it writes the same assembly line for line (only the `.ident`
   line differs). Start 3.2 s; the first use of Clang 57 s and the first compile 10 s, over a test proxy that fetched
   one file at a time; each compile after that 1 to 2.5 s. About 92 MB was read in all.

So a page can run C Foundry's runtime beside this course's runtime: Clang in Linux writes the assembly, rc.6 builds it
with `setup.s`, the model runs it, and the learner drags the file onto the board. Every step is a real tool, so CDG-203
holds (issue 104).

The lessons:

1. **The blink in C:** the store of 23.3, written in C as a `volatile` store to SIO's XOR register. The learner builds
   it, finds the `sw` in Clang's assembly, and runs it on the board.
2. **`volatile` and the chip's registers:** the same C without `volatile`, and what Clang then leaves out. The check
   reads the assembly and the model.
3. **`-O0` against `-O2`:** the same C at two levels. The LED blinks about three times slower at `-O0`, which the
   owner has seen on the board. The learner finds why in the assembly: the counter on the stack.

To do before these lessons:

- Pass `-fno-addrsig`: rc.6's GNU assembler refuses `.addrsig`, which only LLVM knows.
- Teach the model's fast path for waits (`skipWait`) Clang's count-up loop (`addi` of 1 and a `bgeu` back), or checks
  take about 15 s for 40 million instructions.
- Pin runtime-linux as the course pins runtime-riscv, under the runtime release contract. This is a new dependency on
  another repository, a decision for the owner.
- Measure a real course page: the first compile, on a computer and on a phone. The C pages say "on a computer" if a
  phone is too slow.

## Offline

Today the course saves itself and runtime-riscv in Settings. The C lessons add a second runtime, much larger, that
only three pages use. So it gets its own save, separate from the course's:

- The shared shell already has this for C Foundry: `platform/shell/src/runtime-offline.mjs` saves runtime-linux through
  its frame, keeps the files a start fetches ("keep as you go", OU-17), saves each add-on set on request, and offers an
  add-on when a lesson needs it, with an offline guard (`needSet()`, OU-18).
- runtime-linux's disk comes in sets: `core` (213 blocks: Linux, GCC, TinyCC, make) and `clang` (407 blocks: Clang and
  LLVM 14), among others. The cached blocks are 256 KB each, so saving `core` and `clang` with the snapshot and the
  emulator would be about 185 MB. That is an estimate from the block counts, to confirm with a real save. The 92 MB that
  one compile read is what "keep as you go" would keep.
- Settings gains a second line under the course's own: "C compiler for the C lessons", with its size and its own Save.
  The course's main save stays as small as it is today and does not include it. A C lesson opened offline without it
  says so, and offers the save.
- The offline test (`tests/offline.cjs`) gains a run with the second save, and one without, where a C lesson must say
  what is missing.

## What to check before building

- **The answer files on the board:** 23.3, 23.4, 23.5, the task, both practice pages and the reaction game, each with
  what it should show. The owner drags them on. This checks that the model matches the chip.
- **BOOTSEL as the button:** it shares a pin with the flash chip, so the code that reads it runs from SRAM. It needs to
  be checked in the datasheet (also as an interrupt) and added to the model.
- **Spinlocks** are not in the model. The two-cores chapter needs them.
- **Each chip fact** on a new page is checked against the RP2350 datasheet.

## Order

1. Chapter 23 now, in one PR: See it first on each board page, the panel's line, the card's sentence, "You need"
   with the Pico 2 H for the button's pages, and "Where to go next".
2. The owner approves this plan, and a mock of two or three pages of the part.
3. One chapter per PR, with the same reviews and rc.6 checks, and old addresses kept.
4. The C chapter last, after the pin of runtime-linux and the offline save.

## Decisions for the owner

1. The part of its own, with chapter 23 moved out of Part 7.
2. The scope rule: a Pico 2 on its cable, and the button's pages optional.
3. The C lessons in the page, with runtime-linux as a second pinned runtime.
4. The second offline save, separate from the course's.
