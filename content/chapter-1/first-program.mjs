// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const program = text => asm`
# The message
.section .rodata
message:
    .ascii "${text}"
.equ length, . - message

.text
.globl _start
_start:
    # Show the message
    li a0, 1
    la a1, message
    li a2, length
    li a7, ${WRITE}
    ecall

${ENDING}`;

export default {
  id: '1.1',
  folder: 'lesson-1',
  title: 'Run your first program',
  objective: 'Run a whole program and see what it shows.',
  intro: [
    'This program shows a short message and then ends. The message is on line 4.',
    'Most of the other lines will mean nothing to you yet, and that is fine. Later lessons take the program apart.',
  ],
  program: program(String.raw`Hi from RISC-V!\n`),
  note: 'A line that starts with `#` is a comment. It is a note for people, and it does nothing.',
  action: 'run',
  noStep: true,
  output: true,
  registers: [],
  question: {
    line: 4,
    text: 'What will Output show?',
    choices: [
      {value: 'A', output: String.raw`"Hi from RISC-V!\n"`,
        mistake: 'Everything after .ascii is shown as typed, quotation marks included',
        head: 'You chose A, but the quotation marks do not show.',
        text: 'They only mark where the text starts and ends. The two characters `\\n` do not show either. Together they stand for the end of the line.'},
      {value: 'B', output: String.raw`Hi from RISC-V!\n`,
        mistake: 'The newline is shown as two characters',
        head: 'You chose B, but the last two characters do not show.',
        text: 'Together, `\\n` stands for one character that ends the line. You see what it does, not the character.'},
      {value: 'C', output: 'Hi from RISC-V!', right: true,
        head: 'You chose C. That is right.',
        text: 'The quotation marks only mark where the text starts and ends. The two characters `\\n` stand for the end of the line.'},
    ],
    none: {head: 'Output shows the message alone, as in C.',
      text: 'The quotation marks only mark where the text starts and ends. The two characters `\\n` stand for the end of the line.'},
  },
  run: 'Choose Run. Then read Output.',
  why: [
    'Line 4 holds the text. The characters `\\n` stand for one character, called a newline. Whatever is shown after a newline goes on the next line.',
    'Lines 11 to 15 ask the computer to show the text. Lines 18 to 20 end the program.',
    'Line 5 counts the characters for you, so you can make the text longer or shorter.',
  ],
  tries: ['Put your own name in the message on line 4. Keep both quotation marks. Then run it again.'],
  takeaway: 'The text between the quotation marks is what shows. A newline ends the line.',
  fix: {
    goal: ['This program should show the message on one line. It shows it on two lines.'],
    program: program(String.raw`Hi from\nRISC-V!\n`),
    expect: {out: 'Hi from RISC-V!'},
    hints: [
      {phase: 'output', out: '^Hi fromRISC-V!$', text: 'Nearly. The space between the two words is part of the text. Put one where the newline was.'},
      {phase: 'output', out: '^Hi from ?n ?RISC-V!$', text: 'One letter is left over. The backslash and the `n` after it belong together. Take out both, and leave a space.'},
      {phase: 'output', out: String.raw`^ *Hi +from +RISC-V! *$`, text: 'The words are right. Look at the spaces. There is one between the words, and none before them.'},
      {phase: 'output', out: String.raw`^Hi from *\n *RISC-V!$`, text: 'It still shows two lines. A newline ends a line wherever it stands. Which one comes too early?'},
      {phase: 'output', out: '^$', text: 'Nothing showed. Only the text on line 4 needs a change, and it stays between its quotation marks. Are the other lines as they were?'},
    ],
    general: 'Output should be the one line in the goal. Only the text on line 4 needs a change.',
    pass: 'A newline ends the line wherever it stands in the text.',
  },
};
