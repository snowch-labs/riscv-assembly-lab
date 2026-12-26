# Plan: Working with C

Chapter 9, folder `working-with-c`. All of it is written. Every program, fault and right answer below ran on
runtime-riscv v0.1.0-rc.2, and the numbers come from those runs.

**At the end the learner can** read the assembly that a C compiler wrote, put data where compiled code looks for it,
and write a function that compiled C code can call.

**It needs** Chapter 2 (results of 32 bits), Chapter 4 (loads and stores) and Chapter 8 (calls, the s registers and the stack).

## The lessons

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | What a C compiler writes | The compiler chooses the instruction from the type: `addw` for an `int`. | 2147483647 plus 1 in `t1`: 2147483648, **−2147483648** or 0 | A hand-written sum of type `long` uses `addw` |
| 2 | A C struct in memory | Each value of a struct starts at a distance that its size divides. | What compiled code reads as the count: 500, 3 or **0** | The store writes the value 4 bytes after the start, not 8 |
| 3 | Assembly that C code calls | Compiled code trusts that a function keeps every s register. | 5 doubled, plus 5: 15, **20** or 10 | `square` changes `s0` and does not store it |

**The task: a function for C code.** The compiled function `both` is given. The learner writes `count_above`, which gets
the address of a list, its length and a limit, and counts the numbers above the limit.

**More practice, optional:** give the compiled function `between` its three values in the order of the C code.

## Choices

- The runtime has no C compiler. Every compiled function is recorded output of clang 18.1.3 with
  `--target=riscv64-linux-gnu -march=rv64gc -mabi=lp64d -O2`, and each one is marked as recorded in the program.
- Programs here may have 25 lines, as in Chapter 8, because the learner has to see the compiled code and the
  assembly on the other side of the call. The owner agreed to this.
- The learner never edits the compiled lines. Where an edit of those lines would pass, a hint says to leave them and
  to mend the hand-written part.
