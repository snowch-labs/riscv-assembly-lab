# Plan: How Linux runs a program

Part 6, optional. Chapter 19, folder `system-calls`. Between "The order of loads and stores" (18) and "Every
program has its own memory" (20).

**Status.** The owner said on 2026-12-28 that a plan needs no yes, and a chapter goes live once the independent
review approves and every check passes. Built on `course/system-calls`, checked on runtime-riscv v0.1.0-rc.6.

**At the end of the chapter the learner can** ask Linux to do work, read its answer, and say what Linux does when a
program breaks a rule.

**It needs** `ecall` and write (Chapter 1), branches (3), loads and stores of bytes (5) and the parts `.data` and
`.rodata` (1 and 5). It needs runtime-riscv v0.1.0-rc.6: a step lists its `traps`, and a crash names its `cause` and `value`.

## What the runtime gives, checked on rc.6

Each step's state has `traps`, a list of `{cause, interrupt, value}`; a crash has `cause` and `value`. A run lists no
traps. Checked with the real runtime:

| Program | Traps |
|---|---|
| The first instruction of any program | cause 12 (a page fault on fetching), the address of `_start`. Linux brings the page in |
| `ecall` of write or exit | cause 8. Its value is an old one, so the page does not show it |
| write to the output 7 | cause 8, and `a0` holds -9. The program goes on |
| `csrr t1, sstatus` or `csrw sscratch, t0` | cause 2, the instruction's 32 bits. Linux ends the program with signal 4 |
| The first store to a page of `.data` that no instruction used | cause 15, its address. Linux gives the page; the store runs again |
| A first load there, then a store | cause 13, then cause 15 (Linux first gives the page for reading) |
| A store into `.rodata` or the instructions | cause 15. Linux ends the program with signal 11 |
| A store past the last page of the program | cause 15. Signal 11 |
| A loop of 800 steps | no interrupt: the clock stands still between steps, so every run lists the same traps |

`rdtime` and the other counters are refused in user mode on this machine (cause 2), so no lesson uses them.

## What the page needs

- **A new panel, Traps** (`src/traps.mjs`), on a page whose lesson or `fix` has `traps: true`. After each Step it
  lists the traps of all the instructions that the Step ran, in a table of three columns: the cause as a number,
  what the processor reports (in words, with the address or the instruction's bits where that value means
  something), and what Linux did (went back, gave the page, or ended the program with signal N and its name). A run
  shows only the trap that ended the program, and says that Step shows each one. It stands with the registers in the
  open step on a wide screen, as every panel does since PR #63. Pictures at 390 and 1280 px were taken on rc.6: lesson
  19.1 after Run to line 11 (three traps), and lesson 19.5 after Run (the trap that ended it).
- The panel is general: a module of its own, a field `traps`, and two hooks in `src/workbench.mjs`, one in a run and
  one in a Step. Chapter 20 adds a `translate` panel the same way.
- Manuals: `csrr` and `csrw`.
- `src/check.mjs` needs nothing: an `again` with `expect.out` already compares Output.

## The lessons

Each has the four steps (guess, Run, Step, fix). Programs are at most 33 characters wide.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 19.1 | A call into Linux (`system-call`) | An `ecall` hands the processor to Linux (cause 8). Linux does the service in `a7` and answers in `a0` | After write of 3 bytes (Run to line 11): does `a0` hold 1 (an ecall changes no register), **3**, or 0 (an answer of 0 means it went well)? | `mv s1, a0` stands before the `ecall`, so `s1` gets 1. Move it after. The page also puts 4 in `a2` |
| 19.2 | When Linux says no (`refused`) | A refused call is no crash: the program goes on, and `a0` holds a negative number (-9, a bad output number) | write to the output 7: does Linux end the program (a refusal is a crash), does Output show Hi (Linux writes anywhere), or **nothing is written and `a0` is negative**? | `beq a0, x0` takes 0 as the refusal. It must be `bge a0, x0`: the page also puts 7 and 2 in place of the output 1 in `a0`, and asks for -1 and 0 bytes |
| 19.3 | Registers for Linux alone (`linux-only`) | A program runs in user mode; a control register of supervisor mode gives cause 2, and Linux ends it (signal 4) | `csrr t1, sstatus`: does `t1` get its bits (a program may read every register), 0 (a forbidden read gives 0), or **Linux ends the program**? | The program keeps a copy of `t0` in `sscratch`. Keep it in an ordinary register. The page changes the 300 to 400, which `fcsr` could not hold |
| 19.4 | Memory that comes when it is used (`fresh-page`) | Linux gives a page at its first use (cause 15 with the address), where the program may use it that way, and the same instruction runs again | A store to the second page of `room`, then a load (Run to line 12): does Linux end the program (no page yet), **does `t3` hold 7**, or 0 (the trap skipped the store)? | A loop stores 1000 numbers in a `table` of 16 bytes and breaks off past the program's memory. Make room: 8000 bytes. The page also runs 700 |
| 19.5 | Memory that may only be read (`read-only`) | A page fault where the program may not store is not mended: signal 11 | `sb` into `.rodata`: does Output show Hi (a program may change all its memory), does Linux mend it (every page fault is mended), or **does Linux end the program**? | A word in `.rodata` should get a capital. Move it to `.data`. The page also tries another word |

The first Step of every program lists cause 12. 19.1 says so in one sentence, and 19.4 explains it.

**The task: whisper a text** (`task`). The text "Hi THERE, Bob 42!" stands in `.rodata` and ends with a 0. Move it
where the program may change it, turn its capitals into small letters, count its characters, write it with one
system call, and keep write's answer in `s1`. Output must show `hi there, bob 42!`, and `s1` must hold 17. The page
also tries A and Z and their neighbours, another word, an empty text, the program at another address, and a write
that Linux refuses (7 in place of the output 1), where `s1` must hold -9. Copying `a2` into `s1` is refused. Linux does
the writing; it differs from Chapter 5's practice, which made
capitals in memory only.

**More practice: one letter at a time** (`more-practice`). Write a text backwards, one character with each system
call: "stressed" gives "desserts". Other texts, one letter, an empty text, and another address.

## What the chapter leaves out

- Interrupts. The machine's clock stands still between steps, so a lesson never sees one. Chapter 22 teaches them
  without Linux.
- How Linux loads a program file, and the stack at the start. They need a picture of the file, which Chapter 10 has.
- A small teaching kernel. The traps of the real Linux show what the learner needs.
- Reading input: a page cannot type into a stepped program yet, and the task needs none.
