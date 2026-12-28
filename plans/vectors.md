# Plan: Vectors

Part 5, optional. Chapter 16, folder `vectors`. The last chapter of "More kinds of instructions".

**Status.** Plan, for the owner's yes. Nothing is built yet.

**At the end of the chapter the learner can** add many numbers with one instruction, for a list of any
length, and the same program works on a processor with longer vectors.

**It needs** loops over a list in memory (Chapter 4), `slli` (Chapter 2), and the idea of a model processor
(Part 4) for the note on each page. It needs nothing from Chapters 14 and 15.

## The problem: the runtime has no vector unit

Checked on runtime-riscv v0.1.0-rc.4:

- The runtime assembles with `-march=rv64g`. A vector instruction stops the build: "unrecognized opcode
  `vsetvli ...`, extension `v` or `zve64x` or `zve32x` required".
- With the line `.option arch, +v` at the top of the file, the same assembler builds the program, and the
  listing names each vector instruction (`vsetvli`, `vle64.v`, `vadd.vv`, `vredsum.vs`, `vmv.x.s` and the rest).
- The emulator has no vector unit. The first vector instruction stops the program with signal 4, an illegal
  instruction, before it changes anything.
- The runtime has no way to carry out an instruction for the program and let it go on. A change in the runtime
  would mean a new release, which needs the owner's yes and is a large piece of work in the emulator.

## The answer: a vector model in the page, fed by the real build

The decision of 2026-12-22 was "recorded results, clearly marked". Recorded runs can show the example of a
lesson, but not the learner's own program, and the shared guide says not to replay stored output as lesson
content (`course-design-guide.md`, "Use real software for the concept being taught"). Its tier 3 allows a
model in the page when the real thing cannot run, if every value it gives is marked as modelled. That is what
Chapters 11 to 13 did. So this chapter does the same, one step further:

1. **Real.** The runtime's assembler and linker build the learner's program, as on every page. The program
   is then loaded by the runtime's Linux, and the page reads its data from memory before the first instruction
   (`trials` with no steps, then `read`; both tried on rc.4). So the addresses, the instruction numbers and the
   data are the real ones.
2. **Modelled.** A small processor in the page, `src/vector.mjs`, runs the program: the base instructions and
   multiplication (RV64IM), and the vector instructions of this chapter. It answers the page's commands (`run`,
   `step`, `read`, `end`, `trials`) in the runtime's own shape, so Run, Step, Next round, the Memory table and
   the checks work as on any other page.

The model runs the scalar instructions too, not the emulator. That is the honest part to say on the page, and
the tests make it safe:

- **Scalar.** A test runs every program of Chapters 1 to 13 (each example, answer and attempt that reads no
  input) on the model and on the runtime, and compares registers, Output and exit status.
- **Vector.** `qemu-riscv64` 8.2 runs RVV 1.0 programs (`-cpu rv64,v=true,vlen=128`, and 256). A script
  records what qemu gives for every vector program of the chapter and its attempts: registers, Output, exit
  status and the bytes of `.data`. A test compares the model with those records, as the guide says: real
  captures as test fixtures, not as lesson content. The records are committed. The online checks run no
  programs, as before.

### The model's rules

| Part | Rule |
|---|---|
| Vector registers | 32 registers, `v0` to `v31`, of 128 bits. Lesson 16.5 and one check use 256 bits |
| `vsetvli rd, rs1, eN` | `vl` = the smaller of the number in `rs1` and 128 / N. With `rs1` = `zero` it gives the largest. Numbers of 8, 16, 32 or 64 bits. The lessons write the short form, which means `m1, tu, mu`, because the long form is 36 characters, too wide for a phone. The manual entry shows the long form. Only `m1`: any other group size stops the program, and says so |
| Places after `vl` | Stay as they were, as `tu` says and as on qemu. With `ta` a real processor may fill them with ones; the model keeps them. No lesson depends on them |
| Instructions | `vle8.v` to `vle64.v`, `vse8.v` to `vse64.v`, `vadd` and `vsub` (`.vv`, `.vx`, `.vi`), `vmv.v.x`, `vmv.v.i`, `vmv.s.x`, `vmv.x.s`, `vredsum.vs`. Any other vector instruction stops the program like a crash, and the page says that the model does not have it |
| Not in the model | Floating point, short instructions, timing, `m2` to `m8`, masks, and every other vector instruction. Programs read no input |

The note on each page, under the heading "On the model processor", says in one or two sentences: the
runtime's processor has no vector unit; the real assembler builds the program and a model in the page runs it,
with vectors of 128 bits; real processors have other lengths, and the program asks how many numbers fit.

### What the page shows

- **The program** starts with `.option arch, +v`, with a comment that says what it does. It is a real line,
  shown and explained in 16.1, and a learner who takes it out gets the assembler's own message with plain words.
