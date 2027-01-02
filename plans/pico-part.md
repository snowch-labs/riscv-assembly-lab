# A part of its own for the Pico 2: plan

Private: this file names lessons of the old course and pages as they are now. Status: **approved by the owner on
2027-01-02** (the four decisions at the end), with one more rule: do not progress too quickly. The mock is at
https://claude.ai/artifact/CodfY7UNhGn9qAjTUZk6ci. It follows [real-board.md](real-board.md) (chapter 23, PRs 103 and
106), and it changes that chapter's place and outline.

Built so far (tracker: issue 132 of org-task-tracker):

1. PR 107: See it first on each board page, the panel's line, the card's sentence, "You need" and "Where to go next".
2. This PR: Part 8 with chapter 23 "Meet the Pico 2" (`pico-start`) and chapter 24 "Light the LED yourself"
   (`pico-led`). The old chapter is chapter 25 (`pico`) until its pages get chapters of their own.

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

### Pacing

The owner's rule: do not progress too quickly. Chapter 23 today puts a pin's function, its pad, its isolation and its
output enable into one given file, and then asks for a blink on the next page. That is the pace to avoid. So:

- **One new idea per lesson.** A lesson changes one thing about the program of the lesson before, and names it.
- **The board shows each step.** Every lesson in the chapters on pins ends in something the learner can see on the
  board, or a plain "nothing yet, and why": the LED stays dark until the last step that lights it, and the panel says
  which step is still missing.
- **Nothing is used before it is taught.** No given `setup.s` with lines the learner has not met. Where a page still
  gives set-up, each line is one the learner wrote in an earlier lesson.
- **A short "You know already" box** at the start of each chapter, with links to the earlier chapters it builds on
  (memory and stores in chapter 4, traps in 21, timers and interrupts in 22).
- **Four or five lessons a chapter at most, then the chapter's task and practice.** More chapters, each shorter, rather
  than long ones.
- **Optional pages are marked,** and no later page depends on them.

### The outline

Chapter numbers are working names. Each chapter has a task and a "More practice" page, as everywhere in the course.

| Chapter | Lessons, one idea each | Old lessons it covers (issue 71) |
| --- | --- | --- |
| **1. Meet the Pico 2** | 1. Get your Pico 2 ready (23.1 as now). 2. Where your program lives: the program and its data are in flash from 0x10000000, a number that changes goes in SRAM from 0x20000000, and registers of 32 bits (the old 23.2 folded in, on 2027-01-02: it showed nothing on the board, and its fix was a Part 2 skill). 3. The chip's parts at their addresses: RESET, and a bit of it. Task: count the parts held in reset, in SRAM. Practice: copy a list from flash to SRAM. | board-led, rv32-sum (with 4-byte elements loaded and added) |
| **2. Light the LED yourself** | 1. A part held in reset: release IO_BANK0 and the pads, and wait for RESET_DONE. The LED stays dark, and the panel says why. 2. Choose what drives the pin: function 5, SIO. 3. Unlock the pad: clear its isolation, with load, `and` and store. 4. Turn the output on: output enable, then the output bit. The LED lights, with the learner's own set-up. 5. Set, clear and flip one bit without touching the others: the SET, CLR and XOR copies. Task: the whole `setup.s`, checked also on a board held in reset. Practice: put the LED out with GPIO_OE_CLR. | part of gpio-blink |
| **3. Blink** | 1. A wait that counts down, and why its length is in instructions. 2. On, wait, off, wait. 3. One flip in place of two stores (XOR). 4. A function for any pin, built with `sll` from the pin's number (in another file). | gpio-blink, peripheral-call (part) |
| **4. Read a button** (optional: a Pico 2 H and a button, or BOOTSEL if it proves possible) | 1. A pad as an input: input enable. 2. A pull-up, and a free pin that may read 0 or 1. 3. Held reads 0. 4. Follow the button (today's 23.4). | button-polling |
| **5. The chip's clock** | 1. Instructions are not time: the same wait at two lengths. 2. MTIME, the clock that counts on its own, and its tick. 3. Wait until MTIME reaches a time. | part of timer-blink |
| **6. Interrupts on the chip** | 1. The timer's interrupt, as on `virt` in chapter 22, now on the chip (today's 23.5). 2. The chip's interrupt controller, `meiea`, for its other parts. 3. A pin's interrupt, and a button that bounces (optional). Task: "A blink you can pause", with the LED off while paused. | timer-blink, button-irq, combined-events |
| **7. Two cores** | 1. Core 1 sleeps until core 0 starts it, through the FIFO. 2. Two cores and one LED. 3. A spinlock. 4. A counter that both cores update, and a signal when core 1 is done. | multicore-counter |
| **8. From assembly to C** | 1. The blink in C. 2. `volatile` and the chip's registers. 3. `-O0` against `-O2`. (Below.) | none: new |
| **Project** | The reaction game (PR 100), moved here from Part 7. | as now |
| **Where to go next** | One page, no program. | none |

