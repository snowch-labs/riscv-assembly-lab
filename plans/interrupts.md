# Plan: Timers and interrupts

Part 7, optional. Chapter 22, folder `interrupts`. The second chapter of "Without an operating system".

**At the end of the chapter the learner can** let a timer interrupt a program, handle the interrupt, and let the
program go on where it stopped.

**It needs** Chapter 21 (the machine without Linux, its stack and serial port) and functions (Chapter 8). It runs on
the same runtime-riscv machine (`machine: 'bare'`, rc.6): the CLINT with `mtime` at 0x0200bff8 and `mtimecmp` at
0x02004000, the CSRs `mstatus`, `mie`, `mip`, `mtvec`, `mepc` and `mcause`, and `mret`. `mtime` goes up by 1 for
every 16 instructions, so every number below comes from a real run and is the same on every run. QEMU's `mtime`
follows real time, so its counts differ, and the lessons say so.

Every number here was checked on a local build of runtime-riscv `main` 457bd99, and is in `tests/attempts.mjs`.

## What the page shows

A new panel, "Machine registers" (`src/csrs.mjs`), under Registers. A lesson names its rows (`csrs: ['mtvec',
'mepc', 'mcause']`). Two columns, Register and Value, with what the value means under it in small text, so that
it fits 320 px:

- `mtvec`, `mepc` as addresses, with the line they point to ("the handler, at line 14 of main.s", "go back to
  line 7 of main.s"), or "no handler yet" and "no trap yet" for 0;
- `mcause` as "11, an ecall", or "top bit and 7, the timer's interrupt";
- `mstatus` as bit 3 on or off, `mie` and `mip` as bit 7 on or off (no new names such as MIE or MTIP);
- `mtime` and `mtimecmp` as numbers, `mtimecmp` "not set" while it holds the largest number.

A value that a step changed is marked, with "was ...". A step that took a trap says so in place of "Line 9 ran":
"The timer's interrupt came before line 14 could run. The processor kept that line's address in `mepc` and went to
the handler." An interrupt with no handler ends with its own words. Checked in `tests/browser.cjs` at 320, 390, 820
and 1280 px, light and dark; pictures at 390 and 1280 px were looked at.

## The lessons

Examples have up to 36 lines here (the timer set-up and the handler stand beside the code and the script).

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 22.1 | A clock that runs by itself (`read-clock`) | `mtime` counts up by itself | Load `mtime` before and after a loop of 200 instructions: is `t2` 0, **12**, or 200? | A wait loop that loads `mtime` once, so it never ends: put the label on the load. Other registers and `bge` than step 3 shows, so copying that block fails. `a4` ends at 50, and 90 is tried |
| 22.2 | A handler for a trap (`trap-handler`) | `mtvec` names the handler; a trap keeps its own line's address in `mepc`, and `mret` goes back there | Run to the `mret`: which line runs next, the line after the `ecall`, **the `ecall` again**, or the start? | Add 4 to `mepc` in the handler, in another register than `t0`, which the main program needs; `a0` ends at 16, another start is tried |
| 22.3 | The timer interrupts (`timer-interrupt`) | `mtimecmp`, bit 7 of `mie` and bit 3 of `mstatus` | What does `mcause` hold in the handler: 7, **the top bit and 7**, or 11? (`mtimecmp` is 2, so about 20 Steps of the loop show the interrupt) | Bit 3 of `mstatus` is missing; the handler reads `mtime`, which must be 20, and 45 is tried |
| 22.4 | Again and again (`next-tick`) | `mip` bit 7 stays on while `mtime` is at `mtimecmp` or past it, so the handler moves `mtimecmp` on | After the `mret`: the loop goes on, **the handler runs again at once**, or the program ends? Run stops at the second interrupt (164 instructions), where the handler is next. Step 3 says that a trap turns bit 3 of `mstatus` off and `mret` turns it on | Add `s0` to `mtimecmp` in the handler; `a1` = 30 after 3 interrupts, another period and count are tried |
| 22.5 | Save what the handler uses (`save-registers`) | An interrupt comes between any two instructions, so a handler saves what it changes | The handler leaves an address in `t0`, where the loop counts: 200, **far more than 200** (0x2004000), or none, as the machine stops at a fault? | Save and load `t2` and `t3` on the stack (step 3 shows `t0` and `t1`); the sum 5050, 3 interrupts and `sp` as it was, a shorter sum is tried |

**The task: a counter of ticks** (`task`). The learner starts the timer (`mtimecmp` from `period`, `mie`,
`mstatus`) and writes the handler: save registers, add 1 to `ticks`, move `mtimecmp` on by `period`. The main
program sends 1, 2 and 3 and keeps `mtimecmp` in `next`. Checked by Output `123`, `ticks` 3 and `next` 400, and
with the period 150 (`next` 600). The period is 100 ticks, so a run fits in the check's 20,000 instructions.

**More practice: results on a beat** (`results-on-a-beat`). The main program finds the sum, the smallest and the
largest of a list, keeps them at `results`, starts the timer and waits in a function `idle`. The learner writes the
handler: at each tick it sends the next result with `digits` (a call from a handler, so it saves `ra` and what
`digits` changes), adds 1 to `sent` and moves `mtimecmp` on by `period`. Checked by Output `40 3 12`, `sent` 3 and
`last` (the time after the third tick) 240, with another list and the period 90 (`last` 360).

## On the page

A step that took a trap leaves a loop for a while, as a call does (`src/loops.mjs`). After `mret` back to the same
instruction the same round goes on. So Next round and Leave the loop no longer say that a loop ended when the timer
interrupted it. A fault on the handler's own first line (it would only come back there) says so after Run.

## Hints, checked

`node break.mjs interrupts` (not in the repository) broke each answer in 1,291 small ways (after review 2, 1,291 again), on rc.6: a line left out, two lines
swapped, a number, a register or an instruction changed. Every group of hints was read. Fixed from that: shared
hints for a trap with no handler, for lost turn-off lines (the program then runs on into the handler, so it never
ends) and for a missing `mret`; a missing `la sp` loops for ever here, because the fault goes to the handler; and
narrower conditions for hints that named the wrong cause.

After review 2: the hint about `sp` now needs a store through `sp` and no line that gives `sp` a start (`la`, `li`,
`mv` and others), so a handler that stores nothing, or a program that sets `sp` with `li`, does not get it. The
22.3 program to mend sets a wrong bit of `mstatus` (0x80, as for `mie`), so it is no longer the try in reverse; a
hint names that case. A stack that grew down over the program gets its own words after Run.

## Left out, and why

- Vectored `mtvec` (the machine has it): one sentence in 22.2. Software interrupts and the PLIC: the machine has
  neither.
- Nested interrupts. Supervisor mode and delegation (Chapters 19 and 20).
- A handler that cannot know whether its interrupt came in time: the page cannot check that, so the task checks
  the count and the time.
