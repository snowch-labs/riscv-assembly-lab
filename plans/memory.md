# Plan: two chapters about memory

Two chapters about numbers and text that are not in registers. This is a plan to work from, not
a chapter. It was decided on 2026-12-23.

## The order

1. The fix of lesson 1.1, the wording pass and "Show the answer" go in first, in this order.
2. Then the move to runtime-riscv v0.1.0-rc.2.
3. **Chapter 4, Lists of numbers** (folder `lists`): lessons 1 to 5 below, with its own task and practice
   page. It stands straight after "Decisions and loops". It is on `main`.
4. **Chapter 5, Text and bytes** (folder `text`): the seven lessons below, with its own task and practice page.
5. The chapter about instructions as numbers comes after both.

The main course is then Chapters 1 to 8.

Both chapters need runtime-riscv v0.1.0-rc.2, for the labels and the memory of a program. The course
uses that version.

**At the end of Chapter 4 the learner can** write a loop that goes through a list in memory, load and
store numbers, and say which line went one place too far.

**Its task:** find the largest number in a list. The program gives the list and how many numbers it
has, and the learner writes the loop. The page tries it with other lists: one with only negative
numbers, and one with a single number.

**At the end of Chapter 5 the learner can** read and copy text byte by byte, and keep it inside
the room that it has.

**Its task:** copy a text to a room that may be too small. This grows out of its lesson 6.

Neither chapter needs anything from the chapter about instructions. It is enough to know that
`la` puts an address in a register. That chapter shows how it does that.

## What the page needs

The memory view: a table with the address, the name and what it holds. After a line has stored
something, the row says what it was before. It also says to which row a register points.

Chapter 4 shows a row for each number of 8 bytes. Chapter 5 also needs rows of single bytes and letters.

For the programs to mend, the page puts other numbers in memory before the program starts, and
it can move the program to another address. So a typed answer does not pass. The page can look at
memory when the program has ended, which the lessons that store something need.

## The lessons

### Chapter 4, Lists of numbers

**1. Load a number from memory.** The program has a `.data` part with one number and a name. `la`
puts the address of the number in a register, and `ld` gets the number itself. The question: what
does the register hold after `la`? Many expect the number, and it is the address. The program
to mend adds 5 to the address, because its `ld` is missing. `la` takes two steps, as a long number does.

**2. Store a number in memory.** The program loads a number, adds 1 to it and stores it with `sd`. The
question: what does memory hold after the sum, before the `sd`? Still the old number, because `ld` made a
copy. The program to mend has the two registers of `sd` the wrong way round. It stops there, because
the 5 that it should store was taken for an address.

**3. Reach the next number.** A number of 64 bits takes 8 bytes, and each byte has an address. So the
second number is at 8 and not at 1, and `8(t0)` reaches it without a change to `t0`. The question asks
for the third one. The program to mend swaps two numbers of a list and has one wrong distance, so
it loads a number that is in no row.

**4. Walk along a list.** The register with the address moves on by 8 in each round, and a second
register counts how many are left. The question: to what does the address point after the last round?
One place after the list, where the program must not load. The program to mend moves the
address on before it loads. So its sum has a number in it that belongs to something else, and the first number is missing.

**5. Find a number by its place.** For the number at place 2 the program works out 2 times 8 with
a shift, and adds that to the address of the list. The question: at which place does a list begin?
At 0, because the first number is no distance away. The program to mend adds the place itself and
forgets the shift.

### Chapter 5, Text and bytes

**At the end the learner can** read and copy text byte by byte, and keep it inside the room that it has.

