// SPDX-License-Identifier: MIT
import {asm, ENDING, WRITE} from '../system.mjs';

const CHECK = '    beq a0, x0, done', RIGHT = '    bge a0, x0, done';

export default {
  id: 'refused',
  title: 'When Linux says no',
  objective: 'See how Linux refuses a system call, and let the program check the answer.',
  intro: [
    'A program has numbers for its inputs and outputs. It starts with 0, 1 and 2 already open, and 1 is Output. This program has no output with the number 7.',
    'Here the program asks Linux to write to 7 all the same.',
  ],
  program: asm`
.data
text: .ascii "Hi\n"

.text
.globl _start
_start:
    li a0, 7
    la a1, text
    li a2, 3
    li a7, ${WRITE}
    ecall

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 11},
  output: true,
  traps: true,
  registers: ['a0', 'a2', 'a7'],
  question: {
    line: 11,
    until: 11,
    text: 'The program asks Linux to write to an output that is not there. What happens on line 11?',
    choices: [
      {value: 'A', label: 'Linux ends the program',
        mistake: 'A system call that Linux refuses is a crash',
        head: 'You chose A, but the program goes on.',
        text: 'Linux wrote nothing, and put -9 in `a0` here. Then it went back to the program, as after a write that works.'},
      {value: 'B', label: 'Output shows Hi',
        mistake: 'Linux writes to the screen, whatever number the program gives',
        head: 'You chose B, but Output shows nothing.',
        text: 'Linux takes the number in `a0` here as the output. There is no output 7, so Linux wrote nothing and put -9 in `a0` here.'},
      {value: 'C', label: 'Nothing is written, and `a0` holds a negative number', right: true,
        head: 'You chose C. Your guess is right.',
        text: 'Linux wrote nothing, put -9 in `a0` and went back to the program.'},
    ],
    none: {head: 'Nothing is written, and `a0` holds -9.', text: 'Linux wrote nothing, put -9 in `a0` and went back to the program.'},
  },
  run: 'Choose Run to line 11. Look at Output, at `a0` under Registers and at the table Traps.',
  follow: 'Choose Step to go one line at a time. Watch `a0` when the `ecall` runs.',
  why: [
    'The `ecall` on line 11 gave the processor to Linux, with cause 8, as for any system call.',
    'Linux found no output with the number 7 for this program. So it refused: it wrote nothing, and put -9 in `a0` here.',
    'A negative answer means that Linux said no. The 9 names the reason, here a bad output number. The manual of each service lists its reasons.',
    'The program goes on as before. Linux leaves it to the program to look at `a0` here.',
  ],
  tries: ['Change the 7 on line 7 to 1. Then choose Step until line 11 has run. What does `a0` hold now? Decide first.'],
  takeaway: 'When Linux refuses a system call, the program goes on, and `a0` holds a negative number. A program checks `a0` after the `ecall` here.',
  fix: {
    goal: ['This program writes Hi to Output. Then `s1` should say whether Linux refused the write.', {list: [
      'The register `s1` should end with 0 when Linux wrote the text',
      'The page also puts 7 in place of the output 1 in `a0` here, and then `s1` should end with 1',
      'The page also puts 2 there, the output for errors, and then `s1` should end with 0',
      'The page also asks for -1 bytes, which Linux refuses for another reason. Then `s1` should end with 1',
      'The page also asks for 0 bytes. Linux then writes nothing without saying no, and `s1` should end with 0',
    ]}],
    program: asm`
.data
text: .ascii "Hi\n"

.text
.globl _start
_start:
    li a0, 1  # the output
    la a1, text
    li a2, 3
    li a7, ${WRITE}
    ecall
    li s1, 0
${CHECK}
    li s1, 1  # Linux said no
done:

${ENDING}`,
    expect: {s1: 0},
    again: [{name: 'refused', register: 'a0', from: 1, to: 7, expect: {s1: 1}}, {name: 'errors', register: 'a0', from: 1, to: 2, expect: {s1: 0}}, {name: 'count', register: 'a2', from: 3, to: -1, expect: {s1: 1}}, {name: 'none', register: 'a2', from: 3, to: 0, expect: {s1: 0}}],
    hints: [
      {phase: 'registers', source: String.raw`\bli\s+a0\s*,\s*(?!\s)(?!1\b)(?!0\s*(?:#|\n|$))`, text: 'The output should be 1, which is Output. Put the 1 back in the first line that sets `a0` here.'},
      {phase: 'registers', regs: {s1: 1}, source: String.raw`\bbeq\s+a0\s*,\s*(?:x0|zero)\s*,`, text: 'The register `s1` holds 1. When Linux writes the text, `a0` holds 3, the bytes that it wrote. Which numbers in `a0` mean that Linux said no?',
        more: 'Linux says no with a negative number. Let the branch jump past the line that puts 1 in `s1` when `a0` is 0 or more.'},
      {phase: 'registers', regs: {s1: 1}, text: 'The register `s1` holds 1. If Output shows Hi, let the branch jump when `a0` is 0 or more. If not, put back the lines that set up write.'},
      {phase: 'registers', text: 'The register `s1` should end with 0 when Linux wrote the text. Keep the lines that put 0 and 1 in `s1` here, and change only the branch.'},
      {phase: 'again', source: String.raw`^(?![^]*\bli\s+a2\s*,\s*3\b)`, text: 'The page puts -1 or 0 in `a2` here only when it holds 3 first, the bytes of Hi and its newline. Put the 3 back.'},
      {phase: 'again', source: String.raw`\bb(?:geu|ltu)\s+a0\s*,\s*(?:x0|zero)\b|\bb(?:geu|ltu)\s+(?:x0|zero)\s*,\s*a0\b`, text: 'A `bgeu` or a `bltu` compares without a sign, so -9 counts as a very large number. Use a `bge` or a `blt` here, which read the answer as signed.'},
      {phase: 'again', fails: ['count'], text: 'With -1 bytes Linux also said no, with another negative number. Any negative answer means no, so let the branch look only at the sign of `a0` here.'},
      {phase: 'again', fails: ['none'], text: 'With 0 bytes Linux wrote nothing, and answered 0 without saying no. So `s1` should stay 0. Only a negative answer means no.'},
      {phase: 'again', fails: ['errors'], text: 'With 2 in place of the output 1, Linux writes to the output for errors and answers 3. Then `s1` should stay 0. Let the branch look only at the sign of the answer.'},
      {phase: 'again', source: String.raw`^(?![^]*\bli\s+s1\s*,\s*1\b)`, text: 'No line puts 1 in `s1` here any more, so `s1` cannot say that Linux refused. Put that line back after the branch.'},
      {phase: 'again', source: String.raw`\b(?:b(?:ne|eq)\s+(?:a0\s*,\s*(?:x0|zero)|(?:x0|zero)\s*,\s*a0)|b(?:ne|eq)z\s+a0)\s*,`, text: 'With 7 as the output, Linux said no with -9 in `a0` here. Your branch looks for 0, so `s1` stayed 0. Which branch tells a negative number from 0 or more?',
        more: 'Use a `bge` that compares the answer with `x0` here. It jumps when the answer is 0 or more.'},
      {phase: 'again', source: String.raw`\bli\s+a0\s*,\s*(?!\s)(?!1\b)(?!0\s*(?:#|\n|$))`, text: 'The page puts 7 in `a0` here only when it holds 1 first. Put the 1 back in the first line that sets `a0` here.'},
      {phase: 'again', text: 'With 7 as the output, Linux said no with -9 in `a0` here. But `s1` did not become 1. Let the branch read `a0` after the `ecall` here.'},
    ],
    general: 'Linux answers in `a0` after the `ecall` here. A negative number means that it said no. Let the branch skip the line that puts 1 in `s1` only when `a0` is 0 or more.',
    solution: {change: [[CHECK, RIGHT]], why: 'A `bge` with `x0` jumps when the answer is 0 or more, so only a refusal puts 1 in the register.'},
    pass: 'The register `s1` holds 0 when Linux wrote the text, and 1 when it refused the output 7.',
  },
};
