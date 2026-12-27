// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (name, text, lines) => asm`
.data
${name}:
    .asciz "${text}"

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'text-end',
  title: 'Read text until it ends',
  objective: 'Go through a text of any length.',
  intro: [
    'In memory a letter is a number of one byte. An H is 72, for example, and an i is 105. The `.asciz` on line 3 puts these numbers in memory, one after the other.',
    'After the last letter `.asciz` also puts a byte that holds 0. The loop loads one byte in each round, and goes round again as long as that byte is not 0.',
  ],
  program: program('text', 'Hi!', `    la t0, text
loop:
    lbu t1, 0(t0)
    addi t0, t0, 1
    bne t1, x0, loop`),
  action: 'run',
  // Run answers the question in step 2. Step goes through the program in step 3.
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: {text: 'letters', word: 'letters'},
  whole: true,
  question: {
    line: 10,
    until: 'end',
    text: 'Line 10 loads one byte in each round. What is in `t1` when the program ends?',
    choices: [
      {value: 'A', label: '33, the number of the last character',
        mistake: 'The loop loads only the letters',
        head: 'You chose A, but `t1` holds 0.',
        text: 'The loop loads the 0 after the characters too. Only then does the `bne` find out that the text has ended. So the last byte that line 10 loads is the 0.'},
      {value: 'B', label: '0, the byte after the text', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Line 10 runs 4 times. It loads the 3 characters and then the 0, and the 0 ends the loop.'},
      {value: 'C', label: 'Nothing, because the program never ends',
        mistake: 'A program has to be told how long a text is',
        head: 'You chose C, but `t1` holds 0 at the end.',
        text: 'The 0 after the text ends the loop. The `bne` jumps back only as long as the byte in `t1` is not 0.'},
    ],
    none: {head: 'The register `t1` holds 0, as in B.', text: 'Line 10 runs 4 times. It loads the 3 characters and then the 0, and the 0 ends the loop.'},
  },
  run: 'Choose Run. The page then shows what each register holds, and the Memory table.',
  follow: 'Choose Step until line 10 is next. Then choose Next round until the program ends. Count the rounds, and watch `t1` and the Memory table.',
  why: [
    'The Memory table has 4 rows for a text of 3 characters. The last row holds the 0, so a text takes one byte more than it has characters.',
    'The 0 at the end is the number 0 and not the digit. A digit in a text has a number too: the digit 0 is 48, and the exclamation mark is 33.',
    'Line 11 adds 1 to the address and not 8, because each character takes one byte.',
  ],
  tries: ['Put a longer text on line 3, with a space in the text. How many rounds does the loop make now? Decide first, then run the program.'],
  takeaway: 'A text is a row of bytes with a 0 at the end. A loop reads one byte in each round until it finds the 0.',
  fix: {
    goal: ['How many letters does a word have? The word at `word` has 4, so `t2` should hold 4 at the end. Instead `t2` holds 5.'],
    program: program('word', 'Rain', `    la t0, word
    li t2, 0
loop:
    lbu t1, 0(t0)
    addi t2, t2, 1
    addi t0, t0, 1
    bne t1, x0, loop`),
    registers: ['t0', 't1', 't2'],
    expect: {t2: 4},
    again: [
      {name: 'short', set: {word: 'Sun'}, expect: {t2: 3}},
      {name: 'empty', set: {word: ''}, expect: {t2: 0}},
      {name: 'moved', address: 0x40000, expect: {t2: 4}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the address in `t0` has to go up by 1, and the branch has to leave the loop at the 0.'},
      {phase: 'crash', text: 'The loop went on until the address in `t0` had left the memory of the program. Which line should end the loop when `t1` holds the 0?'},
      {phase: 'registers', regs: {t2: 5}, text: 'The count has the 0 at the end in it. In the last round `t1` holds 0, and the program adds 1 for that round too.'},
      {phase: 'registers', source: String.raw`\b(?:beqz\s+t1|beq\s+(?:t1\s*,\s*(?:x0|zero)|(?:x0|zero)\s*,\s*t1))\s*,\s*loop\b`, text: 'The loop goes round again only when `t1` holds 0, and the first letter is not 0. When should the loop go round again?'},
      {phase: 'registers', regs: {t2: 1}, text: 'The count is only 1 at the end. Step through the program and see which lines run in every round. The line that adds 1 to `t2` has to be one of those lines. The `li` that sets `t2` to 0 has to stay before the loop.'},
      {phase: 'registers', regs: {t2: 3}, text: 'Now the count is one too low, because the word has 4 letters. Step through the program and compare `t2` with the letters that the loop has loaded.'},
      {phase: 'registers', regs: {t2: 0}, text: 'Nothing was counted, or the loop ended before the first letter. Step through the first round and watch `t1` and `t2` in turn.'},
      {phase: 'again', source: String.raw`^(?![^]*\bword\s*:)`, text: 'The page puts other words at `word` to check your program, and that name is gone. Put the name back in front of the text.'},
      {phase: 'again', fails: ['empty'], text: 'Nearly. The page also tried a text with no letters, and then `t2` should be 0. Memory holds only the 0 there. What does your program do with a first byte that is 0?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The 4 is right for this word only. The page tried other words, and `t2` did not follow. Let the loop count the letters.'},
    ],
    general: 'The loop makes one round for each letter and one more for the 0. The count should have only the letters in it.',
    solution: {change: [['li t2, 0', 'li t2, -1']],
      why: 'The loop makes one round more than the word has letters, so the count starts one lower.'},
    pass: 'The count is right now. The page also tried a shorter word, and a text with no letters.',
  },
};