Seven lessons. Each one uses only what the lessons before it have explained. The numbers come from
runs on runtime-riscv v0.1.0-rc.2.

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Load one byte | A register has 64 bits, so a load of 8 bits has to fill the rest. `lb` copies the leftmost bit, `lbu` puts zeros. | What does `lb` make of a byte that holds 200? 200 (a load brings what is there), **-56**, or a very large number (a load always takes 8 bytes) | A point of a picture has the brightness 230. The program makes it 10 brighter and gets -16. It should be 240 |
| 2 | See the order of the bytes | The byte with the smallest worth stands first in memory. | 0x1122334455667788 is in memory. What is its first byte? 0x11 (as it is written), **0x88**, or 0x8 (a byte is one digit) | Is the number odd? The program looks at the last byte, at distance 7 |
| 3 | Keep things together | One address is enough for a thing with several parts, and the distance says which part. | A shop keeps a count and a price for each thing, 4 bytes each. What is at distance 12? The count of the second thing (the first number is at 4), **the price of the second**, or half of the first price (each number takes 8 bytes) | The program should raise the first price by 10, and stores the sum over the count |
| 4 | Read text until it ends | A letter is a number of one byte, and a 0 marks the end. | How many rounds does the loop make for "Hi!"? 3 (one for each letter), **4**, or it never ends (nothing says how long the text is) | The program counts the letters of a word, and counts the 0 too |
| 5 | Change one letter | `sb` stores one byte and leaves the bytes beside it as they are. | "Hand" gets an S at the start. What is in memory? **"Sand"**, "S" and zeros (a store writes the whole register), or "SHand" (a store makes room) | The program makes "coat" out of "cost" with `sd`, and the last letter is gone |
| 6 | Stop at the end of the room | Nothing in memory marks where a room ends. The loop has to count. | A text of 6 bytes goes to a room of 4. What happens to the price after the room? Nothing (the loop stops), **it changes, from 45 to 111**, or the program breaks off | The program counts, but forgets that the 0 needs a place too. The 0 lands on the price |
| 7 | Leave the memory of the program | Only an address outside the program's memory stops it, and that may come late. | A loop stores zeros and has no end. What stops it? Nothing, the end of the room, or **Linux, after 3824 rounds** | The program counts the letters of the first word, up to a space. "Monday" has no space, so the loop reads on, finds a space by chance and says 338 |

**The task:** copy a text to a room that may be too small, with a 0 at the end. The program gives both
addresses and the size of the room, and the learner writes the loop. The page also tries a short text, one
that fits exactly, an empty text and a room of 1 byte. In lesson 6 the loop is there and one number is wrong.
In the task there is no loop yet.

**More practice, optional:** turn the small letters of a text into capitals, and leave the rest as it is.

**What changed from the first outline**
- `sb` had no lesson of its own, and the copy needs it. It is now lesson 5.
- "Keep things together" comes before the text, straight after the sizes of loads, and uses `lw` and `sw`.
- "Use an address where nothing is" was a load from address 8. The program to fix in Chapter 4, "Store a number
  in memory", already breaks off that way. Lesson 7 shows what is new: a loop that is wrong long before it stops.
- A multiple of 8 as an address stays a note, in lesson 3.

**Rules from the reviews of Chapter 4**
- A hint names a fault only when the check is sure of it. It looks at what memory and the registers hold
  first, and at the text of the program second. Without a sure sign the hint says only what the page saw.
- Every hint is tried against programs that it should not catch, not only against those that it should.
- Right answers of every kind pass: a count that starts at -1, a load of 8 bytes with a mask, a test at the
  top or at the bottom of the loop.
- An answer uses only instructions that the learner has met by then. A test checks it.
- A hint names an instruction, never the number of a line, because the learner may have added a line above.
- "Place" means an address or a position in a list, never both in one lesson. In this chapter a letter has a
  distance, and "room" is the part of memory that a text may use.

**What the page needs for this chapter**
- The Memory table with a row for each byte: its address, its number and, for text, its letter. Also rows of 4 bytes.
- Checks with text: other words put in memory before the program starts, and a word expected there at the end.
- Plain words from the assembler's side for `lb`, `lbu`, `lw`, `lwu`, `sb` and `sw`, as for `ld` and `sd`.

**More practice for Chapter 4, optional:** turn a list round in its own place, with one address from each end.

## What I would leave out of the main lessons

- **Addresses that are a multiple of 8.** Some processors need more time for other addresses, or stop.
  This one does neither, so the learner could not see a difference. It fits as a note in lesson 3 of Chapter 5,
  with `.balign 8` as the way to get such an address.
- **The stack.** It belongs to the chapter on calls, which gives a reason to have one.
- **Lists of a length that is not known before.** They need the stack or Linux.

## Tried, and not tried

I ran the example, the program to fix and at least one right answer of each lesson of Chapter 5 on the runtime.
The numbers above are from there. The words of its pages and its hints are not written yet.
