# Plan: the project of Part 4, "A fast greenhouse report"

Optional, at the end of Part 4, "How a processor gets fast" (chapters 11 to 13). Id `fast-greenhouse`,
`part: 3`, file `content/projects/greenhouse.mjs`. It follows the agreed form of a project (tracker issue 82):
one program, built in four checked steps, with less help than a lesson, and the answer after three wrong tries.

**At the end the learner can** write one loop that waits for no load, has no branch to guess wrong inside it,
and keeps its data in the cache, and see each of the three on the model processor.

## The story

A greenhouse logs the temperature inside and outside once an hour. A small processor in the greenhouse reads
8 hours of the log and reports three numbers. The report is one loop, and each step makes it do more and run
faster on the model processor of Part 4.

| Register | What it holds | For the log |
|---|---|---|
| `s1` | The sum of the readings inside | 188 |
| `s2` | The hours above 24 degrees inside | 3 |
| `s3` | The hours warmer inside than outside | 5 |

The data, as given from the first step. Both lists start at a multiple of 128 bytes, as in Chapter 13, so the
second list starts 128 bytes after the first.

```
.data
.balign 128
inside:
    .dword 19, 21, 24, 27
    .dword 28, 26, 23, 20
.balign 128
outside:
    .dword 14, 18, 24, 30
    .dword 31, 24, 21, 17
```

The program as given puts the address of `inside` in `t0`, 8 in `t1` and 0 in `s1`, and leaves the loop to
the learner.

## The four steps

Each step names the rules of the model in the field `model`, as a lesson does, so each step shows the panel of
its chapter. Every number below was counted on rc.5 with `src/model.mjs`, by a script and by `tests/attempts.mjs`.

| | Step | Model | Goal | As given, or the usual first try | The answer |
|---|---|---|---|---|---|
| 1 | Add up the day (`sum-inside`) | `true` (Chapter 11, the grid) | `s1` = 188, at most 0 waits | `ld`, then the `add` that uses it: 8 waits, 70 cycles | An `addi` between them: 0 waits, 62 cycles |
| 2 | Count the warm hours (`warm-hours`) | `{guess: 'counter'}` (Chapter 12) | `s2` = 3, at most 1 wrong guess | A branch that skips the count: 6 wrong guesses | `slt t3, t5, t2` and `add s2, s2, t3`: 1 wrong guess |
| 3 | Compare with outside (`outside`) | `{cache: true}` (Chapter 13) | `s3` = 5, still at most 1 wrong guess | | `ld t4, 128(t0)`, `slt t3, t4, t2`: right, but all 16 loads miss |
| 4 | Keep both lists in the cache (`share-cache`) | `{cache: true}` | At most 4 misses, 0 waits, 1 wrong guess, and the same three counts | The answer of step 3: 16 misses | Without the second `.balign` the lists use other lines: 4 misses, 133 cycles (87 instructions) |

The last step checks all three things of the part at once. The goal says what to reach, not how. Moving
`outside` by 32 or 64 bytes, or `.balign 64`, or a second address register also pass.

**What it uses.** `ld`, `addi`, `add`, `slt`, `bne`, `la`, `li` and `.balign`, all from Parts 1 to 4. The
test "an answer uses only instructions that the learner has met" checks this for every step.

**Checks for each step.** `again` puts other readings in `inside` (and in the 64 bytes after it until step 4,
so that a loop of 16 rounds fails), another limit in `t5`, and other readings in `outside`. Step 4 also moves
the whole program. The registers are checked first, so a fast wrong program never passes.

## What the page needs

A project step could not show the Model panel before. Three small changes:

- `content/course.mjs`: a step keeps its field `model`.
- `layout.mjs`: the run card of a project gets the Model panel when a step has `model`, and the page data
  holds each step's `model`.
- `src/project.mjs`: after a run that ended, the page records the run as a lesson does, shows the panel, and
  gives the counts to the check.

The panel is the one of the lessons, with no new look. It stands in the open step, under the registers, as the
memory table does in other projects. Pictures of all four steps at 390 and 1280 px were taken from the built site on rc.5: the panel stands in the
open step under the registers, nothing scrolls sideways, and the page has no errors. The grid of step 1 has 57 rows,
below the panel's limit of 60.

## Hints

Each step has hints for the usual mistakes: a load used at once, a branch inside the loop, an `slt` with its
registers the wrong way round, a reading equal to the limit, a list that moved but whose `ld` did not. A script
broke each answer in some 60 small ways (a line deleted, two lines swapped, a register or a number changed) and
every hint it got was read. A hint about the readings shows only while the data is as given.

## Left out

- A step with two readings in each round. It would save cycles, but not teach anything new from Part 4.
- A cache of 2 places (lesson 13.4). Removing the second `.balign` is enough here, and the model of Chapter 13
  with 1 place is the one most lessons use.
