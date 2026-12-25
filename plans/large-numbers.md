# Plan: Large numbers and addresses

Chapter 7, folder `large-numbers`. All of it is written. Every program, fault and right answer below ran on
runtime-riscv v0.1.0-rc.2, and the numbers come from those runs.

**At the end the learner can** build a number that is too large for one instruction, and say how a program finds its
data.

**It needs** Chapter 6: the 12 signed bits of an `addi`, the program counter, and a distance in place of an address.
It also needs division and shifts, from Chapters 2 and 3.

## The lessons

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Load the upper part of a number | A `lui` loads its number times 4096. | `lui t1, 5` leaves 5, **20480**, or the 5 in the upper half of the register | The 24576 stands in the `lui`, and 6 should |
| 2 | Add the lower part | A `lui` and an `addi` load a number together, and `li` does the same. | How many instructions is `li t1, 5000`? One, **two**, or none | The `addi` starts from `x0` and the upper part is lost |
| 3 | Load too much, and take some away | The lower part can be negative, and then the upper part is 1 larger. | What does the `lui` of `li t0, 7000` leave? 4096, 4953, or **8192** | The upper part is 1 too small |
| 4 | Keep a very large number in memory | One `ld` loads any number of 8 bytes. An `li` can take six instructions. | How many instructions is an `li` with 1234567890123456? One, two, or **more** | An `lw` loads 4 of 8 bytes |
| 5 | Find data near the program | `la` holds a distance from the program counter. | What do the two instructions of `la` hold? The address, the 25 in memory, or **the distance** | An address was typed, and the data has moved by 4 bytes since |

**The task: split a number as the assembler does.** From the number in `t0` the program makes the number for the `lui`
and the number for the `addi`. The page also tries 6143 and 6144, where the rule changes.

**More practice, optional: the surprise at 0x80000000.** A `lui` copies its leftmost bit into the upper half of the
register, so the number comes out negative.

## Choices

- Four small pictures stand in "What happened": the two parts of a register (lessons 1 and 2), the way past 7000 and
  back (lesson 3), and the distance from the program to its data (lesson 5). They stand after the run, because each of
  them would give the answer of the question away.
- In lesson 5 the data moves because the program got a line longer. The page needs nothing new for this. A trial
  that puts the program at another address was there before, and catches an address that is typed again.
- The `addiw` that the assembler writes after a `lui` is named in lessons 2 and 3, where the table shows it. For the numbers of this chapter it
  gives the same answer as an `addi`.
- The full names stand where the learner needs them: load upper immediate in lesson 1, and add upper immediate to
  program counter in lesson 5.
- A `lui` or an `auipc` with a number outside 0 to 1048575 gets plain words after a build, and so does a number of more
  than 64 bits.

## What is left for later

- How the linker works out the distance, and files with more than one part: Chapter 10.
- Numbers with a fraction: an optional chapter.
