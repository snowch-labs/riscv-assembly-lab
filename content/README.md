# Lesson content

A lesson is data, with no page layout. The programs, the text and the checks are
here. `course.mjs` lists the lessons in order. `system.mjs` holds the service
numbers and the last lines that every program shares. `playground.mjs` holds the
blank program and the challenges of the playground page. A challenge is a `fix` with a title.
`manuals.mjs` holds the instructions that the Manuals button shows, each with a small example. A lesson that uses a
new instruction needs an entry there, or the tests stop. The lessons' programs decide where an entry shows.

## How to plan a chapter

1. **Say what the learner can do at the end of it.** One sentence, about something the
   learner does. "Reads a loop and says how often it runs", not "knows about branches".
2. **Choose the task first.** It asks for exactly that, with a program that the learner
   has not seen.
3. **Work back from the task.** List each thing that it needs and that the learner cannot
   do yet. Each one is a lesson. Leave out what the task does not need.
4. **Put the lessons in order.** Write one line for each: what it adds, and which earlier
   lesson it stands on. If a line needs something that comes later, move it.
5. **Write the example and the question of every lesson before the text of any.** Gaps and
   repeats show here, and they are cheap to mend.

To add the chapter, make a folder such as `loops` with one file for each lesson, for
the task and for the practice page. The folder's name has no number in it. It is in the
address of each page and in the name of the saved work, and a chapter may move later. Then import them in `course.mjs` and add the chapter to
its list, with `number`, `folder`, `title`, `summary` and `lead`. The pages, the links and the
numbers come from that. `plan.mjs` must have a chapter with the same folder at the same place, or
the build stops. The planned chapter on the home page then becomes a link. A lesson's name is used once in the whole course, and the build
stops if it is used again. The task of every chapter is called `task`. Chapter 25's is `pause`, because its folder once had another task under that name, and work saved for that one must not load into this one. A page that goes away gets an entry in `moved` in `course.mjs`, so that its old address leads to the new page. A chapter may have `boxes`, short notes under its lead, such as what it needs. A chapter may also have `onward`: a heading, a few words and links, for what lies beyond the course, shown at the end of its page.

## How to change the plan

