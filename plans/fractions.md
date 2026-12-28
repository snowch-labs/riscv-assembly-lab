# Plan: Numbers with a fraction

Part 5, optional. Chapter 14, folder `fractions`. The owner said yes to this plan and to its going live on 2026-12-28.

**At the end of the chapter the learner can** store a number with a fraction, calculate with it, and say where a
result was rounded: when it was stored, by a calculation, or when it became a whole number.

**It needs** loads and stores (Chapter 4), loops (Chapter 3), bits in hexadecimal (Chapter 2) and the calling rules
(Chapter 8).

## What the runtime gives, checked on runtime-riscv v0.1.0-rc.4

- The machine is `rv64g` with `lp64d`: the F and D instructions build and run. Zfa (`fli.d`) does not build.
- A state of `run` and `step` has `fregs`, the 32 registers for fractions as 64-bit patterns, and `fflags`. A
  number of 4 bytes has 1 in each of the upper 32 bits (NaN-boxing). The flags stay set until a program clears them.
- `trials` gives no `fregs`, and the `changed` list of a step names no register for fractions. So every program to
  fix stores its answer with `fsd` or `fsw`, and the check reads memory. The page finds the changed registers for
  fractions itself, by comparing each step with the one before.
- Measured: `.float 0.1` is 0x3dcccccd (0.100000001), `.double 0.1` is 0x3fb999999999999a. 0.1 + 0.2 in 8 bytes is
  0.30000000000000004, and `feq.d` with the stored 0.3 gives 0. Ten additions of 0.1 give 0.99999999999999989.
  `fcvt.l.d` gives 2 for 2.5 and 4 for 3.5, and with `rtz` 2 for 2.7. `.float 123456.78` is 123456.78125.
- The assembler stores `.float 16777217` as 16777218, not as the even neighbour 16777216. So no lesson stores a
  tie in its data.

## What the page needed

- **Registers for fractions in the register boxes.** `ft0` to `ft11`, `fa0` to `fa7` and `fs0` to `fs11` (and
  `f0` to `f31`) are names in `REGISTER` (`src/check.mjs`), numbered 32 to 63 after the others. `withFloats()` puts
  a state's `fregs` after its `regs`. A box shows the number and, under it, its bits in hexadecimal: 16 digits for 8
  bytes, 8 for 4 bytes (`src/fractions.mjs`).
- **Digits.** 17 significant digits for 8 bytes and 9 for 4 bytes, trailing zeros dropped. That is enough to tell
  any two numbers apart, so 0.1 shows as 0.10000000000000001 and the learner sees that it is not exact.
- **Memory.** Kinds `doubles` and `floats` in the Memory table (`src/memory.mjs`), and `{doubles: [...]}` and
  `{floats: [...]}` in `expect.memory`, `holds` and `set`. With `within` a number that near counts, so that
  another right order of the same calculation passes.
- **Look.** A row with a register for fractions has two boxes to a row on a phone, and the type shrinks with the
  box so that 19 signs fit (`has-floats` in `src/riscv.css`).

## The task first

**Degrees for a thermometer** (`task`). A program turns whole degrees Celsius from a list into degrees Fahrenheit
and stores each at `out`. The learner writes the function `fahrenheit`: `a0` in, `fa0` out, Celsius times `factor`
(1.8) plus `base` (32), with 8 bytes. It needs: loading a `.double` (14.1), 8 bytes and not 4 (14.2), calculating
(14.3), turning a whole number into a fraction (14.4) and the calling rules for fractions (14.5). The page also
tries other temperatures, and another factor and base. An answer with 4 bytes is near but not exact, and its hint
says so.

## The lessons

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 14.1 | A register for fractions | A fraction is a pattern of bits, and a register for fractions reads it as the number | `ld` of `.double 2.5`: what does `t1` hold? (2.5 / 2 / a very large whole number) | Doubles a price with `ld`, `add`, `sd`: use `fld`, `fadd.d`, `fsd` |
| 14.2 | A fraction that does not fit | A fraction is stored as the nearest number that its bytes hold, 8 bytes nearer than 4 | 0.1 as `.float` and `.double`: which is exact? (both / only 8 bytes / neither) | A price as `.float` turned into 8 bytes keeps its error: store it as `.double` |
| 14.3 | Every result is rounded | Each calculation rounds, so results that should be equal differ | 0.1 + 0.2 against the stored 0.3 (same / a little more / a little less) | A loop that stops when a sum equals 1.0 never ends: count the rounds |
| 14.4 | From a fraction to a whole number | `fcvt.l.d` rounds to the nearest, a half to the even one; `rtz` cuts off | 2.5 and 3.5 (2 and 3 / 3 and 4 / 2 and 4) | Points for whole euros: add `rtz` |
| 14.5 | Fractions in a function call | Values with a fraction go in `fa0` on, and the answer comes back in `fa0` | Where is the answer of `area`? (a0 / fa0 / the stack) | `pay` leaves its product in `ft1`: put it in `fa0` |

## More practice

- **The bits of a fraction** (`practice`): sign, exponent and fraction of a `.float`. The learner changes the bits
  of 3.0 into those of 6.0, by adding 1 to the exponent.
- **Ask whether a result was rounded** (`second`): `frflags` and `fsflags`. The flag stays set from an earlier
  sum, so the program has to clear it before the division it asks about.

## Hints

Each answer was broken in about 20 to 60 small ways by a script (a line left out, a register, an instruction or an
offset changed, two lines swapped), and the hint of each was read. Hints that were untrue for some of those programs
got a `source` or were made general. The attempts in `tests/attempts.mjs` keep the main cases.