- **A new panel, "Vector registers"**, beside the registers, in the open step on a wide screen (as since
  PR #63). One row for each vector register that the lesson names (field `vectors: ['v1', 'v2']`), one
  column for each place (headed 0, 1, 2 ..., so that 4 places fit at 320 px), and the places from `vl` on in grey, with the word "unused". A line above it says
  `vl` and the size of the numbers. It changes with each Step, like the registers. Pictures at 390 and 1280 px
  are on the issue for the owner.
- The Memory table works as before.

## The lessons

Five lessons, each with one idea, the guess, Run, Step and a program to fix. Vectors of 128 bits unless the
line says otherwise. Every number below was checked with qemu.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 16.1 | How many at once (`how-many`) | `vsetvli` asks for a number of places and gets back how many it will use: all, or as many as fit | `li a0, 5` and `vsetvli t0, a0, e64`: does `t0` hold 5, **2**, or 16 (the bytes)? | Make `t0` hold 4, with numbers of 4 bytes (`e32`). The page also asks for 3, so 3 must come back |
| 16.2 | A vector load (`vector-load`) | `vle64.v` loads `vl` numbers that stand side by side, and `vse64.v` stores them | A list of 3 numbers, `vl` 2: does `v1` hold 4 alone, **4 and 9**, or all three? | Copy the last two of 4 numbers to `two`: move the address on before the load. Other numbers are tried |
| 16.3 | One instruction, many sums (`vector-add`) | `vadd.vv` adds each pair of places, one sum in each place | `v1` = 1, 2 and `v2` = 10, 20: does `v3` hold **11, 22**, or 33, or 11 alone? | The `vadd.vv` adds `v1` to itself. Make it add the prices to the costs. Other numbers are tried |
| 16.4 | A list of any length (`any-length`) | A loop does `vl` numbers in each round and takes `vl` away from the count, until none are left | Double each of 5 numbers: how many rounds, 2, **3**, or 5? | The loop takes 2 from the count. With 5 numbers the count goes past 0, and the loop runs off the list. Take `t0` away. Other lengths are tried |
| 16.5 | Longer vectors (`longer-vectors`) | The same program on vectors of 256 bits does 4 numbers in a round. Use `vl` for the count and the address | The loop of 16.4 on 256 bits: **2** rounds, 3, or 1? | The loop moves the address on by 16 bytes. It works on 128 bits only. Move it on by `vl` × 8. The page runs it on both lengths |

16.2 has `vse64.v` in its example and Step, but the question is about the load. 16.4 adds `slli t1, t0, 3`
to move the address on, which Chapter 2 taught. 16.5 is the one page whose model has 256 bits; its note
says so.

**The task: add two lists of any length** (`task`). Two lists and their length are in `.data`. The given loop
adds one pair in each round. Rewrite its inside with vectors, so that one instruction adds several pairs. The
page checks the sums in memory, with other numbers, another length (3 and 0), and on 256 bits. It also checks
that the program runs at most N instructions for 7 numbers, counted by the model, so a loop of one pair at a
time fails with a hint ("the sums are right, but one instruction adds one pair").

**More practice** (`practice`): add a price rise to every price in a list of any length, with `vadd.vx`, a new
instruction that the page explains in two sentences.

**A second practice page** (`second`): the total of a list of any length, with `vredsum.vs`. It adds every place
of one vector to the first place of another, so one instruction adds many numbers into one. With `vmv.s.x`
and `vmv.x.s` to start the sum at 0 and to read it back, explained on the page.

## Left out, and why

- **Masks** (`v0.t`, `vmslt`). Neither the task nor "any length" needs them. They are a good later page.
- **Groups of registers** (`m2` to `m8`) and numbers with a fraction in vectors.
- **Timing.** The point of the chapter is fewer instructions, which the model counts. It does not count cycles.

## What the page code needs

- `src/vector.mjs`: the model (decoder, RV64IM, the vector part, `trials` with `start`, `changes`, `set` and
  `vlen`). About 400 lines. `tests/vector.test.mjs` for its rules, the comparison with the runtime, and the
  qemu records.
- `src/machine.mjs` or the lesson: a page with `vectors` hands `run`, `step`, `read`, `end` and `trials` to
  the model, and `build` to the runtime.
- `src/workbench.mjs`: the panel "Vector registers", drawn from the state.
- `src/check.mjs`: `trials()` passes `vlen` on, for an entry of `again` such as `{name: 'longer', vlen: 256,
  expect: ...}`. And a `model` goal named `instructions`, for the task.
- `src/messages.mjs`: plain words for the assembler's message without `.option arch, +v`, and for an
  instruction that the model does not have.
- `content/manuals.mjs`: entries for `.option`, `vsetvli`, `vle64.v`, `vse64.v`, `vadd.vv`, `vadd.vx`,
  `vredsum.vs`, `vmv.s.x`, `vmv.x.s`. Their examples run on the model, and a test runs them.
- `tests/attempts.mjs`, `tests/browser.cjs`: attempts for each page, and a browser check of the panel at
  390, 820 and 1280 px.

## Questions for the owner

1. The model runs the whole program, the scalar instructions too, after the real build. Recorded runs, the
   decision of 2026-12-22, would show only the lesson's own example. Is the model right?
2. `.option arch, +v` shown at the top of each program, or added by the page out of sight?
3. Five lessons, a task, and two practice pages (`vadd.vx`, then `vredsum.vs`). Masks left out. Is that right?
4. The look of the panel "Vector registers": pictures on the issue.
