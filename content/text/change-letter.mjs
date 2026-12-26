// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const program = (text, lines) => asm`
.data
word:
    .asciz "${text}"

.text
.globl _start
_start:
${lines}

${ENDING}`;

export default {
  id: 'change-letter',
  title: 'Change one letter',
  objective: 'Store one byte and keep the bytes beside it.',
  intro: [
    'To change a text, a program stores a letter in memory. The instruction `sb` is short for store byte. The register with the letter stands first, and the address stands second.',
    'On line 9 the S has a single quotation mark on each side. The assembler puts the number of that letter there, 83. So nobody has to know the numbers by heart.',
  ],
  program: program('Hand', `    la t0, word
    li t1, 'S'
    sb t1, 0(t0)`),
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  memory: {word: 'letters'},
  whole: true,
  question: {
    line: 10,
    text: 'What stands at `word` when line 10 has run?',
    choices: [
      {value: 'A', label: 'SHand',
        mistake: 'A store makes room for the new letter, as typing does',
        head: 'You chose A, but memory holds the word Sand.',
        text: 'A store never moves anything. The 83 takes the place of the 72, and the H is gone.'},
      {value: 'B', label: 'Sand', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The 83 takes the place of the 72, and the other bytes stay as they are.'},
      {value: 'C', label: 'Only an S',
        mistake: 'A store writes the whole register, so zeros go to the bytes after the letter',
        head: 'You chose C, but memory holds the word Sand.',
        text: 'The register has 64 bits, but an `sb` stores only the 8 bits on the right. The other letters stay as they are.'},
    ],
    none: {head: 'Memory holds the word Sand, as in B.', text: 'The 83 takes the place of the 72, and the other bytes stay as they are.'},
  },
  run: 'Choose Run. The page then shows the registers and the memory at the end.',
  follow: 'Choose Step three times. Which rows of the Memory table change after line 10?',
  why: [
    'Only the first row changed. An `sb` takes the rightmost 8 bits of the register and ignores the other 56 bits.',
    'With an `sd` in line 10, 8 bytes would change: the 83 goes to the first, and zeros go to the other seven. The word has only 5 bytes, so the store would also reach what stands after the word.',
    'A program that should put a letter between two others has to move the later letters itself, one by one.',
  ],
  tries: ['Change the 0 in line 10 to 3. Which word stands in memory then? Decide first, then run the program.'],
  takeaway: 'An `sb` changes one byte. Use a store that is as wide as the value you want to change.',
  fix: {
    goal: ['The program should turn the word cost into the word coat, so the third letter should change. At the end memory should hold coat. But the last letter is gone too.'],
    program: program('cost', `    la t1, word
    li t2, 'a'
    sd t2, 2(t1)`),
    registers: ['t1', 't2'],
    expect: {memory: {word: 'coat'}},
    again: [
      {name: 'word', set: {word: 'best'}, expect: {memory: {word: 'beat'}}},
      {name: 'moved', address: 0x40000, expect: {memory: {word: 'coat'}}},
    ],
    hints: [
      {phase: 'build', source: String.raw`\bli\s+\w+\s*,\s*(?:a|"a"|a'|"a'|'a")\s*(?:\n|#)`, text: 'For the number of the letter a, write the letter with a single quotation mark on each side.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at the register in brackets. Does that register hold the address of the word when the line runs?'},
      {phase: 'memory', source: String.raw`^(?![^]*\bword\s*:)`, text: 'The name `word` is gone, so the page cannot find the text. Put the name back in front of the text.'},
      {phase: 'memory', holds: {word: {bytes: [99, 111, 97, 0]}}, text: 'The store wrote the letter a, and then zeros over the letter after the a. How many bytes should the store change here?'},
      {phase: 'memory', holds: {word: 'cost'}, text: 'The word in memory is still cost. Something has to store the letter a in place of the s.'},
      {phase: 'memory', holds: {word: 'cast'}, text: 'Now the a stands in place of the o. The first letter is at distance 0. At which distance is the third letter?'},
      {phase: 'memory', holds: {word: 'cosa'}, text: 'Now the a stands in place of the t. The first letter is at distance 0. At which distance is the third letter?'},
      {phase: 'memory', holds: {word: 'aost'}, text: 'Now the a stands in place of the c. The first letter is at distance 0. At which distance is the third letter?'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Let `la` find the address, and do not type the address yourself.'},
      {phase: 'again', text: 'The word is right here, but the page also put the word best in memory, and that should become beat. Leave the word cost in the program, and change only the third letter.'},
    ],
    general: 'Only the third letter should change, and a letter takes one byte. Compare the rows of the Memory table with the letters of the word coat.',
    solution: {change: [['sd t2', 'sb t2']],
      why: 'A letter takes one byte, and an `sb` changes one byte only.'},
    pass: 'Only one letter changed this time. The page also turned best into beat.',
  },
};
