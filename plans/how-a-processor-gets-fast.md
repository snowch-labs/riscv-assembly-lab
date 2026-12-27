# Plan: How a processor gets fast

Part 4, optional. Chapters 11 to 13, folders `pipelines`, `guessing` and `caches`.

**Status.** The owner agreed to all five decisions below. Chapter 11 is built and live (#54, with a fix in
#56), and its section below says what was built. Chapters 12 and 13 are still plans: their programs have
not run, and their numbers were worked out by hand from the model. Every number has to be checked again on
the runtime and in `tests/model.test.mjs` before a lesson is written.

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
| Guesses | Chapter 11: always "does not jump". Chapter 12 changes this rule, one lesson at a time |
| Cache | Chapter 13 only. 4 lines of 32 bytes, 128 bytes in all, deliberately tiny so that the effect shows in a small program. A load that misses waits 10 cycles. Stores are counted but cost nothing more |
| Instructions | The processor's own instructions are always found at once. Only loads and stores use the cache |

These rules are a simple textbook processor. Real RISC-V processors differ in every number, and many run
instructions out of order. A short note on each chapter's first page says so, in one sentence.

**Cycles on the model** = instructions + 4 + waits + 2 × jumps that jumped. A last branch that jumps to the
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

**At the end the learner can** say how often a guessing rule is wrong for a given loop, and choose a rule
or a loop that is wrong less often.

Each lesson changes one rule of the model. The panel names the rule in use.

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Guess "does not jump" | A guess is needed because the branch is decided two stages later. Guessing "does not jump" is wrong in every round but the last. | A loop of 10 rounds: how many wrong guesses? 1, **9**, or 10 | (none: the fix is in lesson 2) |
| 2 | Guess "backwards jumps" | A branch that goes back is usually a loop, so guess that it jumps. A branch that goes forward, guess that it does not. | The same loop with this rule: 0, **1**, or 9 wrong | (none found yet: see the open decisions) |
| 3 | Remember each branch | The processor remembers what each branch did last time, and guesses the same. | A loop of 4 rounds, inside a loop of 3 rounds. Wrong guesses for the inner branch: 1, 3, or **5** | (none) |
| 4 | Two wrong before a change | A small counter of 2 bits changes the guess only after two wrong guesses in a row. | The same two loops with the counter: 5, **3**, or 1 | (none) |
| 5 | A branch that cannot be guessed | When a branch depends on the data, as "is this number odd", no rule guesses it well. A program without the branch has nothing to guess. | Counting the odd numbers of a mixed list: which rule is right most often? **None does well**, the counter, or "backwards jumps" | Count odd numbers with `andi` and `add`, and no branch inside the loop |

**Lessons 3 and 4 numbers:** the inner branch closes the loop, so it goes back, and its first guess is
"jumps", from the rule of lesson 2. It does jump, jump, jump, then not, in each of the 3 runs. Remembering
last time, it is wrong at the end of each run, and at the start of the next two runs, because it remembers
leaving: 3 + 2 = 5. A learner who says 3 counted the ends only. With the 2-bit counter the guess stays
"jumps" after one wrong guess, so only the 3 ends are wrong.

**The task: count without guessing.** A program counts the numbers of a list that are above a limit, with
a branch inside the loop. On a list in random order the model counts many wrong guesses. The learner
removes the branch with `slt` and `add`. The count must stay right, and the wrong guesses inside the loop
must be 0. The page tries other lists and limits.

**More practice, optional:** the same list, sorted. The branch is now easy to guess, and the program with
the branch is as fast as the one without. Which would you keep?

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
   needed neither: every lesson got a program to fix. Chapter 12 is where this choice really comes up.

## What is left for later

- Processors that run instructions out of order, and several at once. One sentence in Chapter 11 names
  them, and no lesson teaches them.
- Measured cycles on real hardware. Part 7 has a real board, the Raspberry Pi Pico 2. A page there could
  count real cycles for the task of Chapter 11, and compare them with the model.
- Caches for instructions, and more than one level of cache.
