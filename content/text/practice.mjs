// SPDX-License-Identifier: MIT
import {asm, ENDING} from '../system.mjs';

const ANSWER = `li t2, 'a'
    li t3, 'z'
loop:
    lbu t1, 0(t0)
    beq t1, x0, done
    bltu t1, t2, next
    bltu t3, t1, next
    addi t1, t1, -32
    sb t1, 0(t0)
next:
    addi t0, t0, 1
    j loop
done:`;

export default {
  id: 'more-practice',
  title: 'Turn small letters into capitals',
  objective: 'Optional. Change only some bytes of a text.',
  intro: [
    'The letters from a to z have the numbers 97 to 122, one after the other. The capitals from A to Z have the numbers 65 to 90. So every small letter is exactly 32 more than its capital.',
    'Spaces, digits and other characters have numbers outside these two groups.',
  ],
  action: 'run',
  registers: ['t0', 't1', 't2', 't3'],
  memory: {text: 'letters'},
  whole: true,
  answer: ANSWER,
  fix: {
    goal: ['Turn every small letter of the text into its capital, and leave every other character as it is. The address of the text is in `t0` at the start. At the end memory should hold this text:', {code: 'RAIN AT 7!'}],
    program: asm`
.data
text:
    .asciz "Rain at 7!"

.text
.globl _start
_start:
    la t0, text

    # Your code here


${ENDING}`,
    expect: {memory: {text: 'RAIN AT 7!'}},
    again: [
      {name: 'edges', set: {text: 'az`{AZ@[09'}, expect: {memory: {text: 'AZ`{AZ@[09'}}},
      {name: 'word', set: {text: 'lemon'}, expect: {memory: {text: 'LEMON'}}},
      {name: 'empty', set: {text: ''}, expect: {memory: {text: ''}}},
      {name: 'moved', address: 0x40000, expect: {memory: {text: 'RAIN AT 7!'}}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the address in `t0` has to go up by 1, also when a character stays as it is. The loop has to leave at the 0.'},
      {phase: 'crash', text: 'The program used an address where it has no memory. Does the loop leave when it has loaded the 0 at the end of the text?'},
      {phase: 'memory', source: String.raw`^(?![^]*\btext\s*:)`, text: 'The name `text` is gone, so the page cannot find your text. Put the name back in front of the text.'},
      {phase: 'memory', holds: {text: 'Rain at 7!'}, text: 'The text in memory is as it was. Load each character, take 32 off if the character is a small letter, and store the result at the same address.'},
      {phase: 'memory', holds: {text: 'RA'}, text: 'The letters after the first small a are gone. A letter takes one byte. Does your store change only one byte?'},
      {phase: 'memory', holds: {text: '2AIN'}, text: 'The R at the start was a capital already, and your program took 32 off all the same. Change a character only if its number is from 97 to 122.'},
      {phase: 'memory', holds: {text: 'RAIN'}, text: 'The space after the first word is gone, because the program took 32 off that byte too. A space has the number 32, and that is less than 97.'},
      {phase: 'memory', holds: {text: 'Rain'}, text: 'The space after the first word is gone. Change a character only if its number is from 97 to 122.'},
      {phase: 'again', fails: ['edges'], text: 'Nearly. The page also tried the letters a and z and the characters just before and after them. Which numbers does your program change? The small letters go from 97 to 122, and both ends count.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'Memory is right for this text only. The page tried other texts, and memory did not follow. Let a loop look at each character.'},
    ],
    general: 'Go through the text until you load the 0. If a character has a number from 97 to 122, take 32 off and store the character again. Leave all others as they are.',
    solution: {change: [['# Your code here', ANSWER]],
      why: 'The two branches leave out every character before the a and after the z, and only a small letter gets 32 less.'},
    pass: 'Only the small letters changed. The page also tried the characters just before the a and just after the z.',
  },
};
