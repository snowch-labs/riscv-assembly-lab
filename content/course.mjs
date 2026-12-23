// SPDX-License-Identifier: MIT
// The course's contents, in order. The home page, the chapter pages, the links between
// lessons and their numbers all come from this list. To move a lesson, move it here.
//
// A lesson is data. It holds no page layout. README.md in this folder describes it.
import first from './first-programs/first-program.mjs';
import stepping from './first-programs/stepping.mjs';
import add from './first-programs/add.mjs';
import total from './first-programs/total.mjs';
import large from './first-programs/large-number.mjs';
import start from './first-programs/start.mjs';
import end from './first-programs/end.mjs';
import task from './first-programs/task.mjs';
import practice from './first-programs/practice.mjs';
import linux from './first-programs/linux.mjs';
import playground from './playground.mjs';

const course = {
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
    folder: 'first-programs',
    title: 'Your first programs',
    summary: 'Run a program one step at a time, add numbers, and end it.',
    lead: 'Start here. You run small programs, watch the numbers change inside the processor, and mend a program in every lesson.',
    lessons: [first, stepping, add, total, large, start, end],
    task,
    practice,
    extra: linux,
  }],
};

// Gives every page its number, its folder and the name its saved work has. None but the
// number depends on the order. In text, {end} stands for the number of the lesson `end`.
// Programs and patterns are left as they are. So a lesson's name is the only one of its
// kind in the whole course. The pages of a chapter also differ in their names.
const NOT_TEXT = new Set(['program', 'blank', 'answer', 'code', 'source', 'message', 'out', 'output', 'id']);
export function numbered({chapters, playground, ...rest}) {
  const numbers = {};
  chapters = chapters.map(chapter => {
    const page = (unit, kind, number) => unit && {...unit, kind, number, folder: unit.id, key: `${chapter.folder}/${unit.id}`};
    for (const [i, {id}] of chapter.lessons.entries()) {
      if (numbers[id]) throw Error(`Two lessons are called ${id}: ${numbers[id]} and ${chapter.number}.${i + 1}. Give one of them another name.`);
      numbers[id] = `${chapter.number}.${i + 1}`;
    }
    const names = [...chapter.lessons, chapter.task, chapter.practice, chapter.extra].filter(Boolean).map(unit => unit.id), twice = names.find((name, i) => names.indexOf(name) !== i);
    if (twice) throw Error(`Two pages of chapter ${chapter.number} are called ${twice}. Give one of them another name.`);
    return {...chapter, lessons: chapter.lessons.map(unit => page(unit, 'lesson', numbers[unit.id])), task: page(chapter.task, 'task'),
      practice: page(chapter.practice, 'practice'), extra: page(chapter.extra, 'extra')};
  });
  const fill = item => typeof item === 'string' ? item.replace(/\{([a-z][a-z-]*)\}/g, (all, id) => { if (!numbers[id]) throw Error(`There is no lesson ${id}: ${item}`); return numbers[id]; }) :
    Array.isArray(item) ? item.map(fill) : item && typeof item === 'object' ? Object.fromEntries(Object.entries(item).map(([key, part]) => [key, NOT_TEXT.has(key) ? part : fill(part)])) : item;
  return {...rest, playground: fill({...playground, challenges: playground.challenges.map(item => ({...item, key: item.id}))}), chapters: fill(chapters)};
}
export const COURSE = numbered(course);
