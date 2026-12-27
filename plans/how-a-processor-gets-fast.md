# Plan: How a processor gets fast

Part 4, optional. Chapters 11 to 13, folders `pipelines`, `guessing` and `caches`. Nothing is written yet.
No program below has run, and the numbers come from the model described here, worked out by hand. Every
number has to be checked again on the runtime and in the model's own tests before a lesson is written.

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

No new release of the runtime is needed to begin. `step` already gives every state, and the table of
instructions gives each number. A program in this part runs a few hundred instructions at most. If stepping
that many is slow on a phone, the runtime gets a request `trace`, which gives the address of each
instruction for one run, and that needs a new runtime-riscv release. Measure first.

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

## Chapter 11: Inside the processor

**At the end the learner can** draw which stage each instruction is in, cycle by cycle, and say where one
has to wait.

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Steps of an instruction | An instruction goes through five stages, one cycle each. | One `addi` alone: how many cycles? 1, **5**, or 0 because it is so small | None. Lesson 1 shows the picture only; the fix is in lesson 2 |
| 2 | Five at once | While one instruction is in decode, the next is fetched. So 5 instructions take 9 cycles, not 25. | Five `addi` lines that do not use each other's results: 5, **9**, or 25 cycles | A program of 7 instructions takes 11 cycles. Take out the 2 lines that do nothing and reach 9 |
| 3 | A result passed on | An `add` that uses the result of the instruction just before does not wait: the result is passed on. | `addi t0` then `add t1, t0, t0`. Does the `add` wait? 2 cycles, 1 cycle, **no** | (none: this lesson removes a fear. The question and the picture carry it) |
| 4 | Waiting for a load | A value from memory is ready one cycle later than a sum. The next instruction that uses it waits. | `ld t0` then `add t1, t0, t2`: how many cycles of waiting? 0, **1**, or 10 because memory is slow | Two loads and two sums wait 2 cycles. Move one line so that nothing waits |
| 5 | A jump costs | After a branch the processor has already fetched the next two instructions. If the branch jumps, they are thrown away. | A loop of 3 instructions runs 4 rounds. Cycles lost to the branch: 0, **6**, or 8 | A loop adds a number 8 times, once per round, and loses 14 cycles. Add it twice per round in 4 rounds, and lose 6 |

**The task: make a loop faster.** A loop adds the numbers of a list. It loads a number and adds it at once,
so it waits each round. The learner moves the lines so that the sum stays right and the model counts at most
a given number of cycles. The page also tries a list of another length.

**More practice, optional:** the loop of the task, twice per round, for a list of any length, odd too.

**Lesson 5 numbers:** 4 rounds, the branch jumps in 3 of them and not in the last. 3 wrong guesses × 2
cycles = 6. A learner who says 8 counted all 4 rounds. In the fix, 8 rounds lose 7 × 2 = 14, and 4 rounds
lose 3 × 2 = 6. A `j` is decided in execute too, so moving the test of a loop to the top does not help on
this model: one jump per round either way.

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

All of this is new, and none of it exists yet.

- **A Model panel**, beside the registers. It has two headings: "What ran (recorded)" with the list of
  instructions, and "On the model processor (modelled)" with the cycles. In Chapter 11 it shows a small
  grid, one row per instruction and one column per cycle, with the stage in each cell. In Chapter 12 it
  shows each branch with its guess and whether it was right. In Chapter 13 it shows the four lines of the
  cache, and hit or miss beside each load.
- **On a phone** the grid of Chapter 11 is too wide after about 12 cycles. It scrolls sideways, and the
  instruction column stays in place. Lessons keep to 9 instructions or fewer, so the first screen shows
  the point.
- **A new kind of check.** `expect` gets `model`, for example `model: {cycles: {atMost: 31}}` or
  `model: {misses: {atMost: 16}}`, and a hint can use the phase `model`. The sum is still checked with the
  registers, first, so that a fast program that is wrong does not pass.
- **A new field** `model` on a lesson, naming the rules: `{guess: 'backwards'}`, `{cache: {ways: 2}}`.
- **The model and its tests** in `src/model.mjs` and `tests/model.test.mjs`: every number in this plan, from
  recorded lists of instructions, so that the model can be checked without a runtime.
- **A note** on the first lesson of each chapter, in one sentence: "The cycles here come from a model of a
  simple processor. A real processor gets the same kind of result with other numbers."

## What the runtime needs

Nothing at first. If tracing a loop by `step` is slower than about one second on a phone, add a request
`trace` to runtime-riscv: one run, and the address of each instruction that ran, up to a limit. That is a
new runtime-riscv release, and the owner decides it.

## Open decisions for the owner

1. The new lesson form: the Model panel and the `model` check. Agree to the idea before any lesson is built.
2. The model's numbers: 5 stages, a load that waits 1 cycle, 2 cycles for a wrong guess, 10 cycles for a
   miss, a cache of 4 lines of 32 bytes. These are chosen to be small and easy to count, not to match a
   real processor.
3. The first guess of a branch that has never run. The plan takes the rule of Chapter 12, lesson 2 (a
   backward branch jumps). Other first guesses change the numbers of lessons 3 and 4.
4. Whether to build Chapter 11 first and try it on a phone before planning the other two in detail.
5. Lessons with no program to fix: Chapter 11 lessons 1 and 3, Chapter 12 lessons 1 to 4, Chapter 13
   lesson 4. The course's own guide gives every lesson one. In Chapter 12 the learner changes the rule,
   not the program, so a fix is hard to find. Either the lesson asks the learner to choose the rule that
   is wrong least often, as a check of the model, or two lessons become one.

## What is left for later

- Processors that run instructions out of order, and several at once. One sentence in Chapter 11 names
  them, and no lesson teaches them.
- Measured cycles on real hardware. Part 7 has a real board, the Raspberry Pi Pico 2. A page there could
  count real cycles for the task of Chapter 11, and compare them with the model.
- Caches for instructions, and more than one level of cache.
