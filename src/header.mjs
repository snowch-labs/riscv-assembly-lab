// SPDX-License-Identifier: MIT
// The shared header on every page: Settings, and the look of the controls beside it.
// machine.mjs adds Code runner on the pages that run programs.
import {mountCourseReset} from './shell/course-reset.mjs';
import {mountCalculator} from './shell/calculator.mjs';
import {mountHeaderControls} from './shell/header-controls.mjs';
import {mountManuals} from './shell/manuals.mjs';
import {mountWorkFile} from './shell/work-file.mjs';
import {KEY as PROGRAMS, join} from './programs.mjs';
import {carryDone, isWork} from './records.mjs';

// Before any page reads its done marks.
carryDone();
// build.mjs writes this file from content/manuals.mjs.
import {REFERENCE} from './manuals-data.mjs';

mountHeaderControls({themeKey: 'riscv-assembly:theme'});
// A task and a practice page begin with an almost empty program, so they list what their chapter uses.
const lesson = document.querySelector('article[data-lesson]')?.dataset.lesson ?? '';
// The manual pages the course ships (manuals/, built with shared's platform/manuals): an entry with a page
// opens it whole in the panel, with its licence at the end. A lesson keeps its own pages for use without a
// connection, read once the page is idle; keepAll stays off, so the rest of the set is not fetched unasked.
mountManuals({appId: 'riscv-assembly-lab', reference: REFERENCE, headerTargets: ['.header-actions'], getRoute: () => lesson,
  set: {url: new URL('../manuals/', import.meta.url), keepAll: false}, text: {
  which: 'Which instructions', here: document.querySelector('[data-lesson] [data-step]') ? 'In this lesson' : lesson.startsWith('projects/') ? 'For this project' : 'In this chapter', search: 'Search all instructions',
  found: count => count === 1 ? '1 entry found.' : `${count} entries found.`, none: 'Nothing found.',
}});
const look = document.querySelector('[data-look-up]');
if (look) {
  look.classList.add('is-ready');
  look.querySelector('button').addEventListener('click', () => document.getElementById('manuals-open').click());
}
// In the playground Run, Step and the registers stand on the right.
mountCalculator({side: document.querySelector('[data-playground]') ? 'left' : 'right'});
// Shown only while the part that saves the course cannot be loaded.
const missing = document.createElement('p');
missing.id = 'course-status';
missing.hidden = true;
missing.setAttribute('role', 'status');
missing.textContent = 'This course cannot be saved now. Check your connection, and then open Settings again.';
document.getElementById('settings-course-rows').append(missing);
const panel = document.getElementById('app-status-dialog');
// The files here are the lessons, the tasks, the practice, and the learner's own programs in the playground.
const parts = count => count === 1 ? '1 part of the course' : `${count} parts of the course`;
mountWorkFile({appId: 'riscv-assembly-lab', name: 'RISC-V Assembly', isWork: key => isWork(key) || key === PROGRAMS, after: '#course-status',
  merge: (key, here, inFile) => key === PROGRAMS ? join(here, inFile) : null,
  workKept: () => !document.querySelector('main [data-storage].is-problem'), text: {
    exported: (file, count) => `Look in your downloads for the file ${file}. It has your work in ${parts(count)}.`,
    question: (both, more, joined) => `Your work here and in the file is different in ${parts(both)}. Which do you want to keep? If you use the work in the file, your work here in ${both === 1 ? 'that part' : 'those parts'} is lost.` +
      (more ? ` The file also has work in ${parts(more)} that you have not started here. It comes in either way.` : '') +
      (joined ? ' The programs in the file join your own programs in the playground.' : ''),
    imported: count => `The work in ${parts(count)} came in from the file.`,
  }});
const showSave = () => import('./kept.mjs').then(({showKept}) => showKept()).catch(() => false).then(here => {
  missing.hidden = here;
  // Next to the line on clearing the site's data.
  if (here) panel.querySelector('.runtime-storage-note').after(document.getElementById('work-file'));
});
showSave();
new MutationObserver(() => { if (panel.open && !missing.hidden) showSave(); }).observe(panel, {attributes: true, attributeFilter: ['open']});
// It clears the lessons, tasks and practice. The programs in the playground are the learner's own and stay.
mountCourseReset({appId: 'riscv-assembly-lab', name: 'RISC-V Assembly', isWork, before: null, home: new URL('../', import.meta.url).href, text: {
  question: (name, count) => `Start ${name} again? This clears your programs, your answers and the done marks in ${count === 1 ? '1 lesson or task' : `${count} lessons and tasks`}. ` +
    'Your programs in the playground, your settings and other courses stay.',
}});
