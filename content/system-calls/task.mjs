// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT, WRITE} from '../system.mjs';

const PART = '.section .rodata', ANSWER = `mv t4, t0
    li t2, 'A'
    li t3, 'Z'
loop:
    lbu t1, 0(t0)
    beq t1, x0, done
    bltu t1, t2, next
    bltu t3, t1, next
    addi t1, t1, 32
    sb t1, 0(t0)
next:
    addi t0, t0, 1
    j loop
done:
    li a0, 1
    mv a1, t4
    sub a2, t0, t4
    li a7, ${WRITE}
    ecall
    mv s1, a0`;

export default {
  id: 'task',
  title: 'Whisper a text',
  objective: 'Turn a text into small letters, ask Linux to write it, and keep its answer.',
  intro: [
    'The capitals from A to Z have the numbers 65 to 90, and each small letter is 32 more. The text ends with a byte that is 0, which Output should not show.',
  ],
  action: 'run',
  registers: ['t0', 'a1', 'a2', 's1'],
  traps: true,
  output: true,
  whole: true,
  answer: ANSWER,
  fix: {
    goal: ['Turn every capital of the text into its small letter, and leave every other character as it is. Then write the whole text with one system call, and keep the answer of write in `s1` here.', {list: [
      'The address of the text is in `t0` at the start. The page puts other texts at `text` here, so keep the text there, in data that the program may change',
      'The page also tries other texts, and makes Linux refuse the write. Then Output stays empty, and `s1` should hold the answer of Linux',
    ]}, 'Output should show:', {code: 'hi there, bob 42!'}],
    program: asm`
${PART}
text: .asciz "Hi THERE, Bob 42!"

.text
.globl _start
_start:
    la t0, text

    # Your code here


${ENDING}`,
    without: {source: String.raw`^\s*(?:mv|add|addi|or|ori)\s+s1\s*,\s*(?:a2\s*(?:,\s*(?:x0|zero|0)\s*)?$|(?:x0|zero)\s*,\s*a2\s*$)`, text: 'This copies the number of bytes that the program asked for, and not the answer of Linux. Copy the answer that Linux puts in `a0` here.'},
    expect: {out: 'hi there, bob 42!', s1: 17},
    again: [
      {name: 'edges', set: {text: '@AZ[`az{09'}, expect: {out: '@az[`az{09', s1: 10}},
      {name: 'word', set: {text: 'LEMON'}, expect: {out: 'lemon', s1: 5}},
      {name: 'empty', set: {text: ''}, expect: {out: '', s1: 0}},
      {name: 'refused', register: 'a0', from: 1, to: 7, expect: {out: '', s1: -9}},
      {name: 'moved', address: 0x40000, expect: {out: 'hi there, bob 42!', s1: 17}},
    ],
    hints: [
      {phase: 'endless', text: 'The loop never ends. In each round the address in `t0` has to go up by 1, also when a character stays as it is. The loop has to leave at the 0.'},
      {phase: 'crash', source: String.raw`^\s*\.section\s+\.rodata\b[^]*\btext\s*:`, text: 'Linux ended the program with a page fault. Look at the table Traps. The text stands in `.rodata` here, which the program may only read. Where may a program change its data?',
        more: 'Change the line above the text to `.data` here, so that the program may change the text.'},
      {phase: 'crash', text: 'Linux ended the program. Look at the table Traps for the instruction and the address. Does the loop leave at the 0 at the end of the text?'},
      {phase: 'output', out: '^$', source: String.raw`^(?![^]*\bli\s+a7\s*,\s*${WRITE}\b)`, text: 'Output is empty, because no system call asks for write yet. Change the letters first. Then set the registers for write, and add an `ecall` here.'},
      {phase: 'output', out: '^$', text: 'Output is empty, so Linux wrote nothing. Does an `ecall` follow the lines that set up write? Before it, `a0` must hold 1 for Output. Check the address in `a1` and the count in `a2` here.'},
      {phase: 'output', out: '^\\u0000', text: 'Output starts with the 0 at the end of the text. The loop moved `t0` here to that 0. Give write the address of the first character in `a1` here.'},
      {phase: 'output', out: '^hi there, bob 42!\\u0000', text: 'Output shows a character too many: the 0 at the end. Give write only the characters before the 0.'},
      {phase: 'output', out: '^Hi THERE, Bob 42!', text: 'Output shows the text as it was, so no capital changed before the write. Does each capital get 32 more and go back into memory before the `ecall` here?'},
      {phase: 'output', out: '^hi@', text: 'The space after the first word became @, because the program added 32 to it too. A space has the number 32, and that is less than 65.'},
      {phase: 'output', out: '^(?:h|hi|hi |hi t|hi th|hi the|hi ther|hi there|hi there,|hi there, |hi there, b|hi there, bo|hi there, bob|hi there, bob |hi there, bob 4|hi there, bob 42)$', text: 'Output shows only a part of the text. Does each store change one byte only? And does `a2` here count all the characters before the 0?'},
      {phase: 'output', text: 'Output is not the text in small letters. Change each capital in memory first. Then write from the first character, with the number of characters before the 0.'},
      {phase: 'registers', regs: {s1: 1}, source: String.raw`\bmv\s+s1\s*,\s*a0\b(?:(?!\bli\s+a7\s*,\s*${EXIT}\b)[^])*\becall\b`, text: 'The register `s1` holds 1, the number of the output. Copy the answer of write from `a0` after the `ecall` here.'},
      {phase: 'registers', regs: {s1: 1}, text: 'The register `s1` holds 1, so the last write wrote 1 byte. Write the whole text with one system call, and copy its answer to `s1` here.'},
      {phase: 'registers', text: 'Output is right, but `s1` does not hold the answer of write, the bytes that Linux wrote. Copy that answer to `s1` just after the `ecall` here.'},
      {phase: 'again', fails: ['refused'], source: String.raw`\bli\s+a0\s*,\s*(?!\s)(?!1\b)(?!0\s*(?:#|\n|$))`, text: 'The page puts 7 in `a0` here only when it holds 1 first, the number of Output. Write to Output with 1 in `a0` here.'},
      {phase: 'again', fails: ['refused'], text: 'Nearly. The page put 7 in `a0` here, so Linux refused the write and answered -9. Then `s1` should hold that -9. Copy the answer of Linux after the `ecall` here.'},
      {phase: 'again', fails: ['edges'], text: 'Nearly. The page also tried the letters A and Z and the characters just before and after them. The capitals go from 65 to 90, and both ends count.'},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then the address was wrong. Use the address in `t0` and do not type one.'},
      {phase: 'again', fails: ['empty'], text: 'Nearly. The page tried a text with no characters, only the 0. Then Output should show nothing. Does the loop look for the 0 before it changes a character?'},
      {phase: 'again', source: String.raw`^\s*\.section\s+\.rodata\b[^]*\btext\s*:`, text: 'The page could not put other texts in `.rodata` here, because the program may only read it. Keep the text where the program may change it.'},
      {phase: 'again', text: 'Output or `s1` is right for this text only. The page tried other texts, and they did not follow. Count the characters, and do not type the number.'},
    ],
    general: 'Keep the text where the program may change it. Go through the text until you load the 0, keep the address of the first character, and count. Write that many bytes, and copy the answer to `s1` here. Output should show exactly this:',
    solution: {change: [[`${PART}\ntext`, '.data\ntext'], ['# Your code here', ANSWER]],
      why: 'The text lies in `.data` now, so the loop may change its capitals, and `t0` minus the first address counts the characters for write.'},
    pass: 'Output shows the text in small letters, also for other texts, and `s1` holds what Linux answered, also when it refused.',
  },
};
