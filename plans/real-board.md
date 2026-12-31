# Chapter 23: Your programs on a real board

Part 7, "Without an operating system". Folder `pico`. Tracker: org-task-tracker issue 128. The owner approved
the mock on 2026-12-31 (claude.ai artifact KGL8evDzpxFfSW9cazd5Cw: `Main`, `Setup` and `Blink`).

Chapters 23 ("A real board") and 24 ("Reacting on a real board", folder `pico-interrupts`) become one chapter.
It applies what the learner already knows to a Raspberry Pi Pico 2, and teaches no new assembly beyond
registers of 32 bits. The chip's set-up (resets, pin functions, pads, the tick, the pin's interrupt) moves into
a given function `setup`, which the learner calls and does not learn. Part 7 keeps 3 chapters, and the course
has 23 in all.

**The learner can:** run what they know on the board: a loop that blinks, a loop that follows a button, a
timer's interrupt, and one handler for two interrupts.

The board model (`src/pico.mjs`), the file for the board (`src/uf2.mjs`) and the checks of the board stay.
Runtime-riscv v0.1.0-rc.6 builds each program (`machine: 'pico2'`), and the page's model runs it.

## The pages

### 23.1 Get your Pico 2 ready (`get-ready`, new)

No assembly, no guess and no fix: a check that the board and the cable work. A page of its own kind
(`ready` in the lesson), with no Run, no Step and no board panel.

- **Reuses:** the program of `pico/light-on` as the file, with the full `setup` of `content/pico/setup.mjs`
  and one store that sets the LED's bit (the given `setup` makes pin 25 an output). The page builds it with the runtime
  (`src/get-ready.mjs`) and makes `light-on.uf2` with `src/uf2.mjs`, as the old panel did.
- **New:** the four numbered steps of the mock (get the file, BOOTSEL, copy to RP2350, what you should see),
  the list "If it doesn't work", and a labelled drawing of the board (USB, LED, BOOTSEL) in SVG.
- **Dropped:** the old lesson's guess, its fix ("store at 0x18, not 0x20"), its hints and its attempts.

### 23.2 What changes on the board (`thirty-two-bits`, same id)

Four steps, on the model only ("Page only"): no board panel, no download.

- **Reuses:** the whole of `pico/thirty-two-bits`: its program, question, fix (`mulhu`), trials, hints and
  attempts. The id stays, so saved work stays.
- **New words:** the LED and the button are bits at fixed addresses, in one table that later pages use:
  0xd0000004 (bit 15 is the button, 1 while free), 0xd0000018 sets, 0xd0000020 clears and 0xd0000028 flips
  output bits (bit 25 is the LED). The given `setup` gets the pins ready; the learner calls it first and
  leaves it as it is.
- **Dropped:** `board: true` (the program never uses the LED).

### 23.3 Make the LED blink (`blinking`, new id)

- **Reuses:** `pico/blink`: the question (9 instructions from one flip to the next), its choices, and the
  why. The fix keeps its idea (the store only sets bits; flip them instead), its checks (`forever`,
  `changes` at least 3, `gap`) and its hints, reworded for an address in a register.
- **Changes:** as in the mock, the program keeps the flip register's address in `t0` and stores at `0(t0)`.
  The fix's wait is 3000000 rounds, so that the passed program blinks about four times a second on a board
  (6000003 instructions at about 48 MHz). So the check runs up to 13,000,000 instructions, and the gap is at
  least 5,000,000. The example keeps a wait of 3, so that Step and the panel show each flip.
- **Moves to `setup`:** making pin 25 an output (`OE_SET`).
- **New id:** the fix program changed, so old saved work must not load here.
- **Card:** `blinking.uf2`; "the green LED next to the USB socket blinks about four times a second".

### 23.4 Follow the button (`follow-button`, new)

- **Reuses:** the solution of the old chapter task `pico/task` as the example (read bit 15 again and again,
  set or clear bit 25). The question of `pico/button` (a free button reads 1: the pin is pulled up), asked
  of the LED: while nobody holds the button, the LED is off. The task's check (four presses, `follows`,
  `changes` at most 4) and its hints, reworded, and its attempts.
- **Fix:** the loop sets the LED at a press but never clears it. Mend it with a branch to a store at the
  clear address, which the program already has in `a4`.
- **Moves to `setup`:** the pad of pin 15 (input, pulled up) and pin 25 as an output.
- **Card:** "the LED is on while you hold the button, and off when you let go".

### 23.5 Blink on a timer interrupt (`board-timer`, same id, new folder)

- **Reuses:** the whole lesson `pico-interrupts/board-timer`: program, question (`mcause`), why, fix (move
  MTIMECMP on by 500000 in the handler), checks, hints and attempts.
