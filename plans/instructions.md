# Plan: Instructions as numbers

Chapter 6, folder `instructions`. Nothing of it is written yet. Every program, fault and right answer
below ran on runtime-riscv v0.1.0-rc.2, and the numbers come from those runs.

**At the end the learner can** read an instruction as a number, and say which instruction runs next.

**It needs** Chapter 5: `lw` and `lwu`, a signed and an unsigned load, hexadecimal bytes, and shifts and
masks from Chapter 2. It explains nothing about numbers that are too large for one instruction. That is
Chapter 7, "Large numbers and addresses", which begins where lesson 4 ends.

## The lessons

Six lessons, one more than the first outline had. The number inside an instruction (lesson 4) had no
lesson of its own, and Chapter 7 cannot explain a limit of 12 bits without it.

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Run a number | An instruction is a number of 32 bits. The words are for people. | After two `li` lines stands `.insn 0x006283b3`. What happens? The number goes into a register, **`t2` becomes 42, the sum**, or the program breaks off | 50 and 8 should give 42, and give 58. The number has to be the one for `sub`: 0x406283b3 |
| 2 | See what a short form stands for | `mv`, `li` and `j` are ordinary instructions with `x0` or a 0 in one place. | What does the processor get for `mv t1, t0`? An instruction `mv`, **`addi t1, t0, 0`**, or a load from memory | A sum goes to `x0`, and `mv` takes the answer from there: 0 and not 42 |
| 3 | Find the registers in the number | Each register has a number of 5 bits at a fixed place. | `add t3, t0, t1` as a number, shifted right by 7 and cut to 5 bits. What is left? 3 (for `t3`), **28**, or the number that `t3` holds | The program should find the second register to add, 6 for `t1`. It shifts by 15 and finds the first, 5 |
| 4 | Find the number inside | An `addi` keeps its number in the top 12 bits, and that number is signed. So it goes from -2048 to 2047. | `addi t1, t0, -5`, loaded with `lw` and shifted right by 20 with `srai`. What is left? 5, 4091, or **-5** | The number inside is -12, and the program finds 4084, because it loads with `lwu` |
| 5 | See which instruction runs next | The program counter holds the address of the instruction. The next one is 4 further on, if no jump is made. | A branch that does not jump is at address 65716. Where is the next instruction? At 65717 (one further), **at 65720**, or at 65724 (where the branch points) | `jr t0` should skip two instructions and give 100. The address goes up by 4 and not by 8, so the answer is 110 |
| 6 | See what a branch holds | A branch holds how far to go, not where to. | A branch goes to `done`, three instructions on. What is in the number? The address of `done`, 3, or **12** | The branch goes to `.+12`. Somebody added a line since, so one line too many runs: 105 and not 5 |

Each program also has to be right when the page changes the numbers, puts another instruction there, or
moves the program. In lessons 3 and 4 the instruction stands in `.data` as a `.word`, with a comment
that says it in words. So the page can put another one there, and the Memory table shows it.

**The task: read an instruction.** An `addi` stands in memory as a number. The learner's program finds
the number of its first register, of its second register, and the number that it adds. The page also tries
the smallest and the largest number, -2048 and 2047, and registers 1 and 31. The learner writes all lines.

**More practice, optional: count the branches.** A list of instructions stands in memory, with a 0 at the
end. How many are branches? The rightmost 7 bits of a branch are 99. This puts the list, the mask and the
loop together.

**One more optional page: find where a branch goes.** The distance in a branch stands in four pieces, and
the sign in the leftmost bit. The program puts the pieces together. It ran for distances of 12, 4094, 2048, -8 and
-4096. This is too long for a main lesson: 13 lines.

## What each lesson passes and catches

| | Right answers that pass | Likely wrong answers, and what they give |
|---|---|---|
| 1 | The right number, `.insn 4, 0x406283b3`, or a plain `sub t2, t0, t1` | A wrong digit: 0x416283b3 gives 50. The number 0 breaks off with signal 4 |
| 2 | The sum in `t2`, or in any register but `x0` before the `mv` | Changing only the `mv` |
| 3 | A shift by 20, with a mask or with two shifts | No mask: right for `add`, but 1030 for `sub`. The page tries a `sub` |
| 4 | `lw`, or two shifts after `lwu` | Taking 4096 off always: right for -12, wrong for 100. The page tries both |
| 5 | Adding 8, `la` with a later label, or a `j` | 2 breaks off, 1 skips nothing (111), 12 skips all three (0) |
| 6 | `.+16`, or a label | 14 lands in the middle of an instruction and breaks off with signal 4. An odd distance does not build |

**Try a change in lesson 5:** add 9 and not 8. The answer stays 100, because `jr` takes the lowest bit
of the address off.

**In lesson 6, for the text:** with a line added above, the address of the branch went from 65732 to
65736, and the number of the branch stayed 0x00000663.

## What the page needs

**A list of the instructions beside the program:** the address, the number in hexadecimal and the
instruction in the assembler's own words, for each line. The next one is marked. The runtime gives all of this
after a build already, so no new release is needed. A lesson asks for the list with one field, as with
`memory`. Lessons 1, 2, 5 and 6 use it.

- One line can be two instructions, as `la` is. The list shows both, with the same line number.
- The assembler writes `zero` for `x0`, and `sub t2,zero,t1` for `neg`. The page should write `x0`, as the
  lessons do.
- On a phone the list needs three narrow columns. The words of a jump are long: `jal zero,100c4 <done>`. The page
  should show the name `done` only, or the distance in lesson 6.

**The Memory table** needs one more kind: a number of 4 bytes in hexadecimal.

**Use `.insn` and not `.word` for an instruction in the program.** Both run. But after a `.word` the page names the
line above, because the assembler gives no line for data.

**Help after a build:** `.insn` with a number that does not end in the bits 11 is taken for a short instruction
of 2 bytes, and builds without a word. A hint in lesson 1 should say that all eight digits are needed.

## What is left for later

- Numbers that do not fit in 12 bits, `lui`, `auipc` and how `la` works: Chapter 7.
- How a processor carries out an instruction in steps: the optional chapter "Inside the processor".
- Calls, and the address to come back to: Chapter 8.
- Short instructions of 2 bytes: the optional chapter "Short and special instructions".

## Rules from the reviews of Chapters 4 and 5

- A hint names a fault only when the check is sure. The last hint asks questions, so that it is true for
  every mix of trials.
- A hint names an instruction, never the number of a line.
- Trials are chosen so that a load or store of the wrong size fails.
- A fault that was made by changing the data and not the program has to fail too.
- No column heading is cut at 820 px. A test checks it, starting with this chapter's pull request. The Memory table on
  the task page of Chapter 5 is 26 px too wide there now.
