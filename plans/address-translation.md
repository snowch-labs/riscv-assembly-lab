# Plan: Every program has its own memory

Part 6, optional. Chapter 20, folder `address-translation`. The last chapter of "Threads and Linux".

**Status.** Built on `course/address-translation`, on runtime-riscv v0.1.0-rc.6 (pinned since PR #73), and rebased
onto main after chapters 17, 19 and 21 went live. The owner's standing yes of 2026-12-28 covers plan and go-live after
an independent review. Chapter 19 teaches traps, page faults and that a store to the instructions breaks off; this
chapter builds on it (20.1 and 20.3 point back to its lessons).

**At the end of the chapter the learner can** turn an address of a program into a real one, and say what
happens to memory when Linux runs a second program and switches to it.

**It needs** shifts and masks (Chapter 2: `srli`, `slli`, `and`, `andi`), loads and stores with labels (Chapters 3
and 4), `ecall` (Chapter 1), branches (Chapter 4), letters in memory (Chapter 7). Threads (Chapter 17) are named
once, as the contrast: threads share one table, two programs do not.

## What rc.6 gives, checked on the release

`translate({address, map})` walks the paused program's real Sv39 tables, as the processor does. Checked in
Node with `tests/runtime.mjs` on `.work/release6` (the offline archive, every file matching `SHA256SUMS`):

- Linux boots with `no4lvl`, so `satp` mode 8, three levels. `root` is the table at level 2. A `walk` row has
  `level`, `index`, `entryAddress`, `entry` and `flags` (`V R W X U G A D`).
- The lowest 12 bits pass through: `count` at 0x11104 has the real address 0x8…104. The real page changes from
  run to run, so no lesson checks a real address. They check what does not change: the indexes, the bits, the
  place in the page.
- **First use.** A page of `.data` is not valid until the first load or store (cause 13 or 15, mended by Linux).
  After a first store the entry is `V R W U A D`.
- **Rights.** A page of `.text` is `V R X U A`; a store there breaks the program off with signal 11 (cause 15).
  `.rodata` shares those pages. Linux's own pages are in every table (level 2 index 510, a 2 MB page,
  `V R W X G A D`) without `U`: a load from 0xffffffff80000000 breaks off with cause 13.
- **Two programs.** `clone` (220) with 17 in `a0` makes a copy, as `fork` does. Linux chooses when to run the copy:
  on rc.6 sometimes inside the `ecall` of the first program, sometimes later (a second review found about half
  and half). After the `ecall`, the first program's entry of a written page has lost `W`
  (copy on write); a later store of its own gives `W` back. `wait4` (260) with the copy's number waits for it.
  The copy's output appears in `out`, and a trial checks the first program's memory and output.
- **Not shown:** a timer interrupt never comes while the page steps (50,000 steps, none). `sfence.vma` and
  `csrr` of `satp` are illegal in a program (cause 2). So the switch is told in words in 20.4: Linux switches at moments that it chooses,
  and puts the other program's table in `satp`. The wait makes the outcome the same either way.
- `translate` answers only while the program is paused between two instructions. After its end every field
  but `address` is null.

## What the page shows: the panel "Page table"

A new panel, like Vector registers (field `pages: ['count']`, a label or a register that holds an address). A
`fix` names its own or has none: 20.3's fix shows `visits`, the others show no panel. It stands with the other panels, in the open step on a wide screen.

- A line: "The label `count` is at 0x11104 in the program. Its real address is 0x81516104." Or "The entry at
  level 0 is not valid, so it has no real address yet."
- A table with one row for each table that the processor read: Level, Index, Entry (hexadecimal) and Bits
  (`V R W U A D`, or "not valid"). Four short columns fit at 320 px.
- After a Step, an entry that changed is marked as in the other panels, with what it was ("was not valid",
  "was V R W U A D").
- A note that real addresses differ from run to run. Where the last three lines then ended the program: "This is
  the table from before the last lines ended the program."
