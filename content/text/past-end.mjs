// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

// A program that looks for the 0 at the end of the text: a branch that compares with 0, or one on 0 alone.
const LOOKS = String.raw`\b(?:beqz|bnez)\s+t1\b|\b(?:beq|bne|bgtu|bltu|bgeu|bleu)\s+(?:t1\s*,\s*(?:x0|zero)|(?:x0|zero)\s*,\s*t1)\b`;

export default {
  id: 'past-end',
  title: 'Leave the memory of the program',
  objective: 'See when a wrong address stops a program.',
  intro: [
    'A store can go a little too far, past the end of its room, and the program does not break off. What if a loop never stops storing?',
    'Line 11 stores a 0 in each round, and lines 12 and 13 move the address on and count the rounds. The `j` on line 14 always jumps back, so the program never comes to its last lines.',
  ],
  program: asm`
.data
room:
    .zero 8

.text
.globl _start
_start:
    la t0, room
    li t1, 0
loop:
    sb x0, 0(t0)
    addi t0, t0, 1
    addi t1, t1, 1
    j loop

${ENDING}`,
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: {room: 'numbers', text: 'letters'},
  whole: true,
  question: {
    line: 11,
    until: 'crash',
    text: 'The loop has no end of its own. What stops the program?',
    choices: [
      {value: 'A', label: 'Nothing, so it runs until you stop it',
        mistake: 'A loop without a condition can never end',
        head: 'You chose A, but the program broke off after 3824 rounds.',
        text: 'Linux gave the program only a part of the memory. When the address in `t0` left that part, Linux stopped the program.'},
      {value: 'B', label: 'The end of the room, after 8 rounds',
        mistake: 'The system watches over each room',
        head: 'You chose B, but the program broke off only after 3824 rounds.',
        text: 'Linux does not know about the room. Linux stops a program only when an address is outside all the memory that the program has.'},
      {value: 'C', label: 'Linux, when the address is outside the program\'s memory', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'The program broke off after 3824 rounds. Linux does not know about the room, but it knows which memory the program has.'},
    ],
    none: {head: 'Linux stopped the program, as in C.', text: 'The program broke off after 3824 rounds. Linux does not know about the room, but it knows which memory the program has.'},
  },
  run: 'Choose Run. Then compare the number of rounds in `t1` with the 8 bytes of the room.',
  follow: 'Choose Step until line 14 has run. Then choose Next round a few times, and watch `t0` and the Memory table.',
  why: [
    'The loop stored 3824 zeros, and only 8 of them belong in the room. The other 3816 went over whatever came after the room, and nothing said so.',
    'Linux gives memory in pieces of 4096 bytes. The store to the first address after the piece with the room failed, and Linux stopped the program.',
    'So a program that breaks off is lucky, because somebody notices. A loop that goes too far by a few bytes ends well and leaves wrong numbers behind.',
  ],
  tries: ['Change the 1 in line 12 to 8. How many rounds does the loop make now? Decide first, then run the program.'],
  takeaway: 'Linux notices a wrong address only outside the program\'s memory. Give every loop an end that always comes.',
  fix: {
    goal: ['How many letters does the first word of a text have? The loop counts until it finds the space after the word. But this text is a single word with no space, so `t2` holds far too much. At the end `t2` should hold 6.'],
    program: asm`
.data
text:
    .asciz "Monday"

.text
.globl _start
_start:
    la t0, text
    li t2, 0
    li t3, ' '
loop:
    lbu t1, 0(t0)
    beq t1, t3, done
    addi t2, t2, 1
    addi t0, t0, 1
    j loop
done:

${ENDING}`,
    registers: ['t0', 't1', 't2', 't3'],
    expect: {t2: 6},
    again: [
      {name: 'two', set: {text: 'Go now'}, expect: {t2: 2}},
      {name: 'one', set: {text: 'Sun'}, expect: {t2: 3}},
      {name: 'empty', set: {text: ''}, expect: {t2: 0}},
      {name: 'moved', address: 0x40000, expect: {t2: 6}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the address in `t0` has to go up by 1, so that the loop comes to the end of the text.'},
      {phase: 'crash', source: LOOKS, text: 'The loop went on until the address in `t0` had left the memory of the program. Does the loop leave when `t1` holds the 0 at the end of the text?'},
      {phase: 'crash', text: 'The loop went on until the address in `t0` had left the memory of the program. The text has no space, but there is a 0 after its last letter.'},
      {phase: 'registers', regs: {t2: 7}, text: 'The count has the 0 at the end of the text in it. Leave the loop before the program adds 1 for that byte.'},
      {phase: 'registers', regs: {t2: 0}, text: 'The count is 0 at the end. Step through the first round. Does a line there add 1 to `t2`?'},
      {phase: 'registers', source: `^(?![^]*(?:${LOOKS}))`, text: 'There is no space in this text. So the loop reads on after the text, until some byte there is the same as `t3` by chance. What stands after the last letter of every text?'},
      {phase: 'again', source: String.raw`^(?![^]*\btext\s*:)`, text: 'The page puts other texts at `text` to check your program, and that name is gone. Put the name back in front of the text.'},
      {phase: 'again', fails: ['two'], text: 'Nearly. The page also tried a text of two words, and there the count should end at the space. The loop needs both reasons to stop.'},
      {phase: 'again', fails: ['empty'], text: 'Nearly. The page also tried a text with no letters, and then `t2` should be 0. Look at the byte before you count it.'},
      {phase: 'again', source: `^(?![^]*(?:${LOOKS}))`, text: 'The 6 is right for this text only. The page also tried other texts without a space, and the loop went on after their end. What stands after the last letter of every text?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 6 is right for this text only. The page tried other texts, and `t2` did not follow. Let the loop count the letters.'},
    ],
    general: 'The loop has to stop at the space after the first word, or at the 0 after the last letter, whichever comes first.',
    solution: {change: [['    beq t1, t3, done\n', '    beq t1, t3, done\n    beq t1, x0, done\n']],
      why: 'Every text has a 0 at its end, so the loop now stops there when the text has no space.'},
    pass: 'The loop has an end that always comes now. The page also tried two words, a short word and a text with no letters.',
  },
};
