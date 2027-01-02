# Plan: Working with C

Chapter 9, folder `working-with-c`. All of it is written. Every program, fault and right answer below ran on
runtime-riscv v0.1.0-rc.2, and the numbers come from those runs.

**At the end the learner can** say which instruction the calling convention asks for an `int`, put data where a C
function looks for it, and write a function that C code can call.

**It needs** Chapter 2 (results of 32 bits), Chapter 4 (loads and stores) and Chapter 8 (calls, the s registers and the stack).

## The lessons

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | An int in a 64-bit register | The convention keeps an `int` as 32 bits with the leftmost bit copied above them, so a sum of two uses `addw`. | 2147483647 plus 1 in `t1`: 2147483648, **−2147483648** or 0 | A hand-written sum of type `long` uses `addw` |
| 2 | A C struct in memory | Each value of a struct starts at a distance that its size divides. | What the C function reads as the count: 500, 3 or **0** | The store writes the value 4 bytes after the start, not 8 |
| 3 | Assembly that C code calls | C code trusts that a function keeps every s register. | 5 doubled, plus 5: 15, **20** or 10 | `square` changes `s0` and does not store it |

**The task: a function for C code.** The function `both`, which does what the C in its comment does, is given. The learner writes `count_above`, which gets
the address of a list, its length and a limit, and counts the numbers above the limit.

**More practice, optional:** give the function `between` its three values in the order of the C code.

## Choices

- The runtime has no C compiler, and the pages show no compiler's output (shared rule CDG-203: recorded output is an
  anti-pattern, and marking it does not fix it). Each function for C code is presented as assembly that does what the
  C in its comment does and keeps the calling convention, and every claim rests on that convention: an `int` is kept
  as 32 bits with the leftmost bit copied above them, a `long` in a struct starts at an address 8 divides, and s
  registers are kept across a call. The learner runs, steps and changes this assembly live.
- Each page says "This page runs no C compiler." and points to `clang --target=riscv64-linux-gnu -O2 -S` on the
  learner's own computer, which may differ in detail. No CI step runs clang. The owner approved this rewrite on
  2026-12-31, in place of an exception (issue #104). Lesson 1 keeps the folder `compiler-output` so links still work.
- Before 2026-12-31 these functions were clang 18.1.3 output, marked "Recorded". The lines did not change in the
  rewrite; only what the pages say about them did.
- A later, optional idea: a "Compile it yourself" page beside Lesson 1 with TinyCC, which xv6-lab builds. It does
  not optimise, and shipping it would be a licensing decision for the owner. See issue #104.
- Programs here may have 25 lines, as in Chapter 8, because the learner has to see the function for the C code and the
  assembly on the other side of the call. The owner agreed to this.
- The learner can edit every line, but the task is to mend the hand-written part. The lines that stand for a C function
  stay as they are, because C code elsewhere works the same way. Where an edit of those lines would pass, a hint says
  so.
