# Plan: Starting from nothing

Part 7, optional: "Without an operating system". Chapter 21, folder `bare-metal`. The first chapter of the part.

**At the end of the chapter the learner can** write a program that starts with no Linux under it: it places
itself in memory, sets up its own stack, clears its own memory, and sends text to the screen through a serial
port.

**It needs** functions and the stack (Chapter 8), and linker scripts (Chapter 10, lesson "Where the linker puts
each part"). It needs runtime-riscv v0.1.0-rc.6, which adds the machine without Linux.

## How the programs run

Every program so far ran on Linux: `ecall` asked Linux to print, or to end the program. In this chapter there is
no Linux. runtime-riscv rc.6 (PR "A machine without Linux") adds a second machine to the page, built with
`machine: 'bare'`. Its devices are those of QEMU's `virt` machine, at the same addresses, so a learner's program
also runs on `qemu-system-riscv64 -M virt -bios none -kernel program`. `tests/qemu/bare.mjs` in the runtime
compares the two.

| Address | What | Used in |
|---|---|---|
| 0x80000000 | memory, 1 MB | every lesson: the script puts the program here |
| 0x10000000 | a serial port (a 16550): a byte stored at 0x10000000 is sent, and bit 5 of the byte at 0x10000005 says whether it can take the next one | 21.1, 21.4, task, practice |
| 0x100000 | the test device: storing 0x5555 turns the machine off | every program's last three lines |

- **The program starts** at `_start`, with every register 0, `sp` too. Nothing has set up a stack.
- **The last three lines** turn the machine off, in place of the `ecall` of every program so far:
  `li t6, 0x100000`, `li t5, 0x5555`, `sw t5, 0(t6)`. They are `OFF` in `content/system.mjs`. They use `t5`
  and `t6`, so the registers that a lesson shows keep their values at the end.
- **Every script starts with `ENTRY(_start)`.** Without it, `ld` takes the first byte of `.text` as the entry,
  not `_start`, and the machine begins there (found while building: a line put above `_start` ran).
- **The serial port takes time** to send each byte (160 instructions). A byte that comes while it is busy waits
  in one holding register, and the next one takes its place. A real port does the same. QEMU's port does not
  make a program wait, and the lesson says so.
- **Memory that the file does not fill** (`.bss` and the stack) holds left-over bytes, as on a board that was
  just switched on. The check tries other left-over bytes (a trial with `start`), so a program that does not
  clear its `.bss` fails honestly. QEMU's loader clears `.bss`, and the lesson says so.
- **How a run ends:** the test device gives status 0. A fault (such as a store to an address with no memory)
  stops the machine, because no handler is set up: the page says which line and what. A program that never
  turns the machine off runs into the time limit.

### What the page shows

No new panel. The Output box shows what the serial port sent. Registers and Memory work as before. New words:

- for a fault, with the line: "The machine stopped at line 9: a store to an address where there is no
  memory. There is no Linux here to end the program, and no handler for the fault." The kind of fault comes
  from `mcause` (load, store, an instruction that cannot run, `ecall`);
- for a program that ran into the time limit: it did not turn the machine off;
- for a program for Linux typed here: an `ecall` stops the machine with the words "There is no Linux here to
  answer an `ecall`".

So there is no new look, and no pictures are needed. Chapter 22 adds a panel for the CSRs, with pictures.

### Lines of a program

Programs here have two files, `main.s` and `link.ld`, like Chapter 10, and they end with three lines that turn
the machine off. So, as in Chapters 8 to 10, an example may have 25 lines, each at most 33 characters.

## The lessons

Five lessons, each with one idea, the guess, Run, Step and a program to fix. Every number below is checked on
a local build of runtime-riscv `main` 457bd99 (the release is next), and in `tests/attempts.mjs`.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 21.1 | No Linux to ask (`no-linux`) | Without Linux nothing answers an `ecall`. The program sends a byte by storing it at the serial port's address, and turns the machine off with the test device | `li t1, 72` and `sb t1, 0(t0)` with `t0` = 0x10000000: does Output show **H**, 72, or nothing, because no `ecall` asked? | The program sends `O` and `K`, but the second `sb` stores at 0x10000001, which is another register of the port. Output shows `O` alone. Store both at 0x10000000. Other letters are tried |
| 21.2 | Where the program starts (`placement`) | The linker script puts the code at 0x80000000, where the memory is, and the machine starts at `_start`, which `ENTRY` names | `la t0, _start`: does `t0` hold 0, 0x10000 and a little more, or **0x80000000**? | The script puts `.text` at 0x10000, as Linux programs were. The build fails: there is no memory there. Put it at 0x80000000 |
| 21.3 | A stack of your own (`own-stack`) | `sp` is 0 when the machine starts. A program that calls a function must point `sp` at room it has chosen: a label that the script makes | The program calls a function that saves `ra` on the stack, with `sp` 0. What happens: it works, **the machine stops with a store fault**, or Linux ends it? | Make `sp` point to `stack_top`, which the script sets to 0x80100000, the top of the memory. The page tries other left-over values in every register |
| 21.4 | Wait for the serial port (`wait-port`) | The serial port is a device, not memory: its byte at 0x10000005 changes by itself. Bit 5 says that it can take the next byte, and a program waits for it | Three `sb` of H, e and y in a row, with no wait: does Output show Hey, **Hy**, or H? | Send `Ready` from a loop over the text that does not wait. Add the three lines that wait for bit 5. Other texts are tried |
| 21.5 | Memory that nobody cleared (`clear-bss`) | `.bss` is not in the file, so on a board it holds whatever was there. Start code clears it, from a label at its start to one at its end that the script makes | A counter in `.bss` gets 1 added. What does it hold: 1, **a number that nobody chose**, or 0? | The start code clears 8 bytes, but `.bss` has two counters. Clear from `bss_start` up to `bss_end`. Other left-over bytes are tried |

21.3 uses
`call` and a function that saves `ra`, from Chapter 8. 21.4 reads a byte with `lbu`, `andi` and `beqz`, from
Chapters 3 and 5, and its Step follows the wait loop round a few times, then Run shows the rest. 21.5's loop is a
loop over memory from Chapter 4, with `sd x0`. Branches are `beq ..., x0`, as the course taught, not `beqz`.

**The task: hello from nothing** (`task`). Given: `link.ld` (code at 0x80000000, `.data`, `.bss` with its two
labels, a stack), a text `msg` in `.data`, a counter `sent` in `.bss`, and a function `put` that sends the
byte in `a0` without waiting. `_start` is empty but for the last three lines. The learner writes the start code
and the function `print`: set `sp`, clear `.bss`, make `put` wait, and call `put` for each byte of `msg`, adding
1 to `sent` each time. The page checks Output and `sent` with other texts (`set`), and with other left-over bytes
(`start`), so each of the four pieces must be there.

**More practice** (`practice`): send a number as its digits. `a0` holds a number from 0 to 999. Send its decimal
digits and a line end, with the waiting `put` given. It uses `divu` and `remu` from Chapter 3. Other numbers are
tried, 0 too.

## Left out, and why

- **Copying `.data` from flash to memory** (`AT` in the script). This machine loads the file into memory, as
  QEMU's loader does. Chapter 23 meets it on the board, where the program lives in flash.
- **Setting the serial port's speed** (the divisor latch). QEMU's port and this one need no set-up. Chapter 23
  sets up the board's own devices.
- **Reading from the serial port.** Nothing in this part needs input. The machine never receives a byte.
- **Interrupts and `mtvec`.** Chapter 22.

## What the page code needs

- runtime-riscv v0.1.0-rc.6 pinned, in its own pull request.
- A chapter field `machine: 'bare'`, which every lesson, task and practice page of the chapter takes, and which
  goes to `build`. The playground link takes it along, so a learner's program runs there on the same machine.
- `content/system.mjs`: `OFF`, the three lines that turn the machine off.
- `src/messages.mjs`: words for `{fault}` with `crash.cause`, and for a program that did not turn the machine off.
- `src/check.mjs`: the usual hints say "the last three lines turn the machine off" on such a page.
- A manual entry for `.bss`.
- `tests/content.test.mjs`: examples of up to 27 lines in this chapter (two file heads, `ENTRY` and the script).

## Hints, checked

A script broke each answer of the chapter in about 100 small ways (a line left out, two lines swapped, an
instruction, a register or a number changed): 698 programs. Each ran on the runtime, and every group of hints
was read. Fixed from that: one shared hint for a fault (`FAULT` in `content/system.mjs`) in place of the usual
words about the last three lines, which were not true for a load from a wrong address; narrower conditions for
three hints that showed for programs they did not fit; plain words for a part that a script puts outside the
memory. Two programs that the list of attempts called wrong were right, and are now right answers: a wait after
each store, and a wait for bit 6 (all sent).
