# Plan: two chapters about memory

Two chapters about numbers and text that are not in registers. This is a plan to work from, not
a chapter. It was decided on 2026-12-23.

## The order

1. The pull requests that are open go in first.
2. Then the wording pass, from the branch `course/loop-view-small`.
3. **Chapter 4, Lists of numbers** (folder `lists`): lessons 1 to 5 below, with its own task and practice
   page. It stands straight after "Decisions and loops". Lesson 1 comes first, and the others are
   written when its pictures on a phone have been looked at.
4. **Chapter 5, Text and bytes** (folder `text`): lessons 6 to 11 below, with its own task and practice page.
5. The chapter about instructions as numbers comes after both.

The main course is then Chapters 1 to 8.

Both chapters need runtime-riscv v0.1.0-rc.2, for the labels and the memory of a program. So
Chapter 4 can go live only after `runtime.json` names that version.

**At the end of Chapter 4 the learner can** write a loop that goes through a list in memory, load and
store numbers, and say which line went one place too far.

**Its task:** find the largest number in a list. The program gives the list and how many numbers it
has, and the learner writes the loop. The page tries it with other lists: one with only negative
numbers, and one with a single number.

**At the end of Chapter 5 the learner can** read and copy text byte by byte, and keep it inside
the room that it has.

**Its task:** copy a text to a place that may be too small. This grows out of lesson 10.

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
One place after the list, where the program must not load. The program to mend adds up three
numbers and goes round four times. Its sum has a number in it that belongs to something else.

**5. Find a number by its place.** For the number at place 2 the program works out 2 times 8 with
a shift, and adds that to the address of the list. The question: at which place does a list begin?
At 0, because the first number is no distance away. The program to mend adds the place itself and
forgets the shift.

### Chapter 5, Text and bytes

**6. Load numbers that are smaller.** Bytes take less room: `lb` and `lbu` load one, and `lw` and `lwu` load
four. A register has 64 bits, so the rest has to be filled. The question: what does `lb` make
of a byte that holds 200? It is -56, because the leftmost bit fills the rest. The program to mend
reads how bright a point of a picture is, from 0 to 255, and gets a number below 0.

**7. See the order of the bytes.** The number 0x1122334455667788 is in memory, and the program loads its
first byte. The question asks which one that is. It is 0x88: the byte with the smallest worth comes first.
The memory view shows each byte. The program to mend wants to know if a number is odd, and looks
at the wrong end of it.

**8. Read text until it ends.** In memory each letter is a number, one byte for a letter like A, and `.asciz` puts
a 0 after the last one. A loop loads a byte and leaves at the 0. The question: how many bytes does
"Hi!" take? Four. The program to mend counts the letters, and counts the 0 too.

**9. Keep things together.** A shop has a number and a price for each thing it sells, 16 bytes
in all. The address of one thing is enough, and the distance says which part is meant. The question:
where is the price of the second thing? At 24. The program to mend should raise one price, and
it changes the number of the next thing.

**10. Stop at the end of the room.** The program copies a text to a place with room for 8 bytes. The
question: what happens when the text is longer? Nothing stops it. The loop goes on, and the number
that stands after the room is lost. The memory view shows it happen, byte by byte. The program to
mend gets a second reason to leave the loop, and it has to keep the last byte for the 0.

**11. Use an address where nothing is.** The program loads from address 8. The question: does it get 0,
get a chance number, or stop? It stops, because Linux gave the program no memory there. Lesson 4
went only one place too far, and that memory was the program's own, so nothing stopped it. The
program to mend loads twice: the first number it gets is not an address, but it uses it as one.

**More practice for Chapter 4, optional:** turn a list round in its own place, with one address from each end.

## What I would leave out of the main lessons

- **Addresses that are a multiple of 8.** Some processors need more time for other addresses, or stop.
  This one does neither, so the learner could not see a difference. It fits as a note in lesson 7,
  with `.balign 8` as the way to get such an address.
- **The stack.** It belongs to the chapter on calls, which gives a reason to have one.
- **Lists of a length that is not known before.** They need the stack or Linux.

## Tried, and not tried

I ran programs like the examples of all eleven lessons, and most of the faults, on the new part of the
runtime. The numbers above are from there. Lesson 1 is written. The programs to mend, the questions
and the words of the others are not written yet.
