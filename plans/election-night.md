# Plan: the project of Part 6, "Election night"

Part 6, "Threads and Linux" (Chapters 17 to 20), optional. File `content/projects/election.mjs`, id
`election-night`, `part: 5`. It follows the rule for projects of tracker issue 82: one program, built in four
checked steps, with less help than a lesson, and the answer after three wrong tries. The owner said on
2026-12-28 that the plan needs no yes and that the project goes live after the reviews.

**The story.** A town votes Yes or No on a new bridge. Each ballot is one byte: Y, N, or a dash for a blank
ballot. Two threads count the north and the south district at the same time, as two counters in one hall. The
thread that finishes last asks Linux to write the result. The learner meets what Part 6 is about in one
program: threads that share memory without losing an update (Chapter 17), an order of memory that a real
processor needs (Chapter 18), and Linux, which writes for the program and ends it when it stores where it may
only read (Chapter 19).

**It uses only** what Parts 1 to 6 taught in lessons and tasks: `lbu`, `amoadd.d` and the old number that it gives
back, `fence w, w` and `fence r, r`, `ecall` for write, `divu`, `remu`, `sb`, `.data` and `.section .rodata`.
The content test checks every answer for this, at the end of Part 6. Every instruction in the answers is met by Chapter 19 already.

## What runtime-riscv v0.1.0-rc.6 does

Tried on the pinned files, rebuilt in `.work/release6` from the offline archive and its `SHA256SUMS`
(`inventory.json` has the pinned SHA-256 `3f50591f…`), with `tests/runtime.mjs`.

- Both threads start at `_start`, with their own `s1` (first ballot) and `s2` (number of ballots): A 0 and 9,
  B 9 and 7. A trial with threads cannot change registers, so other ballots are put at `votes` with `set`, as
  16 bytes (a text would add a 0 and not fit).
- Each thread ends with the usual three lines. Linux ends only that thread, and the program ends with the
  last one. Output and memory are the same in every order, because only the last thread writes.
- An `ecall` of a thread works as in one program: write 64 shows the text in Output.
- A store to `.rodata` ends the program with signal 11, also from a thread. So step 4 starts with the board
  in `.rodata`, and the learner moves it.
- **Orders.** Thread A has two ballots more, so in the orders of `ORDERS` it is still in its loop when B adds
  its counts. A plain load, add and store of `yes`, or of `done`, then passed. The project adds 302 orders
  (`fix.orders`): one thread runs 0 to 150 instructions and waits, and the other runs to its end first. So every
  place where a thread can be stopped is tried: between a load and a store, before or after an add. They find the
  lost updates, and in step 2 also the counts loaded before the add to `done` and the add to `done` before the
  adds of the counts. A check runs about 330 trials, about 4 seconds in Node.
- The page runs both threads on one processor, so a missing fence changes nothing that it can show. As in
  Chapter 18, `fix.needs` asks for a fence with w, w between the adds of the counts and the add to `done`, and a
  fence with r, r between that add and the loads (or `.rl` and `.aq` on that add). The add to `done` is found
  by its address: the atomic instruction on the register that `la` gave the address of `done`, whatever form it
  has (`amoadd.d`, `amoswap.d`, or `lr.d` and `sc.d`).
- An atomic instruction at an address that is not a multiple of its size traps on a real processor, and Linux
  does not mend it. The page runs it all the same. On rc.6 `.data` starts where `.rodata` ends in its page, and
  `.dword` does not align, so without help `yes` stood at an odd address such as 0x11171. The given program has a
  line `.balign 8` above the counts, and every step needs it there (`needs`). A board put between them fails
  with words that say why.

## The four steps

| | Step | What the learner adds | Checked |
|---|---|---|---|
| 1 | Count the votes (`count`) | A loop over the thread's own ballots, two counts, and an `amoadd.d` for each count | `yes` 8, `no` 6. Also two other sets of ballots, and every order |
| 2 | The last thread writes the result (`announce`) | `amoadd.d` of 1 to `done`, and only the thread that gets 1 back loads the counts and writes Yes wins, No wins or A tie | Output once, in every order. Also ballots where No wins, and a tie |
| 3 | Keep the order on a real processor (`real-order`) | `fence w, w` before the add to `done`, `fence r, r` after the branch | As step 2, and the two fences (`needs`) |
| 4 | Show the counts on the board (`board`) | The board moves from `.rodata` to `.data`; tens and ones with `divu` and `remu`, plus 48, stored with `sb`; a write of the board before the winner | `Yes 08, No 06` and then `Yes wins`. Also 16 votes for Yes |

Every step shows the two thread boxes (four registers each) and the Memory table: `votes` as letters, `yes`,
`no` and `done`. The texts show in Output.

## What the page needed

A project could not run threads. Now, with the parts of Chapter 17:

- `layout.mjs`: a project whose steps name `threads` gets a Step button for each thread, and the place for the
  thread boxes in place of the one box of registers.
- `src/project.mjs`: the workbench gets `threads` from the step that the learner is at. Run, the check with
  `trials` and the hints of the phase `turns` work as on a chapter task.

The look is that of the thread lessons, in the place where a project shows what a run did. Pictures:
`plans/pictures/election-night-run-390.png`, `-run-1280.png` (after Run and check) and `-step-390.png`,
`-step-1280.png` (after Step A and Step B).

## Hints

A script broke each answer in many small ways: a line left out, two lines swapped, a register, a number, a
letter or an instruction changed (112, 220, 224 and 359 programs for steps 1 to 4). Each hint that a broken
program got was read beside it. What that changed:

- The first sets of other ballots both had No winning, so a text chosen wrongly for a tie passed. One set now
  is a tie (7 and 7).
- A broken line of step 1 also breaks steps 2 to 4. Hints about the result now need the right counts in
  memory (`holds`), and otherwise say that the lines that count should stay as they were.
- The page's usual words for a crash or a program that does not end speak of the last three lines, which is
  untrue here. Every step has words of its own, and one for a service number that is not write.
- A hint whose numbers several mistakes give (such as `yes` 10, from a blank counted as Yes or from a count
  that starts at 1) now says what to watch, and not which mistake it was.
- The hint for the board in `.rodata` matched every crash, because `^` in its pattern never matched inside the
  program. It now looks for a line `.data` before the board.
- Step 4 has hints for the board written twice, the winner without the board, the board right and the
  winner wrong, and counts of 10 and more.

Some breaks still pass, and are right: an `amoswap.d` of 1 into `done` in place of the add, `la` in place of
`li` for a 0, lines swapped where the order does not matter. A text written without its new line also
passes, because Output looks the same.

`tests/attempts.mjs` keeps the main cases for each step: right answers in other forms, and wrong ones with the
hint that each must get.

## Checks

- `node --test tests/*.test.mjs`, and with `RISCV_RELEASE=.work/release6`.
- `tests/browser.cjs`: `ONLY='election-night|home'` while working, the full suite once on the final head.
- The shared style check on a built site.
