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

// The plain words for a learner who has already been told where the newline goes.
const HERE = 'Take out everything after `Hi` and before `Bye` in the text, the space too. Then put `\\n` in that place.';

// Two texts, each with an `.ascii` of its own. A hint about line 4 alone would be wrong then.
const TWO = String.raw`\.ascii\b[^\n]*\n\s*\.ascii\b`;

export default {
  id: 'first-program',
  title: 'Run your first program',
  objective: 'Run a whole program and see what it shows.',
  intro: [
    'This program shows a short message and then ends.',
    {strong: 'For now, you only need line 4.', text: 'The other lines may mean nothing to you yet, and that is fine. Later lessons explain most of them. In this chapter, step 1 marks the lines to read, until you run or change the program.'},
  ],
  focus: [4],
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
    none: {head: 'Output shows only the message, as in C.',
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
    focus: [4],
    goal: ['Output should show these two lines:', {code: 'Hi\nBye'}, 'This program shows both words on one line. Only the text on line 4 needs a change. In that text, `\\n` ends a line.'],
    program: program(String.raw`Hi Bye\n`),
    expect: {out: 'Hi\nBye'},
    hints: [
      {phase: 'build', source: String.raw`\.ascii\s+"[^"\n]*"[^",\n]+"`, text: 'There is a quotation mark inside the text. The text needs one quotation mark before it and one after it, and none inside.'},
      {phase: 'build', source: String.raw`\n\s*"`, text: 'This line begins with a quotation mark, but a text needs `.ascii` before it on the same line. You can also keep both words in one text.'},
      {phase: 'pass', source: String.raw`\.ascii\s+"[^"\n]*\n`, text: 'Output is right, but the text goes on to the next line of the program. The assembler warned about the missing quotation mark, and put a newline there itself. The usual way is to write `\\n` and keep the text on one line.'},
      {phase: 'output', out: '^Hi\\nBye\\n?\\0$', text: 'The two lines are right. But `.asciz` also sends one more character, a zero that does not show. Use `.ascii` as the example does.'},
      {phase: 'output', out: '^Hi[^\\n]*/', text: 'The slash after `Hi` leans the wrong way. A backslash belongs there, as at the end of the text.'},
      {phase: 'output', out: String.raw`^Hi[^\n]*\\`, text: 'Output shows a backslash, because two backslashes stand after `Hi` in the text. Take one backslash out.'},
      {phase: 'output', out: '^Hi[^\\n]*N *Bye', text: 'Output shows a large `N` because the letter after the backslash is large. That letter has to be a small `n` there.'},
      {phase: 'output', out: '^Hi *(?:and *)?n *Bye', text: 'Output shows the letter `n` after `Hi` because no backslash stands before that letter. Put a backslash right before the letter.'},
      {phase: 'output', source: TWO, out: '^Hi[^\\n]*Bye\\n*$', text: 'Output still shows one line, because a second `.ascii` goes on where the first one stopped. What has to stand at the end of the first text?',
        more: 'The first text should be only `Hi` with a `\\n` right after it. The second text should begin with `Bye` then.'},
      {phase: 'output', source: TWO, out: '\\band\\b', text: 'The word `and` should not show. Take that word out of the text, with the spaces beside it.'},
      {phase: 'output', source: TWO, out: String.raw`^ *Hi *\n+ *Bye *\n*$`, text: 'The two words are on lines of their own now, but a space or a `\\n` is too many. Look at both texts.'},
      {phase: 'output', out: String.raw`^ *Hi *and *\n *Bye *\n*$`, text: 'There are two lines now, but the first line should be only the word `Hi` there. In the text, take out the word `and` with the space before it.'},
      {phase: 'output', out: String.raw`^ *Hi *\n *and *Bye *\n*$`, text: 'There are two lines now, but the second line should be only the word `Bye` there. In the text, take out the word `and` with the spaces beside it.'},
      {phase: 'output', out: String.raw`^ *Hi *\n+ *and *\n+ *Bye *\n*$`, text: 'There are three lines now, but the word `and` should not show. In the text, take out that word and one `\\n` beside it.'},
      {phase: 'output', out: String.raw`^Hi\n\n+Bye\n*$`, text: 'There is an empty line above `Bye` now. In the text, one `\\n` after `Hi` is enough.'},
      {phase: 'output', out: String.raw`^Hi\nBye\n+$`, text: 'Both lines are right, but an empty line follows. At the end of the text, one `\\n` is enough.'},
      {phase: 'output', out: String.raw`^Hi +\n *Bye *$`, text: 'There are two lines now, but the first line ends with a space. In the text, take out the space that comes right after `Hi` there.'},
      {phase: 'output', out: String.raw`^Hi\n +Bye *$`, text: 'There are two lines now, but the second line begins with a space. In the text, take out the space that comes right before `Bye` there.'},
      {phase: 'output', out: String.raw`^ *Hi *\n *Bye *$`, text: 'There are two lines now, but one line has an extra space. In the text, take out every space beside a quotation mark.'},
      {phase: 'output', out: String.raw`^\n+Hi[^\n]*Bye\n*$`, text: 'The new `\\n` stands before `Hi` and so an empty line shows first. The first line should end after `Hi` so the new `\\n` belongs there.', more: HERE},
      {phase: 'output', out: String.raw`^Hi[^\n]*Bye\n+$`, text: 'The new `\\n` stands after `Bye` and so an empty line shows last. The first line should end after `Hi` so the new `\\n` belongs there.', more: HERE},
      {phase: 'output', source: String.raw`^(?![^]*\\n)`, out: '^Hi[^\\n]*Bye$', text: 'Output still shows one line, and the text has no `\\n` any more. Which word should have a `\\n` right after it?', more: HERE},
      {phase: 'output', out: '^HiBye$', text: 'The space is gone, but Output still shows one line. What belongs in the place where the space was?', more: HERE},
      {phase: 'output', out: '^Hi,? *and *Bye$', text: 'The word `and` should not show. Also, Output still shows one line, because the only `\\n` in the text ends the line after `Bye` only. Which word should have a `\\n` right after it too?', more: HERE},
      {phase: 'output', out: '^Hi[^\\n]*Bye$', text: 'Output still shows one line. The only `\\n` in the text ends the line after `Bye` only. Which word should have a `\\n` right after it too?', more: HERE},
      {phase: 'output', out: String.raw`^[Hh][Ii]\n[Bb][Yy][Ee]$`, text: 'The two lines are there, but a large or a small letter is wrong. Only the `H` and the `B` should be large.'},
      {phase: 'output', out: '^Hi\\n*$', text: 'The first line is right, but the word `Bye` is missing. In the text, `Bye` belongs right after the `\\n` that ends the first line.'},
      {phase: 'output', out: '^$', text: 'Nothing showed. Only the text needs a change, and the text stays between its quotation marks. Are the other lines as they were?'},
    ],
    general: 'Only the text after `.ascii` needs a change. Output should show exactly this:',
    solution: {change: [['Hi Bye', String.raw`Hi\nBye`]],
      why: 'The first line ends right after `Hi` because a newline stands there now.'},
    pass: 'A newline ends the line wherever it stands in the text.',
  },
};
