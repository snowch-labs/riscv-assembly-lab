# Plan: the project of Part 7, "A reaction game"

Part 7, "Without an operating system" (chapters 21 to 23), optional. Since issue 128, chapter 23 holds what chapters 23 and 24 had, and `plans/real-board.md` says how. File `content/projects/reaction.mjs`, id
`reaction-game`, `part: 6`. It follows the rule for projects of tracker issue 82: one program, built in four
checked steps, with less help than a lesson, and the answer after three wrong tries. The owner said on 2026-12-28
that a plan needs no yes, and that the work goes live after the reviews.

**The story.** The LED lights half a second after the start, and the player presses the button as soon as they see
it. The board measures the time in between, in ticks of MTIME, about microseconds. A press before the light is too
early. Then the game plays round after round, and keeps the best time.

**It uses only** what Part 7 taught, on the Pico 2 of chapter 23: its given set-up (`setup.s`, with
the LED, pin 15's pad and the tick), `mtvec`, MTIMECMP, `mie`, `mstatus`, `wfi`, `mret`, `mcause`, PROC0_INTE1,
`meiea`, INTR1, MTIME, OUT_SET and OUT_CLR, and `bgeu` from Part 1. Core 1 is not needed.

## The four steps

| | Step | What the learner adds | Checked |
|---|---|---|---|
| 1 | Light after half a second (`light`) | `mtvec`, MTIMECMP at 500000, `mie` bit 7 and `mstatus`; a handler that lights the LED, keeps MTIME in `s0` and stores -1 at MTIMECMP | The LED came on once, one trap, `s0` about 500000, MTIMECMP back at 0xffffffff |
| 2 | Measure the press (`measure`) | Pin 15's fall as IRQ 21; `mcause` chooses the part; the press clears INTR1, puts MTIME less `s0` in `s1`, turns the LED off | A press at 0.8 s: `s1` about 300000, the LED on and off once. Also a press at 1.2 s |
| 3 | Too early (`too-early`) | A press while `s0` is 0 only adds 1 to `s3` | A press at 0.2 s and one at 0.8 s: `s3` 1, `s1` about 300000. Also no early press, a press after the fair one, and two early presses |
| 4 | Round after round (`rounds`) | After a fair press: `s4` counts, `bgeu` keeps the best in `s2`, MTIMECMP is MTIME plus 500000 | Presses at 0.8, 1.5 and 2.4 s: `s4` 3, `s1` about 400000, `s2` about 200000. Also other presses, five early ones, one round only, and four rounds with the third slower |

Each step's Run presses the button at the times of its check, and the panel The board shows the LED, MTIME and the
button. Make the file for your board gives the UF2 file, so the game can be played on a Pico 2 with a button from
pin 15 to ground. A real button may bounce, and a bounce counts as an early press. The intro says so, as the page's model has no
bounce.

## What the page needed

- `content/course.mjs`: a project's steps get its `machine`, and their own `presses` and `csrs`.
- `layout.mjs`: the project's run card has the panel The board and the panel Machine registers.
- `src/project.mjs`: the workbench gets the machine, the name of the file for the board, the presses and the CSRs.
- `src/check.mjs`: a register in `expect` may be `{atLeast, atMost}`, as a time that the board measured is. The
  model is exact, but the handler reads MTIME a few ticks after a press.

## Hints

A script broke each answer about 200 to 350 times (a line dropped, two lines swapped, an instruction, a number or a
register changed), 1,140 programs in all, and each group of hints was read beside its programs. Hints that were
untrue were mended: a check looks at the registers before the board, so the hints on the set-up come in both
phases; the timer that never came, the timer's interrupt that went to the press's part, a press that is not
cleared, a timer that comes again and again, and `s0` that was never set each have words of their own.
A second run of the script, on chapter 24's last head, found three more gaps. A store of the set-up that faults
before `csrsi` had the hint on `mstatus` bit 3, and now has its own. A light long before half a second now says
so in steps 2 and 3. Step 4 passed with no early part, so it now also presses before the first light and between
rounds, with `s3` at 2.
The first review found more. A test of `s0` before the clear, and bit 31 of PROC0_INTE1, got untrue hints, and
now get true ones. An early part with no `mret` now gets a hint that it runs on into the timer's part. A number written into `s0` in
place of MTIME passed, and the check now asks for the load.
The second review found more untrue hints, now mended. A part with no `mret` that runs on into the next part says
so. A test of `s0` after it goes back to 0 has words of its own, and so does a start of `s3` that is not 0. So does
8 in place of 0x80 for `mie` in step 1. The third review found that the source rule for -1 refused right programs, such as 0xFFFFFFFF. So steps 1 to 3 now
check that MTIMECMP ends at 0xffffffff on the board. Step 4 adds a trial of one press, watched until after the next
light. A branch over the early part no longer counts as a part without `mret`.
The fourth review found three more. A timer's part with no `mret` above the press's part now says so. Step 4
tells a wrong count of rounds from a missing -1, and a wrong `s1` with lights on time from a late light. Step 3
adds a press after the fair one, so `s0` has to go back to 0.
The fifth review found that step 4 passed a game that stopped after a round slower than the best. Step 4 now
adds four rounds, the third of them slower. The hint for a wrong `s1` with lights on time now checks how long each
light lasted.
The sixth review found that steps 1 and 2 passed a part with no `mret` at its end, which jumped to `sleep` instead.
Each step now checks that bit 3 of `mstatus` came back. For the hint about `s1` with lights on time, each light must
now last as in a fair game, within a millisecond. A slower round that counts as early gets words of its own.
The seventh review found more untrue hints. A wrong bit in PROC0_INTE1, or bit 11 of `mie` off beside bit 3, now
gets a hint of its own. So do a signed branch, a copy into the wrong register, and a count after the early part's return.
Steps 2 to 4 expect no fault, and step 4 presses twice before the first light.
The eighth review found that a timer's part with the cause still in `t0` got the hint about the set-up. It now
gets its own hint. Step 3 also presses twice early, and a test of `s0` that goes to the light has its own words.
The ninth review found lines after a part's return that never run, such as a round's lines below the press's `mret`
in step 4. They now get a hint that says so. A count of rounds that the test of the best time skips gets one too.
So does 3 for bit 3 of `mstatus` in place of 8. Step 4 presses early five times.
The tenth review found that a press's part could turn the LED off through the register of MTIME. Step 4 then waits
far too long for the next light, and a hint now says that a line wrote over that register.
The eleventh review found that step 1 said "again and again" for a store that faults only once. That happens when
`t0` still holds the handler's address in the set-up. Step 1 now says that it faults once, as steps 2 to 4 do.
The twelfth review found that a label indented after `mret` got the hint about a line that never runs. That hint
now passes over a label, indented or not.
The thirteenth review typed the new lines at the left edge, as a learner on a phone may. Then the hints on a
part with no `mret` and on a line that never runs did not come. Those hints now pass over only a label, a
directive or a comment.
The fourteenth review called the early part `too_early` in its programs, as the goal leaves the label open. Then a
part with no `mret` above it got hints on the registers that were not true. The hints on a part that runs on now
find the label that the test of `s0` names.
The fifteenth review called the timer's part `timer` as a lesson of this part does. Then an early part with no
`mret` got a hint on `s1` that was not true. The hint on an early part that runs on now finds the label that the test
of 0x80000007 goes to.
`tests/attempts.mjs` keeps the main cases for each step.
