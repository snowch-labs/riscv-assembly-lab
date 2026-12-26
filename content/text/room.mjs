// SPDX-License-Identifier: MIT
import {ROOM} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'room',
  title: 'Stop at the end of the room',
  objective: 'See what a copy does when the text is too long.',
  intro: [
    'This program copies a text, byte by byte, until it has copied the 0. Line 3 keeps 4 bytes free for the copy, and all four hold 0 at first. After those 4 bytes, line 4 puts a price in memory.',
    ROOM,
    'The text on line 2 has 5 letters and the 0, so it takes 6 bytes. A name such as `text` may stand on the same line as what it names.',
  ],
  program: asm`
.data
text: .asciz "Hello"
room: .zero 4
price: .dword 45

.text
.globl _start
_start:
    la t0, text
    la t1, room
loop:
    lbu t2, 0(t0)
    sb t2, 0(t1)
    addi t0, t0, 1
    addi t1, t1, 1
    bne t2, x0, loop
${ENDING}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1', 't2'],
  memory: {text: false, city: false, room: 'letters', price: 'numbers'},
  whole: true,
  question: {
    line: 13,
    until: 'end',
    text: 'Four bytes fit in the room. What does memory hold at `price` when the program ends?',
    choices: [
      {value: 'A', label: 'Still 45',
        mistake: 'The room knows its size, so the copy stops when it is full',
        head: 'You chose A, but the price is 111 now.',
        text: 'Nothing in memory marks where the room ends. The loop stops only at the 0 of the text. So the last letter and the 0 went over the price.'},
      {value: 'B', label: 'Another number', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Nothing in memory marks where the room ends. The last letter and the 0 went over the price, and the price is 111 now.'},
      {value: 'C', label: 'Nothing, because the program breaks off first',
        mistake: 'Storing after the end of a room is always noticed',
        head: 'You chose C, but the program ran to its end.',
        text: 'The price belongs to the program too, so the system does not mind a store there. The last letter and the 0 went over the price, and the price is 111 now.'},
    ],
    none: {head: 'The price has changed, as in B.', text: 'Nothing in memory marks where the room ends. The last letter and the 0 went over the price, and the price is 111 now.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step until line 12 is next. Then choose Next round until the program ends. Watch the price in the Memory table.',
  why: [
    'The room took the first 4 letters. The fifth letter is an o, and its number is 111. That byte went to the next address, and there the price begins.',
    'The names `room` and `price` are for people and for the assembler. The processor only gets an address, and stores where the address says.',
    'In real programs this fault is called a buffer overflow. Many attacks on computers began with a text that was too long for its room.',
    'So a loop that copies a text needs two reasons to stop: the 0 of the text, and the end of the room.',
  ],
  tries: ['Make the room large enough on line 3, so that the price stays 45. How many bytes does the room need? Decide first, then run the program.'],
  takeaway: 'Nothing stops a store at the end of a room. The program itself has to count the bytes that are left.',
  fix: {
    goal: ['This program counts the bytes that are left, and cuts a name that is too long. The room has 6 bytes, so at the end it should hold Barce and a 0. The price should still be 45. But the price is 0 at the end.'],
    program: asm`
.data
city: .asciz "Barcelona"
room: .zero 6
price: .dword 45

.text
.globl _start
_start:
    la t0, city
    la t1, room
    li t2, 6
loop:
    lbu t3, 0(t0)
    beq t3, x0, done
    sb t3, 0(t1)
    addi t0, t0, 1
    addi t1, t1, 1
    addi t2, t2, -1
    bne t2, x0, loop
done:
    # The 0 after the copy
    sb x0, 0(t1)

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {memory: {room: 'Barce', price: [45]}},
    again: [
      {name: 'short', set: {city: 'Oslo'}, expect: {memory: {room: 'Oslo', price: [45]}}},
      {name: 'exact', set: {city: 'Paris'}, expect: {memory: {room: 'Paris', price: [45]}}},
      {name: 'long', set: {city: 'Valencia'}, expect: {memory: {room: 'Valen', price: [45]}}},
      {name: 'price', set: {price: [7300]}, expect: {memory: {room: 'Barce', price: [7300]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {room: 'Barce', price: [45]}}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. The count in `t2` has to go down by 1 in each round, and the last branch has to stop jumping back when `t2` is 0.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. The loop has to leave at the 0 of the text, and also when no byte of the room is left.'},
      {phase: 'memory', source: String.raw`^(?=[^]*\broom\s*:)(?![^]*\broom\s*:\s*\.zero\s+6\b)`, text: 'The room should stay as it was, with `.zero` and a 6. Change what the loop does, so that the copy fits.'},
      {phase: 'memory', holds: {room: {bytes: [66, 97, 114, 99, 101, 108]}, price: [0]}, text: 'The loop copies 6 letters, and they fill the room. Then the last `sb` stores the 0 one byte further on, and that byte belongs to the price. How many letters may the loop copy?'},
      {phase: 'memory', holds: {room: {bytes: [66, 97, 114, 99, 101, 108]}, price: [45]}, text: 'The price is right now, but the room holds 6 letters and no 0. A program that reads this text would not find its end. How many letters may the loop copy?'},
      {phase: 'memory', holds: {room: {bytes: [66, 97, 114, 99, 101, 108]}}, text: 'The room is full of letters, and the price has changed too. How many letters may the loop copy, so that the 0 also fits in the room?'},
      {phase: 'memory', holds: {room: 'Barc'}, text: 'The copy is one letter shorter than it could be. Six bytes are enough for 5 letters and the 0.'},
      {phase: 'memory', holds: {room: 'Barce'}, text: 'The room is right now, but the price has changed. Which line stores a byte after the end of the room?'},
      {phase: 'again', source: String.raw`^(?=[^]*\broom\s*:)(?![^]*\broom\s*:\s*\.zero\s+6\b)`, text: 'The room should stay as it was, with `.zero` and a 6. Change what the loop does, so that the copy fits.'},
      {phase: 'again', fails: ['long'], text: 'Nearly. The page also tried the name Valencia, which is too long for the room, and the copy or the price was wrong. How many letters may the loop copy?'},
      {phase: 'again', fails: ['short', 'exact'], text: 'Nearly. The page also tried the names Oslo and Paris, which fit in the room. The room should then hold the whole name and a 0. Where does your program store the 0?'},
      {phase: 'again', fails: ['short'], text: 'Nearly. The page also tried the name Oslo, which is shorter than the room. The copy should then end at the 0 of the text.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'Memory is right for Barcelona, but not for every name and every price that the page tried. Does the loop copy the letters from memory and leave at the 0 of the name? Does the price stay as it was?'},
    ],
    general: 'The room has 6 bytes, and one of them is for the 0 at the end. So the loop may copy 5 letters. The price should not change.',
    solution: {change: [['li t2, 6', 'li t2, 5']],
      why: 'One of the 6 bytes is for the 0 at the end, so only 5 letters may be copied.'},
    pass: 'A name that is too long is cut now, and the price stays. The page also tried short names, and another one that is too long.',
  },
};
