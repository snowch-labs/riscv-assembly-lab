# Plan: Short and special instructions

Part 5, optional, "More kinds of instructions". Chapter 15, folder `short-instructions`.

**Status.** The owner approved the plan on 2026-12-28, with three lessons, and the task as below. Built on the branch `course/short-instructions`.

**At the end of the chapter the learner can** read in the table of instructions which lines are 2 bytes and
which are 4, change a program so that more of its lines fit in 2 bytes, and say whether a processor can
run an instruction such as `cpop`, which counts the bits that are 1 in one instruction.

**It needs** Chapter 3 (loops), Chapter 6 (instructions as numbers, the table of instructions, the
program counter, a branch by a distance such as `.+12`) and the bit work of Chapter 2 (`andi`, `srli`).

## What runtime-riscv v0.1.0-rc.4 does

Every claim below was tried on the rc.4 files from the release (`.work/release4`), unless it says QEMU.

| Question | Answer on rc.4 |
|---|---|
| Does the assembler make short instructions by default? | **No.** The runtime runs `as -march=rv64g`, so every program of Chapters 1 to 14 has only instructions of 4 bytes. A line `.option rvc` (or `.option arch, +c`) at the top lets the assembler use instructions of 2 bytes |
| Does the processor run them? | **Yes.** The emulator has the group C. A program with `.option rvc` runs, and Step goes through it line by line |
| Which lines become short? | Where one fits. `li t0, 5`, `addi t0, t0, 1`, `add t1, t1, t2` and `mv` become `c.li`, `c.addi`, `c.add` and `c.mv`. For `li` and `addi` the number must be from −32 to 31 (`li t1, 32` stays 4 bytes), and an `addi` must write the register that it reads (`addi t1, t0, 1` stays 4 bytes). `andi`, `srli` and `bne ..., x0` are short only with the registers s0, s1 and a0 to a5 (x8 to x15): `bne t0, x0, …` stays 4 bytes, `bne a1, x0, …` becomes `c.bnez`. An `ld` is short when both its registers are among those eight, or as `c.ldsp` from `sp`. Other short instructions have rules of their own (`c.lui`, `c.addi4spn`, `c.srli` by up to 63), so 15.2 states the rules only for the instructions of the chapter. `add t1, t2, t1` also becomes `c.add t1, t2`: the assembler swaps the two |
| What does the table of instructions show for a 2-byte instruction? | The runtime gives the number and the words, such as `0x4295` and `c.li t0,5`. The page already shows four digits when the next instruction is 2 bytes further on. Two faults: a short instruction in the last row gets eight digits, and the build ends with an extra 2-byte `c.addi zero,0` after `ecall`, with the line of `ecall`, when the instructions take a number of bytes that is not a multiple of 4. That is the assembler filling the part (the object file already ends in it), and it never runs |
| Is Zbb assembled or refused? | **Refused** without a line for it: "unrecognized opcode `cpop t1,t0', extension `zbb' required". The page's own words for it today are wrong ("Check the spelling") |
| And with `.option arch, +zbb`? | The assembler makes `cpop t1, t0` (0x60229313). **The run stops at that line with signal 4**, and the page says "This line is an instruction that this processor does not have" |
| `zext.h` | With `.option arch, +zbb` it is one Zbb instruction, and the run stops there. Without it the assembler writes two shifts (`slli`, `srli` by 48), and the program runs. The same holds for `sext.b` and `sext.h` |

**Recorded results.** QEMU 8.2.2 (`qemu-riscv64 -cpu rv64,zbb=true -one-insn-per-tb -d cpu`, Ubuntu 24.04) runs
Zbb. For 182 (10110110 in bits) it gives `cpop` 5, `clz` 56 and `ctz` 1. With `-cpu rv64,zbb=false` it stops
with an illegal instruction, as the page's processor does. The assembler for these runs is binutils 2.42, the
same version as the runtime's.

## Zbb on runtime-riscv v0.1.0-rc.5

The first build of 15.3 showed results recorded on QEMU, because rc.4 stops at `cpop`. On 2026-12-28 the owner
decided that rc.5 adds Zbb to the emulator, so that 15.3 runs `cpop` for real. The notes of rc.5 say: the
processor has Zbb (`clz`, `ctz`, `cpop`, `min`, `max`, the rotations, `andn`, `orn`, `xnor`, `sext.b`, `sext.h`,
`zext.h`, `orc.b`, `rev8`), and the assembler still builds for `rv64g`, so a program asks for the group with
`.option arch, +zbb`. QEMU agrees with the new instructions in every register. The recorded table, its QEMU test
and the `recorded` mark in the Manuals are gone. Chapter 15 merges only with rc.5 pinned.

## What the page and `src/check.mjs` need

1. **`src/instructions.mjs`:** a row's digits come from the next row, or for the last row from the two
   lowest bits. The filling `c.addi zero,0` after the last instruction is left out of the table. A function
   `size(code)` gives the bytes that the instructions take.
2. **The table of instructions** gets one line under it, on a page with `size: true`: "The instructions
   take 32 bytes." This is the only new look (pictures below).
