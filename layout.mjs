// SPDX-License-Identifier: MIT
// Turns the content into pages. This layout is a stand-in: every step is open. The
// shared step-by-step layout takes its place when it is ready. The names step,
// data-step, lesson-code and lesson-run are already that layout's names.
const esc = text => String(text).replace(/[&<>"]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[char]));
// Text with `code` in it.
const rich = text => text.split('`').map((part, i) => i % 2 ? `<code>${esc(part)}</code>` : esc(part)).join('');
const plain = text => `<pre class="plain" tabindex="0"><code>${esc(text)}</code></pre>`;
const bullets = lines => `<ul>\n${lines.map(line => `<li>${rich(line)}</li>`).join('\n')}\n</ul>`;
const blocks = items => items.map(item => typeof item === 'string' ? `<p>${rich(item)}</p>` : item.list ? bullets(item.list) : plain(item.code)).join('\n');
// Both warnings stand once on every page that a program can start from, and on the home page.
const WARNINGS = '<p class="small" data-warnings>Use trusted code only. Keep secrets out of the programs you run.</p>';
const units = chapter => [...chapter.lessons, chapter.task].filter(Boolean);
const isTask = unit => unit.id.endsWith('.task');
const name = unit => isTask(unit) ? `Chapter task: ${unit.title}` : unit.question ? `${unit.id} ${unit.title}` : `More practice: ${unit.title}`;

function page(course, {title, up, body, script}) {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${esc(title)}</title>
<link rel="icon" href="${up}app/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}app/course.css">
<script src="${up}app/theme.js"></script>
<script type="module" src="${up}app/${script}"></script>
<a class="skip" href="#main">Skip to the content</a>
<!-- The shared header takes this header's place, with Settings, when the course has a runtime. -->
<header class="site-header">
<a class="brand" href="${up || './'}"><span aria-hidden="true">${esc(course.mark)}</span> <span class="brand-name">${esc(course.name)}</span></a>
<div class="header-actions"><button type="button" data-theme-button hidden>Theme</button><a href="#source-and-licences">Source and licences</a></div>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer>
<section id="source-and-licences" tabindex="-1" aria-labelledby="source-title">
<h2 id="source-title">Source and licences</h2>
<p>You may use, change and share this course under the <a href="${up}LICENSE.txt">MIT licence</a>. Its source is in the <a href="${course.repository}">course repository</a>.</p>
<p><a href="https://github.com/snowch-labs/course-and-lab-shared/blob/main/docs/licence-compliance-and-remediation.md#report-a-concern">Report a licence concern</a></p>
</section>
</footer>
</html>
`;
}

const list = (chapter, base) => `<ol class="lessons">
${units(chapter).map(unit => `<li data-lesson="${unit.id}"><a href="${base}${unit.folder}/"><span class="tick" aria-hidden="true"></span><span class="n">${isTask(unit) ? 'Task' : unit.id}</span><span class="what"><span class="name">${esc(unit.title)}</span> <span class="objective">${rich(unit.objective)}</span></span><span class="state" data-state></span></a></li>`).join('\n')}
</ol>
<ul class="extras">
${[[chapter.practice, 'More practice: '], [chapter.extra, '']].filter(([unit]) => unit).map(([unit, before]) => `<li><a href="${base}${unit.folder}/">${before}${esc(unit.title)}</a> <span class="objective">${rich(unit.objective)}</span></li>`).join('\n')}
</ul>`;

export function homePage(course) {
  const first = course.chapters[0], start = first.lessons[0];
  return page(course, {title: `${course.heading} · ${course.name}`, up: '', script: 'home.mjs', body: `<h1>${esc(course.heading)}</h1>
<p class="lead">${rich(course.lead)}</p>
<ul class="facts">
${course.facts.map(fact => `<li>${esc(fact)}</li>`).join('\n')}
</ul>
<p class="notice no-runtime">This course is being built. You can read the lessons, but programs cannot run here yet.</p>
<section class="card next" aria-labelledby="next-label" data-next>
<div><p class="eyebrow" id="next-label" data-next-label>Start</p>
<p class="next-title" data-next-title>${esc(name(start))}</p>
<p class="small" data-next-progress>Your progress is kept in this browser.</p></div>
<a class="button" href="${first.folder}/${start.folder}/" aria-label="Start: ${esc(name(start))}" data-next-link>Start</a>
</section>
${WARNINGS}
<h2>Contents</h2>
${course.chapters.map(chapter => `<section class="chapter" aria-labelledby="chapter-${chapter.number}">
<p class="eyebrow">Chapter ${chapter.number}</p>
<h3 id="chapter-${chapter.number}"><a href="${chapter.folder}/">${esc(chapter.title)}</a></h3>
<p>${rich(chapter.summary)}</p>
${list(chapter, `${chapter.folder}/`)}
</section>`).join('\n')}
<p>More chapters are on the way.</p>
<h2>What you will learn</h2>
<p>${rich(course.goal.text)}</p>
${bullets(course.goal.list)}
<p>${rich(course.goal.plan)}</p>`});
}

export const chapterPage = (course, chapter) => page(course, {title: `Chapter ${chapter.number}: ${chapter.title} · ${course.name}`, up: '../', script: 'home.mjs', body: `<p class="place"><a href="../">Contents</a></p>
<h1>Chapter ${chapter.number}: ${esc(chapter.title)}</h1>
<p class="lead">${rich(chapter.lead)}</p>
<p class="notice no-runtime">Programs cannot run here yet. You can read the lessons.</p>
${list(chapter, '')}`});

function editor(source) {
  const rows = source.replace(/\n$/, '').split('\n').length;
  return `<div class="editor"><div class="marker" data-marker hidden></div><pre class="numbers" data-numbers aria-hidden="true">${Array.from({length: rows}, (_, i) => i + 1).join('\n')}</pre>
<textarea id="program" data-code wrap="off" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" rows="${rows}">
${esc(source)}</textarea></div>`;
}

function choice({value, label, output}) {
  const shown = output !== undefined ? `<code class="shown">${esc(output)}</code>` : `<span>${rich(label ?? value)}</span>`;
  return `<label class="choice"><input type="radio" name="guess" value="${esc(value)}" autocomplete="off">${/^[A-Z]$/.test(value) ? `<span class="letter">${value}</span>` : ''}${shown}</label>`;
}

export function lessonPage(course, chapter, unit) {
  const all = units(chapter), at = all.indexOf(unit), before = all[at - 1], after = at < 0 ? undefined : all[at + 1];
  const {question, fix, id} = unit, lesson = Boolean(question);
  const place = lesson ? `Lesson ${at + 1} of ${chapter.lessons.length}` : isTask(unit) ? 'Chapter task' : 'Optional';
  const button = action => action === 'run' ? `<button type="button" data-run${unit.action === 'run' ? ' class="primary"' : ''}>Run</button>` :
    `<button type="button" data-step-button${unit.action === 'step' ? ' class="primary"' : ''}>Step</button>`;
  const order = unit.noStep ? ['run'] : unit.action === 'step' ? ['step', 'run'] : ['run', 'step'];
  const data = {id, fix, registers: unit.registers, question: question && {line: question.line, none: question.none, choices: question.choices.map(({value, right, head, text}) => ({value, right, head, text}))}};
  const next = after ? {href: `../${after.folder}/`, text: `Next: ${name(after)}`} : {href: '../', text: `Back to Chapter ${chapter.number}`};
  const steps = [];
  if (lesson) steps.push(`<li class="step" data-step="read">
<h2>What do you think?</h2>
<div id="question">${question.line ? `<p>Line ${question.line}:</p>
${plain(unit.program.split('\n')[question.line - 1].trim())}
` : ''}<p class="question">${rich(question.text)}</p></div>
<fieldset data-choices aria-labelledby="question">
${question.choices.map(choice).join('\n')}
</fieldset>
<p class="small">A guess is optional.</p>
</li>`);
  steps.push(`<li class="step lesson-run" data-step="run">
<h2>${lesson ? 'Run it' : 'Run and check'}</h2>
<p class="no-runtime">Programs cannot run here yet. The part that runs them is still being made.${lesson ? ' You can read below what this one does.' : ''}</p>
<div class="needs-runtime">
${unit.run ? `<p data-how>${rich(unit.run)}</p>\n` : ''}<div class="controls">${order.map(button).join('')}<button type="button" data-restart hidden>Start again</button><button type="button" data-stop hidden>Stop</button></div>
<p class="status" data-status role="status"></p>
<div class="problem" data-problem hidden></div>
<div class="feedback" data-fix-feedback role="status" hidden></div>
${unit.registers.length ? `<h3 id="registers-title">Registers</h3>
<dl class="registers" data-registers aria-labelledby="registers-title"></dl>
<p class="small" data-others hidden></p>
` : ''}<div data-output-box${unit.output ? '' : ' hidden'}><h3 id="output-title">Output</h3>
<pre class="output" data-output tabindex="0" aria-labelledby="output-title"></pre></div>
${unit.status ? '<p>Exit status: <strong data-exit-value>none yet</strong></p>\n' : ''}</div>
${WARNINGS}
</li>`);
  if (lesson) steps.push(`<li class="step" data-step="why">
<h2>What happened</h2>
<p class="needs-runtime" data-wait>Run the program as it was given. Then the answer is here.</p>
<div data-explain>
<div class="feedback" data-guess-feedback><strong>${rich(question.none.head)}</strong> ${rich(question.none.text)}</div>
${blocks(unit.why)}
<div class="needs-runtime"><h3>Try it</h3>
${blocks(unit.tries)}
</div>
<p class="takeaway"><strong>Remember:</strong> ${rich(unit.takeaway)}</p>
</div>
</li>`, `<li class="step" data-step="fix">
<h2>Fix a program</h2>
<div data-fix-goal>
${blocks(fix.goal)}
</div>
<details class="no-runtime"><summary>The program to fix</summary>
${plain(fix.program)}
</details>
<div class="controls needs-runtime"><button type="button" data-fix-open>Open this program</button><button type="button" data-fix-back hidden>Back to the example</button></div>
</li>`);
  return page(course, {title: `${name(unit)} · ${course.name}`, up: '../../', script: 'lesson.mjs', body: `<p class="place" id="place"><a href="../">Chapter ${chapter.number}: ${esc(chapter.title)}</a> <span>${place}</span></p>
<article data-lesson="${id}" data-mode="${lesson ? 'example' : 'fix'}">
<h1 aria-describedby="place">${esc(name(unit))}</h1>
<div class="intro" data-intro>
${blocks(unit.intro)}
</div>
<div class="lesson-form">
<section class="card lesson-code" data-code-card tabindex="-1" aria-label="Program">
<div class="goal" data-goal${lesson ? ' hidden' : ''}>${lesson ? '' : `\n${blocks(fix.goal)}\n`}</div>
<div class="bar"><label for="program">program.s</label><button type="button" data-reset hidden>Reset</button></div>
${editor(lesson ? unit.program : fix.program)}
${unit.note ? `<p class="small" data-note>${rich(unit.note)}</p>\n` : ''}<p class="small" data-storage role="status"></p>
</section>
<ol class="steps">
${steps.join('\n')}
</ol>
<div class="done" data-done hidden><p><strong>${lesson ? `Lesson ${id} done.` : isTask(unit) ? 'Chapter task done.' : 'Done.'}</strong></p><a class="button" href="${next.href}">${esc(next.text)}</a></div>
</div>
<script type="application/json" data-lesson-data>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</article>
<nav class="pager" aria-label="Lessons">${before ? `<a href="../${before.folder}/" rel="prev">Previous: ${esc(name(before))}</a>` : '<a href="../../">Contents</a>'}<a href="${next.href}"${after ? ' rel="next"' : ''}>${esc(next.text)}</a></nav>`});
}

export const extraPage = (course, chapter, extra) => page(course, {title: `${extra.title} · ${course.name}`, up: '../../', script: 'download.mjs', body: `<p class="place"><a href="../">Chapter ${chapter.number}: ${esc(chapter.title)}</a> <span>Optional</span></p>
<h1>${esc(extra.title)}</h1>
${blocks(extra.intro)}
<h2>Get the program</h2>
<p>${rich(extra.download.text)} Save it with the file name below.</p>
${plain(extra.download.file)}
<pre class="plain" tabindex="0" data-program data-from="${extra.download.from}" data-file="${esc(extra.download.file)}"><code>${esc(extra.download.program)}</code></pre>
<p><button type="button" data-download hidden>Download the file</button></p>
${extra.parts.map(part => `${part.title ? `<h2>${esc(part.title)}</h2>\n` : ''}${blocks(part.text)}
${plain(part.code)}`).join('\n')}
<nav class="pager" aria-label="Lessons"><a href="../">Back to Chapter ${chapter.number}</a></nav>`});
