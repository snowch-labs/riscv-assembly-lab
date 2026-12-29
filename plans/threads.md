# Plan: Sharing memory

Part 6, "Threads and Linux", optional. Chapter 17, folder `threads`. The first chapter of the part.

**Status.** Built on `course/threads` with runtime-riscv v0.1.0-rc.6, which is pinned. The owner said on
2026-12-28 that the work goes live after the reviews, without a plan to see first.

**At the end of the chapter the learner can** let two threads change one number without losing an update.

**It needs** loads, stores and loops (Chapters 4 and 5) and labels in `.data`. It needs runtime-riscv rc.6:
`step` and `trials` take `threads`, each thread with its own registers and its own `lr` reservation.

## How the programs run

Everything runs on the real emulator and real Linux. The machine has one processor, and the threads take
turns on it, one instruction at a time, in the order that the page chooses (runtime `INTERFACE.md`,
"Threads"). Each thread has its own registers and reservation, and all of them share the program's memory.

- **Two threads run the same program,** both from `_start`. A thread may start with its own numbers in
  registers, such as `a0`. Lesson 17.1 says that the page starts the threads, and that a real program asks
  Linux for each new thread.
- **Each thread ends with the usual three lines.** A thread's `exit` ends only that thread; the last one ends
  the program, as in Linux.
- **The page checks a program in many orders** (`ORDERS` in `src/threads.mjs`): turns of 1, 2 and 3
  instructions, B first by one instruction, all of A first, all of B first, one thread six times as fast as
  the other, and one thread ahead by 4 to 6 instructions and then the other one six times as fast. The last
  ones find a lock that is given back too early. A program is right only when it is right in every order, with
  the numbers as given and with other numbers in memory.
- **A plain run without threads** (the playground) still works: the first `sc.d` to a new page of `.data`
  fails once, because Linux mends that page, and a loop that tries again then stores.

## What the page shows (new)

Pictures: `pictures/threads-390.png` (a phone, step 3 of 17.1) and `pictures/threads-1280.png` (a wide screen,
step 3 of 17.2).

- **A Step button for each thread,** Step A and Step B. Each runs one line of its thread (a whole line, also
  `la`). Start again sets both threads back to their first line.
- **Run** runs the lesson's order (`threads.turns`, a letter for each line), and then lets the threads take
  turns, a line each, until the end. With `runTo` it stops after the order, where the question looks.
- **A mark for each thread in the editor,** on the line that the thread runs next: A a filled bar, B a dashed
  outline, each with its letter at the right end. Both letters show when the threads are on one line.
- **A box for each thread,** "Thread A next: line 9", with the lesson's registers (at most four) and, when the
  program has an `lr.d`, what the thread reserves ("Reserves `count`" or "Reserves nothing"). The thread that
  ran last has the accent. The usual register box is not shown.
- **The shared Memory table,** as before. Its column "Register pointing here" names the thread: `t0` of A.
- **The status line** says which thread ran which line, what changed, and where each thread is next.
- **Stores that wait** (for Chapter 18): with `stores: 'wait'` each box lists its thread's waiting stores,
  each with a button "Send to memory" (`step({thread, drain: i})`).

The code is general, for any number of threads up to four, so that the project of Part 6 can use it:
`src/threads.mjs` (set-up, orders, one line of a thread, Run's order), the thread parts of
`src/workbench.mjs`, a `threads` field in `layout.mjs` and `src/lesson.mjs`, and `trials` with threads in
`src/check.mjs`, with a new kind of hint, `turns`.

## The lessons

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 17.1 | Two threads, one number (`lost-update`) | Two threads that load, add and store one number can lose an update | Both load `count` before either stores: does it end at 2, **1**, or does the program break off? | Each thread should count in its own place: add `a0` (0 or 8) to the address |
| 17.2 | Store only if no one came first (`retry`) | `sc.d` stores only while the reservation of `lr.d` holds; a thread that fails loads again | Both load 0 with `lr.d`: does `count` end at 1, **2**, or does B try for ever? | The label `again` stands after the `lr.d`, so a thread that tries again never stops |
| 17.3 | One instruction that adds in memory (`amo-add`) | `amoadd.d` adds in one step; its register gets the old number | A first: does B's `t2` get 0, **1** or 2? | Both threads add `a0` (30 and 12) with a load, an add and a store: use one `amoadd.d` |
| 17.4 | A lock around several lines (`lock`) | `amoswap.d.aq` takes a lock, `amoswap.d.rl` gives it back | Run until B tries the lock: does B get **1**, 0, or does the line wait? | The load of `total` stands before the lock: move it inside |

**The task: repair a shared counter** (`task`). Two threads count 3 and 4 visitors in a loop with a load,
an add and a store. The page checks 7 in every order, and with another start. Any right way passes:
`amoadd.d`, `lr.d` and `sc.d`, or a lock.

**More practice** (`best-score`): keep the best score of two threads with `amomax.d`, a new instruction that
the page explains in two sentences.

**A second practice page** (`give-back`): a lock that is never given back, so one thread waits for ever.

## Left out, and why

- `fence`, and the order of loads and stores: Chapter 18. 17.4 says that `.aq` and `.rl` keep the lines of
  the counter between the swaps, and that the next chapter shows why.
- `lr.w`, `sc.w` and the other atomic instructions of 4 bytes: nothing in the task needs them.
- How Linux starts a thread (`clone`): Chapter 19 is about what Linux does for a program.

## Changes while building

Each was found by running the programs on rc.6.

- **The release of the lock:** the first orders did not find a release that stands before the store, because
  the thread that takes the lock first was also the faster one. Orders where one thread goes ahead into the
  lock and the other is then faster find it.
- **`0(t0)` is allowed** in an atomic instruction: the assembler takes it. A hint says that no number but 0
  may stand before the brackets.
- **`sc.d` in a plain run** fails once on a new page of `.data`, as said above. The entry in Manuals stores to
  that page first, so its example shows a store that works.
- **`bnez` is not taught,** so the programs use `bne t2, x0, again`.
