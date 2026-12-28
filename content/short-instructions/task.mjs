// SPDX-License-Identifier: MIT
import {asm, ENDING, EXIT} from '../system.mjs';

// The last three lines, as given. A hint that blames another line is true only while they stand.
const ENDS = String.raw`\bli\s+a0\s*,\s*0\s+li\s+a7\s*,\s*${EXIT}\s+ecall\s*$`;

export default {
  id: 'task',
  title: 'Make a loop smaller',
  objective: 'Shrink a loop that counts bits, so that it fits in the memory of a small processor.',
  intro: ['This program counts the bits of a number that are 1, as `cpop` does in one instruction. A small processor without Zbb runs it, and its memory is nearly full. Everything you need is in lessons {two-bytes} and {fit-short}.'],
  action: 'run',
  instructions: 'size',
  registers: ['t0', 'a1', 't1', 't2'],
  fix: {
    goal: ['Make the program smaller. The processor has the short instructions of group C, as the processor of this page.', {list: [
      'The register `t1` should still end with the number of bits that are 1 in the number at `number` in memory, which is 5 for 182',
      'The instructions should take at most 34 bytes, and not 44',
    ]}],
    program: asm`
.data
number: .dword 182
.text
.globl _start
_start:
    la a0, number
    ld t0, 0(a0)
    li t1, 0
count:
    andi t2, t0, 1
    add t1, t1, t2
    srli t0, t0, 1
    bne t0, x0, count

${ENDING}`,
    // The small processor has no Zbb, but the processor of the page has it since runtime-riscv rc.5.
    without: {source: String.raw`^\s*(?:\w+:\s*)?(?:(?:cpop|cpopw|clz|clzw|ctz|ctzw)\b(?!\s*:)|\.insn\b)|\.text\b(?:(?!\.data\b|\.section\b)[\s\S])*^\s*(?:\w+:\s*)?\.(?:word|4byte|long|half|2byte|short|byte|dword|8byte|quad|ascii|asciz|string)\b`, text: 'The small processor has no Zbb, so the program cannot use `cpop` or another instruction of that group. Nor can it hide one in a number. Keep the loop, and make it smaller.'},
    expect: {t1: 5, size: {atMost: 34}},
    again: [
      {name: 'eight', set: {number: [255]}, expect: {t1: 8}},
      {name: 'zero', set: {number: [0]}, expect: {t1: 0}},
      {name: 'all', set: {number: [-1]}, expect: {t1: 64}},
    ],
    hints: [
      {phase: 'build', message: "extension `zbb' required", text: 'The small processor has no Zbb, so the program cannot use `cpop` or another instruction of that group. Keep the loop, and make it smaller.'},
      {phase: 'endless', text: 'The loop never ends. Does the branch compare the register that `srli` moves to the right?'},
      {phase: 'crash', source: ENDS, text: 'The program broke off. Does the `ld` still load from the address that `la` put in a register?'},
      {phase: 'registers', text: 'The register `t1` should still end with 5, the bits that are 1 in 182. Each round should add the lowest bit and move the next bit there, in the same register.'},
      {phase: 'start', text: 'Nearly. The count in `t1` has to start at 0. The program works only if `t1` held 0 before.'},
      {phase: 'again', text: 'The count is right for 182 only. The page put other numbers at `number` and `t1` did not follow. Let the loop count the bits of the number that it loads.'},
      {phase: 'size', source: String.raw`^(?![\s\S]*\.option\s+(?:rvc\b|arch\b.*(?:\+c\b|rv(?:32|64)[a-z]*c)))`, text: 'Every instruction still takes 4 bytes. Which line lets the assembler make instructions of 2 bytes?',
        more: 'Put a line with `.option` and the word rvc at the top of the program, as in lesson {two-bytes}.'},
      {phase: 'size', source: String.raw`\b(?:ld|srli|bne)\s+(?:t[0-6]|ra|gp|tp|s(?:[2-9]|1[01])|a[67])\b`, text: 'The table shows the lines of the loop that still take 4 bytes. Which registers fit in more instructions of 2 bytes?',
        more: 'Keep the number in one of the registers s0, s1 and a0 to a5, such as `a1` in all four lines that use it.'},
    ],
    general: 'Let the assembler make instructions of 2 bytes, with a line at the top. Then let the loop count in a register that fits in more short instructions.',
    solution: {change: [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']],
      why: 'With a line that allows instructions of 2 bytes and with `a1` in place of `t0` most lines of the loop fit in 2 bytes.'},
    pass: 'The program takes at most 34 bytes and still counts the bits. The page also tried 255, 0 and a number with all 64 bits 1.',
  },
};
