# Outline: Instructions as numbers

A chapter about what the processor really gets. This is an outline to read, not a chapter.

**At the end the learner can** look at one instruction as 32 bits, say which part names a
register and which part is a number, and explain from that why some numbers and some jumps
do not fit in one line.

**The task:** three instructions stand in a program as numbers, and one of them writes to the
wrong register. The learner finds it and corrects the number. The page tries it with other
registers' values.

## Where it should stand

I advise to put it **after the chapter on memory**, not before:

- With memory a learner can write programs that work with text and lists. That is worth more,
  sooner, than knowing how an instruction is built.
- Instructions are in memory too. After that chapter a program can read its own first
  instruction with `lw`, which says it better than a paragraph.
- Lesson 9 explains `la`, and only the chapter on memory gives a reason to use it.

Nothing in the chapter on memory needs this one. Its outline is `plans/memory.md`.

## What the page needs

A list beside the program: the address, the 32 bits and the real instruction for each line.
The runtime already gives all three after each build, so it needs no new release. The list is
one field in a lesson, as `hex` is.

Learners can write an instruction as a number with `.insn 0x006283b3`. On the released
runtime Step runs it, names the right line, and the list shows it as `add`. With `.word` the
page would name the line above, so the lessons should not use that.

## The lessons

**1. See an instruction as a number.** After two `li` lines the program has `.insn 0x006283b3`,
and nothing says what it is. The question: does the number go into a register, does the program
break off, or does it add? It adds, because `add t2, t0, t1` is this number. The program to mend
has a number that should subtract. The explanation shows both forms side by side, and one
digit differs.

**2. Meet the short forms.** The learner has used `mv`, `not`, `neg` and `j` for a while. The list shows
that the processor has none of them: `mv t0, t1` is `addi t0, t1, 0`, and `j` is `jal` with `x0`.
The question asks what the processor gets for `mv`. The program to mend uses `x0` as the place
for an answer, and the answer is lost.

**3. Find the registers in an instruction.** The 32 bits in groups: three groups of five bits name
registers, and `t0`, `t1` and `t2` are 5, 6 and 7. Five bits are enough for 32 registers. The question
asks which group changes when the answer goes to another register. The program to mend has an
instruction as a number that writes to the wrong register.

**4. See why a number can be too large.** An `addi` keeps its number in 12 of the 32 bits, so it
goes from -2048 to 2047. The example loads 2047 and then 2048, and the question is how many
instructions each line becomes. The program to mend adds 3000 with one `addi`, and the assembler
refuses it.

**5. Build a large number in two parts.** With `lui` 20 bits go into the upper part, and `addi`
adds the other 12. The question: what does a register hold after `lui t0, 0x12345`? People expect
0x12345, and it is 0x12345000. The program to mend has the parts of its number divided wrongly.

**6. Notice when the second part is negative.** For 2048 the assembler writes 0x1 and then -2048,
that is 4096 less 2048. The 12 bits are a signed number, so about half of all large numbers need this.
The question: which upper part does 0x12345800 need? The program to mend is 4096 too low, which
is the usual mistake.

**7. See where the next instruction is.** Each instruction has an address, and the next one is 4
higher. The processor keeps the address of the one it runs in a place of its own, the program
counter. The question: what is it after a branch that does not jump? The program to mend keeps
the way back in a register and adds the wrong number to it, so one instruction runs twice.

**8. See what a branch holds.** Not a name and not an address, but how far to go. The learner adds
a line above the loop, and every address changes while the branch stays the same number. The
question asks what changes. The limit follows from lesson 4: a branch has 12 bits for the
distance, about 4000 bytes each way. The program to mend jumps by a typed distance that is no
longer right after a line was added.

**9. Find data from where you are.** With `auipc` a program adds to its own address, so it works
wherever it is loaded. The learner sees that `la` is `auipc` and `addi`. The question: which number
does the second part hold when the data stands before the instruction? The program to mend
takes the address one line too late.

**More practice, optional:** put together the scattered bits of a branch's distance, and see that
`jalr` always makes the lowest bit of an address 0.

## What I would leave for later

How a processor carries out an instruction, in one step or in several, is a model and not
something that the learner can see here. It fits better at the start of the optional chapter on
how fast a processor is. That chapter needs both models anyway.

## Not tried yet

The programs to mend of lessons 7 to 9. The words, addresses and numbers above for lessons 1
to 6 were seen on the released runtime, and also that the branch in lesson 8 stays the same number.