`plan.mjs` lists every chapter by part, also the ones that are not written. The home page is made
from that list. A chapter without pages is plain text there, marked Planned.
The build also writes `course.json`, the number of chapters that the
[home page of all courses](https://snowch-labs.github.io/) shows.

- To move, split or rename a chapter that is not written, change its line. A chapter's number is its
  place in the list.
- To make a part optional, give it `optional: true`. The main course ends before the first optional
  part, and the home page puts the optional parts last, under Optional.

## How to write a lesson

Chapter 1 is the model. `first-programs/add.mjs` is a good one to copy.

1. **Choose one idea.** If the text needs "also", it may be two lessons.
2. **Look at what comes before it.** Use only words, registers and instructions that an
   earlier lesson has explained. Put a lesson where the last one leaves the learner.
   Text names another lesson as `lesson {add}` and the build puts its number there. To
   move a lesson, move it in `course.mjs`.
3. **Write the example.** About ten lines, and 33 characters wide at most, so that a
   phone shows all of it. In the chapters Functions, Working with C and From files to a program it may have 25 lines, because it shows both sides of a call. In Caches it may have 25 lines too, because it needs data and a loop. So may Numbers with a fraction, for a function and its caller. So may Every program has its own memory, for a program that makes a copy of itself and waits for it. Vectors may have 21 lines, for a whole loop over a list in memory. So may Sharing memory, because its data start with a `.balign` line that an atomic instruction needs. Starting from nothing may have 27, because each program has its own linker script, with `ENTRY`, beside the code and the three lines that turn the machine off. Your programs on a real board may have 87, because each program has a second file `setup.s` that gets the chip ready, and some set up interrupts and have a handler. Light the LED yourself may have 59, because its `setup.s` holds the steps that the learner wrote in the lessons before. The phone shows one file at a time. Timers and interrupts may have 36, because a program also sets up the timer and has its handler beside the code. The new idea is on one line.
4. **Ask a question that is worth a guess.** It is about the new idea, and it comes
   before the run. Each wrong choice is something that people really believe. Say what
   in `mistake`. Two choices are often a coin toss, so look for a third.
5. **Say what to do, and let the learner see it.** Every lesson has the same four steps:
   the guess, Run in step 2, which marks the guess, then Step in step 3, which shows why.
   So a lesson has `action: 'run'`, `stepIn: 'why'`, a `run` text and a `follow` text. Ask
   about something that Run shows: registers, memory, Output, or the line that runs next.
   Where the question is about a moment partway through, `runTo` makes Run stop there.
   Build the lesson from its one idea, never from a button: Step is how the learner sees why.
   Step never stands in step 2. Where stepping shows nothing more, the lesson has `noStep`.
6. **Explain what happened.** Two to four short pieces that name the lines. The
   sentence to remember must be true for the whole course, also for instructions that
   come later. "An `addi` reads" is safe where "an instruction reads" is not. Check each
   statement about the processor, Linux or the tools with ordinary tools, not from memory:
   `riscv64-linux-gnu-as`, `ld` and `objdump -d` show what the assembler made, and
   `qemu-riscv64` runs it.
7. **Give a program to mend that the example does not solve.** Use other numbers and
   other registers, or put the fault in another line. Copying the example must fail,
   and so must copying any one line of it, or a line or a number from step 3. A
   learner who has the idea needs one small change.
8. **Show what the program should show.** Where Output counts, the goal has it as a block,
   exactly as it appears. Never put it in a sentence, where a word such as "and" looks like
   part of it.
9. **Check what the program does, not how it is written.** Every right way passes. Say
   in `again` which numbers the page changes, for each number that the answer depends
   on, so that a typed answer fails.
   If the program counts down, let `to` be less than `from`, because the page changes the
   number again when it comes back. Write a number of more than 53 bits as text, in decimal.
10. **Write the hints from real mistakes.** A hint says what the learner can see and
   where to look: the line, and the place on it. Naming what is missing is not enough. The
   first hint does not give the answer. A hint may have a plainer text in `more`, for a learner
   who makes the same kind of mistake again. Try what the lesson has just told the
   learner to do, also where it does not belong. Read each hint beside the program that the
   learner has then.
11. **Put it all in `tests/attempts.mjs`:** several right ways, the wrong ways that you
    can think of, and copying the example. Run them on the real runtime.

Before you ask for a review:

- Read the page as a beginner on a phone. Most lessons should take three to five minutes.
- Step through every program to its end, and one step more: the example, each "Try a change" and
  the program to fix.
- Run the checks.

## How to run the checks

`node --test tests/*.test.mjs` checks the text, the numbers and the pages. It runs no program
unless it has a runtime. This also runs every program and every attempt:

```sh
RISCV_RELEASE=FOLDER node --test tests/*.test.mjs
node serve.mjs --release FOLDER
```

FOLDER is a release of the runtime that was built but not published. The main README says how
to get one. The second command shows the pages on your own computer.
`tests/browser.cjs` tries them in a browser. Its first lines say how.

A chapter ends with a task, where the learner writes the calculation, and an optional
page with more practice.

## How to write a project

A project stands at the end of a part, in a row of its own. It is optional, and it does not count in the
course's progress. `projects/multiply.mjs` is the model. It is one program that the learner builds in four or five steps.
`course.mjs` lists the projects, each with its `part`, counted from 0 in `plan.mjs`.

- Each step has a `goal`, a `help` list and an `outline`, which open when the learner asks, and the checks of a `fix`.
- `answer` is the whole program after the step, and the next step begins with it. `why` is one sentence.
- A step may name `vectors` and `instructions`, as a lesson does. The page then shows the vector registers or the table of instructions in that step only. The Memory table is the project's own `memory`, and it has room for four labels.
- `model` names the rules of the model processor for a step, as in a lesson, and the step shows the Model panel. Only for the project of Part 4.
- A step may name `threads`, `orders` and `needs`, as a program to fix does ("Threads" below). The page then has a Step button and a box of registers for each thread. All steps of a project have the same threads, or none. `projects/election.mjs` is the model.
- `without` names what the program may not use, because the learner builds that thing: a pattern for a line, and what to say. It may be a list of them.
- A project for the Pico 2 (Part 8) has `machine: 'pico2'` and a `board` as a lesson has, and runs on the model of the board. A step may name `presses`, the presses of the button that Run makes, and `csrs`, as a lesson does. A register in `expect` may be `{atLeast, atMost}`, for a time that the board measured.
- A step uses only what its part and the parts before have taught.
- `tests/attempts.mjs` has right and wrong programs for each step. Also break the answer in many small ways, one line
  at a time, and read the hint that each program gets. It must be true.

## Fields

| Field | What it holds |
| --- | --- |
| `id` | The lesson's name. It is in the page's address, and the learner's saved work goes by it, so it never changes. No number in it |
| `title`, `objective` | The heading, and the line in the chapter's list |
| `intro`, `note` | What the learner reads before the question. At most two short things in all. The rest belongs in `why`. One small still picture from `content/pictures.mjs` may stand with them, when the question speaks of parts that the learner cannot see in the code |
| `focus` | The lines that the lesson is about, marked until the program has run or changed. Every lesson of Chapter 1 has them, because its programs have lines that a later lesson explains. After Chapter 1 there are none |
| `program` | The example |
| `action` | `run` or `step`: the main thing to do in this lesson |
| `output`, `status`, `registers` | What the page shows after a run. At most four registers, so they fit in one row on a phone |
| `hex` | The page also writes each register in hexadecimal |
| `whole` | Step does a whole line, also a line such as `la` that is built as two instructions |
| `memory` | The page also shows the Memory table. With `true` it has a row for each number of 8 bytes that has a name in `.data`. For anything else, name the kind for each label: `{text: 'letters', stock: 'words', light: 'bytes'}`. The kind `halves` shows numbers of 2 bytes, `doubles` and `floats` numbers with a fraction of 8 and 4 bytes, `fractions` either of them by the size of the label, `hex` shows bytes in hexadecimal, `instructions` shows 4 bytes at a time in hexadecimal, and `false` leaves a label out |
| `instructions` | The page also shows a table with the address, the number and the words of each instruction, and marks the next one. Only for a lesson that needs it, with a short program. With `'distance'` a jump shows how far it goes, in place of its label. With `'size'` a line under the table says how many bytes the instructions take. With `'lines'` it has only the line and the words, with each number in decimal, for a lesson before addresses and hexadecimal |
| `model` | The page also shows the Model panel: the cycles of the instructions that ran, on the model processor of `src/model.mjs`. Only for the part "How a processor gets fast". The page steps through the program again after it ended, to record what ran. `true` is the processor of Chapter 11, which guesses that a branch does not jump, and the panel shows a grid of cycles. `{guess: 'backwards'}` or `{guess: 'counter'}` names another rule for the guess (`GUESSES` in `src/model.mjs`), and the panel shows each branch and its guesses in place of the grid. `{cache: true}` adds the cache of Chapter 13 (`CACHE`), or `{cache: {ways: 2}}` with 2 places in each set, and keeps the counter for the guess. The panel then shows the memory that the loads used, 32 bytes in a row, with a hit or a miss for each load, and the cache at the end |
| `vectors` | The page also shows the panel Vector registers: a row for each vector register named here, such as `['v1', 'v2']`, and a column for each place. The places from `vl` on are unused. A line above says `vl` and the size of the numbers. A `fix` may name its own. The runtime gives `vregs`, `vl` and `vtype` in each state, and they are null until a vector instruction has run. Linux discards the vector registers at each system call, so a program sets them up again with a `vsetvli` after one |
| `traps` | For a program on Linux, the page also shows the panel Traps: after each Step, what the processor gave to Linux in that Step (a system call, a page fault, an instruction that the program may not run), and what Linux did. A Run that does not stop at a line shows only a trap that ended the program with a signal. A `fix` may have it too. The runtime gives `traps` in each state of a step, and `cause` and `value` in a crash |
| `csrs` | The page also shows the panel Machine registers, for a program without Linux: a row for each register of machine mode named here, such as `['mtvec', 'mepc', 'mcause']`. Each value has what it means under it, and an address names its line. A `fix` may name its own. A step that took a trap says so in place of "Line 9 ran" |
| `endless` | The example never ends, as a handler's can: Run meets the time limit, and Step goes on. Step 3 is done once Step has run the line that the question asks about (`until`, or else `line`) |
| `pages` | The page also shows the panel Page table, only for the chapter Every program has its own memory: for each name, a label or a register that holds an address, the tables that the processor reads to turn it into a real address. It comes from `translate` of the runtime, while the program waits between two instructions. A `fix` names its own, or has none |
| `stepIn`, `follow` | With `stepIn: 'why'` Step stands in step 3, and `follow` says there what to watch. Every lesson has them |
| `runTo` | Run stops where the question looks, for the example as given: `{line: 6}` when line 6 has run, or `{steps: 1}` after one instruction. The button then reads "Run to line 6", or `label`. `done` holds the words of step 2's row, if not "Line 6 has run". The next Step begins again at the start |
| `noStep`, `stepOnly` | The lesson shows no Step button, or no Run button beside Step. A lesson whose Run shows all that the question needs, and whose reason needs no stepping, has `noStep` and no `stepIn`. `stepOnly` is only for a page without a guess |
| `question` | `line` it is about, `choices` with one `right`, and `none` for a learner who did not guess. The answer comes when that line has run, with `until: 9` when line 9 has run, with `until: 'end'` when the program has ended, with `until: 'crash'` when it broke off, or with `until: 'build'` when the build stops. In a program of several files `file` names the file of `line` |
| `run`, `why`, `tries`, `takeaway` | The rest of the steps. An item of `why` is a paragraph, a `list`, a `table`, or a `head`, a small heading above what follows it |
| `fix` | A program to mend: `goal`, `program`, `expect`, `again`, `hints`, `general`, `solution`, `pass`, `registers` if they are not those of the example, `along`: how many parts of the goal go to the playground, if not all, and `without`: a pattern for a line that the program may not use, and what to say, as in a project |

A choice shows its `label`, or its `output`, or else its `value`. Its `head` and `text`
show after the run. A wrong choice says in `mistake` which wrong idea it tests. The page does not show it.

When a line of the program jumps back, the page has a Next round button and shows a table of
the registers in each round. No field is needed for that. The `run` text can name the button.
The table shows the registers from `registers` that the loop itself uses.

In text, `` `code` `` marks code. A `list` is a bulleted list and `code` a block. A `table`
has a `head` and `rows`, and four short columns fit on a phone.

`expect` and `again` say how a program is checked, and `src/check.mjs` does it. A
hint is used when everything it names is true. The first one that fits is shown, so
put the particular ones first. `tests/attempts.mjs` holds right and wrong answers for
every program to mend. Add to it whenever a hint is added.

In `again` the page changes the number `from` in `register` to `to` and expects `expect`. If
the register should still hold `to` at the end, the learner may also have brought the number
there from another register. If it should hold something else, only `register` itself counts.
So a program that should move numbers cannot pass by typing them somewhere else.

For numbers in memory, an entry of `again` has `set` in place of `register`: `set: {coins: [88]}` puts 88
at the label `coins` before the program starts. With `address` the page moves the whole program,
so an address that was typed fails. An `expect` can also have `memory`, such as
`memory: {coins: [45]}` for what should be at `coins` when the program ends. Each `expect` of `again`
then has it too. The phase of a hint for wrong numbers there is `memory`, and `holds: {coins: [40]}`
in a hint fits when these numbers are there. In all three, a list of numbers has 8 bytes for each. Write
`{doubles: [2.5]}` or `{floats: [2.5]}` for numbers with a fraction, with `within: 1e-9` when a number that near counts too,
`{words: [8, 130]}` for numbers of 4 bytes, `{halves: [9, -4]}` for numbers of 2 bytes, `{bytes: [200, 15]}` for single bytes, and a text such as `'Rain'` for its
letters with a 0 at the end. What stands after a shorter text does not count.

## The kinds of hint

A hint names in `phase` how far the learner's program came. The page tries them in this order
and stops at the first that is not right:

| `phase` | When | What it can also name |
| --- | --- | --- |
| `build` | The assembler or the linker stopped | `message`, a pattern for their words |
| `endless` | The program did not end | |
| `crash` | The program broke off, or ran past its last line | |
| `status` | It ended, but not with exit status 0 | |
| `output` | Output is not what `expect` says | `out`, a pattern for what it shows |
| `registers` | A register does not hold what `expect` says | `regs`, what registers hold. `wrong`, names of which one at least is wrong |
| `start` | It is right only when the registers hold 0 before it starts | |
| `again` | It is right for the given numbers only | `fails`, the names in `again` that went wrong |
| `turns` | A program of threads is right in its first order, but wrong in another order of `ORDERS` or `fix.orders` | `fails`, the names of exactly the orders that went wrong |
| `needs` | It is right on this page, but it lacks what a real processor needs and the page cannot show, such as a fence. `fix.needs` is a list of `{source, text}`: a pattern that the program must have, and what to say | |
| `size` | It is right, but its instructions take more bytes than `expect.size` allows, such as `size: {atMost: 34}`. The 2 bytes that the assembler adds after the last instruction do not count | `size`, the bytes, such as `size: 38` |
| `model` | It is right, but the model processor counts more than `expect.model` allows, such as `model: {cycles: {atMost: 9}}`. The names are `cycles`, `waits`, `jumps`, `wrongGuesses`, `lost`, and on a page with a cache `loads` and `misses`. A program that runs too long to count fails | `model`, what the model counted, such as `{waits: 1}` |
| `steps` | It is right, but it ran more instructions than `expect.steps` allows, such as `steps: {atMost: 45}`, for the numbers as given. The count stops at the request to end | |

Every kind can also name `source`, a pattern for the program without its comments, and `regs`
once the program has ended. `endless`, `crash`, `status` and `start` have words of their own
when no hint fits. The others then show `general`, and `build` shows plain words for the
assembler's message. After every check has passed the page shows `pass`, or a hint with the phase
`pass` whose `source` fits: a right answer that needs another word.

A hint can have a second text, `more`. The page shows it in place of `text` when it has already
given a hint with the same `more`. So `text` points to the place, and `more` says what to do there.
After three wrong tries the page offers the answer. `solution` holds it: `change`, a list of
`[old text, new text]` for the program, and `why`, one sentence. The page works out which lines to
show and where they go. Where the program has a comment such as `# Your code here`, it shows a
whole program. A test runs every answer. An answer uses only instructions that the page or an
earlier one has shown or named, and a test checks that too.

When no `output` hint fits, the page shows `general` and under it the block that Output should show.

## Programs of several files

A program, an answer or a step of a project may be made of several files. Each file starts
with a line `#file NAME`, such as `#file main.s`. The name ends in `.s`, or in `.ld` for one
linker script. The page shows one tab for each file, and the build joins them with the
runtime's `files`. The lines `#file` are comments, so a hint's `source` sees them and can name
a file, as in `#file more\.s\s+\.globl`. A lesson with `inspect: 'names'`, `'relocations'`,
`'parts'` or `'segments'` shows what the build listed of each file. Chapter 10 is the model.


## Registers for fractions

`registers` may name the registers for fractions, such as `ft0` or `fa0`. Their box shows the number with 17 digits
for 8 bytes or 9 for 4 bytes, and its bits under it. The runtime's checks do not give these registers, so a program
to fix stores its answer in memory, and `expect.memory` checks it. Chapter 14 is the model.

## Threads

A lesson or a program to fix with `threads` runs two or more threads of one program, which share its memory
(runtime-riscv rc.6, "Threads" in its `INTERFACE.md`). Chapter 17 is the model. The page shows a Step button,
a mark in the editor and a box of registers for each thread, and the Memory table, which they share.
`src/threads.mjs` holds the parts that are not page code.

| Field | What it holds |
| --- | --- |
| `threads.start` | One `{entry, regs}` for each thread, at most four: the label where it starts (`_start` if not given), and numbers in registers, such as `{a0: 3}` |
| `threads.turns` | Run's order: a letter for each line that a thread runs, such as `'AABB'`, or `{drain: 'A', label: 'flag'}` to send a waiting store to memory (`{drain: 'A', index: 1}` names it by its place among the stores that wait, oldest first). After it the threads take turns, a line each. With `runTo`, Run stops after the order |
| `threads.stores` | `'wait'` gives each thread a store buffer, and its box lists the stores that wait, each with Send to memory (Chapter 18) |
| `fix.orders` | More orders for the check, beside those of `ORDERS`, as the runtime's trials take them: `{name, order, turn}`. `sendEarly()` in `src/threads.mjs` makes orders where a newer store reaches memory first |

A program to fix with threads is checked as usual, and also in every order of `ORDERS` in `src/threads.mjs` and
`fix.orders`. `runTrials` in `src/check.mjs` asks for those orders only once the other trials have ended in time, so a program that waits does not wait in every order. Its `again` may only `set` memory. A program that is right in one order and wrong in another gets
a hint of the phase `turns`, and `fails` can name the orders.

An atomic instruction needs an address that is a multiple of its size. On a real processor any other address
traps, and Linux ends the program, but the emulator runs it. So the data of a program with threads start with
`.balign 8`, or `.balign 4` for words. A test in `tests/content.test.mjs` checks every program, answer and try.

## Programs for a real board

Part 8, "A real computer: the Pico 2", has three chapters with `machine: 'pico2'` in `course.mjs`. Their programs are
for the RISC-V cores of a Raspberry Pi Pico 2. The rule of the part: a Pico 2 on its USB cable, and nothing else, and
every page also works on the model in the page alone. Pages that need wires say so.

- **Meet the Pico 2** (`pico-start`): the first file on the board (23.1), where the program and its data are (flash
  and SRAM), and the chip's parts at their addresses. Its programs need no set-up.
- **Light the LED yourself** (`pico-led`): the four steps that get pin 25 ready, one a lesson, and the copies of
  registers that set, clear and flip bits. Each lesson's `setup.s` holds the steps of the lessons before it, as the
  learner wrote them (`content/pico-led/steps.mjs`), so every line there is one the learner has met. Its panel names
  the first step that is missing (`board.own`).
- **Your programs on a real board** (`pico`): blink, a button, the timer, interrupts and the second core. The set-up
  of the chip is a given function `setup` in a second file, which a program calls first and leaves as it is
  (`content/pico/setup.mjs`). The learner wrote its part for the LED in the chapter before. Its hints and the panel
  name no part of the chip that `setup` gets ready. The runtime builds them, but cannot run them, so the page runs what it built on a model of
the board, `src/pico.mjs`. The model has registers of 32 bits, flash and SRAM, and the parts of the RP2350 that
switch a pin. A program ends in a loop that jumps to itself, such as `stop: j stop`, and the model stops there
as if the program had ended. It counts instructions, not time. Run stops a program that goes on for ever after
1,000,000 instructions. A wait that counts a register down by 1 and branches back while it is not 0 runs at once,
with the same steps and time as round by round, so a check can wait millions of rounds, as a blink that a board
shows needs.

| Field | What it holds |
| --- | --- |
| `ready` | A lesson with no guess and no fix, such as 23.1: steps to put a file on the board (`steps`, `see`, `trouble`, `picture`), and `program`, which the page builds into the file `file`.uf2. It counts as done once it is opened |
| `board` | Only for a page whose program uses the LED or the button. The page shows the panel The board: the LED, and the last stores to the board, by address. With `{button: true}` it also has a button on pin 15 that the learner holds |
| `board.own` | The learner writes the set-up of the LED's pin. The panel then says which step is missing, as "pin 25 is not an output", where it otherwise only says that the set-up has not got the LED ready |
| `again` with `held` | A check that starts the board with IO_BANK0 and PADS_BANK0 held in reset, as after the power comes on, so that a program must let them go itself. The board as the boot ROM leaves it has them out of reset |
| `board.see` | What a real board shows with the program that passed. Once the check passes, the card "Try it on your Pico 2" offers the file and says this. A page that also has `fix.solution` shows "See it first" at its top: the page builds the finished program (the fix with its answer, which the page holds already) into a file for the board, before any step. The model runs and steps the editor's own last build, so this build changes nothing the page has run. Run and Step wait while it builds |
| `fix.button` | The presses of a check: `[[3000, true], [6000, false]]` holds the button from instruction 3,000 and lets it go at 6,000. An entry of `again` can have its own |
| `fix.buttonPin` | The pin of the button in the program to mend, when it is not 15 |
| `fix.maxSteps` | How many instructions a check runs, if not 20,000. A check with presses of the button runs until `settle` after the last press (or as long as the time between the last two), and stops sooner when it has run `maxSteps` instructions |
| `expect.forever` | The program should never end, as a blink. A program that comes to its loop at the end then fails, with the phase `ended` |
| `expect.board` | What the model saw at the end: `led`, `on` (the pins that show 1, as bits), `changes` (how often the LED changed), `gap` (the fewest cycles between two changes), and `follows` (the LED showed the button before each press and after the last). A number may be `{atLeast, atMost}` |

The hint phase `board` comes after `registers` and `memory`, when a fact of `expect.board` is wrong. A hint of any
phase can name `board` facts, such as `{iso25: true}`: `led`, `on`, `changes`, `gap`, `reset` (IO_BANK0 or
PADS_BANK0 is still held in reset), and for pins 14, 15, 16 and 25 `sio`, `func`, `iso`, `oe`, `out`, `od`, `ie`,
`pue`, `pde`, `float` and `pad` (the whole pad register) with the pin's number after them. The phase `ended` is for a program with `expect.forever`
that came to its loop at the end. Chapters 24 and 25 are the model.

### Time, interrupts and the second core

The model also has what the timer, the interrupts and the second core need. One instruction is one cycle of `clk_sys`,
about 48 MHz after the boot ROM, and `clk_ref` is a quarter of that. SIO's MTIME counts the ticks of TICKS'
RISC-V tick generator once a program starts it; with 12 cycles of `clk_ref` a tick is about a microsecond. It has
traps as Hazard3 takes them (`mtvec`, `mepc`, `mcause`, `mstatus`, `mret`), the timer's interrupt from each core's
MTIMECMP, IO_BANK0's interrupts (IRQ 21) through Hazard3's `meiea` and `meipa`, and `wfi`. While no core can do
anything, the time goes on at once to the next interrupt that can come. Core 1 waits in the boot ROM until core 0
sends it 0, 0, 1, `mtvec`, the stack and the address to start at through SIO's FIFO, and then the two cores run in
turn, an instruction each. Core 1 reads each number only after core 0 runs `h3.unblock` (an `slt` with x0, x0 and x1), as on the chip. Run stops after 1,000,000 instructions of both cores, or after 10 seconds of the
board's time. With `board.presses` it stops 1 second after the last press instead, or when the instructions run out. A trap while `mtvec` is 0 still stops the model.

| Field | What it holds |
| --- | --- |
| `board.time` | The panel also says what MTIME holds, and about how long that is |
| `board.cores` | The panel also says what core 1 does: it waits in the boot ROM, runs (and at which line), sleeps, or stopped |
| `board.presses` | The presses that Run makes: `[[9600000, true], [19200000, false]]` holds the button from cycle 9,600,000, about 0.2 seconds, and lets it go at 0.4 seconds. Run to a line presses it at the same times. In the program to mend, Run presses as the check does (`fix.button`). Step uses the button of the panel instead; a core that only the button could wake waits for it, and that ends the walk through step 3 |
| `fix.button` | The times are cycles, as for `presses`. Without time, cycles and instructions are the same |
| `fix.settle` | How long a check with presses watches after the last change of the button, in cycles |
| `csrs` | As in chapter 22, the panel Machine registers. On the board the registers have 32 bits, and `mie` and `mip` show bit 11 too |

More `board` facts for hints and `expect.board`: `ticking` (MTIME counts), `tickOn` (bit 0 of the tick's CTRL),
`tickCycles` (its CYCLES), `mtime`, `core1` (`'rom'`, `'running'` or `'stopped'`), `mtvec`, `mtvecLow` (its low 2
bits), `mie`, `enabled` (1 when the program ever set bit 3 of `mstatus`), `masked` (that bit is off again after a
trap, and a `wfi` came before the `mret`), `handlerSteps` (how many instructions core 0 has run in its handler when
the check stops), `lost` (a trap came from an address with no program), `cmphigh` and `cmplow` (the halves of MTIMECMP),
`traps`, `timerTraps` and `pinTraps` (how often the timer's interrupt and a pin's came), `timerMoves`, `timerClears`,
`pinMoves` and `pinClears` (whether a handler for that cause stored at MTIMECMP, or at INTR), `timerRunsOn` (the
timer's handler ran all that a press's ran, and more), `faults` and `faultCause` (the traps of exceptions, and the
last one's cause), `strayRet` (a handler
ran on into a function and its `ret`, before it set `ra` itself), `twice` (one interrupt changed the LED twice), `pinLed` (the LED changed in a pin's interrupt), `core1Faults` (the traps of core 1's exceptions), `unblocks` (how often core 0 ran an `slt` with x0, x0 and x1, which Hazard3 takes as `h3.unblock`), `timerDue` (the timer is still due), `pinDue` (a pin's interrupt is still on in INTR), `inte15` (a bit of
pin 15 is on in PROC0_INTE1), `level15` (bit 28 or 29, a level of pin 15, is on there), `meiea21` (IRQ 21 is on in `meiea`),
`litShortest` and `litLongest` (the shortest and longest time the LED stayed on), and in a check with presses
`window0`, `window1` and so on: how often the LED changed from one change of the button to the next. `window0` ends
at the first change, and the last one at the end of `settle`.
