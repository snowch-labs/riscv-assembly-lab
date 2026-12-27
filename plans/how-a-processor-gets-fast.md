# Plan: How a processor gets fast

Part 4, optional. Chapters 11 to 13, folders `pipelines`, `guessing` and `caches`.

**Status.** The owner agreed to all five decisions below. Chapter 11 is built and live (#54, with a fix in
#56). Chapter 12 is built, and its section below says what changed from the plan. Chapter 13 is still a plan:
its programs have not run, and its numbers were worked out by hand from the model. Every number has to be
checked again on the runtime and in `tests/model.test.mjs` before a lesson is written.

**At the end of the part the learner can** look at a short program, say where a processor has to wait,
and change the program so that it waits less.

**It needs** Parts 1 to 3: loops and branches (Chapter 3), lists in memory (Chapter 4), instructions as
numbers and the program counter (Chapter 6). Chapter 13 also uses a table of rows and columns, which
Chapter 4 built as one list.

## The problem: the runtime cannot show time

The runtime runs each instruction correctly, and that is all it models. TinyEMU has no pipeline, no
branch guesser and no cache, so every program takes the same time for each instruction. `rdcycle` and
`rdinstret` stop the program as illegal instructions (runtime-riscv `INTERFACE.md`). Timing a loop in the
browser measures the emulator on the learner's computer, not a processor. A lesson that timed programs
would teach something false.

## The answer: a model of a small processor, fed by the real run

The shared course guide allows an analytic model where the real behaviour cannot be simulated, if every
value it gives is labelled as modelled (course-and-lab-shared, `course-design-guide.md`, the three tiers).
So this part works in two halves, and the page always says which half a number comes from.

1. **Recorded.** The learner's program runs on the runtime, step by step, as in every other chapter. From
   each state the page keeps the address and the number of the instruction that ran, and the registers
   before it. That is enough to find what a model needs: which registers an instruction reads and writes
   (from its number, as Chapter 6 taught), whether a branch jumped (the next address is not 4 further on),
   and the address of every load and store (the register plus the number inside).
2. **Modelled.** A small model in the page, `src/model.mjs`, reads that list and counts cycles. It is one
   teaching processor with fixed, simple rules, written below. It is not the processor that ran the program,
   and not any processor that is sold. The page never says "your program took 23 cycles". It says
   "on the model processor, these instructions take 23 cycles".

The guide forbids showing a calculated model as a recorded trace. Here the order of instructions really is
recorded, and only the cycles are calculated. The panel keeps the two apart, with a heading on each.

No new release of the runtime was needed. `step` already gives every state, and the table of instructions
gives each number. Measured: 904 steps take 26 ms in Node, and Chapter 11 runs without delay in Chromium.
The page records a run only after it ended with a status, so a crash, a Stop or an endless loop shows no
panel. It stops recording at the ending lines (`li a0, 0`, `li a7, 93`, `ecall`), which are not counted,
or after 2000 instructions. A program cut off there fails any `model` goal.

### The rules of the model

The same rules hold in all three chapters, so that a learner who knows one chapter can trust the next.

| Part | Rule |
|---|---|
| Stages | Five: fetch, decode, execute, memory, write back. Each takes one cycle. One instruction enters each cycle |
| Passing results on | A result goes straight from execute to the next instruction. A loaded value is ready one cycle later, so an instruction that uses it straight after the load waits 1 cycle |
| Branches | The branch is decided in execute. Until then the processor fetches the instruction that it guessed. A wrong guess throws away 2 instructions, so it costs 2 cycles |
| `mul`, `div` | One cycle in execute, as `add`. Saying otherwise would add a rule that no lesson needs |
| Guesses | Chapter 11: always "does not jump". Chapter 12 changes this rule, one lesson at a time (`GUESSES` in `src/model.mjs`) |
| Cache | Chapter 13 only. 4 lines of 32 bytes, 128 bytes in all, deliberately tiny so that the effect shows in a small program. A load that misses waits 10 cycles. Stores are counted but cost nothing more |
| Instructions | The processor's own instructions are always found at once. Only loads and stores use the cache |

These rules are a simple textbook processor. Real RISC-V processors differ in every number, and many run
instructions out of order. A short note on each chapter's first page says so, in one sentence.

**Cycles on the model** = instructions + 4 + waits + 2 × wrong guesses. With the guess of Chapter 11 a wrong guess is a jump that jumped. A last branch that jumps to the
ending lines still counts. `tests/model.test.mjs` checks this sum, and that no stage ever holds two
instructions in one cycle. After a load wait, the next instruction stays in fetch for that cycle too.

## Chapter 11: Inside the processor

**Built and live.** Folder `content/pipelines/`. Every lesson has `model: true`.

**At the end the learner can** draw which stage each instruction is in, cycle by cycle, and say where one
has to wait.

The plan had five lessons. While writing, lessons 1 and 2 became one, because the five stages alone gave
no program to fix. Every lesson now has a program to fix (decision 5).

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 11.1 | Five instructions at once (`five-stages`) | Five stages, and a new instruction enters each cycle, so 5 instructions take 9 cycles | Five `li` lines: 5, **9** or 25 cycles | 7 instructions put 10 in `t0` in 11 cycles. Take out the 2 that do nothing: at most 9 cycles |
| 11.2 | A result passed on (`pass-on`) | The result of execute goes straight to the next instruction, so nothing waits | The `add` needs the 7 that the `li` just made: how many cycles does it wait? Three, until write back, is the belief to undo | Somebody put `nop` lines in, thinking each `add` must wait. Take them out: at most 7 cycles |
| 11.3 | Waiting for a load (`wait-load`) | A loaded value is ready a cycle later, so an instruction that uses it at once waits 1 cycle | The `add` needs the number that the `ld` loads: how many cycles does it wait? None, as for a sum, is the belief to undo | Two prices: move one `ld` up so that nothing waits, at most 11 cycles |
| 11.4 | A jump costs two cycles (`jump-cost`) | A taken branch throws away the 2 instructions fetched after it | A loop of 3 instructions runs 4 rounds: how many cycles are lost to the branch? None, because the program needs the jump, is one belief. It runs 14 instructions in 24 cycles and loses 6 | A loop adds `t2` 8 times and loses 14 cycles. Lose at most 6, with `t1` still 8 × `t2`. The goal does not say how |

**The task: make a loop faster** (`task`). A loop sums the list 3, 8, 5, 6 and waits in every round: 38
cycles. Move `addi t0` between the `ld` and the `add`: 34 cycles. The page also tries other numbers and a
list of length 2.

**More practice** (`more-practice`). Six numbers, two in each round, so the loop loses at most 4 cycles.

**Lesson 11.4 numbers:** 4 rounds, the branch jumps in 3 of them and not in the last: 3 × 2 = 6 cycles. A
learner who says 8 counted all 4 rounds. In the fix, 8 rounds lose 7 × 2 = 14, and 4 rounds lose 6. A `j`
is decided in execute too. So a loop with its test at the top loses more on this model: the `j` jumps in
every round, and the test jumps once more to leave.

**The Model panel as built.** One heading, "On the model processor". A note under it says what is recorded
(the instructions in black, in the order they ran) and what is modelled (the cycles, and the grey rows the
model threw away after a jump). It names the ending lines only when it found them. Then the sums, a grid
of up to 60 rows that scrolls in its box, and a key. A wait is a dashed cell with a hidden word "waits" for
screen readers.

**Hints and checks.** The `model` phase runs only after the registers are right, so a fast wrong program
never passes. Its hints may also test the source. The live check after the deploy caught one page that
scrolled sideways at 390 px. #56 fixed it.

**Left for later in Chapter 11:**

- The 11.1 fix practises "fewer instructions take fewer cycles" more than the overlap of stages.
- The task's grid is 38 cycles wide, so it scrolls a long way on a phone.

## Chapter 12: Guessing the next instruction

**Built.** Folder `content/guessing/`. Each lesson names its rule in the field `model`, such as
`{guess: 'backwards'}`. `model: true` is still the rule of Chapter 11, "does not jump".

**At the end the learner can** say how often a guessing rule is wrong for a given loop, and change a loop
so that it is wrong less often.

**Decision 5, as built.** The plan had five lessons, and four had no program to fix. A lesson that asked
the learner to choose a rule would need a new kind of check on the page, so the chapter merges lessons
instead, and every lesson has a program to fix. Lessons 1 and 2 of the plan are one lesson: lesson 1 only
said again what 11.4 taught. Lessons 3 and 4 are one lesson: it uses the counter, and its answers say what
a rule that remembers only the last time would do. The rule `last` is in `src/model.mjs` for that number,
and no lesson uses it.

| | Lesson | Rule | The question | The program to fix |
|---|---|---|---|---|
| 12.1 | Guess that a loop jumps back (`guess-back`) | `backwards` | A loop of 10 rounds: 9 wrong guesses, **once**, or never | Two loops add `t2` 12 times, 2 rounds inside, 6 outside: 7 wrong. Swap the counts: at most 3 |
| 12.2 | Remember each branch (`remember`) | `counter` | A loop of 4 rounds inside a loop of 3: the inner branch is wrong 5 times, **3 times**, or once | A loop of 8 rounds adds `t4` in every other round, with a branch that changes its way each round: 9 wrong. Do two rounds in one: at most 1 |
| 12.3 | A branch on the data (`data-branch`) | `counter` | The bits of 0xa5, one in each round: the branch is wrong once, 4 times, or **6 times** | Count the odd numbers of a list with `andi` and `add`, and no branch: from 6 wrong to at most 1 |

**The counter.** 2 bits for each branch, from 0 to 3. A jump counts up and no jump counts down. From 2 up it
guesses "jumps". A branch that has not run yet starts at 2 if it goes back and 1 if it goes forward
(decision 3). So one wrong guess changes the guess of a new branch, but not of a branch that has gone the
same way twice. A `jalr` is always guessed "does not jump", because its address is not in its number.

**The rules apply to every branch and to `j`.** A guess that "jumps" and is wrong throws away the two
instructions at the label, not the two after the branch. `tests/model.test.mjs` checks every number above
with a small interpreter, and `tests/attempts.mjs` checks them again on the runtime.

**Numbers that changed from the plan.** The plan said that no rule does well on a mixed list, about half.
The counter does worse than half: on 1010 0101 it is wrong 6 times of 8, and "backwards" 4 times. The
lesson asks for the 6. Lesson 12.3 shows the bits of one number, because a list made the example longer
than 21 lines. The list of odd numbers moved to its program to fix.

**The Model panel in Chapter 12.** In place of the grid of cycles it shows the rule in one sentence, the
sums, and a table: a row for each branch, a column for each time it ran, J or N in each cell, and a box
round each wrong guess (with hidden words for screen readers). The count of wrong guesses stands next to the
branch's name, so that a phone shows it without a scroll.

**The check.** `expect.model` can name `wrongGuesses`, such as `{wrongGuesses: {atMost: 1}}`.

**The task: count without guessing** (`task`). A loop counts the numbers of a list above a limit in `t4`,
with a `bge` inside: 5 wrong guesses. With `slt` and `add` only the end of the loop is wrong. The page tries
other numbers, another limit, another length and another address.

**More practice** (`not-zero`). Count the numbers that are not 0, with `sltu t3, x0, t3`. The plan's
question about a sorted list had no program to fix, so it is left for later.

## Chapter 13: Caches

**At the end the learner can** say which loads of a loop are fast, and order a loop so that more of them are.

The model cache: 4 lines of 32 bytes. A line holds 4 numbers of 8 bytes. The page shows the 4 lines, what
address each holds, and marks a hit or a miss beside each load in the Memory table. Labels in `.data` get
`.balign 64`, so that the numbers in the lessons do not depend on where the runtime puts the data.

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | A load brings its neighbours | A miss brings a whole line of 32 bytes, so the next three numbers are already there. | Summing 8 numbers in order: how many misses? 8, **2**, or 1 | The 8 numbers stand 32 bytes apart, with `.space 24` between them, so each load misses: 8. Put them side by side and reach 2 |
| 2 | Rows and columns | A table is one list in memory, row after row. Going down a column jumps a whole row each time. | An 8 × 8 table, summed row by row: 64, **16**, or 8 misses. Then column by column? | A program sums by columns and misses 64 times. Swap the loops and reach 16 |
| 3 | Two lists in the same lines | Addresses 128 bytes apart use the same line, and push each other out. | Adding `a[i] + b[i]` for two lists of 16, 128 bytes apart: 8, 16, or **32** misses | Put 32 bytes between the two lists so that they use other lines (with `.space`), and reach 8 |
| 4 | Two places for each line | A cache with two places in each set keeps both lists. It holds the same 128 bytes. | The program of lesson 3, unchanged, with the new cache: 32, **8**, or 4 misses | (none: the model changes, the program does not) |

**Lesson 2 numbers:** rows of 64 bytes are 2 lines each. By rows, 16 lines are each loaded once. By
columns, the 8 rows of one column fall alternately on lines 0 and 2 with different addresses, so every load
pushes out the one before: 64 misses.

**The task: sum a table fast.** A table of 8 × 8 numbers is summed column by column. The learner reorders
the loops. The sum must stay right, and the misses must be 16 at most. The page tries another table.

**More practice, optional:** two tables are added into a third. Where do they push each other out, and
what change of layout helps?

## What the page needs

Chapter 11 built the panel, the check, the field and the model. Chapters 12 and 13 extend them.

- **A Model panel**, under the registers. As built it has one heading, and a note that names what is
  recorded and what is modelled (see Chapter 11). In Chapter 11 it shows a small
  grid, one row per instruction and one column per cycle, with the stage in each cell. In Chapter 12 it
  shows each branch with its guess and whether it was right. In Chapter 13 it shows the four lines of the
  cache, and hit or miss beside each load.
- **On a phone** the grid of Chapter 11 is too wide after about 12 cycles. It scrolls sideways in its box. The
  instruction column does not stay in place yet. Lessons 11.1 to 11.3 keep to 9 instructions or fewer.
- **A new kind of check.** `expect` gets `model`, for example `model: {cycles: {atMost: 31}}` or
  `model: {misses: {atMost: 16}}`, and a hint can use the phase `model`. The sum is still checked with the
  registers, first, so that a fast program that is wrong does not pass.
- **A field** `model` on a lesson. Chapter 11 uses `model: true`. Chapters 12 and 13 will name the rules:
  `{guess: 'backwards'}`, `{cache: {ways: 2}}`.
- **The model and its tests** in `src/model.mjs` and `tests/model.test.mjs`: every number in this plan, from
  recorded lists of instructions, so that the model can be checked without a runtime.
- **A note** on the first lesson of each chapter, in one sentence. Chapter 11 says that many real processors
  start several instructions in one cycle, or change their order, so their numbers differ.

## What the runtime needs

Nothing. Stepping proved fast enough, so no `trace` request and no new runtime-riscv release. If Chapter 13
records loops much longer than 2000 instructions, measure again.

## Decisions

The owner agreed to all five, as written here. Where building Chapter 11 settled one, the note says how.

1. The new lesson form: the Model panel and the `model` check. Agreed. Built in Chapter 11.
2. The model's numbers: 5 stages, a load that waits 1 cycle, 2 cycles for a wrong guess, 10 cycles for a
   miss, a cache of 4 lines of 32 bytes. These are chosen to be small and easy to count, not to match a
   real processor. Agreed.
3. The first guess of a branch that has never run. The plan takes the rule of Chapter 12, lesson 2 (a
   backward branch jumps). Other first guesses change the numbers of lessons 3 and 4. Agreed.
4. Whether to build Chapter 11 first and try it on a phone before planning the other two in detail.
   Agreed. Chapter 11 is built and live, and checked at 390, 820 and 1280 px.
5. Lessons with no program to fix: Chapter 11 lessons 1 and 3, Chapter 12 lessons 1 to 4, Chapter 13
   lesson 4. The course's own guide gives every lesson one. In Chapter 12 the learner changes the rule,
   not the program, so a fix is hard to find. Either the lesson asks the learner to choose the rule that
   is wrong least often, as a check of the model, or two lessons become one. Agreed, either way. Chapter 11
   needed neither: every lesson got a program to fix. Chapter 12 merged lessons, so that every lesson has a
   program to fix and the page needs no new kind of check (see Chapter 12).

## What is left for later

- Processors that run instructions out of order, and several at once. One sentence in Chapter 11 names
  them, and no lesson teaches them.
- Measured cycles on real hardware. Part 7 has a real board, the Raspberry Pi Pico 2. A page there could
  count real cycles for the task of Chapter 11, and compare them with the model.
- Caches for instructions, and more than one level of cache.