3. **`src/check.mjs`:** `expect.size: {atMost: 32}`. It is checked after `again` and before `model`, so only
   a right program can be too large. Its hints have the phase `size`, and may name `size: 34` and a `source`.
   `src/lesson.mjs` and `tests/programs.test.mjs` count the bytes of the build that was checked.
4. **`src/messages.mjs`:** plain words for "extension `zbb' required" ("The assembler knows `cpop`, but it
   belongs to the group Zbb, and no line lets the assembler use that group"), and for `c.li` and the like
   without `.option rvc`.
5. **Manuals:** `.option`, `cpop` and `ctz`.
6. **Tests:** `tests/attempts.mjs` for each page.

## Three lessons, not two

The chapter plan said "two lessons and a task". The task needs two separate ideas: that an instruction can take 2 bytes,
and which lines fit in 2 bytes. One lesson for each, and a third for Zbb, as Chapter 12 also became three
lessons. The owner agreed on 2026-12-28.

## The lessons

Each has the four steps (guess, Run, Step, fix). Programs are at most 33 characters wide.

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 15.1 | Instructions of 2 bytes (`two-bytes`) | With `.option rvc` many lines become instructions of 2 bytes, and the next instruction starts 2 bytes further on. The two lowest bits tell the processor the length: 11 for 4 bytes | After `addi t0, t0, 1` (Run to line 6), how much larger is the next address? **2**, 4 (every instruction takes 4 bytes) or "the program breaks off" (the processor reads 4 bytes at a time) | The jump of Chapter 6 that skips `t1` lines, now with short `addi` lines: `slli t1, t1, 2` must become a shift by 1. At most 34 bytes, so that removing line 1 does not count |
| 15.2 | Which lines fit (`fit-short`) | A short instruction has room for less. For the instructions of the chapter: a number from −32 to 31, the result in the register that it reads, and for some instructions only s0, s1 and a0 to a5. It also says that Chapter 6 read instructions of 4 bytes, so its takeaways about where the registers and the number stand hold for those | Which of `li t0, 5`, `addi t0, t0, 1`, `addi t1, t0, 1` stays 4 bytes? **The third**. `li` (a short form of Chapter 6 cannot be short) and "none, the line at the top makes every line short" are the beliefs | A loop counts down in `t3` and the program takes 24 bytes. Make it 22 or less: `bne t3, x0` stays long, so the count goes to `a1` |
| 15.3 | One instruction counts bits (`count-bits`) | Groups of extra instructions have names. With Zbb, `cpop` counts the bits that are 1 in all 64 bits of a register, and the program asks for the group with a line | What does `t1` hold after `cpop` of 182? **5**, 8 (the bits up to the highest 1) or 3 (the bits that are 0) | A byte of doors, 235 (11101011), is loaded with `lb`, so its upper 56 bits copy the leftmost 1 and `cpop` gives 62. With `lbu` it gives 6. Lesson 5.1 taught both loads |

15.1 says in one sentence that every program before this chapter had only instructions of 4 bytes, because
the page's assembler makes short ones only when the program asks. Chapter 6's four takeaways about the 32 bits, the step of 4, the 5 bits of a register and the 12 bits of an `addi`
now say that they are about instructions of 4 bytes, so that they stay true for the whole course (the owner left
this to what is best for the learner, 2026-12-28).

15.1 explains: the table names a short instruction with `c.` in front, for compressed. 15.2 explains
`c.bnez`, which the table shows for `bne a1, x0`. 15.3 says that the processor of the page has the groups
of `rv64gc`, and Zbb is not among them.

## The task: make a loop smaller (`task`)

The owner chose this on 2026-12-28: the learner gets a working loop that counts the bits of a number that are 1,
which is what `cpop` does, and shrinks it. The learner does not write the loop.

The program has no `.option rvc`, and the loop counts in `t0`. It takes 44 bytes, and the goal is at most 34.

- Measured on rc.4: with `.option rvc` alone, 38 bytes (`ld`, `andi`, `srli` and `bne` stay long). With the
  number in `a1` as well, 32. With the test at the top and a `j`, 34. Counting in `a1` without the line stays 44.
- Checks: `t1` is 5, then 8 for 255, 0 for 0 and 64 for −1 (`set` in memory), and `size` at most 34.
- It needs lessons 15.1 (the line at the top) and 15.2 (which registers fit). The intro says that `cpop` does
  the same in one instruction.

## More practice: jump over lines of two lengths (`mixed-jump`)

`beq t0, x0, .+16` should skip three `addi` lines, but the distance was counted as if each took 4 bytes. One
is 4 bytes and two are 2 bytes, so the right distance is `.+12`. The long line stands first, because a branch
into the middle of it can run as another instruction: tried on rc.4, with the long line in the middle `.+8`
gave the right number by chance. `t1` should be 14 when `t0` is 0, and 222 when the page puts 5 in `t0`.

## Pictures for the owner

At 390 and 1280 px: lesson 15.1 after Run (the table with numbers of four and eight digits), and the task
after Run with the new line under the table.

## Questions for the owner

None is open. The owner answered both on 2026-12-28.
