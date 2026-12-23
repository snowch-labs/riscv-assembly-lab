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
  id: 'first-program',
  title: 'Run your first program',
  objective: 'Run a whole program and see what it shows.',
  intro: [
    'This program shows a short message and then ends. The message is on line 4.',
    'Most of the other lines will mean nothing to you yet, and that is fine. Later lessons take the program apart.',
  ],
  program: program(String.raw`Hi from RISC-V!\n`),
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
        text: 'The quotation marks only mark where the text starts and ends. The two characters `\\n` do not show either, because together they stand for the end of the line.'},
      {value: 'B', output: String.raw`Hi from RISC-V!\n`,
        mistake: 'The newline is shown as two characters',
        head: 'You chose B, but the last two characters do not show.',
        text: 'Together, `\\n` stands for one character that ends the line. You see what that character does, not the character itself.'},
      {value: 'C', output: 'Hi from RISC-V!', right: true,
        head: 'You chose C. Your guess is right.',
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
    'A line that starts with `#` is a comment. It is a note for people, and it does nothing.',
  ],
  tries: ['Put your own name in the message on line 4. Keep both quotation marks. Then run the program again.'],
  takeaway: 'The text between the quotation marks is what shows. A newline ends the line.',
  fix: {
    goal: ['This program should show `Hi` and `Bye` on two lines, but it shows both words on one line.'],
    program: program(String.raw`Hi Bye\n`),
    expect: {out: 'Hi\nBye'},
    hints: [
      {phase: 'output', out: '^Hi\\nBye\\n?\\0$', text: 'The two lines are right. But `.asciz` also sends one more character, a zero that does not show. Use `.ascii` as the example does.'},
      {phase: 'output', out: '^Hi */n *Bye', text: 'The slash leans the wrong way. Compare your slash with the one at the end of the text.'},
      {phase: 'output', out: '^Hi ?n ?Bye$', text: 'The backslash before the `n` is missing. The end of a line needs both characters.'},
      {phase: 'output', out: '^HiBye$', text: 'Nothing is between the two words now. What stands for the end of a line?'},
      {phase: 'output', out: '^Hi +Bye$', text: 'Output still shows one line. Which two characters stand for the end of a line?'},
      {phase: 'output', out: String.raw`^ *Hi *\n *Bye *$`, text: 'There are two lines now, but one has an extra space. A space beside a newline is part of the text too.'},
      {phase: 'output', out: String.raw`^Hi\n+Bye\n*$`, text: 'There is an empty line. Each newline ends one line, so one is enough here.'},
      {phase: 'output', out: '^$', text: 'Nothing showed. Only the text on line 4 needs a change, and it stays between its quotation marks. Are the other lines as they were?'},
    ],
    general: 'Output should be the two lines in the goal. Only the text on line 4 needs a change.',
    pass: 'A newline ends the line wherever it stands in the text.',
  },
};
