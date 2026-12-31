# Plan: the project of Part 5, "A bike computer"

Part 5, "More kinds of instructions" (Chapters 14 to 16), optional. File `content/projects/bike.mjs`, id
`bike-computer`, `part: 4`. It follows the rule for projects of tracker issue 82: one program, built in five
checked steps, with less help than a lesson, and the answer after three wrong tries. The owner said on
2026-12-28 that the plan needs no yes and that the project goes live after the reviews.

**The story.** A bike computer counts how often the front wheel turns. From that it works out how far you rode.
The learner writes its program: vectors add the turns of each day, numbers with a fraction give the kilometres,
and short instructions make the program small enough for the computer. The project counts turns of a wheel,
and not steps of a walk, because the project's own parts are called steps, and so is the Step button.

**It uses only** what Parts 1 to 5 taught, and not the More practice pages: `vsetvli`, `vle32.v`, `vse32.v`,
`vadd.vv`, `fld`, `fsd`, `fcvt.d.l`, `fmul.d`, `fadd.d`, `fcvt.l.d`, `.option rvc` and the instructions of
Parts 1 to 4. There is no `fdiv.d`, `vredsum.vs` or `vadd.vx`, because no lesson or task shows them. The
content test checks every answer for this.

## What runtime-riscv v0.1.0-rc.5 does

Tried on the pinned files, rebuilt in `.work/release5` from the site's `SHA256SUMS` and the release's
`inventory.json` (SHA-256 `040f2556…`, as pinned), with `tests/runtime.mjs`.

- Vectors with `.option arch, +v` and short instructions with `.option rvc` work together in one program.
  The vector instructions and those for fractions stay at 4 bytes. `c.lw`, `c.ld`, `c.sd`, `c.sub`,
  `c.bnez` and `c.beqz` appear where the registers are among s0, s1 and a0 to a5.
- Vectors are 128 bits, so `vsetvli` with `e32` gives 4 places for 7 days: two rounds, 4 days and then 3.
- `fregs` are not in `engine.trials`, so every step checks memory: `turns` (words), `km` (doubles, within
  1e-9) and `week` (8 bytes).
- The program makes no `ecall` between its vector instructions, so Linux, which discards the vector registers
  at each `ecall`, does so only at the end. Step shows the registers line by line, as in Chapter 16.
- `vle64.v v2` with `e32` loads into the pair v2 and v3, and the sums still come out right. A learner who
  writes that passes. `vle64.v v1` and `vse64.v v3` stop with signal 4, as the odd register cannot start a pair.
- Measured sizes of the whole program: 192 bytes long, 172 with `.option rvc` alone, 164 when the address of
  `days` and `week` and the length of a round are in a0 to a5, 162 when the second loop counts with a copy in
  `s1`, and 154 for the answer. The goal is at most 164.
- Instructions that ran for 7 days, at the end of step 2: 33 for the vector loop, 75 for a loop of one pair in
  each round. The goal is at most 40.

## The five steps

| | Step | What the learner adds | Checked |
|---|---|---|---|
| 1 | Add the first days at once (`first-days`) | The number of days, `vsetvli` for 4 bytes, two loads, `vadd.vv`, one store | `turns` holds the first 4 sums. Also other rides, 3 days and 0 days |
| 2 | Do every day (`every-day`) | A loop that takes `vl` from the days left and moves each address on by `vl` × 4 | All 7 sums. Also 3, 5 and 0 days, other rides, and at most 40 instructions |
| 3 | Work out the kilometres (`kilometres`) | A second loop: load the number of days again, `lw`, `fcvt.d.l`, `fmul.d` by `wheel`, `fsd` at `km` | `km` holds 10.29, 10.164 and so on. Also 3 and 0 days |
| 4 | Show the week in whole kilometres (`week`) | A sum from 0 with `fadd.d`, then `fcvt.l.d` once at the end, to `week` | 69. The week has 68.7435 km: cut off it is 68, and so is the sum of the days rounded one by one |
| 5 | Make the program fit (`fit`) | `.option rvc`, and registers that fit in short instructions | All the numbers as before, and at most 164 bytes |

Steps 1 and 2 show the panel Vector registers (v1 to v3). Step 5 shows the table of instructions, with the
line "The instructions take N bytes." Each step shows four registers. The Memory table has room for four labels, so it shows `turns`, `wheel`, `km` and `week`. The rides stand in the program, and after a load in the vector registers.

## What the page needed

A project could show the Memory table, but not the vector registers or the table of instructions. Now:

- `layout.mjs`: the project's run card has the places for the vector registers and the instructions when a
  step names them.
- `src/project.mjs`: the workbench gets `vectors` and `instructions` from the step that the learner is at.
- `src/workbench.mjs`: `instructions` may be a function, and the table stays hidden in a step without it.

The look is that of the lessons of Chapters 15 and 16, in the place where a project shows what a run did. On a
wide screen that stays in the open step. Pictures at 390 and 1280 px are attached to tracker issue 120.

## Hints

A script broke each answer in about 20 to 80 small ways: a line left out, two lines swapped, a register, a size
or an instruction changed. Each hint that a broken program got was read beside it. Hints that were untrue got a
`source`, or were made general:

- A crash has its own words for a vector instruction before `vsetvli`, for numbers of the wrong size, and
  a general one that points to the line where it stopped. The page's usual words about the last three lines were
  untrue here.
- "Nothing is in `km`" says to load the number of days again only when the program loads it just once.
- Each step's program as given gets words of its own, because there is no store, loop or sum yet.
- When only the other numbers fail, the step says so, and asks which line is right for these numbers only.

`tests/attempts.mjs` keeps the main cases for each step: right answers in other forms, and wrong ones with the
hint that each must get.

## Checks

- `node --test tests/*.test.mjs`, and with `RISCV_RELEASE=.work/release5`.
- The full `tests/browser.cjs`. It goes through every step of every project at 390 and 1280 px, and now also
  checks that the vector registers and the table of instructions show only in the steps that name them.
- `node .work/shared/platform/shell/scripts/course-style.mjs --own app/riscv.css` on a built site.
