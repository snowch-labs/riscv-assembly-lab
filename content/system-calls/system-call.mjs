// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const program = (text, length, keep) => asm`
.data
text: .ascii "${text}\n"

.text
.globl _start
_start:
    li a0, 1
    la a1, text
    li a2, ${length}
    li a7, ${WRITE}
${keep}
${ENDING}`;
const BEFORE = '    mv s1, a0  # keep the answer\n    ecall\n', AFTER = '    ecall\n    mv s1, a0  # keep the answer\n';

export default {
  id: 'system-call',
  title: 'A call into Linux',
  objective: 'Ask Linux to show a text, and read the answer that Linux gives back.',
  intro: [
    'A program cannot show text by itself. It asks Linux with an `ecall` here. The processor then hands itself to Linux, and that hand-over is called a trap.',
    'The number in `a7` names the service, here write. The registers from `a0` on hold the details: the output, the address and the number of bytes.',
  ],
  program: program('Hi', 3, '    ecall\n'),
  action: 'run',
  stepIn: 'why',
  runTo: {line: 11},
  output: true,
  traps: true,
  registers: ['a0', 'a1', 'a2', 'a7'],
  question: {
    line: 11,
    until: 11,
    text: 'Linux writes `text` to Output and goes back to the program. What does `a0` hold after the `ecall` on line 11?',
    choices: [
      {value: 'A', label: '1, the number of the output',
        mistake: 'An ecall leaves every register as it was',
        head: 'You chose A, but `a0` holds 3.',
        text: 'Linux puts its answer in `a0` and so the 1 is gone. For write, the answer is the number of bytes that Linux wrote.'},
      {value: 'B', label: '3, the number of bytes that Linux wrote', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Linux puts its answer in `a0` here. For write, the answer is the number of bytes that it wrote.'},
      {value: 'C', label: '0, because all went well',
        mistake: 'A system call answers 0 when it works, as an exit status does',
        head: 'You chose C, but `a0` holds 3.',
        text: 'For write, the answer is the number of bytes that Linux wrote. A 0 would mean that it wrote none.'},
    ],
    none: {head: 'The register `a0` holds 3.', text: 'Linux puts its answer in `a0` here. For write, the answer is the number of bytes that it wrote.'},
  },
  run: 'Choose Run to line 11. Look at `a0` under Registers, and at the table Traps.',
  follow: 'Choose Step to go one line at a time. Watch the table Traps when the `ecall` runs.',
  why: [
    'On line 11 the processor stopped the program and ran Linux. The table Traps shows cause 8, the number that the processor gives a system call.',
    'Run to line 11 stops there, and then the page runs the last lines. Their `ecall` is the second cause 8, which asks Linux to end the program.',
    'Linux read the service in `a7` and the details from `a0` on, and wrote the 3 bytes. Then it put its answer in `a0` and went back. For write, the answer is the number of bytes that it wrote.',
    'The first row of the table lists a trap too, cause 12. Linux brings in the page of the first instruction only when the processor needs it. Lesson {fresh-page} shows why.',
  ],
  tries: ['Change the 3 on line 9 to 2. Then choose Step until line 11 has run. What does Output show, and what does `a0` hold? Decide first.'],
  takeaway: 'An `ecall` hands the processor to Linux. Linux does the service that `a7` names. When it goes back to the program, its answer is in `a0` here.',
  fix: {
    goal: ['This program writes a word and a newline. The register `s1` should keep the answer of write: the number of bytes that Linux wrote.', {list: [
      'The register `s1` should end with 6',
      'The page also puts 4 in `a2` here, and then `s1` should hold 4',
    ]}],
    program: program('Hello', 6, BEFORE),
    without: {source: String.raw`^\s*(?:mv|add|addi|or|ori)\s+s1\s*,\s*(?:a2\s*(?:,\s*(?:x0|zero|0)\s*)?$|(?:x0|zero)\s*,\s*a2\s*$)`, text: 'This copies the number of bytes that the program asked for, and not the answer of Linux. Copy the answer that Linux puts in `a0` here.'},
    expect: {s1: 6},
    again: [{name: 'length', register: 'a2', from: 6, to: 4, expect: {s1: 4}}],
    hints: [
      {phase: 'registers', regs: {s1: 1}, text: 'The register `s1` holds 1, the number of the output. The `mv` copied `a0` before Linux had answered. Where must it stand?',
        more: 'Put the `mv` line just after the `ecall` line, so that it copies the answer.'},
      {phase: 'registers', regs: {s1: 0}, source: String.raw`\bli\s+a0\s*,\s*0\b[^]*\bmv\s+s1\s*,\s*a0\b`, text: 'The register `s1` holds 0. Does the `mv` run before the last lines end the program? Put it just after the first `ecall` here.'},
      {phase: 'registers', regs: {s1: 0}, source: String.raw`\bmv\s+s1\s*,\s*a0\b`, text: 'The register `s1` holds 0, so Linux wrote no bytes. Does `a2` here still hold the number of bytes, 6?'},
      {phase: 'registers', regs: {s1: 0}, text: 'The register `s1` holds 0, so nothing copied the answer there. Copy the answer in `a0` to `s1` here, just after the system call of write.'},
      {phase: 'registers', regs: {s1: 64}, text: 'The register `s1` holds 64, the number of the service write. The answer of Linux comes back in `a0` here, not in `a7` here.'},
      {phase: 'registers', text: 'The register `s1` does not hold the answer of write. Copy the answer in `a0` to `s1` here, just after the system call of write. Change nothing else.'},
      {phase: 'again', text: 'The page put 4 in `a2` here, and `s1` did not follow. Do not type the answer. Copy it from `a0` after the `ecall` here.'},
    ],
    general: 'Linux puts its answer in `a0` when the `ecall` is over. Copy it to `s1` after the `ecall` and before the last lines.',
    solution: {change: [[BEFORE, AFTER]], why: 'The `mv` now runs after Linux has put its answer in `a0` here.'},
    pass: 'The register `s1` holds the number of bytes that Linux wrote, also when the page asked for 4 bytes.',
  },
};
