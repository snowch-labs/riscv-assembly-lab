// SPDX-License-Identifier: MIT
// Turns the content into pages. A lesson's four steps are all open here, so the page
// is whole without scripts or a runtime. src/steps.mjs then shows one at a time. The
// names step, data-step, lesson-code and lesson-run are the ones it looks for.
import {split} from './src/files.mjs';
const esc = text => String(text).replace(/[&<>"]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[char]));
// Text with `code` in it.
const rich = text => text.split('`').map((part, i) => i % 2 ? `<code>${esc(part)}</code>` : esc(part)).join('');
const plain = text => `<pre class="code-block" tabindex="0"><code>${esc(text)}</code></pre>`;
const bullets = lines => `<ul>\n${lines.map(line => `<li>${rich(line)}</li>`).join('\n')}\n</ul>`;
// With large letters on a phone a table may be too wide. Then it scrolls in its box.
const table = ({head, rows}) => `<div class="table-box"><table>
<thead><tr>${head.map(cell => `<th scope="col">${rich(cell)}</th>`).join('')}</tr></thead>
<tbody>
${rows.map(([first, ...rest]) => `<tr><th scope="row">${rich(first)}</th>${rest.map(cell => `<td>${rich(cell)}</td>`).join('')}</tr>`).join('\n')}
</tbody>
</table></div>`;
const blocks = items => items.map(item => typeof item === 'string' ? `<p>${rich(item)}</p>` : item.picture ? `<figure class="intro-picture">${item.picture.svg}\n<figcaption>${rich(item.picture.caption)}</figcaption></figure>` : item.head ? `<h3>${rich(item.head)}</h3>` : item.list ? bullets(item.list) : item.strong ? `<p><strong>${rich(item.strong)}</strong> ${rich(item.text)}</p>` : item.table ? table(item.table) : plain(item.code)).join('\n');
// Both warnings are in the shared introduction, which opens at a learner's first run. They also begin the
// Source and licences part of every page. Their words are fixed: runtime_pin.py looks for them.
const WARNINGS = '<p>Use trusted code only. Keep secrets out of the guest, the small computer that runs your programs here.</p>\n';
// It stands beside every program to mend or write, so nothing moves when a hint comes. Its place is kept until the header's script is there.
const LOOK_UP = '<p class="look-up" data-look-up>Need to look something up? <button type="button" class="lesson-quiet" data-open-manuals>Open Manuals</button></p>';
const SHELL = ['app-status.css', 'code-runner.css', 'manuals.css', 'manual-reader.css', 'runtime-recovery.css', 'course-parts.css', 'calculator.css'];
const REPORT = 'https://github.com/snowch-labs/course-and-lab-shared/blob/main/docs/licence-compliance-and-remediation.md#report-a-concern';
const units = chapter => [...chapter.lessons, chapter.task].filter(Boolean);
const isTask = unit => unit.kind === 'task';
const name = unit => isTask(unit) ? `Chapter task: ${unit.title}` : unit.kind === 'lesson' ? `${unit.number} ${unit.title}` : `More practice: ${unit.title}`;

function page(course, {title, up, body, script, main, head = ''}) {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${esc(title)}</title>
${head}<link rel="icon" href="${up}app/icon.svg" type="image/svg+xml">
${SHELL.map(file => `<link rel="stylesheet" href="${up}app/shell/${file}">`).join('\n')}
<link rel="stylesheet" href="${up}app/riscv.css">
<script src="${up}app/theme.js"></script>
<script type="module" src="${up}app/header.mjs"></script>
${script === 'header.mjs' ? '' : `<script type="module" src="${up}app/${script}"></script>`}
<a class="skip" href="#main">Skip to the content</a>
<header class="site-header">
<a class="brand" href="${up || './'}"><span aria-hidden="true">${esc(course.mark)}</span> <span>${esc(course.name)}</span></a>
<div class="header-actions"></div>
</header>
<main id="main" tabindex="-1"${main ? ` class="${main}"` : ''}>
${body}
</main>
<footer>
<details class="source-details">
<summary><h2 id="source-title">Source and licences</h2></summary>
<section id="source-and-licences" tabindex="-1" aria-labelledby="source-title">
${course.block && WARNINGS + course.block}<p>You may use, change and share this course under the <a href="${up}LICENSE.txt">MIT licence</a>. The source of the course is in the <a href="${course.repository}">course repository</a>. The header and the code runner are from the <a href="https://github.com/snowch-labs/course-and-lab-shared">shared course project</a>, under the same licence. The header's icons are Material Symbols by Google, under the <a href="${up}app/shell/header-controls.LICENSE.txt">Apache License 2.0</a>.</p>
${course.block ? '' : `<p><a href="${REPORT}">Report a licence concern</a></p>
`}</section>
</details>
</footer>
</html>
`;
}

// The whole site while the course is offline. It is also the page for every lesson's address,
// so it names no file beside it.
export const offlinePage = course => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<title>${esc(course.name)} is not available now</title>
<style>:root{color-scheme:light dark}body{max-width:34rem;margin:0 auto;padding:3rem 1.25rem;font:1.0625rem/1.6 system-ui,sans-serif}h1{line-height:1.25}a{display:inline-flex;min-height:44px;align-items:center}</style>
<main>
<h1>${esc(course.name)} is not available now</h1>
<p>The course is not online now. Nothing is wrong with your device.</p>
<p>If you did lessons here before, your work is still kept in this browser, unless you clear its data.</p>
<p><a href="${course.repository}">The course repository</a><br><a href="${REPORT}">Report a licence concern</a></p>
</main>
</html>
`;

// Where a page of the board's chapter runs: on the board alone, on the page alone, or on the page and then the board.
const where = unit => unit.machine !== 'pico2' ? '' : ` <span class="board-where">${unit.ready ? 'On your board, about 5 minutes.' : unit.board?.see ? 'On the page, then on your board.' : 'On the page only.'}</span>`;
const list = (chapter, base) => `<ol class="lessons">
${units(chapter).map(unit => `<li data-lesson="${unit.key}"><a href="${base}${unit.folder}/"><span class="tick" aria-hidden="true"></span><span class="n">${isTask(unit) ? 'Task' : unit.number}</span><span class="what"><span class="name">${esc(unit.title)}</span> <span class="objective">${rich(unit.objective)}${where(unit)}</span></span><span class="state" data-state></span></a></li>`).join('\n')}
</ol>
<ul class="extras">
${[[chapter.practice, 'More practice: '], [chapter.second, 'More practice: '], [chapter.extra, '']].filter(([unit]) => unit).map(([unit, before]) => `<li><a href="${base}${unit.folder}/">${before}${esc(unit.title)}</a> <span class="objective">${rich(unit.objective)}</span></li>`).join('\n')}
</ul>`;

// The parts of the plan, with each chapter's number and, for a chapter that has pages, the chapter.
export function contents(plan, chapters) {
  let number = 0, optional = false;
  const seen = new Set(), parts = plan.map(part => {
    if (optional && !part.optional) throw Error(`The part ${part.title} is not optional, but a part before it is.`);
    optional = Boolean(part.optional);
    return {...part, optional, chapters: part.chapters.map(item => {
      const live = chapters.find(({folder}) => folder === item.folder);
      number++;
      if (seen.has(item.folder)) throw Error(`The plan has the chapter ${item.folder} twice.`);
      seen.add(item.folder);
      if (live && live.number !== number) throw Error(`${live.title} is Chapter ${live.number} in course.mjs and Chapter ${number} in plan.mjs.`);
      if (!live && !(item.title && item.summary)) throw Error(`The chapter ${item.folder} has no pages, so plan.mjs needs its title and summary.`);
      return {...item, number, live};
    })};
  });
  for (const {folder} of chapters) if (!seen.has(folder)) throw Error(`The chapter ${folder} is not in plan.mjs.`);
  const main = parts.filter(part => !part.optional).reduce((sum, part) => sum + part.chapters.length, 0);
  return {parts, main, total: number, open: parts.findIndex(part => part.chapters.some(({live}) => live))};
}
// One row for each chapter. Its lessons are on the chapter's page.
const liveChapter = ({number, folder, title}) => `<li><a href="${folder}/" data-chapter="${folder}"><span class="n"><span class="visually-hidden">Chapter </span>${number}</span> <span class="what">${esc(title)}</span> <span class="state" data-state></span></a></li>`;
// The project at the end of a part. It is optional, so it does not count in the course's progress.
const projectRow = ({key, title}) => `<li><a href="${key}/" data-project="${key}"><span class="n"></span> <span class="what">Project: ${esc(title)}</span> <span class="state" data-state>Optional</span></a></li>`;
const plannedChapter = ({number, title}) => `<li><span class="home-planned"><span class="n"><span class="visually-hidden">Chapter </span>${number}</span> <span class="what">${esc(title)}</span> <span class="state">Planned</span></span></li>`;
// Every part has the same form, whether its chapters are ready or not, so the page shows the whole course.
// The first part with a chapter to read is open. home.mjs opens the part where the learner is.
const partOf = ({title, summary, chapters, projects = []}, i, open) => `<details class="home-part"${open ? ' open' : ''}>
<summary><span><span class="home-label">Part ${i + 1}</span> <h3>${esc(title)}</h3></span></summary>
<p class="home-small">${rich(summary)}</p>
<ol class="home-rows">
${[...chapters.map(chapter => chapter.live ? liveChapter(chapter.live) : plannedChapter(chapter)), ...projects.map(projectRow)].join('\n')}
</ol>
</details>`;
const partsOf = (parts, open) => parts.map((part, i) => (part.optional && !parts[i - 1]?.optional ? '<p class="home-label home-optional">Optional</p>\n' : '') + partOf(part, i, i === open)).join('\n');
// The lessons in course order, for the card and the counts in home.mjs.
const lessonData = chapters => JSON.stringify(chapters.map(chapter => ({folder: chapter.folder, number: chapter.number, title: chapter.title,
  lessons: units(chapter).map(unit => ({key: unit.key, folder: unit.folder, name: isTask(unit) ? `Task ${unit.title}` : `${unit.number} ${unit.title}`}))}))).replace(/</g, '\\u003c');

export function homePage(course) {
  const {parts, open} = contents(course.plan, course.chapters);
  // The first chapter of the plan that is not written yet. A later part can be written before it.
  const gap = course.plan.flatMap(part => part.chapters).findIndex(({folder}) => !course.chapters.some(chapter => chapter.folder === folder));
  const next = gap >= 0 ? ` data-planned="Chapter ${gap + 1}"` : '';
  const first = course.chapters[0], start = first.lessons[0];
  return page(course, {title: `${course.heading} · ${course.name}`, up: '', script: 'home.mjs', main: 'home-main', body: `<h1>${esc(course.heading)}</h1>
<p class="lead">${rich(course.lead)}</p>
<p class="how-link"><a href="${course.how.folder}/">${esc(course.how.question)}</a></p>
<ul class="home-facts">
${course.facts.map(fact => `<li>${esc(fact)}</li>`).join('\n')}
</ul>
<p class="notice no-runtime">This course is being built. You can read the lessons, but programs cannot run here yet.</p>
<section class="home-next" aria-labelledby="next-label" data-next${next}>
<div><p class="home-label" id="next-label" data-next-label>Start</p>
<p class="home-next-title" data-next-title>${esc(name(start))}</p>
<p class="home-small" data-next-progress>Your progress is kept in this browser.</p></div>
<a class="button primary" href="${first.folder}/${start.folder}/" aria-label="Start: ${esc(name(start))}" data-next-link>Start</a>
</section>
<h2>Contents</h2>
${partsOf(parts.map((part, i) => ({...part, projects: course.projects.filter(project => project.part === i)})), open)}
<script type="application/json" data-course>${lessonData(course.chapters)}</script>
<h2 id="playground">${esc(course.playground.title)}</h2>
<ul class="extras"><li><a href="${course.playground.folder}/">Open the playground</a> <span class="objective">${rich(course.playground.objective)}</span></li></ul>
<p class="place"><a href="/">All courses</a></p>`});
}

// The page behind the question on the home page: how the course can run its programs here.
// One machine of the picture on the page that answers the first question.
const box = item => {
  if (Array.isArray(item)) return `<div class="how-row">${item.map(box).join('')}</div>`;
  if (item.yours) return `<div class="how-part is-yours">${esc(item.yours)}</div>`;
  return `<div class="how-part">${esc(item.name ?? item)}${(item.holds ?? []).map(box).join('')}</div>`;
};
const machine = (course, {name, chapter, boxes, between, text}) => `<div class="how-machine">
<p class="how-name"><strong>${esc(name)}</strong>${course.chapters.some(({folder}) => folder === chapter) ? '' : ' <span class="how-planned">Planned</span>'}</p>
${boxes.map(box).join('\n')}${between ? `\n<p class="how-link-between">${esc(between)}</p>` : ''}
<p class="how-text">${esc(text)}</p>
</div>`;
const machines = (course, {title, list}, start = '') => `<p class="how-pick">${esc(title)}</p>${start}
<div class="how-machines">
${list.map(item => machine(course, item)).join('\n')}
</div>`;
export function howPage(course) {
  const {question, answer, steps, machines: inside, desk, see, real, different, more, work} = course.how;
  const list = (title, rows) => `<section><h2>${title}</h2><ul>\n${rows.map(([name, text]) => `<li><strong>${esc(name)}</strong> ${esc(text)}</li>`).join('\n')}\n</ul></section>`;
  return page(course, {title: `${question} · ${course.name}`, up: '../', script: 'home.mjs', body: `<p class="place"><a href="../">Contents</a></p>
<h1>${esc(question)}</h1>
<p class="lead">${esc(answer)}</p>
<p class="notice no-runtime">Programs cannot run here yet. You can read the lessons.</p>
<figure class="how-map">
<p class="how-you">You press Run</p>
<div class="how-browser">
<p class="how-label">All of this happens in your browser</p>
<ol>
${steps.map(([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`).join('\n')}
</ol>
${machines(course, inside)}
</div>
${desk ? `${machines(course, desk, '\n<div class="how-desk">\n<p class="how-label">Outside your browser</p>')}\n</div>\n` : ''}<p class="how-you">${esc(see)}</p>
</figure>
<div class="how-two">
${list('What is real', real)}
${list('What is different', different)}
</div>
${more.map(({title, text, link}) => `<h2>${esc(title)}</h2>\n<p>${esc(text)}</p>${link ? `\n<p class="how-link"><a href="${link.href}">${esc(link.name)}</a></p>` : ''}`).join('\n')}
<h2>Where your work is kept</h2>
<p>${esc(work)}</p>
<p><a class="button primary" href="../">Go to the lessons</a></p>`});
}

export const chapterPage = (course, chapter) => page(course, {title: `Chapter ${chapter.number}: ${chapter.title} · ${course.name}`, up: '../', script: 'home.mjs', body: `<p class="place"><a href="../">Contents</a></p>
<h1>Chapter ${chapter.number}: ${esc(chapter.title)}</h1>
<p class="lead">${rich(chapter.lead)}</p>
${chapter.boxes ? `<div class="chapter-boxes">\n${chapter.boxes.map(box => `<p><strong>${esc(box.head)}</strong> ${rich(box.text)}</p>`).join('\n')}\n</div>\n` : ''}<p class="notice no-runtime">Programs cannot run here yet. You can read the lessons.</p>
${list(chapter, '')}${chapter.onward ? onward(chapter.onward) : ''}`});

// What lies beyond the course, on a chapter's page: a few words and links to the real tools.
const onward = ({head, text, links}) => `<section class="onward" aria-labelledby="onward-title">
<h2 id="onward-title">${esc(head)}</h2>
<p>${rich(text)}</p>
<ul>
${links.map(link => `<li><a href="${esc(link.href)}">${esc(link.text)}</a>: ${rich(link.note)}</li>`).join('\n')}
</ul>
</section>
`;

// The editor's name: a program of several files has the name of each file on its tab.
const caption = source => split(source) ? '<label for="program" class="visually-hidden">The file in the chosen tab</label>' : '<label for="program">program.s</label>';
const fileOf = (source, file) => file ? split(source).find(({name}) => name === file).text : source;
const toPlayground = up => `<p class="lesson-again needs-runtime"><a class="to-playground" href="${up}playground/" data-to-playground>Open in playground</a> <span class="small">with the program as you have it now. The program on this page does not change.</span></p>`;
function editor(source) {
  const rows = source.replace(/\n$/, '').split('\n').length;
  return `<div class="editor"><div class="marks" aria-hidden="true"><div class="marker" data-marker hidden>\n</div></div><pre class="numbers" data-numbers aria-hidden="true">${Array.from({length: rows}, (_, i) => i + 1).join('\n')}</pre>
<textarea id="program" data-code wrap="off" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" rows="${rows}">
${esc(source)}</textarea></div>`;
}

function choice({value, label, output}) {
  const shown = output !== undefined ? `<code class="lesson-out">${esc(output)}</code>` : `<span>${rich(label ?? value)}</span>`;
  return `<label class="lesson-choice"><input type="radio" name="guess" value="${esc(value)}" autocomplete="off">${/^[A-Z]$/.test(value) ? `<span class="lesson-letter">${value}</span>` : ''}${shown}</label>`;
}

// The buttons, and what a run shows. `check` adds the place for what the check says.
const runCard = (unit, {order, sentence, check, extra = ''}) => `<section class="lesson-card lesson-run" aria-label="Run">
<p class="no-runtime">Programs cannot run here yet. The part that runs programs is still being made.${sentence}</p>
<div class="needs-runtime">
<div class="controls">${order}<button type="button" data-round hidden>Next round</button><button type="button" data-restart hidden>Start again</button><button type="button" data-leave hidden>Leave the loop</button><button type="button" data-stop hidden>Stop</button><a class="source-link${unit.stepIn ? ' source-row' : ''}" href="#source-and-licences" data-source-link>Source and licences</a></div>
<p class="run-status" data-status role="status">Not run yet.</p>
${check ? '<div class="lesson-feedback" data-fix-feedback role="status" hidden></div>\n' : ''}<div class="lesson-problem" data-problem hidden></div>
${extra}${unit.threads || unit.fix?.threads ? '<div class="threads" data-threads hidden></div>\n' : ''}${!(unit.threads || unit.fix?.threads) && (unit.registers.length || unit.fix?.registers) ? `<div data-registers-box${unit.registers.length ? '' : ' hidden'}><h3 id="registers-title">Registers</h3>
<dl class="registers${unit.hex ? ' has-hex' : ''}${unit.memory ? ' has-addresses' : ''}${[...unit.registers, ...unit.fix?.registers ?? []].some(name => /^f(?:[ast]\d+|\d+)$/.test(name)) ? ' has-floats' : ''}" data-registers aria-labelledby="registers-title"></dl>
<p class="small" data-others hidden></p></div>
` : ''}${unit.board ? boardPanel(unit.board) : ''}${unit.vectors || unit.fix?.vectors ? '<div class="rounds vectors" data-vectors hidden></div>\n' : ''}${unit.traps || unit.fix?.traps ? '<div class="rounds traps" data-traps hidden></div>\n' : ''}${unit.csrs || unit.fix?.csrs ? '<div class="rounds csrs" data-csrs hidden></div>\n' : ''}${unit.pages || unit.fix?.pages ? '<div class="rounds pages" data-pages hidden></div>\n' : ''}${unit.memory ? '<div class="rounds memory" data-memory hidden></div>\n' : ''}${unit.instructions ? '<div class="rounds instructions" data-instructions hidden></div>\n' : ''}${unit.model ? '<div class="rounds model" data-model hidden></div>\n' : ''}${unit.inspect ? '<div class="rounds" data-inspect hidden></div>\n' : ''}<div class="rounds each-round" data-rounds hidden></div>
<div data-output-box${unit.output ? '' : ' hidden'}><h3 id="output-title">Output</h3>
<pre class="output" data-output tabindex="0" aria-labelledby="output-title"></pre></div>
${unit.status ? '<p>Exit status: <strong data-exit-value>none yet</strong></p>\n' : ''}</div>
</section>`;

// The panel "The board", for a page whose programs run on the model of the Pico 2 (src/board.mjs fills it in).
// With `button` the learner can hold the button on pin 15. With `time` it shows MTIME, and with `cores` what core 1 does
// (chapter 25). `presses` are the presses of the button that Run makes: [[cycle, pressed], ...].
// With `own` the learner writes the set-up of the LED's pin, and the panel names the step that is missing.
const boardPanel = board => `<div class="board" data-board${board.own ? ' data-board-own' : ''}><h3 id="board-title">The board</h3>
<p class="small board-model">A model of the Pico 2 in this page. No board is connected.</p>
<p class="board-led"><span class="led" data-board-led aria-hidden="true"></span><span data-board-led-words></span></p>
${board.time ? '<p class="small" data-board-time></p>\n' : ''}${board.cores ? '<p class="small" data-board-core1></p>\n' : ''}${board.button ? '<p class="board-button"><button type="button" class="hold-button" data-board-button aria-pressed="false">Hold the button</button> <span data-board-reads></span></p>\n' : ''}<p class="small" data-board-count hidden></p>
<div class="rounds board-writes" data-board-writes hidden></div></div>
`;

// The card "Try it on your Pico 2", once a page's program has passed: one file, and what the board should show. Only a
// page with `board.see` has it. `file` is the name of the file, and `ready` the page that shows how to copy it.
const boardCard = (board, file, ready) => board?.see ? `<section class="board-card" aria-labelledby="board-card-title">
<h3 id="board-card-title">Try it on your Pico 2</h3>
<p>Your program passed, so it is ready for the board.</p>
<p><button type="button" class="board-file" data-board-file>Download ${esc(file)}.uf2</button></p>
<p class="small" data-board-file-words role="status"></p>
<p class="small">The file is the program that passed. If you change the program, choose Run and check again for a new file.</p>
<p>Copy it to the board as in <a href="${ready.href}">${esc(ready.number)}</a>: hold BOOTSEL, plug in, and copy the file onto the drive RP2350.</p>
<p><strong>You should see:</strong> ${rich(board.see)}</p>
<p class="small">The course has not tried this file on a real board yet. No board? Then you have finished here, because the board step is extra.</p>
</section>
` : '';
// "See it first", at the top of a page of the board: the page's finished program as a file for the board, before the
// learner writes it. The page builds it from the fix's answer, which the page already holds for the learner who asks
// for it. Only a page with `board.see` and an answer has it.
const seeFirst = (unit, ready) => unit.board?.see && unit.fix?.solution ? `<section class="see-first needs-runtime" aria-labelledby="see-first-title">
<h2 id="see-first-title">See it first</h2>
<p>On a Pico 2, see what this page builds before you write it. This file holds a finished program for the page.</p>
<p><button type="button" class="board-file" data-first-file>Download ${esc(unit.folder)}-finished.uf2</button></p>
<p class="small" data-first-file-words role="status"></p>
<p>Copy it to the board as in <a href="${ready.href}">${esc(ready.number)}</a>. <strong>You should see:</strong> ${rich(unit.board.see)}</p>
<p class="small">No board? Then skip this, because every step of the page runs on the model.</p>
</section>
` : '';
// The page that shows how to get a file onto the board, for the card's link, from the root of the site.
const readyPage = course => course.chapters.flatMap(chapter => chapter.lessons.filter(unit => unit.ready).map(unit => ({href: `${chapter.folder}/${unit.folder}/`, number: unit.number})))[0];

// A Step button for each thread of a program of threads.
const threadButtons = ({start}) => start.map((_, k) => `<button type="button" class="step-button" data-step-button="${k}">Step ${'ABCD'[k]}</button>`).join('');

// A lesson with no program to change (`ready`): how to put a file that the page builds onto the board, and what to look for.
function readyLessonPage(course, chapter, unit) {
  const all = units(chapter), at = all.indexOf(unit), after = all[at + 1], before = all[at - 1];
  const step = (n, body, className = '') => `<li class="ready-step${className}"><span class="ready-number" aria-hidden="true">${n}</span><div>${body}</div></li>`;
  return page(course, {title: `${name(unit)} · ${course.name}`, up: '../../', script: 'get-ready.mjs', body: `<p class="place" id="place"><a href="../">Chapter ${chapter.number}: ${esc(chapter.title)}</a> <span>Lesson ${at + 1} of ${chapter.lessons.length}</span></p>
<article data-lesson="${unit.key}" data-board-ready>
<h1 aria-describedby="place">${esc(name(unit))}</h1>
<div class="intro">
${blocks(unit.intro)}
</div>
<div class="ready">
<ol class="ready-steps">
${step(1, `<p>Get the file for the board.</p>
<p class="needs-runtime"><button type="button" class="board-file" data-board-file>Download ${esc(unit.file)}.uf2</button></p>
<p class="no-runtime">Programs cannot run here yet, so the page cannot make the file yet.</p>
<p class="small" data-board-file-words role="status"></p>`)}
${unit.steps.map((text, i) => step(i + 2, `<p>${rich(text)}</p>`)).join('\n')}
${step(unit.steps.length + 2, `<p><strong>What you should see</strong></p>\n<p>${rich(unit.see)}</p>`, ' ready-see')}
</ol>
<figure class="ready-picture">${unit.picture.svg}
<figcaption>${rich(unit.picture.caption)}</figcaption></figure>
</div>
<h2>If it doesn’t work</h2>
${blocks(unit.trouble)}
<details>
<summary>The program in the file</summary>
<p>You do not need to read it. Its main file sets the LED’s bit with one store, and the rest is the given set-up.</p>
${plain(unit.program)}
</details>
<p class="small">The course has not tried this file on a real board yet.</p>
<script type="application/json" data-ready-data>${JSON.stringify({key: unit.key, file: unit.file, program: unit.program}).replace(/</g, '\\u003c')}</script>
</article>
<nav class="pager" aria-label="Lessons">${before ? `<a href="../${before.folder}/" rel="prev">Previous: ${esc(name(before))}</a>` : '<a href="../../">Contents</a>'}<a href="../${after.folder}/" rel="next">Next: ${esc(name(after))}</a></nav>`});
}

// A page that moved: it links on, and the browser goes there by itself. It names only where it goes. `to` is relative
// to the old page, and `up` leads from there to the root of the site.
export const movedPage = (course, {to, up, title}) => page(course, {title: `${title} · ${course.name}`, up, script: 'header.mjs',
  head: `<meta http-equiv="refresh" content="0; url=${esc(to)}">\n<meta name="robots" content="noindex">\n`, body: `<h1>This page has moved</h1>
<p><a class="button primary" href="${esc(to)}">Go to ${esc(title)}</a></p>`});

export function lessonPage(course, chapter, unit) {
  if (unit.ready) return readyLessonPage(course, chapter, unit);
  const all = units(chapter), at = all.indexOf(unit), before = unit.kind === 'practice' ? unit === chapter.second ? chapter.practice : chapter.task : all[at - 1], after = isTask(unit) ? chapter.practice : unit.kind === 'practice' ? unit === chapter.practice ? chapter.second : undefined : all[at + 1];
  const {question, fix, key} = unit, lesson = Boolean(question), threaded = Boolean(unit.threads || fix?.threads);
  const place = lesson ? `Lesson ${at + 1} of ${chapter.lessons.length}` : isTask(unit) ? 'Chapter task' : 'Optional';
  const button = action => action === 'run' ? `<button type="button" class="run-button${unit.action === 'run' ? ' primary' : ''}" data-run${unit.stepOnly ? ' hidden' : ''}>${unit.runTo ? esc(unit.runTo.label ?? `Run to line ${unit.runTo.line}`) : 'Run'}</button>` :
    threaded ? threadButtons(unit.threads ?? fix.threads) :
    `<button type="button" class="step-button${unit.action === 'step' ? ' primary' : ''}" data-step-button>Step</button>`;
  const order = unit.noStep ? ['run'] : unit.action === 'step' ? ['step', 'run'] : ['run', 'step'];
  const data = {key, machine: unit.machine, focus: unit.focus, hex: unit.hex, whole: unit.whole, memory: unit.memory, instructions: unit.instructions, inspect: unit.inspect, model: unit.model, vectors: unit.vectors, csrs: unit.csrs, threads: unit.threads, presses: unit.board?.presses, traps: unit.traps, pages: unit.pages, fix, registers: unit.registers, stepOnly: unit.stepOnly, action: unit.action, stepIn: unit.stepIn, runTo: unit.runTo, endless: unit.endless, ending: unit.ending, question: question && {line: question.line, file: question.file, until: question.until, none: question.none, choices: question.choices.map(({value, right, head, text}) => ({value, right, head, text}))}};
  // A practice page is the last one of its chapter.
  const following = course.chapters[course.chapters.indexOf(chapter) + 1];
  // From the task, the practice page is the next one. Who does not want it goes past it.
  const past = after?.kind === 'practice' && following ? `<a class="past" href="../../${following.folder}/">Or go on to Chapter ${following.number}</a>` : '';
  const next = after ? {href: `../${after.folder}/`, text: after.kind === 'practice' ? 'Next: more practice (optional)' : `Next: ${name(after)}`} : following ? {href: `../../${following.folder}/`, text: `Next: Chapter ${following.number}: ${following.title}`} : {href: '../', text: `Back to Chapter ${chapter.number}`};
  const step = (name, title, body) => `<li class="step" data-step="${name}">
<h2 class="step-title" id="step-${['read', 'run', 'why', 'fix'].indexOf(name) + 1}">${title}</h2>
<div class="step-body">
${body}
</div>
</li>`;
  const program = `<section class="${lesson ? 'lesson-card ' : ''}lesson-code" aria-label="Program">
<div class="bar">${caption(unit.program ?? unit.fix.program)}<button type="button" class="reset-button" data-reset hidden>Reset</button></div>
${editor(lesson ? unit.program : fix.program)}
${unit.note ? `<p class="edit-note" data-note>${rich(unit.note)}</p>\n` : ''}<p class="edit-note" data-storage role="status"></p>
</section>`;
  const run = runCard(unit, {order: order.map(button).join(''), sentence: lesson ? ' You can still read what this program does.' : '', check: !lesson});
  const ready = readyPage(course), card = boardCard(unit.board, unit.folder, ready && {...ready, href: `../../${ready.href}`});
  const done = `<div class="lesson-done" data-done hidden><p><strong>${lesson ? `Lesson ${unit.number} done.` : isTask(unit) ? 'Chapter task done.' : 'Done.'}</strong></p><a class="button primary" href="${next.href}">${esc(next.text)}</a>${past}${card}</div>`;
  const form = lesson ? `<div class="lesson-form is-steps${unit.stepIn ? ' steps-later' : ''}">
<ol class="steps">
${step('read', 'Read the program and guess', `${program}
<div class="lesson-predict">
<div id="question">${question.line ? `<p>${question.file ? `Line ${question.line} of <code>${question.file}</code>` : `Line ${question.line}`}:</p>
${plain(fileOf(unit.program, question.file).split('\n')[question.line - 1].trim())}
` : ''}<p class="lesson-question">${rich(question.text)}</p></div>
<fieldset class="lesson-choices" data-choices aria-labelledby="question">
${question.choices.map(choice).join('\n')}
</fieldset>
</div>`)}
${step('run', 'Run the program', `${unit.run ? `<p class="needs-runtime">${rich(unit.run)}</p>\n` : ''}${run}`)}
${step('why', unit.stepIn ? 'See how it happened' : 'What happened', `${unit.follow ? `<p class="needs-runtime" data-follow>${rich(unit.follow)}</p>\n` : ''}<div class="lesson-feedback" data-guess-feedback><strong>${rich(question.none.head)}</strong> ${rich(question.none.text)}</div>
<div class="lesson-explain${unit.stepIn ? ' whole-program' : ''}" data-explain>
${unit.stepIn ? '<h3>The program as a whole</h3>\n' : ''}${blocks(unit.why)}
<p class="takeaway"><strong>Remember:</strong> ${rich(unit.takeaway)}</p>
</div>
<details class="lesson-try needs-runtime" open>
<summary>Try a change (optional)</summary>
${blocks(unit.tries)}
</details>`)}
${step('fix', 'Fix a program and check it', `<section class="lesson-fix" data-fix-section aria-label="Fix a program">
<div data-fix-goal>
${blocks(fix.goal)}
</div>
${chapter.number === 1 && at === 0 ? '<p class="step-how needs-runtime">Change <code>program.s</code> and then choose Run and check.</p>\n' : ''}${LOOK_UP}
<div data-fix-source>${plain(fix.program)}</div>
<div class="lesson-feedback" data-fix-feedback role="status" hidden></div>
</section>
${done}`)}
</ol>
<p class="visually-hidden" data-announce role="status"></p>
</div>` : `<div class="lesson-form">
<div class="lesson-card">
<div data-fix-goal>
${blocks(fix.goal)}
</div>
${LOOK_UP}
${program}
</div>
<div class="lesson-card">
${run}
</div>
${done}
</div>`;
  return page(course, {title: `${name(unit)} · ${course.name}`, up: '../../', script: 'lesson.mjs', body: `<p class="place" id="place"><a href="../">Chapter ${chapter.number}: ${esc(chapter.title)}</a> <span>${place}</span></p>
<article data-lesson="${key}"${isTask(unit) ? ` data-parts="${all.map(part => part.key).join(' ')}"` : ''}>
<h1 aria-describedby="place">${esc(name(unit))}</h1>
<div class="intro">
${blocks(unit.intro)}
</div>
${ready ? seeFirst(unit, {...ready, href: `../../${ready.href}`}) : ''}${form}
${toPlayground('../../')}
<script type="application/json" data-lesson-data>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</article>
<nav class="pager" aria-label="Lessons">${before ? `<a href="../${before.folder}/" rel="prev">Previous: ${esc(name(before))}</a>` : '<a href="../../">Contents</a>'}<a href="${next.href}"${after ? ' rel="next"' : ''}>${esc(next.text)}</a>${past}</nav>`});
}

// A project: one program in steps. Without scripts every step is open, with the program after the last one.
export function projectPage(course, project) {
  const {key, steps, finished} = project, [first] = steps, up = '../../';
  // The first written chapter of a later part. A chapter of this part may not be written yet.
  const later = new Set(course.plan.slice(project.part + 1).flatMap(part => part.chapters.map(({folder}) => folder))), next = course.chapters.find(({folder}) => later.has(folder));
  const more = (summary, body) => `<details class="step-more"><summary>${summary}</summary>${body}</details>`;
  const onward = next ? {href: `${up}${next.folder}/`, text: `Go on to Chapter ${next.number}: ${next.title}`} : {href: up, text: 'Back to the contents'};
  const step = ({title, fix, help, outline}, i) => `<li class="step">
<h2 class="step-title" id="step-${i + 1}"><button type="button" aria-expanded="true" aria-controls="project-step-${i + 1}"><span class="step-name">${esc(title)}</span> <span class="step-result"></span></button></h2>
<div class="step-body" id="project-step-${i + 1}">
<div class="project-text">
${blocks(fix.goal)}
${help.map((text, n) => more(`Hint ${n + 1}`, `<p>${rich(text)}</p>`)).join('\n')}
${more('Show an outline', `<p>Each line is one thing to do. Write your own instructions for it.</p>${bullets(outline)}`)}
</div>
</div>
</li>`;
  // The names in the registers' box change with the step, so the page gives it those of the first one.
  // A project of threads has a Step button for each thread, and a box of registers for each in place of one box.
  const threads = steps.find(({fix}) => fix.threads)?.fix.threads, stepButtons = threads ? threadButtons(threads) : '<button type="button" class="step-button" data-step-button>Step</button>';
  const run = runCard({registers: first.registers, memory: project.memory, threads, vectors: steps.some(({fix}) => fix.vectors), instructions: steps.some(({fix}) => fix.instructions), model: steps.some(({model}) => model), board: project.board, csrs: steps.some(({csrs}) => csrs)}, {order: `<button type="button" class="run-button primary" data-run>Run and check</button>${stepButtons}`, sentence: ' You can still read the steps.'});
  return page(course, {title: `Project: ${project.title} · ${course.name}`, up, script: 'project.mjs', body: `<p class="place" id="place"><a href="${up}">Contents</a> <span>Part ${project.part + 1}: ${esc(course.plan[project.part].title)}</span></p>
<article data-lesson="${key}">
<h1 aria-describedby="place">Project: ${esc(project.title)}</h1>
<div class="intro">
${blocks(project.intro)}
</div>
<h2>What your finished program can do</h2>
<div class="intro">
<p>${rich(finished.text)}</p>
${blocks([{table: finished.table}])}
</div>
<ol class="steps project-steps">
${steps.map(step).join('\n')}
</ol>
<div class="project-bench" data-project-bench>
<div>
${LOOK_UP}
<section class="lesson-code" aria-label="Program">
<div class="bar">${caption(first.fix.program)}<button type="button" class="reset-button" data-reset hidden>Undo this step</button></div>
${editor(first.fix.program)}
<p class="edit-note" data-storage role="status"></p>
</section>
</div>
<div>
${run}
<div class="lesson-feedback" data-fix-feedback role="status" hidden></div>
<p class="project-next"><button type="button" class="button primary" data-next-step hidden>Go to step 2</button></p>
</div>
<div class="lesson-done" data-done hidden><p><strong>Project done.</strong></p><a class="button primary" href="${onward.href}">${esc(onward.text)}</a>${boardCard(project.board, project.id, readyPage(course) && {...readyPage(course), href: `${up}${readyPage(course).href}`})}</div>
</div>
<script type="application/json" data-lesson-data>${JSON.stringify({key, machine: project.machine, memory: project.memory, steps: steps.map(({registers, model, presses, csrs, fix}) => ({registers, model, presses, csrs, fix}))}).replace(/</g, '\\u003c')}</script>
</article>
<nav class="pager" aria-label="Lessons"><a href="${up}">Contents</a><a href="${onward.href}">${esc(onward.text)}</a></nav>`});
}

export const extraPage = (course, chapter, extra) => page(course, {title: `${extra.title} · ${course.name}`, up: '../../', script: 'download.mjs', body: `<p class="place"><a href="../">Chapter ${chapter.number}: ${esc(chapter.title)}</a> <span>Optional</span></p>
<h1>${esc(extra.title)}</h1>
${blocks(extra.intro)}
<h2>Get the program</h2>
<p>${rich(extra.download.text)} Save the file with the name below.</p>
${plain(extra.download.file)}
<pre class="code-block" tabindex="0" data-program data-from="${extra.download.from}" data-file="${esc(extra.download.file)}"><code>${esc(extra.download.program)}</code></pre>
<p><button type="button" data-download hidden>Download the file</button></p>
${toPlayground('../../')}
<p class="needs-runtime">${rich(extra.download.more)}</p>
${extra.parts.map(part => `${part.title ? `<h2>${esc(part.title)}</h2>\n` : ''}${blocks(part.text)}
${plain(part.code)}`).join('\n')}
<nav class="pager" aria-label="Lessons"><a href="../">Back to Chapter ${chapter.number}</a></nav>`});

// Every program on this page is the learner's own. The challenges are here whole, so they can be read without scripts.
export function playgroundPage(course) {
  const {playground: play} = course, lessons = Object.fromEntries(course.chapters.flatMap(chapter => [...chapter.lessons, chapter.task, chapter.practice, chapter.second].filter(Boolean).map(unit => {
    const title = isTask(unit) ? `Chapter ${chapter.number} task` : unit.kind === 'lesson' ? `Lesson ${unit.number}` : `Chapter ${chapter.number} more practice`;
    return [unit.key, {title, name: title[0].toLowerCase() + title.slice(1), href: `../${chapter.folder}/${unit.folder}/`, ...(unit.kind !== 'lesson' && {asks: true}), ...(unit.machine && {machine: unit.machine})}];
  })));
  // The words that go along with a program from a task, a practice page or a lesson's last step.
  const brought = course.chapters.flatMap(chapter => [...chapter.lessons, chapter.task, chapter.practice, chapter.second].filter(unit => unit?.fix)).map(unit => {
    const {title, name, href} = lessons[unit.key];
    // A task's first paragraphs may say what it needs. A lesson's belong to its example.
    const lesson = unit.kind === 'lesson', words = [...lesson ? [] : unit.intro, ...unit.fix.goal.slice(0, unit.fix.along)];
    const page = lesson ? `the last step of <a href="${href}">Lesson ${unit.number}</a>` : `the <a href="${href}">${unit.kind === 'practice' ? `practice page of ${name.replace(' more practice', '')}` : name}</a>`;
    return `<template id="goal-${unit.key}"><h2>${esc(title)}</h2>\n${blocks(words)}\n<p class="small">This page runs your program and does not check it${unit.memory ? ', and it does not show memory' : ''}. To check the program, copy it to ${page}.</p></template>`;
  });
  const run = runCard({registers: ['named'], output: true, status: true}, {check: true, sentence: ' You can read the challenges.',
    extra: '<p class="onward"><button type="button" class="primary" data-next hidden>Next challenge</button></p>\n',
    order: '<button type="button" class="run-button primary" data-run>Run</button><button type="button" class="step-button" data-step-button>Step</button>'});
  const goal = ({fix}) => blocks(fix.goal);
  return page(course, {title: `${play.title} · ${course.name}`, up: '../', script: 'playground.mjs', body: `<p class="place"><a href="../">Contents</a> <span class="needs-runtime" data-back hidden><a href="../"></a></span></p>
<h1>${esc(play.title)}</h1>
<p class="lead">${rich(play.lead)}</p>
<div class="play" data-playground>
<div class="play-file needs-runtime"><label for="programs">Program</label> <select id="programs" data-programs></select><button type="button" data-new>New</button></div>
<section class="play-goal needs-runtime" data-goal tabindex="-1" aria-label="What the program should do" hidden></section>
<div class="play-card play-code needs-runtime">
<section class="lesson-code" aria-label="Program">
<div class="bar"><label for="program">program.s</label><button type="button" class="reset-button" data-reset hidden>Reset</button></div>
${editor(play.blank)}
<p class="edit-note" data-storage role="status"></p>
</section>
</div>
<div class="play-card play-run">
${run}
</div>
<div class="play-keep needs-runtime">
<div class="controls"><button type="button" data-rename>Rename</button><button type="button" data-download>Download</button><button type="button" data-delete>Delete</button></div>
<form class="controls" data-name-form hidden><label for="name">Name</label><input id="name" data-name maxlength="40" autocomplete="off"><button type="submit">Keep this name</button></form>
</div>
</div>
<h2>Challenges</h2>
<p>All the challenges need only what Chapter 1 teaches, and you can start with any challenge.</p>
<ul class="lessons">
${play.challenges.map(item => `<li class="challenge" data-challenge="${item.id}"><span class="tick" aria-hidden="true"></span><span class="challenge-what"><strong>${esc(item.title)}</strong> <span class="objective">${rich(item.objective)}</span></span><span class="state" data-state></span><button type="button" class="needs-runtime">Open<span class="visually-hidden"> ${esc(item.title)}</span></button></li>`).join('\n')}
</ul>
<div class="no-runtime">
${play.challenges.map(item => `<h3>${esc(item.title)}</h3>\n${goal(item)}\n${plain(item.fix.program)}`).join('\n')}
</div>
<h2>What the playground can do</h2>
<p>The playground can:</p>
${bullets(play.can)}
<p>The playground cannot do these things yet:</p>
${bullets(play.cannot)}
${play.challenges.map(item => `<template id="${item.id}"><h2>${esc(item.title)}</h2>\n${goal(item)}</template>`).join('\n')}
${brought.join('\n')}
<script type="application/json" data-playground-data>${JSON.stringify({blank: play.blank, lessons, challenges: play.challenges.map(({id, title, fix}) => ({id, title, fix}))}).replace(/</g, '\\u003c')}</script>`});
}
