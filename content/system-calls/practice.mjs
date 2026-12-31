// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT, WRITE} from '../system.mjs';

const ANSWER = `mv t1, t0
find:
    lbu t2, 0(t1)
    beq t2, x0, back
    addi t1, t1, 1
    j find
back:
    beq t1, t0, done
    addi t1, t1, -1
    li a0, 1
    mv a1, t1
    li a2, 1
    li a7, ${WRITE}
    ecall
    j back
done:`;

export default {
  id: 'more-practice',
  title: 'One letter at a time',
  objective: 'Optional. Ask Linux many times, one byte each time.',
  intro: [
    'Each `ecall` of write is a trap, and Linux comes back to the next instruction. So a loop can ask Linux again and again.',
  ],
  action: 'run',
  registers: ['t0', 'a0', 'a1', 'a2'],
  traps: true,
  output: true,
  whole: true,
  answer: ANSWER,
  fix: {
    goal: ['Write the text backwards, one character with each system call. The address of the text is in `t0` at the start, and the text ends with a byte that is 0. Output should show:', {code: 'desserts'}],
    program: asm`
.data
text: .asciz "stressed"

.text
.globl _start
_start:
    la t0, text

    # Your code here


${ENDING}`,
    expect: {out: 'desserts', memory: {text: 'stressed'}},
    again: [
      {name: 'word', set: {text: 'drawer'}, expect: {out: 'reward', memory: {text: 'drawer'}}},
      {name: 'one', set: {text: 'a'}, expect: {out: 'a', memory: {text: 'a'}}},
      {name: 'empty', set: {text: ''}, expect: {out: '', memory: {text: ''}}},
      {name: 'moved', address: 0x40000, expect: {out: 'desserts', memory: {text: 'stressed'}}},
    ],
    hints: [
      {phase: 'pass', source: String.raw`^(?![^]*\bli\s+a2\s*,\s*1\b)`, text: 'Output shows the text backwards, also for other texts, and the text in memory stayed as it was.'},
      {phase: 'endless', text: 'The program did not end. Does the loop that writes go back by 1 in each round, and stop when it has written the first character?'},
      {phase: 'crash', text: 'Linux ended the program. Look at the table Traps for the address. Does a loop go before the first character or past the 0?'},
      {phase: 'output', out: '^stressed$', text: 'Output shows the text forwards. Start at the last character before the 0, and go back by 1 after each write.'},
      {phase: 'output', out: '^d\\u0000', text: 'Output shows more than one character for each write. Give write 1 in `a2` here, for one byte.'},
      {phase: 'output', out: '^\\u0000', text: 'Output shows the 0 at the end of the text too. Start with the character just before the 0.'},
      {phase: 'output', out: '^d', text: 'Output starts well but does not end well. The last write should be the first character of the text, at the address that `t0` held at the start.'},
      {phase: 'output', out: '^$', source: String.raw`^(?![^]*\bli\s+a7\s*,\s*${WRITE}\b[^]*\becall\b[^]*\bli\s+a7\s*,\s*${EXIT}\b)`, text: 'Output is empty, because no system call asks for write. Each round needs the number of the service write in `a7` here, and then an `ecall` here.'},
      {phase: 'output', out: '^$', text: 'Output is empty. Did the first loop find the 0 at the end of the text? Each write also needs 1 in `a0` and the number of bytes, 1, in `a2` here.',
        more: 'Each write needs 1 in `a0` for Output, and 1 in `a2` for one byte. Set both before each system call.'},
      {phase: 'output', text: 'Output is not the text backwards. Find the 0 first. Then go back one character at a time, and write each one with its own system call.'},
      {phase: 'memory', text: 'Output is right, but the text in memory changed. Leave the text as it is, and write each character from its own place, one system call each.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', text: 'Output is right for this text only. The page tried other texts, such as a text of one letter and a text with no letters. Let the loops find the 0.'},
    ],
    general: 'Find the 0 at the end of the text. Then go back one character at a time, and write each one with a system call of 1 byte, until you have written the first character. Output should show exactly this:',
    solution: {change: [['# Your code here', ANSWER]],
      why: 'The first loop finds the 0, and the second one writes one character per system call, from the last to the first.'},
    pass: 'Output shows the text backwards, also for other texts. Each character took one system call.',
  },
};
