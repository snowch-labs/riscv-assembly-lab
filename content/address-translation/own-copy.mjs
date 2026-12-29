// SPDX-License-Identifier: MIT
import {asm, CHILD_ENDED, CLONE, ENDING, WAIT, WRITE} from '../system.mjs';

export default {
  id: 'own-copy',
  title: 'A copy of the program',
  objective: 'Make a second program, and see that each program has its own memory and its own page table.',
  intro: [
    'The call `clone` with 17 in `a0` asks Linux to make a copy of the program. When the copy ends, Linux sends the first program signal 17, a short message that says so. The copy gets 0 in `a0` here, and the first program the number of the copy.',
    'Then two programs run the same lines. The call `wait4` waits until the copy with the number in `a0` has ended. The Memory table and the Page table show the first program.',
  ],
  program: asm`
.data
count:
    .dword 0
.text
.globl _start
_start:
    la t0, count
    li t1, 7
    sd t1, 0(t0)
    li a0, ${CHILD_ENDED}  # signal 17
    li a7, ${CLONE} # clone
    ecall
    bne a0, x0, wait
    sd a0, 0(t0)  # only the copy
wait:
    li a1, 0      # a0: the copy
    li a2, 0
    li a3, 0
    li a7, ${WAIT} # wait4
    ecall

${ENDING}`,
  action: 'run',
  stepIn: 'why',
  runTo: {line: 20},
  registers: ['a0', 't1'],
  memory: true,
  pages: ['count'],
  question: {
    line: 20,
    until: 20,
    text: 'The first program stores 7 at `count` here, and then the copy stores its 0 there on line 14. What does `count` hold in the first program after line 20?',
    choices: [
      {value: 'A', label: '0, from the copy',
        mistake: 'Two programs share memory, as the threads of one program do',
        head: 'You chose A, but `count` of the first program holds 7.',
        text: 'The copy has a page table of its own. Its store went into a real page of its own, and the first program did not see it.'},
      {value: 'B', label: '7, as before', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'Each program has a page table of its own. The store of the copy went into a real page of the copy, so `count` of the first program kept its 7.'},
      {value: 'C', label: 'Nothing: two programs cannot use one address',
        mistake: 'Two programs cannot have the same address',
        head: 'You chose C, but both programs ran, and `count` of the first program holds 7.',
        text: 'The same address can lead to two real places, because each program has a page table of its own.'},
    ],
    none: {head: 'The label `count` of the first program holds 7.', text: 'Each program has a page table of its own. The store of the copy went into a real page of the copy, so `count` of the first program kept its 7.'},
  },
  run: 'Choose Run to line 20. Look at `count` in the Memory table.',
  follow: 'Choose Step to go one line at a time. Under Page table, watch the entry of `count` when the `ecall` on line 12 runs.',
  why: [
    'The `ecall` on line 12 made the copy, with a page table of its own. At first both tables lead to the same real page of `count` here, without W, as the bits of the entry show. A first store of either program then gets a page fault. Linux gives that program a page of its own: a copy while the other program still uses the page, or the same page with W again.',
    'So the `sd` of the copy on line 14 changed only its own page. Threads, parts of one program that run side by side, share one table and so all of its memory. Two programs share no page that either may write, unless they ask Linux for one.',
    {head: 'How Linux switches programs'},
    'This machine has one processor, so it runs one program at a time. Linux switches between the two programs at moments that it chooses, such as during an `ecall` or a wait. At each switch it puts the number of the real page of the other program\'s table at level 2 in the register `satp` here.',
    'The processor keeps recent translations, so that not every load reads three tables. This processor cannot tell whose they are, so at a switch Linux makes it forget them. Many processors mark each translation with its program, and keep them.',
    'The copy runs the `wait4` too, with 0 in `a0` here. It has no copy of its own, so its wait ends at once. The wait of the first program makes sure that the copy has ended, whichever program runs first.',
  ],
  tries: ['Copy line 9 to the empty line 21, so that the first program stores its 7 again at the end. Step over that line, and watch the entry of `count` here. Does W come back?'],
  takeaway: 'Each program has its own page table, so the same address leads to its own real memory. Linux switches programs when it puts the number of the real page of another table at level 2 in the register `satp` here.',
  fix: {
    goal: ['This program makes a copy of itself. The copy should change the first letter at `mark` and show the word. The first program should show its own word, as it was. Now both show the changed word, because the store comes too early.', {list: [
      'Output should show the line of the copy first, as the first program waits for it',
      'The page also tries another word at `mark`',
    ]}, {code: 'bat\ncat'}],
    program: asm`
.data
mark:
    .ascii "cat\n"
.text
.globl _start
_start:
    la t0, mark
    li t1, 'b'
    sb t1, 0(t0)
    li a0, ${CHILD_ENDED}  # signal 17
    li a7, ${CLONE} # clone
    ecall
    bne a0, x0, wait
    # only the copy comes here
wait:
    li a1, 0      # a0: the copy
    li a2, 0
    li a3, 0
    li a7, ${WAIT} # wait4
    ecall
    li a0, 1
    la a1, mark
    li a2, 4
    li a7, ${WRITE}  # write
    ecall

${ENDING}`,
    registers: ['a0', 't1'],
    expect: {out: 'bat\ncat'},
    again: [{name: 'another word', set: {mark: {bytes: [100, 111, 103, 10]}}, expect: {out: 'bog\ndog'}}],
    hints: [
      {phase: 'output', out: '^bat\nbat$', source: String.raw`\bsb\b[\s\S]*\bli\s+a7\s*,\s*220\b`, text: 'Both programs show the changed word. The `sb` runs before the `clone` call, so the copy is made with the change already in it.',
        more: 'Move the `sb` down, to the place where only the copy comes.'},
      {phase: 'output', out: '^bat\nbat$', text: 'Both programs show the changed word, so both ran the `sb` line. Put it where only the copy comes.'},
      {phase: 'output', out: '^cat\ncat$', text: 'Both programs show the word as it was, so neither had stored the letter when it showed its word. Does the copy run the `sb` line before its `write` call?'},
      {phase: 'output', out: '^cat\nbat$', text: 'The first program shows the changed word, and the copy the old one. The `sb` runs in the first program. After the `ecall` the copy has 0 in `a0` here.'},
      {phase: 'output', text: 'Output should show the word of the copy, then the word of the first program. Each program shows `mark` from its own memory.'},
      {phase: 'again', text: 'Output is right once only. The page put another word at `mark` here. Change only the first letter, and let the first program wait for the copy before it shows its word.'},
    ],
    general: 'Store the letter after the `clone` call, where only the copy comes. Output should show exactly this:',
    solution: {change: [["    sb t1, 0(t0)\n", ''], ['    # only the copy comes here\n', '    sb t1, 0(t0)  # only the copy\n']], why: 'After the `clone` call each program has its own memory, so only the copy stores the letter.'},
    pass: 'The copy showed its changed word, and the first program its own word. One address held two words, one in each program.',
  },
};
