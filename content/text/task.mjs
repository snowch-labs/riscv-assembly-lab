// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'task',
  title: 'Copy a text that may be too long',
  objective: 'Write a loop that copies a text and stays in the room.',
  intro: ['The addresses and the size of the room are given, and you write the loop. Everything you need is in lessons {text-end} and {room}.'],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: {text: false, room: 'letters', price: 'numbers'},
  whole: true,
  fix: {
    goal: ['Copy the text to the room, and put a 0 after the copy.', {list: [
      'The address of the text is in `t0`',
      'The address of the room is in `t1`',
      'The size of the room in bytes is in `t2` and is at least 1',
    ]}, 'If the text is too long, copy only as many letters as fit together with the 0. Change nothing in memory outside the room.'],
    program: asm`
.data
text: .asciz "Elephant"
room: .zero 6
price: .dword 45

.text
.globl _start
_start:
    la t0, text
    la t1, room
    li t2, 6

    # Your code here


${ENDING}`,
    expect: {memory: {room: 'Eleph', price: [45]}},
    again: [
      {name: 'short', set: {text: 'Cat'}, expect: {memory: {room: {bytes: [67, 97, 116, 0, 0, 0]}, price: [45]}}},
      {name: 'exact', set: {text: 'Tiger'}, expect: {memory: {room: 'Tiger', price: [45]}}},
      {name: 'empty', set: {text: '', room: {bytes: [9, 9, 9, 9, 9, 9]}}, expect: {memory: {room: '', price: [45]}}},
      {name: 'size', register: 't2', from: 6, to: 3, expect: {memory: {room: {bytes: [69, 108, 0, 0, 0, 0]}, price: [45]}}},
      {name: 'one', register: 't2', from: 6, to: 1, expect: {memory: {room: {bytes: [0, 0, 0, 0, 0, 0]}, price: [45]}}},
      {name: 'zeros', set: {room: {bytes: [9, 9, 9, 9, 9, 9]}}, expect: {memory: {room: 'Eleph', price: [45]}}},
      {name: 'moved', address: 0x40000, expect: {memory: {room: 'Eleph', price: [45]}}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round both addresses have to go up by 1 and the number of bytes that are left has to go down. Which branch leaves the loop?'},
      {phase: 'crash', text: 'The program used an address where it has no memory. Step through the first rounds and look at the addresses in `t0` and `t1` before each load and each store.'},
      {phase: 'memory', source: String.raw`^(?=[^]*\broom\s*:)(?![^]*\broom\s*:\s*\.zero\s+6\b)`, text: 'The room should stay as it was, with `.zero` and a 6. Let the loop stop in time.'},
      {phase: 'memory', holds: {room: ''}, text: 'The room is still empty. Load one byte of the text, store that byte in the room, and move both addresses on by 1. A loop does this again and again.'},
      {phase: 'memory', holds: {room: {bytes: [69, 108, 101, 112, 104, 97]}, price: [45]}, text: 'The room holds 6 letters, so nothing is left for the 0 at the end. How many letters may the loop copy?'},
      {phase: 'memory', holds: {room: {bytes: [69, 108, 101, 112, 104, 97]}}, text: 'The copy went on after the end of the room, and the price has changed. Count the bytes that are left, and keep one byte for the 0.'},
      {phase: 'memory', holds: {room: 'Elep'}, text: 'The copy could have one letter more. The room has 6 bytes, and that is enough for 5 letters and the 0.'},
      {phase: 'memory', holds: {room: 'Eleph'}, text: 'The room is right, but the price has changed. Which line stores a byte after the end of the room?'},
      {phase: 'start', text: 'Nearly. Your program works only if some register holds 0 before you put a number there. Which register does your program read first?'},
      {phase: 'again', source: String.raw`^(?=[^]*\broom\s*:)(?![^]*\broom\s*:\s*\.zero\s+6\b)`, text: 'The room should stay as it was, with `.zero` and a 6. Let the loop stop in time.'},
      {phase: 'again', fails: ['zeros', 'empty'], text: 'Nearly. The room held only zeros so far, and then a missing 0 at the end does not show. The page also filled the room with other numbers. Store the 0 after the copy yourself.'},
      {phase: 'again', fails: ['zeros'], text: 'Nearly. The room held only zeros so far, and then a missing 0 at the end does not show. The page also filled the room with other numbers. Store the 0 after the copy yourself.'},
      {phase: 'again', fails: ['one'], text: 'Nearly. The page also tried a room of 1 byte. Then no letter fits, and only the 0 should go there. Look at the number of bytes that are left before you store a letter.'},
      {phase: 'again', fails: ['size', 'one'], text: 'Nearly. The page also tried other sizes in `t2` and the copy did not follow. Let `t2` say when the loop has to stop.'},
      {phase: 'again', fails: ['short'], text: 'Nearly. The page also tried a short text, and copied something from after the end of the text. Does the loop leave at the 0 of the text?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the addresses in `t0` and `t1` and do not type any.'},
      {phase: 'again', text: 'Nearly. The page also tried short texts, smaller rooms, and a room that held other numbers before. At least one of these trials went wrong. Does the loop stop at the 0 of the text? Does the loop stop in time for the room? Is a 0 always stored at the end?'},
    ],
    general: 'In each round, look at two things before you store a letter: is there still room for a letter and the 0, and has the text ended? After the loop, store a 0 at the address in `t1` and the copy is complete.',
    solution: {change: [['# Your code here', `loop:
    addi t2, t2, -1
    beq t2, x0, done
    lbu t3, 0(t0)
    beq t3, x0, done
    sb t3, 0(t1)
    addi t0, t0, 1
    addi t1, t1, 1
    j loop
done:
    sb x0, 0(t1)`]],
      why: 'The loop takes one byte off the size before each letter, so one byte is always left for the 0.'},
    pass: 'Your copy stays in the room. The page also tried short texts, a text with no letters, and a room of only 1 byte.',
  },
};