- **Moves to `setup`:** the start of the tick, as `SETUP_TICK` already does. The hints about the tick say
  "keep `setup` as it is given", not the names of the tick's registers.
- **Card:** "the LED blinks about once a second: on for half a second, then off for half a second".

### Task: A blink you can pause (`pause`, new id)

- **Reuses:** `pico-interrupts/task`: the goal, the handler to write, the presses, the checks and all
  its hints and attempts.
- **Moves to `setup`:** the interrupt of a press (pin 15's fall in INTE1, IRQ 21 in `meiea`). The main program
  keeps `mtvec`, MTIMECMP, `mie` and `mstatus`. The handler still clears the press: a store of bit 30 at
  0x40028234, which the goal names. The hints of that set-up say "keep `setup` as it is given".
- **New id:** `pico/task` held the old task, so its saved work must not load here.
- **Card:** "the green LED blinks about twice a second. A press stops the blink, and the next press starts it again".

### More practice: A light for a second (`practice`)

- **Reuses:** `pico-interrupts/practice` whole, with the same move of the press's interrupt to `setup`.
- **Card:** "a press lights the LED, and it goes out about a second later".

### More practice: The second core (`second-core`)

- **Reuses:** the fix of `pico-interrupts/second-core`, its checks, hints and attempts, as a practice page
  "for the curious". Its intro keeps what the boot ROM of core 1 waits for, since the fix needs it.
- **Dropped:** its question and why (a practice page has none).
- **Card:** "the green LED glows dimly, because core 1 flips it about a thousand times a second".

## Dropped pages, and where their addresses go

Each old address gets a small page that links on and refreshes to the new one (`moved` in
`content/course.mjs`; `build.mjs` writes them). None names the old page.

| Old address | Goes to | What happens to it |
| --- | --- | --- |
| `pico/light-on/` | `pico/get-ready/` | Its program is 23.1's file |
| `pico/pin-setup/` | `pico/thirty-two-bits/` | Moves into `setup` |
| `pico/blink/` | `pico/blinking/` | Becomes 23.3 |
| `pico/button/` | `pico/follow-button/` | Its question goes to 23.4 |
| `pico/task/` | `pico/follow-button/` | Its answer is 23.4's example |
| `pico/any-pin/` | `pico/thirty-two-bits/` | Dropped: pin set-up is chip detail |
| `pico-interrupts/` | `pico/` | The chapter |
| `pico-interrupts/board-tick/` | `pico/board-timer/` | The tick moves into `setup` |
| `pico-interrupts/board-timer/` | `pico/board-timer/` | 23.5 |
| `pico-interrupts/button-interrupt/` | `pico/pause/` | The press's set-up moves into `setup` |
| `pico-interrupts/which-interrupt/` | `pico/pause/` | `mcause` is the task's subject |
| `pico-interrupts/task/` | `pico/pause/` | The task |
| `pico-interrupts/practice/` | `pico/practice/` | More practice |
| `pico-interrupts/second-core/` | `pico/second-core/` | More practice |

## The board panel and the card

- `layout.mjs`: the panel "The board" shows only where a page has `board` (it uses the LED or the button):
  23.3, 23.4, 23.5, the task, both practice pages and the project. It loses "Make the file for your board".
- `src/pico.mjs`: a count-down wait (`addi r, r, -1`, then `bne r, x0` back to it) runs at once while no interrupt can
  come, with the same steps, time and register as round by round. So 23.3 checks a wait of millions of rounds quickly.
- The card's file is the build that passed its check. Done marks of the four pages that only changed folder carry over once.
- `src/board.mjs`: plain words. A dark LED says "The LED is off: the program hasn't switched it on yet."
  No pin functions, pads or SIO. The table of stores shows each address and what a store there does, in
  the words of 23.2's table; any other store "changes another part of the chip".
- The card "Try it on your Pico 2" shows once, after the fix passes, in the fix step: one download, the
  steps of 23.1 in one line, "You should see: …" from the page's `board.see`, and "No board? Then you have
  finished here, because the board step is extra." It keeps the note that the course has not tried the file on a
  real board yet.
- The project "A reaction game" shows the card after its last step passes. Its words that name chapter 24
  or "Make the file for your board" point at 23.5 and the task instead.

## Checks

- Each fix's hints: `tests/hints.mjs` breaks each answer in many small ways and lists every hint it gives,
  into `.work/hints/`; every hint read by hand.
- `node --test tests/*.test.mjs`, and with `RISCV_RELEASE=.work/release6` (rc.6, rebuilt from the offline
  archive and its `SHA256SUMS`, with `offline-manifest.json`).
- The browser suite in two background jobs (`ONLY='^[0-9]'` and `ONLY='^(?![0-9])'`), and the shared style
  check.
- Pictures at 390 and 1280 px of 23.1, 23.3 and the card, in the pull request.