Chapter 21's owed topic, a part loaded at one address and copied to another, fits chapter 1 or chapter 8. It is left for
the chapter's own plan.

The learner writes, in chapter 2, what `setup.s` does today. After that chapter, later pages may give `setup.s` again,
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

- **"In C" must match the store.** Checked on 2027-01-02 in pico-sdk 079c6f3 (`hardware_gpio`):
  `gpio_set_function` sets the pad's input enable, clears its output disable, writes the function and then clears the
  pad's isolation. So it does lessons 2.2 and 2.3 in one call, and its note goes on 2.3, saying so. On the RISC-V cores
  (no GPIO coprocessor), `gpio_put` is a store to SIO's SET or CLR register, `gpio_xor_mask` a store to SIO's flip
  register at 0xd0000028, `gpio_get` a load of SIO's input register, and `gpio_set_dir` a store to the SET or CLR
  register of output enable. `gpio_pull_up` sets the pad's pulls.
- **The C lessons' wait.** The measured C keeps its wait with an empty `__asm__ volatile ("")` line, which no lesson
  teaches. A `volatile` counter also keeps the wait, but stays on the stack even at `-O2`, which spoils 8.3. Lesson 8.1
  needs a wait the learner already understands, or one sentence for that line.
- **The answer files on the board:** 23.3, 23.4, 23.5, the task, both practice pages and the reaction game, each with
  what it should show. The owner drags them on. This checks that the model matches the chip.
- **BOOTSEL as the button:** it shares a pin with the flash chip, so the code that reads it runs from SRAM. It needs to
  be checked in the datasheet (also as an interrupt) and added to the model.
- **Spinlocks** are not in the model. The two-cores chapter needs them.
- **Each chip fact** on a new page is checked against the RP2350 datasheet.
- **Checks that came up in PR 2:**
  - A pad that gets ISO again while it drives: the RP2350's pads latch their state while isolated, so the LED may stay
    lit. The model puts it out. No page depends on it (24's practice uses GPIO_OE_CLR), but the model should latch.
  - A store to flash: the model stops. On a board the flash chip does not change, but the XIP cache may keep the stored
    word for a while. 23.2 says only that the flash does not change.
  - RESET_DONE: the model makes a released part ready 10 instructions after the store (it was 3), so a program that
    waits on RESET in place of RESET_DONE fails in the model. The chip's real delay is a few cycles of the slower clocks.
  - The value of RESET after the boot ROM (0x0d5df93f in the model), 23.3's question. Worth a look on the owner's board.

## Order

1. Chapter 23 now, in one PR: See it first on each board page, the panel's line, the card's sentence, "You need"
   with the Pico 2 H for the button's pages, and "Where to go next".
2. A mock of three pages of the part, for the owner (made 2027-01-02: https://claude.ai/artifact/CodfY7UNhGn9qAjTUZk6ci): the part's outline page, one lesson of chapter 2, and one lesson of
   chapter 8. The plan was approved on 2027-01-02.
3. One chapter per PR, with the same reviews and rc.6 checks, and old addresses kept.
4. The C chapter last, after the pin of runtime-linux and the offline save.

## Decisions

Approved by the owner on 2027-01-02:


1. The part of its own, with chapter 23 moved out of Part 7.
2. The scope rule: a Pico 2 on its cable, and the button's pages optional.
3. The C lessons in the page, with runtime-linux as a second pinned runtime.
4. The second offline save, separate from the course's.