- After a run that ended or broke off: "The program has ended, and Linux threw its page table away. Step shows
  the table on the way."

Pictures at 390 and 1280 px were taken of 20.1 after Run and checked for fit and contrast in both themes (the
browser check of Chapter 20 does the same at every width).

`src/pages.mjs` draws it; `src/workbench.mjs` asks `translate` for each name after a step, before the last lines
run. The home card's fix for chapters written out of order came from main (chapter 21) at the rebase.

## The lessons

Four lessons, each with one idea, the guess, Run, Step and a program to fix.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 20.1 | A real address (`real-address`) | The table maps pages of 4096 bytes, so the lowest 12 bits stay | `count` at 0x11104: the real address is the same, **another one that ends in 104**, or one with nothing in common | Add the place in the page to a real page: the mask 4096 keeps bit 12 only; 4095 keeps the place. Other numbers are tried |
| 20.2 | Three tables in a row (`three-tables`) | 9 bits of the address choose an entry at each of three levels, level 0 just above the place in the page. Bits 10 to 53 of an entry hold the real page's number | 0x11108: which entry at level 0? 0 (the top bits), **17**, or 33 (0x108 / 8) | Find the index at level 1: the program shifts by 12 (level 0). Other addresses are tried |
| 20.3 | What a page allows (`page-rights`) | An entry's bits say what the program may do: V, R, W, X, U. `.text` has no W | Run stops before a store to a label among the instructions: which bit does its entry lack? V, **W**, or U | `visits` stands among the instructions: put it in `.data`. Another number is tried |
| 20.4 | A copy of the program (`own-copy`) | `clone` makes a second program with its own table. Its stores do not reach the first program. Linux switches by putting another table in `satp` | The first program stores 7, the copy 0: what does `count` of the first hold? 0, **7**, or nothing (one address cannot be used twice) | The copy should change its word and the first program keep its own: the store comes before `clone`, so both show the change. Another word is tried |

20.4's example has 25 lines, as in Functions: the call, the copy's line and the wait need them. `content.test.mjs`
allows it for this chapter.

**The task: do the last step of the walk** (`task`). `a0` holds an address, `a1` the entry at level 0. Put the real
address in `a2`, or 0 when the entry has no V. Other addresses (one odd, so a mask that drops bit 0 fails) and
entries are tried, and an entry without V.

