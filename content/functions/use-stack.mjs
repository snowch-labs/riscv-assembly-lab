// SPDX-License-Identifier: MIT
import {STACK, FREE_ROOM} from '../pictures.mjs';
import {asm, ENDING} from '../system.mjs';

export default {
  id: 'use-stack',
  title: 'Room for a function on the stack',
  objective: 'Let a function use an s register, and put the old number back.',
  intro: [
    'By agreement `s1` holds the same number after a call as before. A function may use `s1` all the same, if it first stores the old number in memory and loads it again at the end.',
    'Every program gets a piece of memory for this, the stack. The register `sp` holds the address where the used part of the stack begins. Below this address is free room.',
    FREE_ROOM,
  ],
  program: asm`
.text
.globl _start
_start:
    li s1, 100
    li a0, 5
    call double
    add t1, a0, s1

${ENDING}
double:
    addi sp, sp, -16
    sd s1, 0(sp)
    mv s1, a0
    add a0, s1, s1
    ld s1, 0(sp)
    addi sp, sp, 16
    ret
`,
  action: 'run',
  stepIn: 'why',
  whole: true,
  registers: ['a0', 's1', 't1'],
  question: {
    line: 7,
    text: 'The function puts its own number in `s1` on line 17. What does `t1` hold when line 7 has run?',
    choices: [
      {value: 'A', label: '15, which is 10 and 5',
        mistake: 'The last number written to a register in a function is the one that stays',
        head: 'You chose A, but `t1` holds 110.',
        text: 'The 5 was in `s1` only while the function worked. Line 19 loaded the 100 from the stack again.'},
      {value: 'B', label: '110, which is 10 and 100', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Line 16 stored the 100 on the stack, and line 19 loaded it to `s1` again.'},
      {value: 'C', label: '10, because the stack is empty again',
        mistake: 'Giving the room back also takes the number out of the register',
        head: 'You chose C, but `t1` holds 110.',
        text: 'The `ld` on line 19 copied the 100 back to `s1` before the function gave the room back.'},
    ],
    none: {head: 'The register `t1` holds 110, as in B.', text: 'Line 16 stored the 100 on the stack, and line 19 loaded it to `s1` again.'},
  },
  run: 'Choose Run. The page then shows what each register holds.',
  follow: 'Choose Step until the program ends. Watch `s1` while the function runs.',
  why: [
    STACK,
    {table: {head: ['Lines', 'What they do'], rows: [['15 and 16', 'Take 16 bytes of room and store `s1` there'], ['17 and 18', 'The work of the function'], ['19 and 20', 'Load `s1` and give the 16 bytes back']]}},
    'The name `sp` is short for stack pointer. A function must leave `sp` as it was, because the program may have numbers of its own on the stack.',
    'One register needs only 8 bytes. By agreement a function takes room in steps of 16, so here 8 bytes stay unused.',
  ],
  tries: ['Write a # in front of the `ld` on line 19, so that this line does nothing. What does `t1` hold now? Decide first, then run the program.'],
  takeaway: 'A function that uses an s register stores the old number first and loads it again before the `ret` line.',
  fix: {
    goal: ['This program should call the function `cube` with 4 and add the 1000 from `s2` to the answer. The sum should be 1064 in `t1` at the end, because 4 times 4 times 4 is 64. Instead `t1` holds 80.'],
    program: asm`
.text
.globl _start
_start:
    li s2, 1000
    li a0, 4
    call cube
    add t1, a0, s2

${ENDING}
cube:
    addi sp, sp, -16
    sd s2, 8(sp)
    mul s2, a0, a0
    mul a0, s2, a0
    addi sp, sp, 16
    ret
`,
    registers: ['a0', 's2', 't1'],
    expect: {t1: 1064},
    again: [
      {name: 'number', register: 'a0', from: 4, to: 7, expect: {t1: 1343}},
      {name: 'kept', register: 's2', from: 1000, to: 5000, expect: {t1: 5064}},
    ],
    hints: [
      {phase: 'crash', text: 'The program broke off. A load or a store used an address that is not on the stack, or the `ret` line is missing. Which register holds the address of the stack?'},
      {phase: 'registers', source: String.raw`\bld\s+s2\s*,\s*0?\(sp\)`, text: 'The load reads another place than the one where the `sd` stored the 1000. Compare the numbers in front of the brackets in both lines.'},
      {phase: 'registers', source: String.raw`\baddi\s+sp\s*,\s*sp\s*,\s*16\b[^]*\bld\b`, text: 'The load comes after the room was given back, so `sp` holds another address there. The load has to come before the line that adds 16.'},
      {phase: 'registers', source: String.raw`\bld\s+s2\b[^]*\bmul\s+a0`, text: 'The load comes too early. The function still needs its own number in `s2` for the second multiplication.'},
      {phase: 'registers', regs: {t1: 80}, text: 'The function stored the 1000 on the stack, but `s2` still holds 16 when the function ends. Which line should bring the 1000 back?'},
      {phase: 'registers', regs: {t1: 64}, text: 'The 64 is right, but nothing is added to it. The register `s2` should hold 1000 again after the call.'},
      {phase: 'again', fails: ['kept'], text: 'Nearly. The page also put 5000 in `s2` before the call, and the function did not bring the 5000 back. Load what the function stored.'},
      {phase: 'again', text: 'The sum is right for the numbers in this program only. The page tried other numbers and the sum did not follow. Let the function bring back what it stored.'},
      {phase: 'pass', source: String.raw`\bcube:[^]*\bli\s+s2\b`, text: 'The sum is right here. But the function only knows the 1000 because you typed it. For a program with another number in `s2` it has to load what it stored.'},
      {phase: 'pass', source: String.raw`\baddi\s+sp\s*,\s*sp\s*,\s*-(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*\d)`, text: 'The answer is right. But `cube` takes 16 bytes of the stack and does not give them back. After many calls the stack would be full. Add 16 to `sp` again before the last `ret` of the function.'},
      {phase: 'pass', source: String.raw`^(?![^]*\baddi\s+sp\s*,\s*sp\s*,\s*-)[^]*\bs[dw]\s+\w+\s*,\s*-?\d*\(sp\)`, text: 'The answer is right. But `cube` stores numbers on the stack without taking room there first. Another function may write over that place. Take 16 bytes from `sp` before the first store.'},
      {phase: 'pass', source: String.raw`\blw\s+s2\b`, text: 'The sum is right here. But `lw` loads only 4 of the 8 bytes that the `sd` stored. A larger number in `s2` would come back changed, so use the load for 8 bytes.'},
      {phase: 'pass', source: String.raw`\bmv\s+s2\s*,\s*[at]\d\b`, text: 'The sum is right, and the old number comes back to `s2` from another register. This is safe here, because `cube` calls no other function. With a call inside, the old number would have to wait on the stack.'},
      {phase: 'pass', source: String.raw`\bcube:(?![^]*\b(?!sd\b)\w+\s+s2\b)`, text: 'The sum is right, and the function leaves `s2` alone now. Then nothing has to be stored, and the lines with `sp` can go too.'},
    ],
    general: 'The register `s2` should hold the same number before and after the call. The function stored that number on the stack at the start.',
    solution: {change: [['mul a0, s2, a0\n', 'mul a0, s2, a0\n    ld s2, 8(sp)\n']],
      why: 'The number was stored 8 bytes after the address in `sp` so it is loaded from there, before `sp` changes.'},
    pass: 'The function uses `s2` and the program does not notice. The page also tried other numbers.',
  },
};
