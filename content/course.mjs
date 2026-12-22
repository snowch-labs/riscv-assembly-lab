// SPDX-License-Identifier: MIT
// The course's contents, in order. The home page, the chapter pages and the links
// between lessons all come from this list.
//
// A lesson is data. It holds no page layout. README.md in this folder describes it.
import first from './chapter-1/first-program.mjs';
import stepping from './chapter-1/stepping.mjs';
import large from './chapter-1/large-number.mjs';
import start from './chapter-1/start.mjs';
import add from './chapter-1/add.mjs';
import end from './chapter-1/end.mjs';
import total from './chapter-1/total.mjs';
import task from './chapter-1/task.mjs';
import practice from './chapter-1/practice.mjs';
import linux from './chapter-1/linux.mjs';
import playground from './playground.mjs';

export const COURSE = {
  name: 'RISC-V Assembly',
  mark: 'RV',
  repository: 'https://github.com/snowch-labs/riscv-assembly-lab',
  heading: 'Learn RISC-V assembly',
  lead: 'Write very small programs and watch what each line does inside the processor. Assembly is the language closest to the one a processor runs. RISC-V is a design for processors that anyone may use.',
  facts: ['For people who have written a little code in any language', 'Nothing to install', 'No sign-up'],
  goal: {
    text: 'By the end you can read, write and mend small RISC-V programs on real Linux, and say what each line does to the machine. You will be able to:',
    list: [
      'read a 20-line program that you have not seen before',
      'write a short program for a task',
      'find a fault by running one instruction at a time',
      'explain the assembly that comes out of a small C function',
    ],
    plan: 'Chapters 1 to 6 are the main course, and they end with a project. The chapters after that are optional.',
  },
  playground,
  chapters: [{
    number: 1,
    folder: 'chapter-1',
    title: 'Your first programs',
    summary: 'Run a program one step at a time, add numbers, and end it.',
    lead: 'Start here. You run small programs, watch the numbers change inside the processor, and mend a program in every lesson.',
    lessons: [first, stepping, large, start, add, end, total],
    task,
    practice,
    extra: linux,
  }],
};