**More practice:** three indexes from one address (`cut-address`), and whether an entry allows the program a store:
V, W and U (`may-write`, the chapter's `second`). Linux's own entries have V and W but no U, and one is tried.

## Hints

Every answer was broken in many small ways by a script (each line deleted, each instruction swapped for a near
one, each number moved by one, each register swapped, each line swapped with the next), about 300 programs, and
each hint was read beside its program. Hints that were false for some programs now carry a condition on the
source or the registers: "shifts too far" only for a shift above 21, "among the instructions" only while
`visits` is not in `.data`, "this entry is valid" only while `a1` holds the given entry.

## Changes while building

- The lesson 20.4 program to fix first had the copy add 1 to `count`. Deleting the branch then also passed (both
  programs add, and the first one's own add is enough). It now prints from both programs, so only a store in the
  copy's own path passes.
- 20.2 and 20.3 show the address in `t0`, so that the "Try it" changes (the stack, Linux's own address) show in
  the panel.
- First review (CHANGES REQUESTED on 8f1330b), all points done:
  - Copy on write: Linux gives a copy while the other program still uses the page, or the same page with W again.
  - The TLB: this processor has no marks for programs, so Linux flushes at a switch. Many processors keep the
    translations, marked with their program.
  - 20.2 says that an entry above level 0 with R, W or X ends the walk early with a larger page (Linux's own).
  - `may-write` tests V, W and U, with a Linux entry without U among the tries.
  - 20.3: a page of `.data` may be written, and its entry gets W at the first store.
  - `satp` holds the number of the real page of the first table, not its address.
  - The panel in a fix: no fallback to the lesson's names. An empty list hides the panel.
  - "Thread" and "signal" are explained where they first appear. The Manuals entry of `clone` ties the copy to the 17.
- Second review (CHANGES REQUESTED on 4e05243), all points done: an address with bit 11 set in the tries of
  20.1, the task and `cut-address`, so masks that are too small fail; the Manuals entry of `clone` lost a false
  sentence; Linux "often" fills a page at first use (the stack is filled before); G is explained; the processor
  reads three of the program's many tables; a 20.3 hint no longer names the `sd`.
- Third review (CHANGES REQUESTED on ed8ae7a), all points done: "here" its entry gets W only at the first store
  (a `.bss` label in the same page makes it writable from the start); the task tries an entry with bit 8 set, so
  keeping Linux's two bits fails; a 20.3 hint for instructions moved into `.data`. Also: "this machine has one
  processor", "the table at level 2" in place of "first table", "these bits", "no real address now".
- Fourth review (CHANGES REQUESTED on 60a4b45), both points done: 20.3 teaches that a store to a page that the program
  may not write breaks off (the W bit alone does not decide: Linux gives W at the fault where writing is allowed);
  the 20.4 fix hint for a store after the `write` call is true. Also: "the same real page of `count`", a task hint
  for a mask that drops bits, and a `may-write` hint for testing W alone.
- Fifth review (CHANGES REQUESTED on b579d21), both points done: `may-write` also tries an entry that allows a
  store without D, so testing every bit of a written page fails; the 20.3 hint for `visits` among the instructions
  looks at the last part named before the label, so `.data` at the top gets it. Also: the task's Linux entry sets
  bits 8 and 9, the 20.2 picture's labels are shorter so that they stand apart at 320 px.
- Sixth review (CHANGES REQUESTED on 4a47967), both points done: the `second` page asks whether the entry allows a
  store (Linux may still allow one, as for a copy), and the number of the real page is bits 10 to 53 of an entry.
  Also: a hint for `.data` among the instructions, and the panel's words for a program past its last line.
- Seventh review (CHANGES REQUESTED on bfda593), done: the 20.4 fix tries another word at `mark` in place of
  another letter in `t1`, so moving the `li` with the `sb` into the copy's path passes. Also: a truer `cut-address`
  hint, "on this processor" for D, and the panel's words after Stop.
- Eighth review (CHANGES REQUESTED on 5944e0a), done: 20.4 no longer says that the copy ran inside the `ecall`;
  Linux switches at moments that it chooses. Also: "step through" in the tries, a truer 20.3 takeaway, and `li a1, 0`
  in the Manuals example of `clone`.
- Ninth review (CHANGES REQUESTED on 31a13ea), done: 20.1 says what the letters under Bits are, and points to 20.3
  for the rest. Also: a truer task hint for a V test, and the 20.3 intro and objective match its takeaway.
- Review of the rebased head (CHANGES REQUESTED on 885198d), done: 20.3's question now asks which bit the entry of
  `total` lacks (lesson 19.5 already shows that the store breaks off), with Run stopping before the store; 20.2 says
  what R and X are. Also: 20.1 points to lesson {fresh-page} for the page fault.
- Review of a740098 (CHANGES REQUESTED), done: 20.3 says that a missing W makes the store trap into Linux, which ends
  it for instructions, and that a page of `.data` can lack W before its first store. Also: the browser check of a lesson
  takes from the attempts whether its example breaks off, as 20.3's does after a question that looks earlier.
- Review of 469d6bf (CHANGES REQUESTED), done: 20.3's answer says that the page may not be written, so Linux ends the
  program (a program may ask Linux to write its instructions, as a JIT compiler does). Also: one why paragraph about
  `.data`, U named in the intro, and the PR text brought up to date.
