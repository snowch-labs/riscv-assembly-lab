# Plan: Vectors

Part 5, optional. Chapter 16, folder `vectors`. The last chapter of "More kinds of instructions".

**Status.** The owner agreed on 2026-12-28 (tracker issue 115): the chapter runs on the real emulator, in runtime-riscv v0.1.0-rc.5, which adds vectors and Zbb (runtime-riscv PR #23). A model in the page was planned first; the owner chose real emulation, with a model only as a last resort. The chapter is built on `course/vectors`. "Changes while building" at the end says where it differs from this plan.

**At the end of the chapter the learner can** add many numbers with one instruction, for a list of any
length, and the same program works on a processor with longer vectors.

**It needs** loops over a list in memory (Chapter 4) and `slli` (Chapter 2). It needs nothing from Chapters 14
and 15, and runtime-riscv v0.1.0-rc.5.

## How the programs run

On rc.4 a vector instruction stopped a program with signal 4: TinyEMU had no vector unit. Runtime-riscv
PR #23 adds one, for rc.5. It is checked against QEMU in every vector register.

- **The processor:** a part of the vector extension 1.0, with vectors of 128 bits. It has `vsetvli`, the
  loads and stores, the integer instructions and the reductions. Every vector instruction of this chapter is
  there. Any other one stops the program with signal 4.
- **The assembler** still builds for `rv64g`. So each program starts with `.option arch, +v`, with a comment.
  16.1 explains it once. A learner who takes it out gets the assembler's own message, with plain words.
- **A state** gives `vregs`, `vl` and `vtype`. They are `null` until the program has used a vector instruction.
- **Linux discards the vector registers at every system call** (all ones, `vtype` illegal). So a program sets
  `vtype` again after an `ecall`. The chapter's programs make no call between their vector instructions.
- `vsetvli t0, a0, e64` is the short form, and means `m1, tu, mu`. The long form is 36 characters, too wide for a
  phone, so the lessons write the short one. The manual entry shows both.

### What the page shows

- **A new panel, "Vector registers"**, beside the registers, in the open step on a wide screen (as since
  PR #63). One row for each vector register that the lesson names (field `vectors: ['v1', 'v2']`), one
  column for each place (headed 0, 1, 2 ..., so that 4 places fit at 320 px), and the places from `vl` on in
  grey, with the word "unused". A line above it says `vl` and the size of the numbers. It changes with each
  Step, like the registers. The owner saw pictures at 390 and 1280 px, and agreed to the look.
- The Memory table works as before. No "model" note: the numbers come from the real processor.

## The lessons

Five lessons, each with one idea, the guess, Run, Step and a program to fix. Vectors of 128 bits. Every number
below was checked with QEMU, and is checked again on rc.5.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 16.1 | How many at once (`how-many`) | `vsetvli` asks for a number of places and gets back how many it will use: all, or as many as fit | `li a0, 5` and `vsetvli t0, a0, e64`: does `t0` hold 5, **2**, or 16 (the bytes)? | Make `t0` hold 4, with numbers of 4 bytes (`e32`). The page also asks for 3, so 3 must come back |
| 16.2 | A vector load (`vector-load`) | `vle64.v` loads `vl` numbers that stand side by side, and `vse64.v` stores them | A list of 3 numbers, `vl` 2: does `v1` hold 4 alone, **4 and 9**, or all three? | Copy the last two of 4 numbers to `two`: move the address on before the load. Other numbers are tried |
| 16.3 | One instruction, many sums (`vector-add`) | `vadd.vv` adds each pair of places, one sum in each place | `v1` = 1, 2 and `v2` = 10, 20: does `v3` hold **11, 22**, or 33, or 11 alone? | The `vadd.vv` adds `v1` to itself. Make it add the prices to the costs. Other numbers are tried |
| 16.4 | A list of any length (`any-length`) | A loop does `vl` numbers in each round and takes `vl` away from the count, until none are left | Double each of 5 numbers: how many rounds, 2, **3**, or 5? | The loop takes 2 from the count. With 5 numbers the count goes past 0, and the loop runs off the list. Take `t0` away. Other lengths are tried |
| 16.5 | Use the number that comes back (`use-vl`) | Other processors have longer vectors, so a program never assumes 2: it moves the address on by `vl` × 8. On numbers of 4 bytes (`e32`) the same register holds 4 | `e32` and 5 numbers of 4 bytes: does the first round do 2, **4**, or 5? | The loop moves the address on by 16 bytes, as if every round did 2 numbers of 8 bytes. With numbers of 4 bytes it skips numbers. Move it on by `vl` × 4. Other lengths are tried |

16.2 has `vse64.v` in its example and Step, but the question is about the load. 16.4 adds `slli t1, t0, 3`
to move the address on, which Chapter 2 taught. 16.5 cannot run on longer vectors, because the processor has
one length. It shows the same point with numbers of 4 bytes, where `vl` is 4, and says that real processors
have vectors of other lengths.

**The task: add two lists of any length** (`task`). Two lists and their length are in `.data`. The given loop
adds one pair in each round. Rewrite its inside with vectors, so that one instruction adds several pairs. The
page checks the sums in memory, with other numbers and other lengths (3 and 0). It also checks that the
program runs at most N instructions for 7 numbers, counted from the real run, so a loop of one pair at a time
fails with a hint ("the sums are right, but one instruction adds one pair").

**More practice** (`practice`): add a price rise to every price in a list of any length, with `vadd.vx`, a new
instruction that the page explains in two sentences.

**A second practice page** (`second`): the total of a list of any length, with `vredsum.vs`. It adds every place
of one vector to the first place of another, so one instruction adds many numbers into one. With `vmv.s.x`
and `vmv.x.s` to start the sum at 0 and to read it back, explained on the page.

## Left out, and why

- **Masks** (`v0.t`, `vmslt`). Neither the task nor "any length" needs them. The owner agreed they may come
  back later as a More practice page. The processor has them.
- **Groups of registers** (`m2` to `m8`), numbers with a fraction in vectors, and timing.

## What the page code needs

- runtime-riscv v0.1.0-rc.5 pinned (its own pull request, after the owner's yes to the release and the pin).
- `src/workbench.mjs`: the panel "Vector registers", drawn from `vregs`, `vl` and `vtype` of each state.
- `layout.mjs`: the panel's place, for a lesson with `vectors`.
- `src/check.mjs`: a goal on the number of instructions that ran, for the task.
- `src/messages.mjs`: plain words for the assembler's message without `.option arch, +v`, and for signal 4
  at a vector instruction that the processor does not have.
- `content/manuals.mjs`: entries for `.option`, `vsetvli`, `vle64.v`, `vse64.v`, `vadd.vv`, `vadd.vx`,
  `vredsum.vs`, `vmv.s.x`, `vmv.x.s`. Their examples run on the runtime, as every entry does.
- `tests/attempts.mjs`, `tests/browser.cjs`: attempts for each page, and a browser check of the panel at
  390, 820 and 1280 px.

## Changes while building

Each was found by running the programs on rc.5.

- **16.5, the program to fix** moves the address on by 8 bytes, as if every round did 2 numbers of 4 bytes. The
  plan said 16 bytes, but 16 bytes are right for `e32` on this processor, so that program had no fault to see.
  With 8 bytes the rounds overlap: some numbers are doubled twice, the last ones not at all.
- **16.4 and 16.5 refuse a typed step** (`without`, as projects have it). With one vector length, a loop that takes
  2 from the count and stops with `bgt`, or moves on by 16 bytes, gives right results here. (The program as given
  in 16.4 does break off; the refusal is for such variants.) A typed number in a register first is not refused. It would go wrong on longer vectors, which
  the page cannot run. The words point to the register that `vsetvli` filled.
- **16.1, the program to fix** asks for 8 places with 12 in `a0`, so the learner works out that each number needs
  2 bytes (`e16`). The plan's 4 places with `e32` were in step 3 already, so copying them mended it.
- **16.4 and 16.5 have 21 lines**, one more than the usual 20: the label of the list stands on its `.dword` line, and
  no blank line stands before the ending. The owner was asked whether the chapter may have 21.
- **16.3, the program to fix** uses `v4` to `v6`, so that the example's `vadd.vv` line does not mend it.
- **The task uses numbers of 4 bytes** (`e32`, so 4 pairs in each round). With numbers of 8 bytes the vector loop
  ran nearly as many instructions as a loop of one pair. Now the answer runs 34 instructions for 7 numbers, a loop
  of one pair at least 61, and the goal allows 45. One of the other numbers is negative, so that numbers of
  8 bytes over pairs of 4 fail honestly.
- **Manuals** also has `vle32.v` and `vse32.v`, for 16.5 and the task. The entry `.option` is shared with Chapter 15.
- **A fault at a vector instruction** (signal 4) gets its own words: Linux discards the vector registers at an
  `ecall`, or the processor does not have the instruction.

