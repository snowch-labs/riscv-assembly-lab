// SPDX-License-Identifier: MIT
// The pages in a real browser, with and without a runtime.
//   node tests/browser.cjs           without a runtime
//   RISCV_RELEASE=DIR node tests/browser.cjs    both. DIR is as in serve.mjs
//   HOSTED=ADDRESS node tests/browser.cjs       the published site
// Playwright is found through NODE_PATH. CHROMIUM names the browser, and SHOTS=DIR
// saves pictures.
const assert = require('node:assert/strict');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');

const root = path.dirname(__dirname), release = process.env.RISCV_RELEASE, hosted = process.env.HOSTED, shots = process.env.SHOTS;
const PORT = Number(process.env.PORT ?? 8351), WIDTHS = [320, 390, 820, 1280];
const height = width => width < 600 ? 844 : width === 820 ? 1180 : 800;
const servers = [];
async function serve(port, args = []) {
  const child = spawn(process.execPath, [path.join(root, 'serve.mjs'), '--port', String(port), ...args], {stdio: ['ignore', 'pipe', 'inherit']});
  servers.push(child);
  await new Promise((done, fail) => { child.stdout.once('data', done); child.once('exit', code => fail(Error(`serve.mjs ended: ${code}`))); });
  return `http://127.0.0.1:${port}/riscv-assembly-lab/`;
}
let failed = 0, browser, restarts = 0;
const launch = async () => { browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox']}); };
// ONLY=words runs only the checks with these words in their name.
async function check(name, task) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  for (let again = false; ; again = true) {
    try {
      await task();
      console.log(`ok   ${name}`);
      const left = browser.contexts().length;
      if (left) console.log(`note ${name}: left ${left} window${left > 1 ? 's' : ''} open`);
      return;
    } catch (error) {
      // When the browser itself has closed, the check runs once more in a new one, and only that try counts.
      // Playwright may hear of the closing a moment after the error, and the error does not always say so.
      if (browser.isConnected()) await new Promise(done => { const stop = () => { clearTimeout(wait); browser.off('disconnected', stop); done(); }, wait = setTimeout(stop, 2000); browser.on('disconnected', stop); });
      const closed = !browser.isConnected();
      if (closed) { restarts++; console.log(`note the browser closed during "${name}": ${String(error?.message ?? error).split('\n')[0]}`); }
      const fresh = closed && await launch().then(() => true, start => { console.log(`note no new browser started: ${String(start?.message ?? start).split('\n')[0]}`); return false; });
      if (fresh && !again) { console.log(`note "${name}" runs again in a new browser`); continue; }
      failed++; console.log(`FAIL ${name}\n     ${String(error?.stack ?? error).split('\n').slice(0, 16).join('\n     ')}`);
      if (closed && !fresh) throw Error('the suite stops: no browser to go on with');
      return;
    } finally {
      // A check that stops early does not reach its context.close(). Each window it leaves keeps a renderer and,
      // after a run, a machine: about 330 MB, for the rest of the suite.
      await Promise.all(browser.contexts().map(context => context.close().catch(() => {})));
    }
  }
}
// The editor of a program of several files shows one file. Its value in the page is the whole program, with a
// line #file before each file. Playwright reads and fills the field from a world of its own, which sees one file.
const code = page => page.evaluate(() => document.querySelector('[data-code]').value);
// A program with the changes of an answer: [[from, to], ...].
const changed = (source, change) => change.reduce((text, [from, to]) => { assert.ok(text.includes(from), from); return text.replace(from, () => to); }, source);
const write = (page, text) => page.evaluate(text => { const field = document.querySelector('[data-code]'); field.focus(); field.value = text; field.dispatchEvent(new Event('input', {bubbles: true})); }, text);
const contrast = () => {
  const parse = text => (text.match(/[\d.]+/g) ?? []).map(Number), found = [];
  const light = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  for (const node of document.querySelectorAll('body *')) {
    if (!node.checkVisibility() || node.getClientRects()[0]?.width <= 1 || ![...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim())) continue;
    let under = node, back;
    for (; under; under = under.parentElement) { back = parse(getComputedStyle(under).backgroundColor); if (back[3] !== 0 && back.length) break; }
    if (!under) back = parse(getComputedStyle(document.documentElement).backgroundColor);
    const style = getComputedStyle(node), [a, b] = [light(parse(style.color)), light(back)].sort((x, y) => y - x), ratio = (a + .05) / (b + .05);
    if (ratio < 4.5) found.push(`${node.tagName}.${node.className} ${ratio.toFixed(2)} ${node.textContent.trim().slice(0, 30)}`);
  }
  return found;
};
const layout = () => {
  const wide = document.documentElement.scrollWidth - innerWidth, small = [];
  for (const node of document.querySelectorAll('button, select, a.button, .pager a, .place a, .lessons a, .home-rows a, .lesson-choice, .brand, .header-actions a, .extras a, [data-to-playground], summary')) {
    if (!node.checkVisibility()) continue;
    const box = node.getBoundingClientRect();
    if (box.height < 43.5 || box.width < 43.5) small.push(`${node.textContent.trim().slice(0, 25)} ${box.width.toFixed()}x${box.height.toFixed()}`);
  }
  const header = document.querySelector('.site-header'), middles = [...header.querySelectorAll('a, button')].filter(node => node.checkVisibility()).map(node => { const box = node.getBoundingClientRect(); return (box.top + box.bottom) / 2; }), rows = Math.max(...middles) - Math.min(...middles) < 8 ? 1 : 2;
  const ids = [...document.querySelectorAll('[id]')].map(node => node.id), twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  const unnamed = [...document.querySelectorAll('button, a, input, select, textarea')].filter(node => node.checkVisibility() && !(node.getAttribute('aria-label') || node.textContent.trim() || node.labels?.length)).length;
  return {wide, small, twice, unnamed, rows};
};

(async () => {
  const {COURSE} = await import('../content/course.mjs');
  const chapter = COURSE.chapters[0], units = COURSE.chapters.flatMap(item => [...item.lessons.filter(unit => !unit.ready), item.task, item.practice, item.second].filter(Boolean));
  const pages = ['', `${COURSE.how.folder}/`, ...COURSE.chapters.map(item => `${item.folder}/`), ...units.map(unit => `${unit.key}/`), ...COURSE.chapters.flatMap(item => item.lessons.filter(unit => unit.ready)).map(unit => `${unit.key}/`), `${chapter.extra.key}/`, ...COURSE.projects.map(project => `${project.key}/`), 'playground/'];
  await launch();
  const plain = hosted ?? await serve(PORT), live = hosted ?? (release ? await serve(PORT + 1, ['--release', release]) : null);
  if (!live) console.log('skip everything that runs a program: RISCV_RELEASE is not set');
  // The introduction to the code runner covers the page at the first run. Only the check of it sees it.
  const open = async (base, {intro = false, ...options} = {}) => {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, reducedMotion: 'reduce', ...options});
    if (!intro) await context.addInitScript(() => { try { localStorage.setItem('riscv-assembly-lab:code-runner-intro:1', '1'); } catch { /* Not a page. */ } });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', reply => { if (reply.status() >= 400) errors.push(`${reply.status()} ${reply.url()}`); });
    const go = async address => {
      const reply = await page.goto(base + address, {waitUntil: 'networkidle'});
      if (reply && reply.status() >= 400) throw new Error(`${address} answered ${reply.status()}`);
      // A page that does not start says why, so that a failure on the live site explains itself.
      if (await page.locator('[data-lesson-data]').count()) await page.waitForSelector('article[data-ready]').catch(() => { throw new Error(`${address} did not start: ${errors.join(' | ') || 'the page has no error'}`); });
      if (/playground/.test(address)) await page.waitForSelector('[data-playground][data-ready]');
    };
    return {page, context, errors, go};
  };
  const settled = page => page.waitForFunction(() => document.querySelector('[data-run]').getAttribute('aria-disabled') !== 'true');
  const press = async (page, name) => { await page.click(`[data-${name}]`); await settled(page); };
  const text = (page, name) => page.locator(`[data-${name}]`).innerText();
  // How many lessons of this lesson's chapter are done, as its row on the home page says. The part may be closed, and the learner opens it.
  const homeCount = async (page, key) => {
    const [folder] = key.split('/'), item = page.locator(`[data-chapter="${folder}"]`), part = page.locator('main > details.home-part').filter({has: item});
    if (!await part.evaluate(node => node.open)) await part.locator('summary').first().click();
    assert.ok(await item.isVisible(), `the chapter of ${key} is on the home page`);
    const words = await item.locator('[data-state]').innerText(), {lessons} = COURSE.chapters.find(chapter => chapter.folder === folder);
    if (words === '') return 0;
    if (words === 'Done') return lessons.length + 1;
    assert.match(words, new RegExp(`^\\d+ of ${lessons.length + 1} done$`));
    return parseInt(words);
  };
  // Runs the example to its end. Some lessons have only Step for that.
  const through = async page => {
    if (await page.locator('[data-run]').isVisible()) return press(page, 'run');
    do await press(page, 'step-button'); while (!/ended/.test(await text(page, 'status')));
  };

  for (const [kind, base] of [['no runtime', plain], ['runtime', live]].filter(([, base]) => base)) for (const theme of ['light', 'dark']) {
    await check(`every page, ${kind}, ${theme}: fits ${WIDTHS.join(', ')} px, targets, contrast, names`, async () => {
      const {page, context, errors, go} = await open(base, {colorScheme: theme});
      for (const address of pages) {
        await go(address);
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          // The page hears of a new width a moment later.
          await page.waitForFunction(() => { const form = document.querySelector('[data-current]'); return !form || form.classList.contains('is-wide') === matchMedia('(min-width: 48rem)').matches; });
          const {wide, small, twice, unnamed, rows} = await page.evaluate(layout);
          assert.ok(wide <= 0, `${address} at ${width}: ${wide} px too wide`);
          assert.deepEqual([small, twice, unnamed], [[], [], 0], `${address} at ${width}`);
          assert.equal(rows, 1, `${address} at ${width}: the header takes ${rows} rows`);
          const code = page.locator('[data-code]');
          if (await code.count()) {
            assert.ok(await code.evaluate(node => node.scrollWidth <= node.clientWidth), `${address} at ${width}: a program line is cut`);
            if (width >= 390) assert.ok(await code.evaluate(node => parseFloat(getComputedStyle(node).fontSize)) >= (width < 768 ? 16 : 14), `${address} at ${width}: small print`);
          }
        }
        assert.deepEqual(await page.evaluate(contrast), [], address);
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
  }

  await check('a finished lesson of each part counts on the home page, and has its mark on the page of its chapter', async () => {
    for (const width of [390, 1280]) for (const part of COURSE.plan) {
      const first = COURSE.chapters.find(item => part.chapters.some(({folder}) => folder === item.folder));
      if (!first) continue;
      const {page, context, errors, go} = await open(plain, {viewport: {width, height: 844}}), [done, other] = first.lessons;
      await go('');
      await page.evaluate(key => localStorage.setItem(`riscv-assembly:lesson:${key}`, '{"done":true}'), done.key);
      await go('');
      assert.equal(await homeCount(page, done.key), 1, `${done.key} at ${width} px`);
      await page.click(`main [data-chapter="${first.folder}"]`); await page.waitForSelector('li[data-lesson].is-done');
      assert.deepEqual(await page.locator('li[data-lesson] [data-state]').evaluateAll(all => all.slice(0, 3).map(node => node.textContent)), ['Done', 'Next', ''], `${other.key} at ${width} px`);
      assert.deepEqual(errors, []);
      await context.close();
    }
  });
  await check('a project has its own row on the home page, and does not count in the course', async () => {
    const {page, context, errors, go} = await open(plain), [project] = COURSE.projects, state = page.locator(`[data-project="${project.key}"] [data-state]`);
    const card = async () => [await text(page, 'next-progress'), await text(page, 'next-title')];
    await go('');
    const before = await card();
    assert.equal(await state.innerText(), 'Optional');
    for (const [record, words] of [[{stage: 0, passed: 'x'}, '1 step done'], [{stage: 2}, '2 steps done'], [{stage: 4, passed: 'x', done: true}, 'Done']]) {
      await page.evaluate(([key, record]) => localStorage.setItem(`riscv-assembly:lesson:${key}`, JSON.stringify(record)), [project.key, record]);
      await go('');
      assert.equal(await state.innerText(), words);
      assert.deepEqual(await card(), before);
    }
    assert.deepEqual(errors, []);
    await context.close();
  });
  await check('the home page opens the part where the learner is, and Tab goes past planned chapters', async () => {
    const {page, context, errors, go} = await open(plain);
    const opened = () => page.locator('main > details.home-part').evaluateAll(all => all.map(part => part.open));
    await go('');
    const rows = COURSE.plan.length, closed = Array(rows - 1).fill(false);
    assert.deepEqual(await opened(), [true, ...closed]);
    // Chapters stand here and lessons do not. The page of the chapter has them.
    assert.deepEqual(await page.locator('main .home-rows a').evaluateAll(all => all.map(link => link.getAttribute('href'))), COURSE.plan.flatMap((part, i) => [...COURSE.chapters.filter(({folder}) => part.chapters.some(item => item.folder === folder)), ...COURSE.projects.filter(project => project.part === i).map(({key}) => ({folder: key}))]).map(({folder}) => `${folder}/`));
    assert.equal(await page.locator('main li[data-lesson]').count(), 0);
    assert.equal(await page.locator('main .home-rows li:not(:has(a))').count(), COURSE.plan.flatMap(part => part.chapters).length - COURSE.chapters.length);
    assert.equal(await page.locator('main .home-rows li:not(:has(a))').locator('button, input, [tabindex], [role]').count(), 0);
    // Every part is in one list, also the parts with nothing to read yet.
    const last = page.locator('main > details.home-part').last();
    await last.locator('summary').click();
    assert.match(await last.ariaSnapshot(), /Chapter 23[^]*Your programs on a real board/);
    await page.locator('main details.home-part').evaluateAll(all => all.forEach(part => { part.open = true; }));
    // A part with a chapter that is not written yet says that it is planned.
    const waiting = COURSE.plan.findIndex(part => part.chapters.some(({folder}) => !COURSE.chapters.some(item => item.folder === folder)));
    if (waiting >= 0) assert.match(await page.locator('main > details.home-part').nth(waiting).ariaSnapshot(), /Planned/);
    for (const width of [320, 390, 1024]) {
      await page.setViewportSize({width, height: 800});
      const {wide, small, twice, unnamed} = await page.evaluate(layout);
      assert.deepEqual([wide, small, twice, unnamed, await page.evaluate(contrast)], [0, [], [], 0, []], `every part open at ${width}`);
    }
    // From the last thing to choose in the part before, Tab goes past the planned chapters to the last part.
    const before = page.locator('main details.home-part').nth(await page.locator('main details.home-part').count() - 2), links = before.locator('a');
    await (await links.count() ? links.last() : before.locator('summary')).focus();
    await page.keyboard.press('Tab');
    assert.ok(await last.locator('summary').evaluate(node => node === document.activeElement));
    // The second part, when every lesson of the first is done.
    const store = chapters => page.evaluate(keys => keys.forEach(key => localStorage.setItem(`riscv-assembly:lesson:${key}`, '{"done":true}')), chapters.flatMap(item => [...item.lessons, item.task]).map(unit => unit.key));
    await store(COURSE.chapters.filter(item => COURSE.plan[0].chapters.some(({folder}) => folder === item.folder)));
    await go('');
    assert.deepEqual(await opened(), Array.from({length: rows}, (_, i) => i === 1));
    // With every lesson done, the card names the next planned chapter and leads to the last chapter that is ready.
    await store(COURSE.chapters);
    await go('');
    const ready = COURSE.chapters.at(-1), gap = COURSE.plan.flatMap(part => part.chapters).findIndex(({folder}) => !COURSE.chapters.some(item => item.folder === folder)), planned = gap >= 0;
    const card = page.locator('[data-next]'), link = card.locator('[data-next-link]');
    assert.equal(await card.locator('[data-next-label]').innerText(), planned ? 'Every lesson so far is done' : 'Every lesson is done');
    assert.equal(await card.locator('[data-next-title]').innerText(), planned ? `Chapter ${gap + 1} is planned` : 'Well done');
    assert.deepEqual([await link.innerText(), await link.getAttribute('aria-label'), await link.getAttribute('href')], [`Review Chapter ${ready.number}`, `Review Chapter ${ready.number}: ${ready.title}`, `${ready.folder}/`]);
    const at = COURSE.plan.findIndex(part => part.chapters.some(({folder}) => folder === ready.folder));
    assert.deepEqual(await opened(), Array.from({length: rows}, (_, i) => i === at));
    assert.deepEqual(await page.locator('main .home-rows a[data-chapter] [data-state]').evaluateAll(all => all.map(node => node.textContent)), COURSE.chapters.map(() => 'Done'));
    assert.deepEqual(errors, []);
    await context.close();
  });
  await check('every link leads somewhere', async () => {
    const {page, context, go} = await open(plain), seen = new Set();
    for (const address of pages) {
      await go(address);
      for (const link of await page.$$eval('a[href]', nodes => nodes.map(node => node.href))) if (link.startsWith(plain)) seen.add(link);
    }
    for (const link of seen) {
      const reply = await page.request.get(link.split('#')[0]);
      assert.equal(reply.status(), 200, link);
      if (/#[\w-]+$/.test(link)) assert.ok((await reply.text()).includes(`id="${link.split('#')[1]}"`), link);
    }
    await context.close();
  });
  await check('without scripts every lesson can be read whole', async () => {
    const {page, context} = await open(plain, {javaScriptEnabled: false});
    for (const lesson of units.filter(unit => unit.question)) {
      await page.goto(`${plain}${lesson.key}/`);
      const seen = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
      for (const words of ['Programs cannot run here yet', lesson.takeaway.replaceAll('`', ''), lesson.question.none.head.replaceAll('`', ''), 'Fix a program and check it']) assert.ok(seen.includes(words), `${lesson.id}: ${words}`);
      assert.equal(await page.locator('[data-run]').isVisible(), false);
    }
    await page.goto(`${plain}playground/`);
    const seen = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    for (const words of ['Programs cannot run here yet', 'Three lines', 'Two lines have a fault', 'add t1, t0, t1', 'show what is in memory']) assert.ok(seen.includes(words), words);
    assert.equal(await page.locator('main :is(button, select, input, textarea):visible').count(), 0);
    await context.close();
  });
  await check('without a runtime no control or text offers to run a program', async () => {
    const {page, context, go} = await open(plain);
    for (const unit of units) {
      await go(`${unit.key}/`);
      const seen = await page.locator('main').innerText();
      assert.equal(/.*Choose (Run|Step).*/.exec(seen), null, unit.id);
      for (const button of ['run', 'step-button', 'reset']) assert.equal(await page.locator(`[data-${button}]:visible`).count(), 0, `${unit.id}: ${button}`);
      assert.ok(seen.includes('Programs cannot run here yet'));
    }
    await context.close();
  });
  // Without a runtime there are no steps to open.
  if (live) await check('the text above the steps is one closed line in the step to fix, and open in the others', async () => {
    for (const width of [390, 820]) {
      const {page, context, errors, go} = await open(live, {viewport: {width, height: 900}}), line = page.locator('.lesson-start'), words = page.locator('article .intro');
      const state = async () => [await line.isVisible(), await words.isVisible()], tap = async id => { await page.click(`[data-step=${id}] .step-title button`); await page.waitForTimeout(450); };
      await go('first-programs/first-program/');
      for (const id of ['', 'run', 'why']) { if (id) await tap(id); assert.deepEqual(await state(), [false, true], `${width} ${id}`); }
      await tap('fix');
      assert.deepEqual(await state(), [true, false], String(width));
      const title = await page.locator('[data-step=fix] .step-title').boundingBox();
      assert.ok(title.y >= 0 && title.y < 600, `the step is in view at ${title.y}`);
      await line.click();
      assert.deepEqual(await state(), [true, true]);
      await tap('read');
      assert.deepEqual(await state(), [false, true]);
      await tap('fix');
      assert.deepEqual(await state(), [true, false]);
      await page.reload(); await page.waitForSelector('article[data-ready]');
      assert.deepEqual(await state(), [true, false], 'after a reload');
      // The text above the steps closes and opens, and the steps stay where they are on the screen.
      if (width === 820) for (const id of ['fix', 'read', 'fix', 'read']) {
        await page.evaluate(() => scrollBy({top: document.querySelector('.lesson-form').getBoundingClientRect().top - 8, behavior: 'instant'}));
        await page.waitForTimeout(100);
        const [before, after] = await page.evaluate(id => { const top = () => document.querySelector('.lesson-form').getBoundingClientRect().top, was = top(); document.querySelector(`[data-step=${id}] .step-title button`).click(); return [was, top()]; }, id);
        assert.ok(Math.abs(after - before) < 2, `the steps moved from ${before} to ${after} (${id})`);
        await page.waitForTimeout(450);
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  });
  await check('text at 200% still fits, at 320, 390 and 1280 px', async () => {
    const {page, context, go} = await open(live ?? plain);
    for (const address of pages) for (const width of [320, 390, 1280]) {
      await page.setViewportSize({width, height: height(width)});
      await go(address);
      // In a font as wide as those of some devices, so that every computer finds the same. At 320 px in the page's own.
      await page.evaluate(wider => {
        document.documentElement.style.fontSize = '200%';
        // This button shows after a change, with these words at the longest.
        for (const node of document.querySelectorAll('[data-reset]')) { node.hidden = false; node.textContent = 'Reset this program'; }
        if (wider) for (const node of document.querySelectorAll('body, body *')) if (!/mono/.test(getComputedStyle(node).fontFamily)) node.style.fontFamily = 'DejaVu Sans, Verdana, sans-serif';
      }, width > 320);
      const {wide} = await page.evaluate(layout);
      assert.ok(wide <= 0, `${address} at ${width}: ${wide} px too wide`);
      // A table that scrolls is a stop for the keyboard, and no other is.
      await page.waitForFunction(() => [...document.querySelectorAll('.table-box')].every(box => (box.scrollWidth > box.clientWidth) === (box.tabIndex === 0)));
    }
    await context.close();
  });
  await check('a device with a wider font still gets a header of one row', async () => {
    const {page, context, go} = await open(live ?? plain, {viewport: {width: 320, height: 844}});
    for (const address of pages) {
      await go(address);
      await page.evaluate(() => { document.documentElement.style.letterSpacing = '.09em'; });
      const {wide, rows} = await page.evaluate(layout);
      assert.deepEqual([wide <= 0, rows], [true, 1], address);
    }
    await context.close();
  });
  await check('nothing moves by itself', async () => {
    const {page, context, go} = await open(plain, {reducedMotion: 'no-preference'});
    for (const address of pages) { await go(address); assert.equal(await page.evaluate(() => document.getAnimations().length), 0); }
    await context.close();
  });
  await check('Start the course again clears the lessons and keeps the playground, and Undo brings the work back', async () => {
    const {page, context, errors, go} = await open(plain);
    await go('');
    const all = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([name]) => /^riscv-assembly:(lesson|playground)/.test(name)).sort()));
    await page.click('#app-status-open'); assert.equal(await page.locator('#course-reset').isVisible(), false, 'there is nothing to clear yet');
    const before = await page.evaluate(() => {
      localStorage.setItem('riscv-assembly:lesson:first-programs/first-program', JSON.stringify({done: true, choice: 'A'}));
      localStorage.setItem('riscv-assembly:playground', JSON.stringify({open: 'a', programs: [{id: 'a', name: 'Mine', source: 'nop'}], done: []}));
    }).then(all);
    await go('first-programs/first-program/'); await page.click('#app-status-open'); await page.click('#course-reset-start');
    assert.equal(await page.textContent('#course-reset-question'), 'Start RISC-V Assembly again? This clears your programs, your answers and the done marks in 1 lesson or task. ' +
      'Your programs in the playground, your settings and other courses stay.');
    await page.click('#course-reset-confirm'); await page.waitForSelector('.course-reset-notice');
    assert.deepEqual(Object.keys(await all()), ['riscv-assembly:playground']);
    await page.goBack(); await page.waitForTimeout(500);
    assert.equal(await page.locator('[name=guess]:checked').count(), 0, 'Back shows the lesson as new');
    await go('first-programs/'); assert.equal(await page.locator('li[data-lesson].is-done').count(), 0);
    await go(''); await page.click('#app-status-open');
    assert.equal(await page.textContent('#course-reset-start'), 'Bring my work back');
    await page.click('#course-reset-start');
    await page.waitForFunction(() => localStorage.getItem('riscv-assembly:lesson:first-programs/first-program'));
    await go('first-programs/'); await page.waitForSelector('li[data-lesson].is-done');
    assert.deepEqual(await all(), before);
    for (const width of WIDTHS) {
      await page.setViewportSize({width, height: height(width)}); await page.click('#app-status-open'); await page.click('#course-reset-start');
      assert.ok(await page.locator('#app-status-dialog').evaluate(node => node.scrollWidth <= node.clientWidth), `${width}`);
      await page.click('#course-reset-cancel'); await page.keyboard.press('Escape');
    }
    assert.deepEqual(errors, []);
    await context.close();
  });
  await check('Settings keeps a theme, goes back to the device\'s, and offers to save the course', async () => {
    const {page, context, go} = await open(plain, {colorScheme: 'light'}), theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    await go(''); await page.click('#app-status-open'); await page.getByLabel('Dark').check();
    assert.match(await page.locator('#app-status-dialog').innerText(), /You can save this course on this device|This course cannot be saved now/);
    assert.deepEqual(await page.evaluate(contrast), []);
    await go('first-programs/');
    assert.equal(await theme(), 'dark');
    await page.click('#app-status-open'); await page.getByLabel('Same as device').check();
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => document.activeElement.id === 'app-status-open'));
    await go('');
    assert.equal(await theme(), 'light');
    await context.close();
  });

  if (live) {
    const {ATTEMPTS} = await import('./attempts.mjs');
    const mend = (source, change) => change.reduce((text, [from, to]) => { assert.ok(text.includes(from)); return text.replace(from, () => to); }, source);
    const rest = page => page.waitForTimeout(400);
    const openStep = async (page, id) => { await page.click(`[data-step=${id}] .step-title button`); await rest(page); };
    const next = async (page, id) => { await page.click(`[data-next=${id}]:visible`); await rest(page); };
    // The program with both its buttons: in step 2, or behind Try it in a lesson that steps in step 3. Says whether the program has run on the way.
    const tryOut = async page => {
      await openStep(page, 'run');
      if (await page.locator('[data-step-button]').first().isVisible()) return false;
      await press(page, 'run'); await next(page, 'why');
      await page.click('.lesson-try > summary'); await page.locator('[data-run]').waitFor(); await rest(page);
      return true;
    };
    const plainText = words => words.replaceAll('`', '');
    const results = page => page.locator('.step-result').allTextContents();
    // The buttons in the main colour, by their words. There is always one.
    const main = page => page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'var(--accent)';
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [...document.querySelectorAll('.lesson-form :is(button, a)')].filter(node => node.checkVisibility() && getComputedStyle(node).backgroundColor === colour).map(node => node.textContent).join(' + ');
    });
    // One step is open, it has one main button, and the text names no control that is not there.
    const is = async (page, id, button, words) => {
      const seen = await page.evaluate(() => {
        const show = selector => [...document.querySelectorAll(selector)].filter(node => node.checkVisibility()), buttons = show('.lesson-form :is(button, summary)').map(node => node.textContent.trim());
        return {
          open: [...document.querySelectorAll('[data-step]')].filter(item => !item.querySelector('.step-body').hasAttribute('hidden')).map(item => item.dataset.step),
          missing: show('.lesson-form :is(p, [data-status])').filter(node => !node.closest('.lesson-explain, .lesson-feedback')).map(node => node.textContent)
            .flatMap(text => ['Step', 'Run', 'Run and check', 'Reset example', 'Start again', 'Stop', 'Next round', 'Leave the loop'].filter(name => new RegExp(`\\b[Cc]hoose ${name}\\b(?! and)`).test(text) && !buttons.includes(name) && !buttons.some(button => button.startsWith(`${name} `) && text.includes(`hoose ${button}`))).map(name => `${name} in: ${text}`)),
          words: show('.step-need p, .step-wait').map(node => node.textContent).join(' | '),
          // The lesson moves forward: what a step uses is in it, or beside the steps on a wide screen.
          lacking: (() => {
            const step = document.querySelector('[data-step]:has(.step-body:not([hidden]))'), form = step.closest('.lesson-form'), id = step.dataset.step, within = node => step.contains(node) || node.closest('.steps-bench');
            const early = show('.step-need, .step-wait').length > 0, code = document.querySelector('[data-code]'), controls = document.querySelector('.lesson-run .controls');
            const uses = {read: [code], run: [code, controls], why: [code], fix: [code, controls]}[id], open = {read: [code], run: [controls], why: [code], fix: [code, controls]}[id];
            return early ? [] : [
              ...uses.filter(node => !within(node)).map(node => `not in step ${id}: ${node.className}`),
              ...open.filter(node => !node.checkVisibility()).map(node => `not shown in step ${id}: ${node.className}`),
              ...show('[data-output], [data-registers-box], [data-problem], [data-fix-feedback], .answer').filter(node => !within(node)).map(node => `elsewhere: ${node.className || node.tagName}`),
              ...show('.step-body p').filter(node => /\bstep [1-4]\b|\bgo back\b/i.test(node.textContent)).map(node => `sends back: ${node.textContent}`),
            ];
          })(),
          sideways: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.deepEqual([seen.open, seen.missing, seen.lacking, seen.sideways], [[id], [], [], false]);
      assert.equal(await main(page), button);
      assert.equal(seen.words, words ?? '');
    };
    const inView = (page, selector) => page.locator(selector).first().evaluate(node => { const box = node.getBoundingClientRect(); return box.height > 0 && box.top >= -1 && box.bottom <= innerHeight + 1; });

    for (const unit of units.filter(unit => unit.kind !== 'practice')) for (const width of [390, 820]) await check(`${unit.number ?? unit.id} at ${width} px: guess, run, read, fix a wrong and a right way`, async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width, height: height(width)}});
      page.on('dialog', dialog => dialog.accept());
      await go(`${unit.key}/`);
      if (unit.question) {
        const shown = (await page.locator('.lesson-choice').allInnerTexts()).map(words => words.replace(/\s+/g, ' ').trim());
        assert.deepEqual(shown, unit.question.choices.map(choice => plainText(`${/^[A-Z]$/.test(choice.value) ? `${choice.value} ` : ''}${choice.output ?? choice.label ?? choice.value}`)));
        const wrong = unit.question.choices.find(choice => !choice.right), right = unit.question.choices.find(choice => choice.right);
        assert.equal(await page.locator('[data-explain]').isVisible(), false, 'the answer shows before the run');
        await is(page, 'read', 'Skip the guess');
        await page.check(`input[value="${wrong.value}"]`);
        await is(page, 'read', 'Next: run the program');
        await next(page, 'run');
        await is(page, 'run', unit.action === 'step' ? 'Step' : unit.runTo ? unit.runTo.label ?? `Run to line ${unit.runTo.line}` : 'Run');
        assert.equal(await page.locator('[data-run]').isVisible(), !unit.stepOnly);
        assert.ok(await inView(page, unit.stepOnly ? '[data-step-button]' : '[data-run]'));
        await through(page);
        // Run stops early where the question looks, before the program prints.
        // The lessons of Chapter 1 that show Output print the same greeting.
        if (unit.output && !unit.runTo && unit.key.startsWith(`${chapter.folder}/`)) assert.equal((await text(page, 'output')).trim(), unit.id === 'end' ? '' : 'Hi from RISC-V!');
        if (unit.id === 'end') assert.match(await text(page, 'problem'), /^The program ran past its last line/);
        if (unit.id === 'end') assert.equal(await text(page, 'others'), 'Also in use: t0 holds 7, t1 holds 5');
        await is(page, 'run', unit.stepIn ? 'Next: see how it happened' : 'Next: what happened');
        await rest(page);
        // Where the registers, a table and the result fill a phone, the whole result is in view and Next comes right after it.
        // On a wide screen what the run shows stands in step 2, so there its card is what starts the screen.
        const full = await page.evaluate(wide => { const at = name => document.querySelector(name).getBoundingClientRect(); return at(wide ? '[data-step=run] .step-results' : '.lesson-run .controls').top <= 9 && at('[data-step=run] [data-next=why]').top - at('[data-guess-feedback]').bottom < 90; }, width >= 768);
        assert.ok(full || await inView(page, '[data-step=run] [data-next=why]'), 'Next is in view after the run');
        assert.equal(await page.locator('[data-announce]').textContent(), await page.locator('[data-guess-feedback]').textContent());
        assert.ok((await text(page, 'guess-feedback')).startsWith(plainText(wrong.head)));
        assert.ok(await inView(page, '[data-guess-feedback]'), 'the result is in view after the run');
        await next(page, 'why');
        if (unit.stepIn) {
          // The learner goes through the program here. Step ends with the last line that the lesson teaches.
          await is(page, 'why', unit.threads ? unit.threads.start.map((_, k) => `Step ${'ABCD'[k]}`).join(' + ') : 'Step');
          assert.equal(await page.locator('[data-run]').isVisible(), false);
          // A program that runs past its end, or that Linux stops, ends with what the page says about that. On the board, a
          // core that only the button can wake ends the walk too.
          // The attempts say, checked on the runtime, whether the example breaks off, also when the question looks earlier.
          const crash = unit.question.until === 'crash' || Boolean(ATTEMPTS[unit.key]?.example?.crash), over = async () => crash ? await page.locator('[data-problem]').isVisible() : /ended the program|the program ended|and so has the program|A board would stay in that loop|Only the button could bring one now/.test(await text(page, 'status'));
          // Threads take turns, a line each, while they run.
          const threads = unit.threads?.start.length ?? 0;
          let i = 0;
          // An example that never ends, as a handler's can be: Step goes on, and the page never says that it ended. It goes on
          // until the line that the question asks about has run, as the board's timer can take a while to come.
          if (unit.endless) {
            do await press(page, await page.locator('[data-leave]').isVisible() ? 'leave' : 'step-button'); while (++i < 40 || i < 150 && await main(page) === 'Step');
            assert.equal(await over(), false, 'an endless example does not end');
            assert.equal(await page.locator('[data-problem]').isVisible(), false, 'an endless example meets no problem');
            assert.match(await text(page, 'status'), /\S/);
          } else {
            do await press(page, await page.locator('[data-leave]').isVisible() ? 'leave' : threads ? `step-button="${i % threads}"` : 'step-button'); while (++i < 200 && !await over());
            if (crash) assert.ok(await over(), 'the problem shows'); else assert.match(await text(page, 'status'), /Then lines \d+ to \d+( of \S+)? ended the program\.$|, and the program ended\.$|The last thread has ended, and so has the program\.$|A board would stay in that loop\.$|Only the button could bring one now: change it in the panel, and choose Step again\./);
          }
        }
        await is(page, 'why', 'Next: fix a program');
        assert.equal(await page.locator('[data-guess-feedback]').isVisible(), false, 'the result stands in step 2');
        assert.ok(await page.locator('[data-code]').isVisible());
        // Try it brings the program and its buttons.
        await page.click('.lesson-try > summary');
        await page.locator(unit.stepOnly ? '[data-step-button]' : '[data-run]').waitFor();
        await press(page, unit.noStep ? 'run' : 'step-button');
        assert.deepEqual(await page.evaluate(() => ['[data-code]', '.lesson-run .controls', '[data-status]'].filter(name => { const node = document.querySelector(name); return !node.checkVisibility() || !node.closest('.lesson-try, .steps-bench'); })), [], 'Try it has the program, the buttons and what they say');
        await page.click('.lesson-try > summary');
        // A tick never stands beside a wrong answer. The choices say which one is right, and take no other guess.
        const marks = () => page.evaluate(() => [['is-done', 'is-missed'].filter(name => document.querySelector('[data-step=read]').classList.contains(name)).join(), ...[...document.querySelectorAll('.lesson-choice')].filter(label => label.querySelector('.lesson-verdict')).map(label => `${label.querySelector('input').value}: ${label.querySelector('.lesson-verdict').textContent}`).sort(), [...document.querySelectorAll('.lesson-choice input')].every(input => input.disabled)]);
        await openStep(page, 'read');
        assert.deepEqual(await marks(), ['is-missed', ...[`${wrong.value}: Your guess`, `${right.value}: The answer`].sort(), true]);
        assert.deepEqual(await page.evaluate(contrast), []);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the marked choices fit');
        await page.click('[data-step=read] [data-ask] button'); await rest(page);
        assert.deepEqual(await marks(), ['', false]);
        assert.equal(await page.locator('[data-announce]').textContent(), '', 'the old result is not heard again');
        await page.check(`input[value="${right.value}"]`);
        await next(page, 'run'); await through(page);
        await openStep(page, 'read');
        assert.deepEqual(await marks(), ['is-done', `${right.value}: Your guess was right`, true], 'right after the run');
        await next(page, 'run'); await next(page, 'why'); await openStep(page, 'read');
        assert.deepEqual(await marks(), ['is-done', `${right.value}: Your guess was right`, true]);
        await next(page, 'run');
        assert.ok((await text(page, 'guess-feedback')).startsWith(plainText(right.head)));
        await next(page, 'why');
        await next(page, 'fix');
        await is(page, 'fix', 'Run and check');
        assert.equal(await code(page), unit.fix.program);
      }
      await press(page, 'run');
      const complaint = await text(page, 'fix-feedback');
      assert.ok(complaint.includes(plainText(ATTEMPTS[unit.key].fault.hint)), complaint);
      // On a task page in two columns, the result of a program of several files stands under the code, and in view.
      if (!unit.question && /^#file /.test(unit.fix.program)) {
        assert.equal(await page.evaluate(() => document.querySelector('[data-fix-feedback]').previousElementSibling?.matches('.file-foot') ?? false), width >= 768, 'the result stands under the code on a wide page only');
        assert.ok(await inView(page, '[data-fix-feedback]'), 'the result is in view after the check');
      }
      assert.equal(await page.locator('[data-registers-box]').isVisible(), Boolean(!unit.threads && !unit.fix.threads && (unit.registers.length || unit.fix.registers)));
      await rest(page);
      if (unit.question) assert.ok(await inView(page, '[data-fix-feedback]'), 'what is wrong is in view');
      assert.equal(await page.locator('[data-done]').isVisible(), false);
      if (unit.question) await is(page, 'fix', 'Run and check');
      const source = mend(unit.fix.program, ATTEMPTS[unit.key].right[0]);
      await write(page, source);
      await press(page, 'run');
      await page.waitForSelector('[data-done]:not([hidden])');
      assert.ok((await text(page, 'fix-feedback')).includes(plainText(unit.fix.pass)));
      await rest(page);
      if (unit.kind === 'task') {
        const next = COURSE.chapters[COURSE.chapters.findIndex(item => item.task?.key === unit.key) + 1];
        // The done block's own links, not the card's.
        assert.deepEqual(await page.locator('[data-done] > a').allInnerTexts(), ['Next: more practice (optional)', ...next ? [`Or go on to Chapter ${next.number}`] : []]);
      }
      if (unit.question) { assert.match(await main(page), /^Next: /); assert.ok(await inView(page, '[data-done] > a')); assert.ok(await inView(page, '[data-fix-feedback]')); }
      // A reload brings the work, the step and the done mark back.
      await go(`${unit.key}/`);
      assert.equal(await code(page), source);
      assert.ok(await page.locator('[data-done]').isVisible());
      if (unit.question) assert.match(await main(page), /^Next: /);
      await go('');
      assert.equal(await homeCount(page, unit.key), 1);
      // Start again puts it all back.
      await go(`${unit.key}/`);
      await page.click(`text=Start this ${unit.question ? 'lesson' : 'task'} again`);
      await rest(page);
      assert.equal(await code(page), unit.question ? unit.program : unit.fix.program);
      if (unit.question) await is(page, 'read', 'Skip the guess');
      await go('');
      assert.equal(await homeCount(page, unit.key), 0);
      assert.deepEqual(errors, []);
      await context.close();
    });
    // The step or the button that the learner uses stays where it is on the screen when something appears.
    // STEADY=1 prints every movement.
    // One lesson with Run alone, one that ends with a crash, one with a table of rounds and one with a table of memory.
    const STEADY = ['first-programs/first-program', 'first-programs/end', 'decisions/loop', 'text/byte-order', 'instructions/next-instruction'].map(key => units.find(unit => unit.key === key));
    // Here the page moves on purpose, after the learner's own tap, to bring what the tap was for into view.
    const BRINGS = {
      'the program ends': 'Next comes into view under the output',
      'a wrong check': 'the hint and the program under it come into view',
      'the same check again': 'the hint comes into view when it was above the screen',
      'a right check': 'Lesson done and the way on come into view',
      'Show the answer': 'the answer comes into view when it was below the screen',
    };
    for (const width of [390, 820]) await check(`steady at ${width} px: the step and the button in use stay in their place`, async () => {
      const found = [];
      for (const unit of STEADY) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: height(width)}}), other = await context.newPage();
        page.on('dialog', dialog => dialog.accept());
        // How far the title of the open step and the pressed button go, in any frame until 400 ms after the change.
        const stays = async (what, selector, act) => {
          const pressed = selector && page.locator(selector).first();
          if (await pressed?.evaluate(node => { const box = node.getBoundingClientRect(), out = box.top < 8 || box.bottom > innerHeight - 8; if (out) node.scrollIntoView({block: 'center', behavior: 'instant'}); return out; })) await rest(page);
          await page.evaluate(selector => {
            const title = document.querySelector('.step-title [aria-current=step]'), button = selector && [...document.querySelectorAll(selector)].find(node => node.checkVisibility());
            const place = node => node?.checkVisibility() ? node.getBoundingClientRect().top : null, from = {title: place(title), button: place(button), page: scrollY}, far = window.far = {title: 0, button: 0, scrolled: 0, on: true};
            const watch = () => {
              for (const [name, node] of [['title', title], ['button', button]]) { const now = place(node); if (now !== null && from[name] !== null && Math.abs(now - from[name]) > Math.abs(far[name])) far[name] = now - from[name]; }
              if (button && place(button) === null) far.gone = true;
              far.scrolled = scrollY - from.page;
              if (far.on) requestAnimationFrame(watch);
            };
            far.look = watch;
            watch();
          }, selector);
          if (act) await act(); else await pressed.click();
          await settled(page); await rest(page);
          const {title, button, scrolled, gone} = await page.evaluate(() => { const {far} = window; far.on = false; far.look(); return {...far, look: null}; });
          // The pressed button is the one to stay. A change that nobody pressed for must leave the title of the step.
          const moved = Math.abs(!selector || gone ? title : button);
          found.push({where: `${unit.key}: ${what}`, what, title: Math.round(title), button: selector && !gone ? Math.round(button) : null, scrolled: Math.round(scrolled), moved});
        };
        const button = unit.noStep ? '[data-run]' : '[data-step-button]', ended = async () => /ended|ran past|stopped|broke off|system/.test(await page.locator('.run-results').innerText()) && !/Next is line/.test(await text(page, 'status'));
        await go(`${unit.key}/`); await other.goto(`${live}${unit.key}/`); await other.waitForSelector('article[data-ready]');
        // Step 1, a guess and another guess.
        for (const {value} of unit.question.choices.slice(0, 2)) await stays('a guess', `.lesson-choice:has([value="${value}"])`);
        await page.click('text=Start this lesson again'); await rest(page);
        await next(page, 'run');
        // Step 2, line by line without a guess, so that a result line comes above. Then the whole program.
        const steps = async () => {
          for (let i = 0; i < 40 && !await ended(); i++) {
            await stays(i ? 'a step' : 'the first step', '[data-step-button]');
            if (await ended()) found.at(-1).what = 'the program ends';
          }
        };
        if (!unit.noStep && !unit.stepIn) await steps();
        await page.click('text=Start this lesson again'); await rest(page); await next(page, 'run');
        // A guess in another tab puts a result line above this step.
        await other.bringToFront(); await other.reload(); await other.waitForSelector('article[data-ready]');
        if (!await other.locator('.lesson-choice').first().isVisible()) await openStep(other, 'read');
        await stays('a result line above', width < 768 ? null : unit.stepIn ? '[data-run]' : button, async () => { await other.check(`input[value="${unit.question.choices[0].value}"]`); await rest(other); });
        await page.bringToFront();
        if (!unit.stepOnly) await stays('the program ends', '[data-run]'); else await through(page);
        if (await page.locator('[data-step=run] [data-next=why]').isVisible()) {
          await next(page, 'why');
          if (unit.stepIn) {
            await stays('the first step', '[data-step-button]');
            await steps();
          }
          await stays('Try it opens', '.lesson-try > summary');
          await stays('Try it runs', button);
          await next(page, 'fix');
        } else await openStep(page, 'fix');
        // Step 4: typing, three wrong checks, the answer, and the check that passes.
        const wrong = ['# one', '# two', '# three'];
        for (const [i, words] of wrong.entries()) {
          await stays('typing', '[data-code]', async () => { await page.locator('[data-code]').evaluate((node, words) => { node.focus({preventScroll: true}); node.value = node.value.replace(/\s*$/, ` ${words}\n`); node.dispatchEvent(new Event('input', {bubbles: true})); }, words); });
          await stays('a wrong check', '[data-run]');
          if (i === 0) await stays('the same check again', '[data-run]');
        }
        await stays('Show the answer', '[data-answer] button');
        assert.ok(await page.evaluate(() => { const box = document.activeElement.getBoundingClientRect(); return box.top >= -1 && (box.bottom <= innerHeight + 1 || box.top <= 1); }), 'the answer is in view');
        await write(page, mend(unit.fix.program, ATTEMPTS[unit.key].right[0]));
        await stays('a right check', '[data-run]');
        assert.ok(await page.locator('[data-done]').isVisible(), `${unit.key} is fixed`);
        assert.deepEqual(errors, []);
        await context.close();
      }
      if (process.env.STEADY) for (const {where, title, button, scrolled} of found) if (Math.abs(title) > 1 || Math.abs(button) > 1 || Math.abs(scrolled) > 1) console.log(`     ${where}: title ${title}, button ${button ?? 'gone'}, page ${scrolled}`);
      assert.deepEqual(found.filter(({what, moved, scrolled}) => moved > 2 && !(BRINGS[what] && (what !== 'the same check again' || Math.abs(scrolled) > 1))).map(({where, title, button}) => `${where}: title ${title}, button ${button}`), []);
    });
    // A keyboard makes the window low while the learner types. When it closes, the page is where it was.
    await check('at 820 px: the page stays when a keyboard opens, the learner types, and the keyboard closes', async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width: 820, height: 1180}}), unit = chapter.lessons[6];
      page.on('dialog', dialog => dialog.accept());
      await go(`${unit.key}/`); await next(page, 'run'); await through(page); await openStep(page, 'fix');
      await page.locator('[data-code]').evaluate(node => { node.value += '# one\n'; node.dispatchEvent(new Event('input', {bubbles: true})); });
      await page.click('[data-run]'); await settled(page); await rest(page);
      await page.evaluate(() => scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})); await rest(page);
      const before = await page.evaluate(() => scrollY);
      assert.ok(before > 100, `the page is scrolled: ${before}`);
      await page.setViewportSize({width: 820, height: 700}); await rest(page);
      for (const words of ['# two', '# three']) await page.locator('[data-code]').evaluate((node, words) => { node.focus({preventScroll: true}); node.value += words + '\n'; node.dispatchEvent(new Event('input', {bubbles: true})); }, words);
      await page.setViewportSize({width: 820, height: 1180}); await rest(page);
      const after = await page.evaluate(() => scrollY);
      assert.ok(Math.abs(after - before) <= 2, `from ${before} to ${after}`);
      assert.deepEqual(errors, []);
      await context.close();
    });
    for (const width of [320, 390, 820]) await check(`early and out of order, at ${width} px: every state has its text and one main button`, async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width, height: height(width)}}), given = chapter.lessons[1];
      let accept = true;
      page.on('dialog', dialog => accept ? dialog.accept() : dialog.dismiss());
      // Holds the machine's answers back, to look at the page while a program runs.
      await page.addInitScript(() => {
        const {set, get} = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage'), held = [];
        Object.defineProperty(MessagePort.prototype, 'onmessage', {get, set(done) { set.call(this, event => window.hold ? held.push(() => done(event)) : done(event)); }});
        window.release = () => { window.hold = false; held.splice(0).forEach(done => done()); };
      });
      const during = async (button, look) => {
        await page.evaluate(() => { window.hold = true; });
        await page.click(`[data-${button}]`);
        await look();
        await page.evaluate(() => window.release());
        await settled(page);
        await rest(page);
      };
      await go('first-programs/stepping/');
      const GOAL = page.locator('[data-fix-goal]'), wide = width >= 768;
      // Step 3 first. It leads to the run, and nothing is locked.
      await openStep(page, 'why');
      await is(page, 'why', 'Go to step 2: Run the program', 'Run the program first. Then the explanation is here.');
      for (const part of ['.lesson-try', '[data-explain]', '[data-guess-feedback]']) assert.equal(await page.locator(part).isVisible(), false, part);
      assert.equal(await page.locator('[data-code]').isVisible(), wide);
      await page.click('.step-need button:visible'); await rest(page);
      // Step stands in step 3. Step 2 has Run, which answers the question.
      await is(page, 'run', 'Run');
      assert.equal(await page.locator('[data-step-button]').first().isVisible(), false);
      assert.equal(await page.locator('[data-step=run] [data-next=why]').isVisible(), false);
      // A look at the program to mend, and back.
      await openStep(page, 'fix');
      await is(page, 'fix', 'Run and check');
      assert.equal(await code(page), given.fix.program);
      await press(page, 'run');
      const hint = await page.locator('[data-fix-feedback]').textContent();
      assert.match(hint, /^Not right yet\./);
      await openStep(page, 'run');
      await is(page, 'run', 'Run');
      assert.equal(await code(page), given.program);
      await openStep(page, 'fix');
      assert.equal(await page.locator('[data-fix-feedback]').textContent(), hint, 'the hint keeps its words');
      // While a program runs.
      await openStep(page, 'run');
      await during('run', async () => {
        await openStep(page, 'why');
        await is(page, 'why', 'Go to step 2: See the program run', 'The program has not finished. The explanation comes here after the run.');
        assert.equal((await results(page))[1], 'Still running');
        await openStep(page, 'fix');
        await is(page, 'fix', 'Run', 'The program to fix comes when this run ends.');
        assert.equal(await GOAL.isVisible(), false);
        assert.equal(await page.locator('[data-code]').isVisible(), wide);
      });
      assert.equal(await code(page), given.fix.program);
      await is(page, 'fix', 'Run and check');
      await during('run', async () => {
        await openStep(page, 'read');
        await is(page, 'read', 'Next: see the result', 'The example comes back when this run ends.');
        assert.equal(await page.locator('.lesson-question').isVisible(), false);
        assert.equal((await results(page))[3], 'Still running');
      });
      assert.equal(await code(page), given.program);
      // The same question again.
      await openStep(page, 'why');
      await is(page, 'why', 'Step');
      await openStep(page, 'run'); await page.click('[data-step=run] [data-ask] button'); await rest(page);
      await is(page, 'read', 'Skip the guess');
      // A changed program does not answer the question. Reset example leads back.
      const mine = given.program.replace('x0, 4', 'x0, 9');
      await write(page, mine);
      await openStep(page, 'why');
      await is(page, 'why', 'Go to step 2: Reset and run the program', 'You have changed the program. The question is about the program as given.');
      await page.click('.step-need button:visible'); await rest(page);
      await is(page, 'run', 'Run', 'You have changed the program. The question is about the program as given.');
      await press(page, 'run'); await rest(page);
      await is(page, 'run', 'Reset example', 'The last run was of your changed program. The question is about the program as given.');
      if (width !== 320) assert.ok(await inView(page, '[data-step=run] .step-need button'));
      await write(page, mine.replace('addi t1', 'adi t1'));
      await press(page, 'run'); await rest(page);
      assert.match(await text(page, 'problem'), /Look at line 6/);
      await is(page, 'run', 'Run');
      assert.ok(await page.locator('[data-code]').isVisible());
      await write(page, mine); await press(page, 'run');
      accept = false; await page.click('.step-need button:visible');
      assert.equal(await code(page), mine, 'Reset asks first');
      accept = true; await page.click('.step-need button:visible'); await rest(page);
      assert.equal(await code(page), given.program);
      await is(page, 'run', 'Run');
      // An endless program that the learner stopped.
      await write(page, given.program.replace('    # End', 'again:\n    j again\n    # End'));
      await page.click('[data-run]'); await page.waitForSelector('[data-stop]:visible');
      await page.click('[data-stop]'); await settled(page);
      assert.match(await page.locator('.run-results').innerText(), /You stopped the program/);
      assert.ok(!(await page.locator('.run-results').innerText()).includes('Look at'), 'a stop is not a fault to look for');
      await openStep(page, 'why');
      assert.equal((await results(page))[1], 'Did not finish');
      await openStep(page, 'run');
      await page.click('.step-need button:visible'); await rest(page);
      await press(page, 'run');
      await is(page, 'run', 'Next: see how it happened');
      // Back, forward and a reload keep to the steps.
      await openStep(page, 'why'); await openStep(page, 'fix');
      await page.goBack(); await rest(page);
      await is(page, 'why', 'Step');
      await page.goForward(); await rest(page);
      await page.reload(); await page.waitForSelector('article[data-ready]');
      await is(page, 'fix', 'Run and check');
      assert.deepEqual(errors, []);
      await context.close();
    });
    const play = async (width, more = {}) => {
      const it = await open(live, {viewport: {width, height: height(width)}, ...more}), {page} = it;
      const mine = () => page.evaluate(() => JSON.parse(localStorage.getItem('riscv-assembly:playground'))?.programs ?? []);
      const named = () => page.locator('[data-programs] option:checked').innerText();
      const onlyMain = async words => assert.equal(await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('i'));
        probe.style.color = 'var(--accent)';
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return [...document.querySelectorAll('main :is(button, a)')].filter(node => node.checkVisibility() && getComputedStyle(node).backgroundColor === colour).map(node => node.textContent).join(' + ');
      }), words);
      return {...it, mine, named, onlyMain};
    };
    const PLAY = COURSE.playground;
    for (const width of [390, 1280]) await check(`playground at ${width} px: every challenge, a wrong and a right way`, async () => {
      const {page, context, errors, go, mine, named, onlyMain} = await play(width);
      await go('playground/');
      await page.click('[data-challenge] button');
      for (const [at, {id, title, fix}] of PLAY.challenges.entries()) {
        assert.equal(await named(), title);
        assert.ok(await page.evaluate(() => document.activeElement.matches('[data-goal]')));
        assert.ok(await inView(page, '[data-goal] h2'));
        assert.equal(await code(page), fix.program);
        await onlyMain('Run and check');
        await press(page, 'run');
        assert.ok((await text(page, 'fix-feedback')).includes(plainText(ATTEMPTS[id].fault.hint)), id);
        assert.ok(await inView(page, '[data-fix-feedback]') && await inView(page, '[data-run]'), 'the hint and the buttons are in view');
        await onlyMain('Run and check');
        await write(page, mend(fix.program, ATTEMPTS[id].right[0]));
        assert.equal(await page.locator('[data-fix-feedback]').isVisible(), false);
        await press(page, 'run');
        assert.ok((await text(page, 'fix-feedback')).includes(plainText(fix.pass)), id);
        const after = PLAY.challenges[at + 1];
        await onlyMain(after ? `Next challenge: ${after.title}` : 'Write your own program');
        assert.ok(await inView(page, '[data-next]') && await inView(page, '[data-fix-feedback]'));
        assert.equal(await page.locator(`[data-challenge="${id}"] [data-state]`).innerText(), 'Done');
        await page.click('[data-next]');
      }
      assert.equal(await code(page), PLAY.blank);
      assert.equal(await page.locator('[data-goal]').isVisible(), false);
      // A challenge opens again as the learner left it, and Reset puts it back.
      page.once('dialog', dialog => dialog.accept());
      await page.click('[data-challenge="play.bill"] button');
      assert.match(await code(page), /add t2, t0, t1/);
      await page.click('[data-reset]');
      assert.equal(await code(page), PLAY.challenges[1].fix.program);
      assert.equal((await mine()).length, 5);
      assert.deepEqual(errors, []);
      await context.close();
    });
    // The learner had the introduction before, but the files are gone from this device, as after a tidy.
    for (const [how, bad] of [['is refused', route => route.abort('connectionrefused')], ['hangs', () => { /* It never answers. */ }]]) await check(`the network ${how} while a page opens, and is back at Run: the first run works, soon`, async () => {
      const {page, context} = await open(live);
      let down = true, tries = 0;
      await context.route('**/frame.html', route => { tries++; return down ? bad(route) : route.continue(); });
      await page.goto(`${live}playground/`); await page.waitForSelector('[data-playground][data-ready]');
      for (let i = 0; i < 50 && !tries; i++) await page.waitForTimeout(100);
      assert.equal(tries, 1, 'the page opens its frame early');
      down = false;
      await write(page, PLAY.blank.replace('# Your code here', 'li t0, 7'));
      const begin = Date.now();
      await press(page, 'run');
      const took = Date.now() - begin;
      assert.match(await text(page, 'status'), /^The program ran to its end/);
      assert.ok(took < 15000, `${took} ms`);
      assert.equal(tries, 2);
      assert.equal(await page.locator('iframe').count(), 1);
      await press(page, 'run'); assert.equal(tries, 2, 'the same frame goes on');
      console.log(`     first result after ${took} ms`);
      await context.close();
    });
    await check('playground: write, step, stop, name, switch, reload, delete', async () => {
      const {page, context, errors, go, mine, named, onlyMain} = await play(390);
      let accept = false;
      page.on('dialog', dialog => accept ? dialog.accept() : dialog.dismiss());
      await go('playground/');
      assert.equal(await code(page), PLAY.blank);
      const names = () => page.locator('[data-registers] dt').allInnerTexts();
      assert.deepEqual(await names(), ['a0', 'a7']);
      await onlyMain('Run');
      const own = PLAY.blank.replace('# Your code here', '# t6 is only named here\n    li s1, 41\n    addi x6, s1, 1');
      await write(page, own);
      // The first line stays in view when the cursor is at the end.
      await page.focus('[data-code]'); await page.keyboard.press('Control+End');
      assert.equal(await page.locator('[data-code]').evaluate(node => node.scrollTop), 0);
      await press(page, 'step-button'); await onlyMain('Step');
      await press(page, 'step-button');
      assert.deepEqual(await names(), ['t1', 's1', 'a0', 'a7'], 'a register shows under its usual name');
      assert.match(await text(page, 'status'), /^Line 6 ran\. Now t1 holds 42\./);
      assert.ok(await inView(page, '[data-registers]') && await inView(page, '[data-step-button]'));
      const place = () => page.locator('[data-step-button]').evaluate(node => node.getBoundingClientRect().top), top = await place();
      await press(page, 'step-button');
      assert.ok(Math.abs(await place() - top) < 2, 'the page moved');
      await press(page, 'run');
      assert.equal(await text(page, 'exit-value'), '0');
      assert.equal(await page.locator('[data-fix-feedback]').isVisible(), false, 'only a challenge is checked');
      await page.click('[data-rename]'); await page.keyboard.type('Not this'); await page.keyboard.press('Escape');
      assert.equal(await page.locator('[data-name-form]').isVisible(), false);
      assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-rename')), true);
      assert.notEqual(await named(), 'Not this');
      await page.click('[data-rename]');
      await page.keyboard.type('  Forty   two '); await page.keyboard.press('Enter');
      assert.equal(await named(), 'Forty two');
      const [saving] = await Promise.all([page.waitForEvent('download'), page.click('[data-download]')]);
      assert.equal(saving.suggestedFilename(), 'forty-two.s');
      assert.equal(require('node:fs').readFileSync(await saving.path(), 'utf8'), own);
      // A second program, and a name that is taken.
      await page.click('[data-new]');
      assert.equal(await code(page), PLAY.blank);
      await page.click('[data-new]');
      assert.equal((await mine()).length, 2, 'an untouched blank program is new enough');
      await page.click('[data-rename]'); await page.fill('[data-name]', 'Forty two'); await page.keyboard.press('Enter');
      assert.equal(await named(), 'Forty two (2)');
      await page.selectOption('[data-programs]', {label: 'Forty two'});
      assert.equal(await code(page), own);
      await go('playground/');
      assert.equal(await named(), 'Forty two');
      assert.equal(await code(page), own);
      // An endless program, stopped. The program in the editor cannot change under it.
      await write(page, own.replace('# t6 is', 'again: j again # t6 is'));
      await page.click('[data-run]'); await page.waitForSelector('[data-stop]:visible');
      await page.selectOption('[data-programs]', {label: 'Forty two (2)'});
      assert.equal(await named(), 'Forty two');
      await page.click('[data-stop]'); await settled(page);
      await onlyMain('Run');
      await page.click('[data-delete]');
      assert.equal((await mine()).length, 2, 'Delete asks first');
      accept = true; await page.click('[data-delete]');
      assert.equal(await named(), 'Forty two (2)');
      await page.click('[data-delete]');
      assert.equal(await code(page), PLAY.blank);
      assert.deepEqual(errors, []);
      await context.close();
    });
    for (const unit of units) await check(`${unit.id}: Open in playground takes the program along, and the lesson stays as it was`, async () => {
      const {page, context, errors, go, mine, named} = await play(390);
      await go(`${unit.key}/`);
      const source = `${await code(page)}    # 50% & "mine" + \u00e9 #2\n`, kept = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => key.startsWith('riscv-assembly:lesson:')).sort()));
      await write(page, source);
      const before = await kept();
      assert.ok(before.length > 20);
      await page.click('[data-to-playground]'); await page.waitForSelector('[data-playground][data-ready]');
      assert.equal(await code(page), source);
      assert.equal(new URL(page.url()).hash, '');
      await write(page, `${source}# changed here\n`);
      await page.reload(); await page.waitForSelector('[data-playground][data-ready]');
      assert.equal((await mine()).length, 1, 'a reload does not bring it again');
      assert.equal(await code(page), `${source}# changed here\n`);
      assert.equal(await kept(), before);
      await page.click('[data-back] a'); await page.waitForSelector('article[data-ready]');
      assert.equal(await code(page), source);
      await page.click('[data-to-playground]'); await page.waitForSelector('[data-playground][data-ready]');
      assert.match(await named(), / \(2\)$/, 'the first copy is not written over');
      assert.equal((await mine()).length, 2);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('playground: the words of a task, a practice page and a last step go along', async () => {
      const {page, context, errors, go} = await play(320), goal = page.locator('[data-goal]');
      const bring = async () => { await page.click('[data-to-playground]'); await page.waitForSelector('[data-playground][data-ready]'); };
      const plainly = node => node.innerText().then(words => words.replace(/\s+/g, ' ').trim());
      const [first, second] = COURSE.chapters, lesson = first.lessons.find(item => item.id === 'add');
      for (const key of [first.task, second.practice].map(unit => `${unit.key}/`)) {
        await go(key);
        const wanted = [await plainly(page.locator('.intro')), await plainly(page.locator('[data-fix-goal]'))];
        await bring();
        const words = await plainly(goal);
        for (const part of wanted) assert.ok(words.includes(part), key);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, key);
        assert.equal(new URL(await goal.locator('a').last().evaluate(node => node.href)).pathname.endsWith(key), true);
      }
      // A blank program has no such words. The task's program has them again.
      await page.click('[data-new]');
      assert.equal(await goal.isVisible(), false);
      await page.selectOption('[data-programs]', {label: 'Chapter 1 task'});
      assert.ok(await goal.isVisible());
      // A lesson's example is only read. The program of its last step has something to mend.
      await go(`${lesson.key}/`); await bring();
      assert.equal(await goal.isVisible(), false);
      await page.evaluate(id => localStorage.setItem('riscv-assembly:lesson:' + id, JSON.stringify({choice: 'A', answered: true})), lesson.key);
      await go(`${lesson.key}/`); await page.click('[data-step=fix] .step-title button');
      const wanted = await plainly(page.locator('[data-fix-goal]'));
      await bring();
      assert.ok((await plainly(goal)).includes(wanted), 'the last step');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('playground: a browser that keeps nothing says so, and two tabs do not lose a program', async () => {
      const {page, context, go, mine} = await play(390);
      await go('playground/');
      const other = await context.newPage();
      await other.goto(`${live}playground/`); await other.waitForSelector('[data-playground][data-ready]');
      await write(page, `${PLAY.blank}# one\n`);
      await other.fill('[data-code]', `${PLAY.blank}# two\n`);
      await write(page, `${PLAY.blank}# one more\n`);
      assert.deepEqual((await mine()).map(item => item.source.split('\n').at(-2)).sort(), ['# one more', '# two']);
      // The same program in both tabs. One follows the other, and a change that it has not seen is kept beside its own.
      await other.addInitScript(() => addEventListener('storage', event => { if (window.deaf) event.stopImmediatePropagation(); }));
      await other.goto(`${live}playground/`); await other.waitForSelector('[data-playground][data-ready]');
      await write(page, `${PLAY.blank}# three\n`);
      await other.waitForFunction(() => /# three/.test(document.querySelector('[data-code]').value));
      assert.match(await text(other, 'storage'), /^You changed this program in another tab/);
      await other.evaluate(() => { window.deaf = true; });
      await write(page, `${PLAY.blank}# four\n`);
      await other.waitForFunction(() => /# four/.test(localStorage.getItem('riscv-assembly:playground')));
      await other.fill('[data-code]', `${PLAY.blank}# five\n`);
      assert.deepEqual((await mine()).map(item => item.source.split('\n').at(-2)).sort(), ['# five', '# four', '# two']);
      assert.equal(new Set((await mine()).map(item => item.name)).size, 3);
      await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('full'); }; });
      await write(page, `${PLAY.blank}# lost\n`);
      assert.match(await text(page, 'storage'), /does not keep your programs/);
      const asked = page.waitForEvent('dialog').then(dialog => { const words = dialog.message(); return dialog.dismiss().then(() => words); });
      await page.click('[data-new]');
      assert.match(await asked, /lose your changes/);
      assert.match(await code(page), /# lost/);
      const leaving = page.waitForEvent('dialog').then(dialog => dialog.accept().then(() => dialog.type()));
      await page.reload();
      assert.equal(await leaving, 'beforeunload');
      await context.close();
    });
    await check('playground by keyboard alone', async () => {
      const {page, context, go, named, onlyMain} = await play(1280);
      await go('playground/');
      const to = async selector => { for (let i = 0; i < 40; i++) { if (await page.evaluate(selector => document.activeElement.matches(selector), selector)) return; await page.keyboard.press('Tab'); } assert.fail(`no way to ${selector}`); };
      await to('[data-challenge="play.swap"] button'); await page.keyboard.press('Enter');
      assert.equal(await named(), 'Change places');
      await to('[data-code]'); await page.keyboard.press('Control+A');
      await page.keyboard.insertText(mend(PLAY.challenges[2].fix.program, ATTEMPTS['play.swap'].right[0]));
      await to('[data-run]'); await page.keyboard.press('Enter'); await settled(page);
      await onlyMain('Next challenge: Three lines');
      await to('[data-next]'); await page.keyboard.press('Enter');
      assert.equal(await named(), 'Three lines');
      await context.close();
    });
    await check('playground in every state, at every width, in both themes and with large text: fits, targets, contrast', async () => {
      for (const colorScheme of ['light', 'dark']) for (const width of [...WIDTHS, 767, 768]) {
        const {page, context, go} = await play(width, {colorScheme});
        await go('playground/');
        const looks = async (name, large = false) => {
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, large ? [] : small, twice, unnamed], [true, [], [], 0], `${name} at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `${name} at ${width}`);
        };
        await page.click('[data-rename]'); await looks('rename'); await page.keyboard.press('Enter');
        await page.click('[data-challenge="play.bill"] button'); await press(page, 'step-button'); await looks('step');
        await press(page, 'run'); await looks('wrong');
        await write(page, PLAY.challenges[1].fix.program.replace('add t1', 'adn t1')); await press(page, 'run'); await looks('not built');
        await write(page, mend(PLAY.challenges[1].fix.program, ATTEMPTS['play.bill'].right[0])); await press(page, 'run'); await looks('right');
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await looks('large', true);
        await context.close();
      }
    });
    await check('every state at every width and in both themes: fits, targets, contrast', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, go} = await open(live, {colorScheme});
        for (const width of [...WIDTHS, 767, 768]) {
          await page.setViewportSize({width, height: height(width)});
          await go('first-programs/stepping/');
          for (const id of ['read', 'run', 'why', 'fix']) {
            await openStep(page, id);
            // Run in step 2, Step in step 3.
            if (id === 'run') await press(page, 'run');
            if (id === 'why') await press(page, 'step-button');
            if (id === 'fix') {
              await press(page, 'run');
              // At the first width three wrong tries bring the link. The answer stays from then on.
              if (width === WIDTHS[0]) {
                const given = await code(page);
                for (const wrong of ['li t1, 21', 'li t1, 22', 'lo t1, 20']) { await write(page, given.replace('addi t1, t0, 20', wrong)); await press(page, 'run'); }
                assert.deepEqual([(await page.evaluate(layout)).small, await page.evaluate(contrast)], [[], []], `Show the answer at ${width}`);
                await page.click('[data-answer] button');
              }
              assert.ok(await page.locator('.answer').isVisible());
            }
            const {wide, small, twice, unnamed} = await page.evaluate(layout);
            assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `${id} at ${width}`);
            assert.deepEqual(await page.evaluate(contrast), [], `${id} at ${width}`);
          }
        }
        await context.close();
      }
    });
    // Issue 74: on a wide screen a long program pushed the table of memory, of instructions or of the model below the
    // left side. What a run shows now stands in the open step, under what the step asks, beside the program.
    for (const [width, tall] of [[1280, 800], [820, 1180]]) await check(`wide at ${width} px: after Run and a Step the table starts in view, beside the program`, async () => {
      const {page, context, go} = await open(live);
      await page.setViewportSize({width, height: tall});
      for (const unit of units.filter(unit => unit.kind === 'lesson' && (unit.memory || unit.instructions || unit.model))) {
        await go(`${unit.key}/`);
        if (await page.locator('[data-step=read] .lesson-choices').isVisible()) await page.click('text=Skip the guess');
        await rest(page);
        if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
        await page.click(unit.stepOnly ? '[data-step-button]' : '[data-run]');
        await settled(page);
        await next(page, 'why');
        if (unit.stepIn && !unit.noStep) { await page.click('.steps-bench [data-step-button]'); await settled(page); await rest(page); }
        const where = await page.evaluate(() => {
          const table = [...document.querySelectorAll('.rounds:not([hidden])')].find(node => node.getBoundingClientRect().height), code = document.querySelector('.editor').getBoundingClientRect();
          return {inStep: Boolean(table?.closest('[data-step=why] .step-results')), top: table?.getBoundingClientRect().top, code: code.top};
        });
        assert.ok(where.inStep, `${unit.number}: the table stands in step 3`);
        assert.ok(where.top >= -1 && where.top <= tall - 80, `${unit.number}: the table starts at ${where.top}`);
        assert.ok(where.code >= -1 && where.code <= tall - 200, `${unit.number}: the program starts at ${where.code}`);
      }
      await context.close();
    });
    await check('Chapter 12: the Model panel names each branch by its line, marks its wrong guesses, fits at every width, and the keyboard runs it', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('guessing/data-branch/');
          // After the first run the page keeps the step open.
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          // Tab from the step's title reaches Run.
          await page.focus('[data-step=run] .step-title button');
          for (let i = 0; i < 20 && !await page.evaluate(() => document.activeElement?.matches('[data-run]')); i++) await page.keyboard.press('Tab');
          assert.ok(await page.evaluate(() => document.activeElement?.matches('[data-run]')), `Tab reaches Run at ${width}`);
          await page.keyboard.press('Enter');
          await settled(page);
          await page.locator('[data-model] td.is-wrong').first().waitFor({timeout: 120000});
          // The count of wrong guesses stays in view without a scroll.
          const wrongColumn = await page.locator('[data-model] tr:first-child th:nth-child(2)').boundingBox();
          assert.ok(wrongColumn.x + wrongColumn.width <= width, `the Wrong column at ${width}`);
          const rows = page.locator('[data-model] tr:has(th[scope=row])');
          assert.deepEqual(await rows.locator('.model-line').allInnerTexts(), ['Line 9', 'Line 14'], `lines at ${width}`);
          assert.equal(await rows.nth(0).locator('td.is-wrong').count(), 6, `wrong guesses at ${width}`);
          assert.match(await page.locator('[data-model]').innerText(), /Real processors remember more/);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        await context.close();
      }
      // Every page of the chapter names its branches by the lines that its texts name.
      const {page, context, go} = await open(live);
      await page.setViewportSize({width: 390, height: height(390)});
      for (const [address, lines] of [['guessing/guess-back/', ['Line 9']], ['guessing/remember/', ['Line 11', 'Line 13']], ['guessing/task/', ['Line 14', 'Line 19']], ['guessing/not-zero/', ['Line 13', 'Line 18']]]) {
        await go(address);
        if (await page.locator('[data-step=run] .step-title button').count() && !await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
        await press(page, 'run');
        await page.locator('[data-model] th[scope=row]').first().waitFor({timeout: 120000});
        assert.deepEqual(await page.locator('[data-model] .model-line').allInnerTexts(), lines, address);
      }
      await context.close();
    });
    await check('Chapter 13: the Model panel shows the memory that the loads used, with each miss, fits at every width, and the keyboard runs it', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('caches/same-lines/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await page.focus('[data-step=run] .step-title button');
          for (let i = 0; i < 20 && !await page.evaluate(() => document.activeElement?.matches('[data-run]')); i++) await page.keyboard.press('Tab');
          assert.ok(await page.evaluate(() => document.activeElement?.matches('[data-run]')), `Tab reaches Run at ${width}`);
          await page.keyboard.press('Enter');
          await settled(page);
          await page.locator('[data-model] .is-miss').first().waitFor({timeout: 120000});
          // Two lists 128 bytes apart: every load misses, and the rows of a and b use lines 0 to 3 in turn.
          assert.deepEqual([await page.locator('[data-model] .is-miss').count(), await page.locator('[data-model] .is-hit').count()], [32, 0], `misses at ${width}`);
          const rows = page.locator('[data-model] .cache-memory tr:has(th[scope=row])');
          assert.deepEqual(await rows.locator('td:nth-of-type(1)').allInnerTexts(), ['0', '1', '2', '3', '0', '1', '2', '3'], `lines at ${width}`);
          assert.match(await rows.first().locator('th').innerText(), /^a\b/);
          assert.match(await page.locator('[data-model]').innerText(), /Real caches are far larger/);
          // The words for screen readers say miss, not only the box.
          assert.match(await rows.first().locator('td').nth(1).textContent(), /M miss/);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        await context.close();
      }
      // The other lessons: 2 misses for a list read in order, 4 down a column, 8 with 2 places in each set.
      const {page, context, go} = await open(live);
      await page.setViewportSize({width: 320, height: height(320)});
      for (const [address, misses, hits, places] of [['caches/neighbours/', 2, 6, ['Holds 32 bytes from']], ['caches/rows-columns/', 4, 0, ['Holds 32 bytes from']], ['caches/two-places/', 8, 24, ['Place 1', 'Place 2']]]) {
        await go(address);
        if (await page.locator('[data-step=run] .step-title button').count() && !await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
        await press(page, 'run');
        await page.locator('[data-model] .is-miss').first().waitFor({timeout: 120000});
        assert.deepEqual([await page.locator('[data-model] .is-miss').count(), await page.locator('[data-model] .is-hit').count()], [misses, hits], address);
        assert.deepEqual((await page.locator('[data-model] .cache-lines tr:first-of-type th').allInnerTexts()).slice(1), places, address);
        assert.ok((await page.evaluate(layout)).wide <= 0, `${address} is wider than 320 px`);
      }
      await context.close();
    });
    await check('Chapter 19: the panel Traps lists what each Step gave to Linux, and after Run the trap that ended the program, at every width', async () => {
      const rows = page => page.locator('[data-traps] tr').evaluateAll(all => all.slice(1).map(row => [...row.children].map(cell => cell.textContent)));
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          // Run to line 11: the first instruction's page, the write and the exit that ends the program.
          await go('system-calls/system-call/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          assert.deepEqual((await rows(page)).map(([cause]) => cause), ['12', '8', '8'], `at ${width}`);
          assert.match((await rows(page))[1][2], /^Linux did the service or refused it, and put its answer in a0\./);
          if (width >= 820) assert.ok(await page.locator('[data-traps]').evaluate(node => node.closest('[data-step]')?.dataset.step !== 'read'), `at ${width}`);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
          // Run lists only the trap that ended the program: a store into memory that may only be read.
          await go('system-calls/read-only/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          const [[cause, what, linux]] = await rows(page);
          assert.deepEqual([cause, /^A page fault on a store, at 0x/.test(what), linux], ['15', true, 'Linux ended the program with signal 11, segmentation fault.'], `at ${width}`);
          assert.ok((await page.evaluate(layout)).wide <= 0, `read-only at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      // Step in step 3: one trap for the store that Linux mends, and none for the load after it.
      const {page, context, go} = await open(live);
      await go('system-calls/fresh-page/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      for (let i = 0; i < 6; i++) await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 11 ran\./);
      assert.deepEqual((await rows(page)).map(([cause, , linux]) => [cause, linux]), [['15', 'Linux gave the page, and the processor tried the same instruction again.']]);
      // The load gives none. The page then runs the last lines, whose exit is a system call.
      await press(page, 'step-button');
      assert.deepEqual((await rows(page)).map(([cause, , linux]) => [cause, linux]), [['8', 'Linux ended the program, as the program asked.']]);
      await context.close();
    });
    await check('Chapter 16: the panel Vector registers shows each place, marks the unused ones and what a step changed, and fits at every width', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('vectors/vector-add/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          const panel = page.locator('[data-vectors]');
          assert.match(await panel.locator('.vector-line').innerText(), /^vl is 2, so 2 places are in use\. Each number has 8 bytes\.$/, `at ${width}`);
          assert.deepEqual(await panel.locator('tr').evaluateAll(rows => rows.map(row => [...row.children].map(cell => cell.textContent))),
            [['Register', '0', '1'], ['v1', '1', '2'], ['v2', '10', '20'], ['v3', '11', '22']], `at ${width}`);
          // On a wide screen what a run shows stands in the open step, beside the program.
          if (width >= 820) assert.ok(await panel.evaluate(node => node.closest('[data-step]')?.dataset.step !== 'read'), `at ${width}`);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
          // The last round uses one place, and the other says that it is unused.
          await go('vectors/any-length/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          assert.deepEqual(await panel.locator('tr:last-child td').allInnerTexts(), ['10', 'unused'], `at ${width}`);
          assert.ok((await page.evaluate(layout)).wide <= 0, `any-length at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      // Step in step 3 names the places that a vector instruction filled, and marks them in the panel.
      const {page, context, go} = await open(live);
      await go('vectors/vector-load/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      for (let i = 0; i < 2; i++) await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 11 ran\. Now t0 holds 2\. Now vl is 2\. Next is line 12/);
      await press(page, 'step-button');
      assert.equal(await page.locator('[data-vectors] .is-changed').count(), 0);
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 13 ran\. Now v1 holds 4 and 9\. Next is line 14/);
      assert.deepEqual(await page.locator('[data-vectors] td.is-changed').allInnerTexts(), ['4\nwas 0', '9\nwas 0']);
      // Before any vector instruction the panel says so.
      await go('vectors/how-many/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      await press(page, 'step-button');
      assert.equal(await page.locator('[data-vectors] .vector-line').innerText(), 'No vector instruction has run yet.');
      // A run that broke off after several rounds keeps no vector registers, and the panel does not pretend that none ran.
      await go('vectors/any-length/');
      await openStep(page, 'fix'); await press(page, 'run');
      assert.match(await page.locator('[data-vectors] .vector-line').innerText(), /^The program broke off, so the vector registers were not kept\./);
      // The task as given ends well, with no vector instruction at all.
      await go('vectors/task/');
      await press(page, 'run');
      assert.equal(await page.locator('[data-vectors] .vector-line').innerText(), 'No vector instruction ran.');
      await context.close();
    });
    await check('Chapter 17 threads: a Step button, a mark and a box for each thread, the shared memory and the reservation, at every width', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('threads/lost-update/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          // Run's order loses an update: both threads stored 1.
          assert.match(await text(page, 'status'), /The last thread has ended, and so has the program\./, `at ${width}`);
          assert.deepEqual(await page.locator('.thread-box h3').allInnerTexts(), ['Thread A ended', 'Thread B ended'], `at ${width}`);
          assert.equal(await page.locator('[data-memory] tr').nth(1).locator('td').nth(2).innerText(), '1', `at ${width}`);
          if (width >= 820) assert.ok(await page.locator('[data-threads]').evaluate(node => node.closest('[data-step]')?.dataset.step !== 'read'), `at ${width}`);
          await rest(page); await next(page, 'why');
          assert.deepEqual(await page.locator('[data-step-button]:visible').allInnerTexts(), ['Step A', 'Step B'], `at ${width}`);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      // Step A and Step B each run a line of their own thread. The editor marks each next line with its letter.
      const {page, context, go} = await open(live);
      await go('threads/retry/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      const marks = () => page.locator('.thread-mark:not([hidden])').evaluateAll(nodes => nodes.map(node => [node.dataset.letter, node.parentElement.textContent.split('\n').length - 1]));
      await press(page, 'step-button="0"');
      assert.match(await text(page, 'status'), /^Thread A ran line 8\. Now t0 of A holds \d+\. Next: A is at line 10, B is at line 8\.$/);
      assert.deepEqual(await marks(), [['A', 10], ['B', 8]]);
      await press(page, 'step-button="0"');
      assert.equal(await page.locator('.thread-box').first().locator('.thread-reserved').innerText(), 'Reserves count');
      await press(page, 'step-button="1"'); await press(page, 'step-button="1"');
      assert.deepEqual(await page.locator('.thread-reserved').allInnerTexts(), ['Reserves count', 'Reserves count']);
      // The store of thread A ends the reservation of thread B, so the sc.d of B stores nothing.
      await press(page, 'step-button="0"'); await press(page, 'step-button="0"');
      assert.deepEqual(await page.locator('.thread-reserved').allInnerTexts(), ['Reserves nothing', 'Reserves nothing']);
      await press(page, 'step-button="1"'); await press(page, 'step-button="1"');
      assert.match(await text(page, 'status'), /^Thread B ran line 12\. Now t2 of B holds 1\./);
      // Start again: both threads from their first line.
      await press(page, 'restart');
      assert.equal(await text(page, 'status'), 'Step starts this program again from the first line of each thread.');
      assert.deepEqual(await marks(), []);
      // Run until B tries the lock stops where the question looks, and marks the guess.
      await go('threads/lock/');
      await page.click('input[value="A"]', {force: true});
      await openStep(page, 'run'); await press(page, 'run');
      assert.match(await text(page, 'status'), /stopped the program there\. Next: A is at line 15, B is at line 12\./);
      assert.equal(await page.locator('.thread-box').nth(1).locator('.register').nth(1).locator('dd').innerText().then(value => value.split('\n')[0]), '1');
      // The task is checked in many orders: as given, updates get lost.
      await go('threads/task/');
      await press(page, 'run');
      await page.locator('[data-fix-feedback]:not([hidden])').waitFor();
      assert.match(await text(page, 'fix-feedback'), /^Not right yet\.\s+Updates were lost/);
      await context.close();
    });
    await check('Chapter 18 store buffers: each box lists its stores that wait, Send to memory sends one, and Run sends the flag first', async () => {
      const {page, context, errors, go} = await open(live);
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: height(width)});
        await go('memory-order/flag/');
        if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
        await press(page, 'run');
        // The flag reached memory first, so thread B saw it and not the message. At the end both are in memory.
        assert.match(await page.locator('.thread-box').nth(1).locator('.register').nth(2).locator('dd').innerText(), /^0/, `at ${width}`);
        assert.deepEqual(await page.locator('[data-memory] tr td:nth-child(3)').evaluateAll(cells => cells.map(cell => cell.innerText.split('\n')[0])), ['42', '1'], `at ${width}`);
        const {wide, small, twice, unnamed} = await page.evaluate(layout);
        assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
        assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
      }
      // Step: both stores of thread A wait, and Send to memory sends the one that the learner chooses.
      await next(page, 'why');
      for (let i = 0; i < 3; i++) await press(page, 'step-button="0"');
      const box = page.locator('.thread-box').first();
      const stores = () => box.locator('.thread-waiting li').evaluateAll(items => items.map(item => [...item.childNodes].filter(node => node.tagName !== 'BUTTON').map(node => node.textContent).join('').trim()));
      assert.deepEqual(await stores(), ['data gets 42', 'flag gets 1']);
      await box.locator('.thread-waiting li').nth(1).locator('button').click(); await settled(page);
      assert.match(await text(page, 'status'), /^A store of thread A to flag reached memory\./);
      assert.deepEqual(await stores(), ['data gets 42']);
      assert.ok(await page.evaluate(() => document.activeElement?.closest('.thread-box') !== null), 'the focus stays in the box of thread A');
      assert.deepEqual(await page.locator('[data-memory] tr td:nth-child(3)').evaluateAll(cells => cells.map(cell => cell.innerText.split('\n')[0])), ['0', '1']);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Chapter 20: the panel Page table shows each level of the walk, marks what a step changed, says when the table is gone, and fits at every width', async () => {
      const rows = panel => panel.locator('tr').evaluateAll(all => all.map(row => [...row.children].map(cell => cell.firstChild?.textContent ?? '')));
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('address-translation/real-address/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          const panel = page.locator('[data-pages]');
          assert.match(await panel.locator('.pages-line').innerText(), /^The label count is at 0x11104 in the program\. Its real address is 0x[0-9a-f]+104\.$/, `at ${width}`);
          const seen = await rows(panel);
          assert.deepEqual(seen.map(([level, index, , bits]) => [level, index, bits]), [['Level', 'Index', 'Bits'], ['2', '0', 'V'], ['1', '0', 'V'], ['0', '17', 'V R W U A D']], `at ${width}`);
          assert.ok(seen.slice(1).every(([, , entry]) => /^0x[0-9a-f]+$/.test(entry)), `at ${width}`);
          // Run stopped after line 9, and the last lines then ended the program. The table is from before.
          assert.match(await panel.innerText(), /This is the table from before the last lines ended the program\./);
          if (width >= 820) assert.ok(await panel.evaluate(node => node.closest('[data-step]')?.dataset.step !== 'read'), `at ${width}`);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      const {page, context, go} = await open(live);
      // Step until the line has run, at most 10 times.
      const stepTo = async line => { for (let i = 0; i < 10 && !new RegExp(`^Line ${line} ran`).test(await text(page, 'status')); i++) await press(page, 'step-button'); };
      // Step in step 3: before the first store the entry at level 0 is not valid. The store fills it, and the page marks it.
      await go('address-translation/real-address/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      await press(page, 'step-button');
      const last = (await rows(page.locator('[data-pages]'))).at(-1);
      assert.deepEqual([last[0], last[1], last[3]], ['0', '17', 'not valid']);
      assert.match(await page.locator('[data-pages] .pages-line').innerText(), /is not valid, so it has no real address now\.$/);
      await stepTo(9);
      assert.deepEqual(await page.locator('[data-pages] td.is-changed .was').allInnerTexts(), ['was 0x0', 'was not valid']);
      // A copy of the program: after the clone call the entry has lost W, and the page marks it.
      await go('address-translation/own-copy/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page);
      assert.equal((await rows(page.locator('[data-pages]'))).at(-1)[3], 'V R U A D');
      await next(page, 'why');
      await stepTo(11);
      assert.equal(await page.locator('[data-pages] td.is-changed').count(), 0);
      await stepTo(12);
      assert.deepEqual(await page.locator('[data-pages] td.pages-bits.is-changed').allInnerTexts(), ['V R U A D\nwas V R W U A D']);
      // A program that broke off has no table any more, and the panel says so.
      // Run stops before the store, so the panel shows the entry without W. A Step on breaks the program off.
      await go('address-translation/page-rights/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page);
      assert.equal((await rows(page.locator('[data-pages]'))).at(-1)[3], 'V R X U A');
      await next(page, 'why');
      for (let i = 0; i < 6 && !/broke off/.test(await page.locator('[data-pages] .pages-line').innerText()); i++) await press(page, 'step-button');
      assert.match(await page.locator('[data-pages] .pages-line').innerText(), /^The program broke off, and Linux threw its page table away\./);
      await context.close();
    });
    await check('Chapter 22: the panel Machine registers says what each value means, marks what a trap changed, and fits at every width', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('interrupts/timer-interrupt/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          const panel = page.locator('[data-csrs]');
          assert.deepEqual(await panel.locator('tr').evaluateAll(rows => rows.map(row => [...row.children].map(cell => cell.innerText.replace(/\s*\n\s*/g, ' / ')))),
            [['Register', 'Value'], ['mtime', '2 / ticks since the start'], ['mtimecmp', '2 / the interrupt comes at this time'], ['mip', 'bit 7 on / on while the timer\u2019s interrupt waits'], ['mcause', 'top bit and 7 / the timer\u2019s interrupt']], `at ${width}`);
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      // Run stops after the handler's mret, and the panel names the lines that mtvec and mepc point to.
      const {page, context, go} = await open(live);
      await go('interrupts/trap-handler/');
      await openStep(page, 'run'); await press(page, 'run');
      assert.match(await text(page, 'status'), /^Line 14 of main\.s ran, and the page stopped the program there\..* Next is line 7 of main\.s: ecall$/);
      assert.deepEqual(await page.locator('[data-csrs] td').allInnerTexts(), ['0x80000028\nthe handler, at line 14 of main.s', '0x80000010\ngo back to line 7 of main.s', '11\nan ecall']);
      // Step in step 3: the ecall is a trap, and the panel marks what it changed.
      await rest(page); await next(page, 'why');
      for (let i = 0; i < 5; i++) await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 7 of main\.s ran\. Its ecall is a trap: the processor kept the line\u2019s address in mepc and went to the handler\. Next is line 14 of main\.s: mret$/);
      assert.deepEqual(await page.locator('[data-csrs] td.is-changed').allInnerTexts(), ['0x80000010\nwas 0\ngo back to line 7 of main.s', '11\nwas 0\nan ecall']);
      // An interrupt runs no instruction: the step says that it came before a line.
      await go('interrupts/timer-interrupt/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      let said = '';
      for (let i = 0; i < 120 && !said.startsWith('The timer'); i++) { await press(page, 'step-button'); said = await text(page, 'status'); }
      assert.match(said, /^The timer\u2019s interrupt came before line 14 of main\.s could run\. The processor kept that line\u2019s address in mepc and went to the handler\. Next is line 16 of main\.s: csrr a1, mcause$/);
      // Run stops at the second interrupt, where the handler is next and not the loop.
      await go('interrupts/next-tick/');
      await openStep(page, 'run'); await press(page, 'run');
      assert.match(await text(page, 'status'), /^The timer\u2019s interrupt came before line 15 of main\.s could run\. The processor kept that line\u2019s address in mepc and went to the handler\. The page stopped the program there\. Step starts this program again from its first line\. Next is line 21 of main\.s: addi a0, a0, 1$/);
      // An interrupt does not end the loop: Leave the loop goes on until the loop itself ends.
      await go('interrupts/save-registers/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      for (let i = 0; i < 14; i++) await press(page, 'step-button');
      await press(page, 'leave');
      assert.match(await text(page, 'status'), /^The loop has ended\. Next is line 18 of main\.s: li t6, 0x100000$/);
      assert.match(await page.locator('[data-registers]').innerText(), /0x2004000/);
      await context.close();
    });
    await check('Chapter 23: the panel The board speaks plainly, shows only where the LED or the button is used, and fits at every width', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await go('pico/follow-button/');
          if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
          await press(page, 'run');
          // Nobody holds the button: the loop clears the LED each time round.
          assert.equal(await page.locator('[data-board-led-words]').innerText(), 'The LED is off: the program hasn\u2019t switched it on yet.', `at ${width}`);
          const rows = await page.locator('[data-board-writes] tr').evaluateAll(rows => rows.map(row => [...row.children].map(cell => cell.innerText.replace(/\s*\n\s*/g, ' / '))));
          assert.deepEqual(rows[0], ['Instruction', 'Address', 'Value'], `at ${width}`);
          assert.deepEqual(rows.at(-1).slice(1), ['0xd0000020 / clears output bits', '0x2000000'], `at ${width}`);
          assert.equal(await page.locator('[data-board-file]:visible').count(), 0, 'no file before the fix passes');
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      const {page, context, go} = await open(live);
      // No word of the chip's set-up on any page of the chapter.
      for (const unit of [...COURSE.chapters.find(({folder}) => folder === 'pico').lessons, ...['pause', 'practice'].map(folder => ({key: `pico/${folder}`}))]) {
        await go(`${unit.key}/`);
        const board = page.locator('[data-board]');
        if (await board.count()) assert.doesNotMatch(await board.innerText(), /IO_BANK0|PADS|ISO|SIO|GPIO|function is not/, unit.key);
      }
      // A page that uses neither the LED nor the button has no panel and no file.
      await go('pico-start/program-lives/');
      assert.equal(await page.locator('[data-board], [data-board-file]').count(), 0);
      // Held, the button reads 0, and the LED is on.
      await go('pico/follow-button/');
      await openStep(page, 'run');
      await page.click('[data-board-button]');
      assert.equal(await page.locator('[data-board-button]').getAttribute('aria-pressed'), 'true');
      await press(page, 'run');
      assert.equal(await page.locator('[data-board-reads]').innerText(), 'The button read 0 at the end.');
      assert.equal(await page.locator('[data-board-led-words]').innerText(), 'The LED is on.');
      // Step names the address of each store, and what a store there does.
      await go('pico/blinking/');
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      let said = '';
      for (let i = 0; i < 60 && !said.includes('It stored 0x2000000 at 0xd0000028'); i++) { await press(page, 'step-button'); said = await text(page, 'status'); }
      assert.match(said, /^Line 8 of main\.s ran\. It stored 0x2000000 at 0xd0000028, which flips output bits\. The LED is on now\. Next is line 9 of main\.s: li t2, 3$/);
      // The next flip puts it off again, and the panel says that the program did.
      for (let i = 0; i < 20 && !said.includes('The LED is off now'); i++) { await press(page, 'step-button'); said = await text(page, 'status'); }
      assert.match(said, /which flips output bits\. The LED is off now\./);
      assert.equal(await page.locator('[data-board-led-words]').innerText(), 'The LED is off: the program switched it off.');
      await context.close();
    });
    await check('Chapter 23: the card Try it on your Pico 2 comes once the fix passes, with one file and what to look for, and fits at every width', async () => {
      const unit = COURSE.chapters.find(({folder}) => folder === 'pico').lessons.find(({id}) => id === 'blinking');
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        await go('pico/blinking/');
        await openStep(page, 'fix');
        const card = page.locator('.board-card');
        assert.equal(await card.isVisible(), false);
        await write(page, changed(unit.fix.program, unit.fix.solution.change));
        await press(page, 'run');
        await page.waitForSelector('[data-done]:not([hidden])', {timeout: 120000});
        assert.ok(await card.isVisible());
        assert.equal(await card.locator('button').count(), 1);
        assert.match(await card.innerText(), /You should see: The green LED next to the USB socket blinks about four times a second/);
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          await card.scrollIntoViewIfNeeded();
          const {wide, small, twice, unnamed} = await page.evaluate(layout);
          assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `${colorScheme} at ${width}`);
          assert.deepEqual(await page.evaluate(contrast), [], `${colorScheme} at ${width}`);
          if (shots && colorScheme === 'light' && [390, 1280].includes(width)) await card.screenshot({path: path.join(shots, `board-card-${width}.png`)});
        }
        if (colorScheme === 'dark') { assert.deepEqual(errors, []); await context.close(); continue; }
        // The file for a board: UF2 blocks of 512 bytes, the first one ignored, then the program for the RISC-V cores of an RP2350.
        const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-board-file]')]);
        assert.equal(download.suggestedFilename(), 'blinking.uf2');
        const bytes = require('node:fs').readFileSync(await download.path()), word = (block, at) => bytes.readUInt32LE(block * 512 + at);
        assert.equal(bytes.length % 512, 0);
        assert.deepEqual([word(0, 0), word(0, 4), word(0, 12), word(0, 28), word(1, 12), word(1, 28), word(1, 508)], [0x0A324655, 0x9E5D5157, 0x10ffff00, 0xe48bff57, 0x10000000, 0xe48bff5a, 0x0AB16F30]);
        assert.ok(bytes.includes(Buffer.from([0xd3, 0xde, 0xff, 0xff, 0x42, 0x01, 0x01, 0x11])), 'the block that the boot ROM looks for');
        assert.equal(await page.locator('[data-board-file-words]').innerText(), 'The file blinking.uf2 is in your downloads.');
        // A change that fails its check after the pass: the card stays, and its file is still the program that passed.
        await write(page, (await code(page)).replace('li a2, 3000000', 'li a2, 30'));
        await press(page, 'run');
        await page.waitForFunction(() => /Not right yet/.test(document.querySelector('[data-fix-feedback]')?.textContent ?? ''), null, {timeout: 120000});
        await page.waitForSelector('.board-card [data-board-file]:visible', {timeout: 30000});
        const [again] = await Promise.all([page.waitForEvent('download'), page.click('[data-board-file]')]);
        assert.deepEqual(require('node:fs').readFileSync(await again.path()), bytes);
        // Opened again, the page has checked nothing yet, so it asks for a check first.
        // The page comes back at its fix step, which is open already.
        await go('pico/blinking/');
        if (!await page.locator('[data-board-file]').isVisible()) await openStep(page, 'fix');
        await page.click('[data-board-file]');
        assert.match(await page.locator('[data-board-file-words]').innerText(), /^Choose Run and check once more\./);
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('Chapter 23: See it first gives the finished program as a file before any step, and the page still checks the learner\u2019s own', async () => {
      const chapter = COURSE.chapters.find(({folder}) => folder === 'pico'), unit = chapter.lessons.find(({id}) => id === 'blinking');
      // The pages of the board in all three chapters of Part 8.
      const pages = COURSE.chapters.filter(({machine}) => machine === 'pico2').flatMap(one => [...one.lessons.filter(item => !item.ready), one.task, one.practice, one.second].filter(Boolean));
      const {page, context, errors, go} = await open(live);
      // Every page of the board with what to look for and an answer has it, and no other page does.
      for (const item of pages) {
        await go(`${item.key}/`);
        assert.equal(await page.locator('.see-first').count(), item.board?.see && item.fix?.solution ? 1 : 0, item.key);
        if (item.board) assert.equal(await page.locator('.board-model').innerText(), 'A model of the Pico 2 in this page. No board is connected.', item.key);
      }
      await go('pico/blinking/');
      const first = page.locator('.see-first');
      assert.ok(await first.isVisible());
      assert.match(await first.innerText(), /You should see: The green LED next to the USB socket blinks about four times a second/);
      assert.equal(await first.locator('a').getAttribute('href'), '../../pico-start/get-ready/');
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: height(width)});
        await first.scrollIntoViewIfNeeded();
        const {wide, small, twice, unnamed} = await page.evaluate(layout);
        assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
        assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        if (shots && [390, 1280].includes(width)) await first.screenshot({path: path.join(shots, `see-first-${width}.png`)});
      }
      // Where Step goes, five times from the start, in a page that has made no file.
      const stepped = async times => { const said = []; for (let i = 0; i < times; i++) { await press(page, 'step-button'); said.push(await page.locator('[data-status]').innerText()); } return said; };
      await tryOut(page);
      const alone = await stepped(5);
      // Before any step: the finished program, as a file for the board. Run and Step wait while the runtime builds it.
      await go('pico/blinking/');
      await tryOut(page);
      const before = await stepped(4);
      const [download, waited] = await Promise.all([page.waitForEvent('download', {timeout: 120000}),
        page.evaluate(() => { document.querySelector('[data-first-file]').click(); return [...document.querySelectorAll('[data-run], [data-step-button]')].map(button => button.disabled); })]);
      assert.ok(waited.length >= 2 && waited.every(Boolean), 'Run and Step wait while the file is made');
      assert.equal(download.suggestedFilename(), 'blinking-finished.uf2');
      const finished = require('node:fs').readFileSync(await download.path());
      assert.equal(finished.length % 512, 0);
      assert.equal(finished.readUInt32LE(0), 0x0A324655);
      assert.equal(await page.locator('[data-first-file-words]').innerText(), 'The file blinking-finished.uf2 is in your downloads.');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-run], [data-step-button]')].every(button => !button.disabled));
      // Step goes on from where it was, as if no file had been made.
      assert.deepEqual([...before, ...await stepped(1)], alone);
      // The page still checks the learner's own program: a wrong one fails, and a right one that is not the page's answer
      // passes. The card's file is then that program, not the finished one.
      await openStep(page, 'fix');
      await press(page, 'run');
      await page.waitForFunction(() => /Not right yet/.test(document.querySelector('[data-fix-feedback]')?.textContent ?? ''), null, {timeout: 120000});
      await write(page, changed(unit.fix.program, [...unit.fix.solution.change, ['li a2, 3000000', 'li a2, 2600000']]));
      await press(page, 'run');
      await page.waitForSelector('[data-done]:not([hidden])', {timeout: 120000});
      assert.match(await page.locator('.board-card').innerText(), /The file is the program that passed\. If you change the program, choose Run and check again for a new file\./);
      const [card] = await Promise.all([page.waitForEvent('download'), page.click('.board-card [data-board-file]')]);
      const own = require('node:fs').readFileSync(await card.path());
      assert.equal(own.length, finished.length);
      assert.notDeepEqual(own, finished);
      // Every other page's finished file is made too.
      for (const item of pages.filter(one => one !== unit && one.board?.see && one.fix?.solution)) {
        await go(`${item.key}/`);
        const [made] = await Promise.all([page.waitForEvent('download', {timeout: 120000}), page.click('[data-first-file]')]);
        assert.equal(made.suggestedFilename(), `${item.folder}-finished.uf2`);
        assert.equal(require('node:fs').readFileSync(await made.path()).readUInt32LE(0), 0x0A324655, item.key);
      }
      // The chapter's page says once what lies beyond the course, with links to Raspberry Pi's guides.
      await go('pico/');
      const onward = page.locator('.onward');
      assert.equal(await onward.locator('h2').innerText(), 'Where to go next');
      assert.deepEqual(await onward.locator('a').evaluateAll(links => links.map(link => new URL(link.href).host)), Array(4).fill('www.raspberrypi.com'));
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Chapter 24: the panel names the step of the set-up that is still missing, until the LED lights, at every width', async () => {
      // After each lesson's Run: the words for the LED. Each lesson adds one step, so each names the next one.
      const said = {
        'pico-led/out-of-reset/': 'The LED is off: pin 25 has the function 31, not 5 for SIO.',
        'pico-led/pin-function/': 'The LED is off: the pad of pin 25 is still cut off by ISO.',
        'pico-led/pad-iso/': 'The LED is off: pin 25 is not an output, because its bit in GPIO_OE is 0.',
        'pico-led/output-on/': 'The LED is on.',
        'pico-led/set-clear-flip/': 'The LED is off: the program switched it off.',
      };
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of colorScheme === 'light' ? WIDTHS : [390]) {
          await page.setViewportSize({width, height: height(width)});
          for (const [address, words] of Object.entries(said)) {
            await go(address);
            if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
            await press(page, 'run');
            await page.waitForFunction(() => !/Nothing has run yet/.test(document.querySelector('[data-board-led-words]').textContent));
            assert.equal(await page.locator('[data-board-led-words]').innerText(), words, `${address} at ${width}`);
            const {wide, small, twice, unnamed} = await page.evaluate(layout);
            assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `${address} at ${width}`);
            assert.deepEqual(await page.evaluate(contrast), [], `${address} at ${width}`);
            if (shots && colorScheme === 'light' && [390, 1280].includes(width) && address === 'pico-led/pin-function/') await page.locator('[data-board]').screenshot({path: path.join(shots, `panel-24.2-${width}.png`)});
          }
        }
        // The old addresses of the board's first pages lead to their new places.
        for (const [from, to] of [['pico/get-ready/', 'pico-start/get-ready/'], ['pico/thirty-two-bits/', 'pico-start/program-lives/'], ['pico/pin-setup/', 'pico-led/']]) {
          await go(from);
          await page.waitForURL(url => url.pathname.endsWith(`/${to}`), {timeout: 10000});
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('Chapter 23: the first lesson has no program to change, and its page builds the file that lights the LED', async () => {
      for (const [width, colorScheme] of [[390, 'light'], [1280, 'light'], [390, 'dark'], [1280, 'dark']]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: height(width)}, colorScheme});
        await go('pico-start/get-ready/');
        assert.equal(await page.locator('[data-run], [data-step-button], [data-code], [data-choices]').count(), 0);
        const {wide, small, twice, unnamed} = await page.evaluate(layout);
        assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `at ${width}`);
        assert.deepEqual(await page.evaluate(contrast), [], `at ${width}`);
        if (shots && colorScheme === 'light') await page.screenshot({path: path.join(shots, `lesson-23.1-${width}.png`), fullPage: true});
        const [download] = await Promise.all([page.waitForEvent('download', {timeout: 120000}), page.click('[data-board-file]')]);
        assert.equal(download.suggestedFilename(), 'light-on.uf2');
        const bytes = require('node:fs').readFileSync(await download.path());
        assert.equal(bytes.length % 512, 0);
        assert.equal(bytes.readUInt32LE(512 + 28), 0xe48bff5a, 'for the RISC-V cores of an RP2350');
        assert.equal(await page.locator('[data-board-file-words]').innerText(), 'The file light-on.uf2 is in your downloads.');
        // The lesson is done once it is opened: there is nothing on the page to check.
        await go('pico-start/');
        assert.equal(await page.locator('[data-lesson="pico-start/get-ready"] [data-state]').innerText(), 'Done');
        assert.deepEqual(errors, []);
        await context.close();
      }
      if (shots) for (const width of [390, 1280]) {
        const {page, context, go} = await open(live, {viewport: {width, height: height(width)}});
        await go('pico/blinking/');
        await page.screenshot({path: path.join(shots, `lesson-23.3-${width}.png`), fullPage: true});
        await context.close();
      }
    });
    await check('Chapter 23: the panel shows the time, core 1 and Run\u2019s presses, Step waits for the button, and it fits at every width', async () => {
      for (const colorScheme of ['light', 'dark']) {
        const {page, context, errors, go} = await open(live, {colorScheme});
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          for (const address of ['pico/board-timer/', 'pico/second-core/', 'pico/pause/']) {
            await go(address);
            if (!await page.locator('[data-run]').isVisible()) await openStep(page, 'run');
            await press(page, 'run');
            assert.match(await page.locator('[data-board-time]').innerText(), /^MTIME/, `${address} at ${width}`);
            const {wide, small, twice, unnamed} = await page.evaluate(layout);
            assert.deepEqual([wide <= 0, small, twice, unnamed], [true, [], [], 0], `${address} at ${width}`);
            assert.deepEqual(await page.evaluate(contrast), [], `${address} at ${width}`);
          }
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
      const {page, context, go} = await open(live);
      // The timer's interrupt: the count gives the time on the board, and the stores go by the cycle.
      await go('pico/board-timer/');
      await openStep(page, 'run'); await press(page, 'run');
      // Run stops after the handler's first line, so the LED has not changed yet: the count gives the time on the board.
      assert.match(await page.locator('[data-board-count]').innerText(), /^The LED did not change in about [\d.]+ (seconds?|milliseconds) on the board \([\d,]+ instructions of core 0\)\.$/);
      assert.match(await page.locator('[data-board-time]').innerText(), /^MTIME: [\d,]+ ticks, about [\d.]+ (seconds?|milliseconds?)\.$/);
      assert.equal(await page.locator('[data-board-writes] th').first().innerText(), 'Cycle');
      // Step: core 0 comes to sleep in its wfi, and only the button can wake it. Held, the next Step takes the interrupt.
      await go('pico/practice/');
      let said = '';
      for (let i = 0; i < 80 && !said.startsWith('Core 0 sleeps'); i++) { await press(page, 'step-button'); said = await text(page, 'status'); }
      assert.match(said, /^Core 0 sleeps in its wfi until an interrupt comes\. Only the button could bring one now: change it in the panel, and choose Step again\. Next is line \d+ of main\.s: j sleep$/);
      await press(page, 'step-button');
      assert.equal(await text(page, 'status'), said, 'without the button the core sleeps on');
      await page.click('[data-board-button]');
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /interrupt .*came before line \d+ of main\.s could run\./);
      assert.match(await page.locator('[data-csrs]').innerText(), /mcause\s+top bit and 11\s+was 0\s+an interrupt from a pin/);
      // Core 1: before Run it waits in the boot ROM; after the right numbers it blinks the LED, and its stores say so.
      const second = COURSE.chapters.find(({folder}) => folder === 'pico').second;
      await go('pico/second-core/');
      assert.equal(await page.locator('[data-board-core1]').innerText(), 'Core 1 waits in the boot ROM until core 0 starts it.');
      await write(page, changed(second.fix.program, second.fix.solution.change));
      await press(page, 'run');
      await page.waitForSelector('[data-done]:not([hidden])');
      assert.match(await page.locator('[data-board-core1]').innerText(), /^Core 1 (runs: its next line is line \d+ of main\.s|sleeps)/);
      assert.match(await page.locator('[data-board-writes]').innerText(), /from core 1/);
      await context.close();
    });
    await check('Chapter 23: each old address of the board\u2019s pages leads to its new page', async () => {
      const {page, context} = await open(plain);
      for (const [from, to] of Object.entries(COURSE.moved)) {
        await page.goto(`${plain}${from}/`);
        await page.waitForURL(`${plain}${to}/`);
      }
      // A page that only moved to another folder keeps its done mark.
      await page.evaluate(() => localStorage.setItem('riscv-assembly:lesson:pico-interrupts/board-timer', '{"done":true}'));
      await page.goto(`${plain}pico/`);
      assert.equal(await page.locator('[data-lesson="pico/board-timer"] [data-state]').innerText(), 'Done');
      // It carries over once: the old record loses it, so a learner who starts the page again keeps that choice.
      assert.equal(await page.evaluate(() => localStorage.getItem('riscv-assembly:lesson:pico-interrupts/board-timer')), null);
      await page.evaluate(() => localStorage.removeItem('riscv-assembly:lesson:pico/board-timer'));
      await page.goto(`${plain}pico/`);
      assert.notEqual(await page.locator('[data-lesson="pico/board-timer"] [data-state]').innerText(), 'Done');
      await context.close();
    });
    await check('on paper every step is open', async () => {
      const {page, context, go} = await open(live);
      await go('first-programs/stepping/');
      await page.emulateMedia({media: 'print'});
      const seen = await page.locator('main').innerText();
      for (const words of ['what do the registers t0 to t2 hold', 'Line 7 does use an earlier answer', 'One line of this program reads the wrong register', 'addi t1, t0, 20', 'Change the 4 on line 6']) assert.ok(seen.includes(words), words);
      await context.close();
    });
    await check('Step says which line ran and what changed, on a phone with no scrolling', async () => {
      const {page, context, go} = await open(live);
      await go('first-programs/stepping/');
      // Step stands in step 3, after Run has marked the guess.
      await openStep(page, 'run'); await press(page, 'run'); await rest(page); await next(page, 'why');
      // The buttons, the registers and the lines that matter are in view together.
      for (const part of ['[data-step-button]', '[data-registers]']) assert.ok(await inView(page, part), part);
      assert.ok(await page.locator('.editor').evaluate(node => node.getBoundingClientRect().top + 8 * 24 <= innerHeight - 100), 'line 7 is in view');
      const place = () => page.locator('[data-step-button]').evaluate(node => node.getBoundingClientRect().top), top = await place(), said = [];
      for (let i = 0; i < 3; i++) {
        await press(page, 'step-button'); said.push(await text(page, 'status'));
        assert.equal(await main(page), i < 2 ? 'Step' : 'Next: fix a program');
        assert.ok(Math.abs(await place() - top) < 2, 'the page moved');
      }
      assert.equal(said[0], 'Line 5 ran. Now t0 holds 3. Next is line 6: addi t1, x0, 4');
      assert.match(said[1], /^Line 6 ran\. Now t1 holds 4\. Next is line 7/);
      assert.equal(said[2], 'Line 7 ran. Now t2 holds 5. Then lines 10 to 12 ended the program.');
      const cells = await page.$$eval('.register', nodes => nodes.map(node => node.getBoundingClientRect().top));
      assert.equal(new Set(cells).size, 1, 'the registers are in one row');
      await context.close();
    });
    await check('Run stops where the question looks and marks the guess there; Step in step 3 begins again', async () => {
      const {page, context, errors, go} = await open(live);
      // The button, what the status says where Run stopped, and the first line that Step runs afterwards.
      const STOPS = [
        ['first-programs/large-number', 'Run to line 5', /^Line 5 ran\. It is 2 instructions\. Now t0 holds 4097\. Then lines \d+ to \d+ ended the program\.$/, 5],
        ['first-programs/start', 'Run the first instruction', /^Line 11 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 12/, 11],
        ['large-numbers/take-away', 'Run one instruction', /^The first instruction of line 4 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 4/, 4],
        ['instructions/next-instruction', 'Run to line 5', /^Line 5 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 6/, 4],
        ['decisions/branch', 'Run to line 6', /^Line 6 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 9/, 4],
        ['decisions/jump', 'Run to line 12', /^Line 12 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 6/, 4],
        ['lists/store', 'Run to line 10', /^Line 10 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 11/, 8],
        ['functions/nested-call', 'Run to line 24', /^Line 24 ran, and the page stopped the program there\. Step starts this program again from its first line\. Next is line 17/, 4],
      ];
      for (const [key, words, said, first] of STOPS) {
        const unit = units.find(item => item.key === key), right = unit.question.choices.find(choice => choice.right);
        await go(`${key}/`);
        await page.check(`input[value="${right.value}"]`);
        await next(page, 'run');
        await is(page, 'run', words);
        assert.equal(await page.locator('[data-step-button]').first().isVisible(), false, `${key}: no Step in step 2`);
        await press(page, 'run');
        assert.match(await text(page, 'status'), said, key);
        assert.ok((await text(page, 'guess-feedback')).startsWith(plainText(right.head)), key);
        await is(page, 'run', 'Next: see how it happened');
        if (key === 'lists/store') assert.match(await page.locator('[data-memory]').innerText(), /\b99\b/, 'memory still holds 99');
        await next(page, 'why');
        await press(page, 'step-button');
        assert.match(await text(page, 'status'), new RegExp(`^(?:Line ${first}|The first of the \\d+ instructions of line ${first}) ran\\.`), `${key}: Step begins again`);
      }
      // The registers that the right answers name, on the real runtime.
      const ANSWERS = [['large-numbers/take-away', {t0: '8192'}], ['first-programs/stepping', {t0: '3', t1: '4', t2: '5'}], ['text/text-end', {t1: '0'}], ['functions/self-call', {t1: '6'}]];
      for (const [key, holds] of ANSWERS) {
        await go(`${key}/`); await openStep(page, 'run'); await press(page, 'run');
        const shown = await page.$$eval('.register', nodes => Object.fromEntries(nodes.map(node => [node.querySelector('dt').textContent.trim(), node.querySelector('dd').firstChild.textContent.trim()])));
        for (const [name, value] of Object.entries(holds)) assert.match(shown[name] ?? '', new RegExp(`^${value}\\b`), `${key}: ${name} ${JSON.stringify(shown)}`);
      }
      // A changed example runs as a whole.
      await go('decisions/branch/'); await openStep(page, 'run');
      await write(page, (await code(page)).replace('li t0, 7', 'li t0, 3'));
      assert.equal(await page.locator('[data-run]').innerText(), 'Run');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('lesson 1.1: the goal shows the two lines, a second hint is plainer, and the general one shows the lines again', async () => {
      const {page, context, errors, go} = await open(live), goal = 'Hi\nBye';
      await go('first-programs/first-program/'); await openStep(page, 'fix');
      assert.equal(await page.locator('[data-fix-goal] pre').innerText(), goal);
      const given = await code(page), told = page.locator('[data-fix-feedback]');
      const say = async words => { await write(page, given.replace('Hi Bye', () => words)); await press(page, 'run'); return told.innerText(); };
      // What a learner typed who read the word in the old goal as part of the text.
      assert.match(await say('Hi and Bye'), /word and should not show.*Which word should have/);
      assert.equal(await told.locator('pre').count(), 0);
      // The same place again, by another way.
      assert.match(await say('Hi Bye'), /^Not right yet\.\s+Take out everything after Hi and before Bye in the text, .* put \\n in that place/);
      assert.match(await say('Hello'), /exactly this:/);
      assert.equal(await told.locator('pre').innerText(), goal);
      assert.match(await say('Hi\nBye'), /^Fixed\.\s+.*goes on to the next line/);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('the third wrong try offers the answer. It stays, changes no program, and leaves no mark', async () => {
      const {page, context, errors, go} = await open(live);
      page.on('dialog', dialog => dialog.accept());
      const link = page.locator('[data-answer] button'), answer = page.locator('.answer');
      const seen = async () => [await link.isVisible(), await answer.isVisible()];
      await go('first-programs/add/'); await openStep(page, 'fix');
      const given = await code(page);
      const say = async line => { await write(page, given.replace('add t1, t2, t0', line)); await press(page, 'run'); };
      // The program as it was given is no try, and neither is the same program once more.
      await press(page, 'run'); await press(page, 'run');
      await say('add t2, t0, t1'); await press(page, 'run');
      // One that does not build is a try.
      await say('add t0, t1');
      assert.deepEqual(await seen(), [false, false]);
      await go('first-programs/add/');
      await say('add t0, t1, t1');
      assert.deepEqual(await seen(), [true, false]);
      await go('first-programs/add/');
      assert.deepEqual(await seen(), [true, false], 'the count is kept');
      await link.press('Enter');
      assert.deepEqual(await seen(), [false, true]);
      assert.equal(await page.evaluate(() => document.activeElement.className), 'answer');
      assert.ok(await inView(page, '.answer pre'));
      assert.match(await answer.innerText(), /^In the program you were given, line 7 should be:\s+add t0, t1, t2\s+The register that gets the sum stands first/);
      assert.match(await code(page), /add t0, t1, t1/);
      assert.equal(await page.locator('[data-done]').isVisible(), false);
      await go('first-programs/add/');
      assert.deepEqual(await seen(), [false, true], 'the answer stays');
      await say('add t0, t1, t2');
      await page.waitForSelector('[data-done]:not([hidden])');
      assert.match(await text(page, 'fix-feedback'), /^Fixed\./);
      await go('');
      assert.equal(await homeCount(page, 'first-programs/add'), 1);
      // The next lesson has its own count.
      await go('first-programs/running-total/'); await openStep(page, 'fix');
      assert.deepEqual(await seen(), [false, false]);
      await go('first-programs/add/');
      await page.getByRole('button', {name: 'Start this lesson again'}).click(); await rest(page); await openStep(page, 'fix');
      assert.deepEqual(await seen(), [false, false]);
      await say('add t2, t0, t1');
      assert.deepEqual(await seen(), [false, false], 'the count begins again');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Step works on every task and practice page', async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width: 390, height: 844}});
      for (const unit of units.filter(unit => !unit.question && unit.answer)) {
        await go(`${unit.key}/`);
        // An answer that is only a part of the program leaves the given program to step through.
        if (unit.answer.includes('_start:')) await write(page, unit.answer);
        await press(page, 'step-button'); await press(page, 'step-button');
        assert.match(await text(page, 'status'), /^(?:Line \d+|Thread [A-D]|The first of the \d+ instructions of line \d+) ran\b/, unit.key + ': ' + await text(page, 'status'));
        assert.doesNotMatch(await page.locator('main').innerText(), /Something went wrong/, unit.key + ': ' + await text(page, 'status'));
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('a task, more practice and a challenge offer a whole program after three wrong tries', async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width: 820, height: 1180}});
      page.on('dialog', dialog => dialog.accept());
      const link = page.locator('[data-answer] button'), answer = page.locator('.answer');
      const three = async (mark, unit) => {
        const given = await code(page);
        for (const line of ['nop', 'nope', 'li t5, 1']) {
          assert.equal(await link.isVisible(), false);
          await write(page, given.replace(mark, line)); await press(page, 'run');
        }
        // With several files the result stands under the code, and the link to the answer comes into view with it.
        if (/^#file /.test(given)) assert.ok(await inView(page, '[data-answer] button'), 'the link to the answer is in view');
        await link.click();
        // A page whose program needs mending shows the lines that change, and any other page a whole program.
        assert.match(await answer.innerText(), !/^# (Your code|Write your program) here$/.test(mark) ? /^In the program you were given, / : /^This is one program that passes\. Other programs can pass too\.\s+(#file \S+\n)?\.(text|data)\n/);
        assert.equal(await page.locator('.answer pre').evaluate(node => node.scrollWidth > node.clientWidth), false, 'a line is cut off');
        // With the answer open, the result of a right program stays in view, though the answer is taller than the window.
        if (unit && /^#file /.test(given)) {
          await write(page, mend(unit.fix.program, ATTEMPTS[unit.key].right[0])); await press(page, 'run');
          assert.ok(!(await page.locator('[data-fix-feedback]').evaluate(node => node.classList.contains('is-wrong'))), await text(page, 'fix-feedback'));
          assert.ok(await inView(page, '[data-fix-feedback]'), 'the result of the right program is in view');
        }
      };
      for (const unit of units.filter(unit => unit.kind !== 'lesson')) {
        await go(`${unit.key}/`);
        const mark = ['# Your code here', '# Write your program here', '# End the program', '# Start code here', '# Start the timer here', '# Your handler here'].find(mark => unit.fix.program.includes(mark))
          // Else a comment of the program: any change to it is a new try, and wrong.
          ?? unit.fix.program.match(/^[ \t]*(# \S.*)$/m)?.[1];
        assert.ok(mark, `${unit.key} has a line for the learner to replace`);
        await three(mark, unit);
      }
      await go('playground/');
      await page.click('[data-challenge="play.swap"] button');
      await three('# Your code here');
      // The count and the answer belong to this program.
      await page.click('[data-challenge="play.five"] button');
      assert.deepEqual([await link.isVisible(), await answer.isVisible()], [false, false]);
      await page.click('[data-challenge="play.swap"] button');
      assert.ok(await answer.isVisible());
      await go('playground/');
      assert.ok(await answer.isVisible());
      await write(page, (await answer.locator('pre').innerText()) + '\n'); await press(page, 'run');
      assert.match(await text(page, 'fix-feedback'), /The numbers changed places/);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('what the program did stays on the page while a slow device checks it', async () => {
      const {page, context, errors, go} = await open(live);
      // The check asks for its trials 600 ms late.
      await page.addInitScript(() => {
        const post = MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage = function (message, ...rest) { message?.cmd === 'trials' ? setTimeout(() => { window.checked = true; post.call(this, message, ...rest); }, 600) : post.call(this, message, ...rest); };
      });
      await go('first-programs/add/'); await openStep(page, 'fix');
      for (let i = 0; i < 2; i++) {
        await page.evaluate(() => { window.checked = false; });
        await page.click('[data-run]');
        await page.waitForFunction(() => window.checked);
        assert.equal(await text(page, 'status'), 'The program ran to its end.');
        await settled(page);
        assert.equal(await text(page, 'status'), 'The program ran to its end.');
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('a step past the last line says so, and names no register that is not in the program', async () => {
      const {page, context, errors, go} = await open(live);
      const past = async last => {
        for (let i = 0; i < 20 && !new RegExp(`^Line ${last} ran`).test(await text(page, 'status')); i++) await press(page, 'step-button');
        assert.match(await text(page, 'status'), /There is no line after line \d+\.$/);
        await press(page, 'step-button');
        assert.equal(await text(page, 'status'), 'The processor went on past the last line. What the processor runs now is not part of your program.');
        assert.equal(await text(page, 'others'), 'Also in use: t0 holds 7, t1 holds 5');
        for (let i = 0; i < 60 && !await page.locator('[data-problem]').isVisible(); i++) { assert.ok(!/Line 0/.test(await text(page, 'status'))); await press(page, 'step-button'); }
        assert.match(await text(page, 'problem'), /^The program ran past its last line/);
      };
      // Step stands in step 3, after Run in step 2.
      await go('first-programs/end/'); await openStep(page, 'run'); await press(page, 'run'); await rest(page); await openStep(page, 'why'); await past(11);
      // In step 4 too, when the learner has taken the request away.
      await openStep(page, 'fix'); await write(page, chapter.lessons.at(-1).program); await past(11);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('an endless program ends by itself, and the page works again', async () => {
      const {page, context, go} = await open(live), given = chapter.lessons[1];
      await go('first-programs/stepping/');
      await write(page, given.program.replace('    # End', 'again:\n    j again\n    # End'));
      await openStep(page, 'run');
      await page.click('[data-run]');
      await page.waitForFunction(() => document.querySelector('[data-status]').textContent === 'Running.');
      await settled(page);
      assert.match(await text(page, 'problem'), /still running after 5 seconds/);
      await write(page, given.program);
      await press(page, 'run');
      assert.match(await text(page, 'status'), /ran to its end/);
      await context.close();
    });
    await check('work in another tab is not written over by a look around', async () => {
      const {page, context, go} = await open(live), other = await context.newPage(), mine = chapter.lessons[1].program.replace('x0, 4', 'x0, 8');
      await go('first-programs/stepping/');
      await page.check('input[value="A"]');
      await other.goto(live + 'first-programs/stepping/'); await other.waitForSelector('article[data-ready]');
      await other.fill('[data-code]', mine);
      await openStep(page, 'run'); await openStep(page, 'fix');
      await other.reload(); await other.waitForSelector('article[data-ready]');
      await openStep(other, 'read');
      assert.equal(await other.inputValue('[data-code]'), mine);
      await context.close();
    });
    await check('a guess in an old tab keeps the work that another tab has finished', async () => {
      for (const asleep of [false, true]) {
        const {page, context, go} = await open(live), other = await context.newPage(), unit = chapter.lessons[1], right = mend(unit.fix.program, ATTEMPTS['first-programs/stepping'].right[0]);
        // A tab that sleeps does not hear of the other one's work.
        if (asleep) await page.addInitScript(() => addEventListener('storage', event => event.stopImmediatePropagation(), true));
        await go('first-programs/stepping/');
        await other.goto(live + 'first-programs/stepping/#step-4'); await other.waitForSelector('article[data-ready]');
        await other.fill('[data-code]', right); await press(other, 'run');
        await other.waitForSelector('[data-done]:not([hidden])');
        await page.check('input[value="B"]');
        const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('riscv-assembly:lesson:first-programs/stepping')));
        assert.deepEqual([kept.done, kept.fix, kept.choice], [true, right, 'B']);
        await openStep(page, 'fix');
        assert.equal(await code(page), right);
        assert.ok(await page.locator('[data-done]').isVisible());
        // Both change the same program. What this page's learner typed stays.
        await other.fill('[data-code]', `${right}# there\n`);
        await write(page, `${right}# here\n`);
        assert.match(await code(page), /# here/);
        // Start again in one tab starts the other one again too, when nothing was changed there.
        other.on('dialog', dialog => dialog.accept());
        await other.bringToFront(); await other.click('text=Start this lesson again');
        if (!asleep) assert.equal(await page.locator('[data-done]').isVisible(), false);
        await context.close();
      }
    });
    await check('the bar, the numbers, the old value and the mark of old results are right', async () => {
      const {page, context, go} = await open(live), given = chapter.lessons[1].program;
      // Step stands in step 3, after Run in step 2.
      await go('first-programs/stepping/'); await openStep(page, 'run'); await press(page, 'run'); await rest(page); await openStep(page, 'why');
      // The bar stands on the row of its line, also with the cursor on the empty line at the end.
      const bar = async line => assert.ok(await page.evaluate(line => {
        const high = parseFloat(getComputedStyle(document.querySelector('[data-code]')).lineHeight);
        const bar = document.querySelector('[data-marker]').getBoundingClientRect(), code = document.querySelector('[data-code]'), numbers = document.querySelector('[data-numbers]').getBoundingClientRect();
        return code.scrollTop === 0 && Math.abs(bar.top - code.getBoundingClientRect().top - (line - 1) * high) < 1.5 && Math.abs(numbers.top - code.getBoundingClientRect().top) < 1.5 && Math.abs(bar.height - high) < 1.5 && code.scrollHeight <= code.clientHeight;
      }, line), `the bar is not on line ${line}`);
      await press(page, 'step-button'); await bar(6);
      await press(page, 'step-button'); await bar(7);
      // A phone can make text larger. Then a line is higher than 24px.
      for (const high of ['27.5px', '40px', '']) { await page.evaluate(high => { document.querySelector('.editor').style.lineHeight = high; }, high); await bar(7); }
      const cell = name => page.locator('.register', {hasText: new RegExp(`^${name}`)}).innerText();
      assert.match(await cell('t1'), /4\s*was 0/);
      await write(page, given.replace('addi t2, t1, 1', 'addi t1, t1, 1'));
      assert.ok(await page.locator('article.is-stale').count(), 'the numbers are of the program before the change');
      assert.equal(await text(page, 'status'), 'You have changed the program. Run it to see what it does now.');
      for (let i = 0; i < 3; i++) await press(page, 'step-button');
      assert.equal(await page.locator('article.is-stale').count(), 0);
      assert.match(await cell('t1'), /5\s*was 4/);
      assert.ok(!/was/.test(await cell('t0')), 'only the register that changed says what it was');
      await write(page, given.replace('addi t1, x0, 4', 'addi t1 x0, 4'));
      await openStep(page, 'run');
      await page.focus('[data-code]'); await page.keyboard.press('Control+End');
      await press(page, 'run'); await rest(page); await bar(6);
      assert.match(await text(page, 'problem'), /^Look at line 6\./);
      await context.close();
    });
    await check('Stop shows on the first run of a page, while the machine is busy with an endless program', async () => {
      const {page, context, go} = await open(live);
      await go('first-programs/stepping/');
      await write(page, chapter.lessons[1].program.replace('    # End', 'again:\n    j again\n    # End'));
      await openStep(page, 'run');
      await page.click('[data-run]');
      // A fast start is over before the page says that it is getting ready.
      await page.waitForFunction(() => /Getting ready|Running/.test(document.querySelector('[data-status]').textContent));
      await page.locator('[data-stop]').click({timeout: 60000});
      await settled(page);
      assert.match(await page.locator('.run-results').innerText(), /You stopped the program\./);
      // Stop at the very start of a run, when the program may not be there yet.
      for (let i = 0; i < 12; i++) {
        await page.click('[data-run]');
        await page.waitForTimeout(i * 5);
        await page.evaluate(() => document.querySelector('[data-stop]').click());
        await settled(page);
        assert.match(await page.locator('.run-results').innerText(), /You stopped the program\./, `stop ${i}`);
      }
      await context.close();
    });
    await check('memory: a row for each number, what it was, and which registers point to it', async () => {
      for (const width of [320, 390, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 844}});
        const rows = () => page.$$eval('[data-memory] tr', nodes => nodes.slice(1).map(node => [...node.cells].map(cell => cell.innerText.trim().replace(/\s+/g, ' ')).join(' | ').trim()));
        const shows = () => page.locator('[data-memory]').isVisible();
        await go('lists/load/');
        assert.equal(await shows(), false, 'nothing to show before the program runs');
        await tryOut(page);
        const steps = [];
        for (let i = 0; i < 2; i++) { await press(page, 'step-button'); steps.push(...await rows()); }
        assert.deepEqual(steps, ['69888 | price | 250 | t0', '69888 | price | 250 | t0']);
        assert.match(await text(page, 'status'), /^Line 9 ran\. Now t1 holds 250\./);
        // Another program: two numbers, one of them stored, with a register inside a row.
        const source = await code(page);
        await write(page, source.replace('.dword 250', '.dword 250, -3').replace('ld t1, 0(t0)', 'addi t1, t0, 13\n    sd x0, 0(t0)'));
        assert.ok(await page.locator('.is-stale [data-memory]').isVisible(), 'the old table stays, and looks old');
        for (let i = 0; i < 3; i++) await press(page, 'step-button');
        assert.deepEqual((await rows()).map(row => row.replace(/\d{5}/g, 'N')), ['N | price | 0 was 250 | t0', 'N |  | -3 | t1 at N']);
        assert.match(await text(page, 'status'), /^Line 10 ran\. Now memory at price holds 0\. (?:Next is line|Then lines \d+ to \d+ ended)/);
        assert.deepEqual((await rows()).map(row => row.split('|')[2].trim()), ['0 was 250', '-3']);
        await press(page, 'step-button');
        assert.deepEqual((await rows()).map(row => row.split('|')[2].trim()), ['250', '-3'], 'from the start again');
        await press(page, 'run');
        assert.deepEqual((await rows()).map(row => row.split('|')[2].trim()), ['0', '-3'], 'after a whole run');
        // A program without a number in memory has no table, and a Reset takes the table away.
        await write(page, source.replace(/^[^]*(?=\.text)/, '').replace(/ {4}la.*\n {4}ld.*\n/, '')); await press(page, 'run');
        assert.equal(await shows(), false);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('memory: single bytes, letters and words, each as the lesson says', async () => {
      for (const width of [320, 390, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 844}});
        const heads = () => page.$$eval('[data-memory] th', nodes => nodes.map(node => node.textContent));
        const rows = () => page.$$eval('[data-memory] tr', nodes => nodes.slice(1).map(node => [...node.cells].slice(1).map(cell => cell.innerText.trim().replace(/\s+/g, ' ')).join(' | ').trim()));
        const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
        await go('text/change-letter/'); await tryOut(page);
        for (let i = 0; i < 3; i++) await press(page, 'step-button');
        assert.deepEqual(await heads(), ['Address', 'Name', 'Holds', 'Letter', 'Register pointing here']);
        assert.deepEqual(await rows(), ['word | 83 was 72 | S | t0', '| 97 | a |', '| 110 | n |', '| 100 | d |', '| 0 |  |']);
        assert.match(await text(page, 'status'), /^Line 10 ran\. Now memory at word holds 83, the letter S\. (?:Next is line|Then lines \d+ to \d+ ended)/);
        assert.ok(await wide());
        await write(page, (await code(page)).replace('sb t1', 'sd t1'));
        for (let i = 0; i < 3; i++) await press(page, 'step-button');
        assert.match(await text(page, 'status'), /^Line 10 ran\. Now 4 rows of the Memory table have changed\. (?:Next is line|Then lines \d+ to \d+ ended)/);
        await go('text/parts/'); await tryOut(page); await press(page, 'step-button');
        assert.deepEqual(await heads(), ['Address', 'Name', 'Holds', 'Register pointing here']);
        assert.deepEqual(await rows(), ['stock | 12 | t0', '| 250 |', '| 30 |', '| 400 |']);
        await go('text/byte-order/'); await tryOut(page); await press(page, 'step-button');
        assert.deepEqual((await rows()).map(row => row.split('|')[1].trim()), ['0x88', '0x77', '0x66', '0x55', '0x44', '0x33', '0x22', '0x11']);
        // A copy that is too long goes over the number after its room.
        await go('text/room/'); await openStep(page, 'run'); await press(page, 'run');
        assert.deepEqual((await rows()).map(row => row.split('|').slice(0, 3).map(part => part.trim()).join(' ').trim()), ['room 72 H', '101 e', '108 l', '108 l', 'price 111']);
        assert.ok(await wide());
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('instructions: line, address, number and words, with the next one marked as in the program', async () => {
      for (const width of [320, 390, 820, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 844}});
        const rows = () => page.$$eval('[data-instructions] tr', nodes => nodes.slice(1).map(node => [...node.cells].map(cell => cell.textContent).join(' | ')));
        const shows = () => page.locator('[data-instructions]').isVisible();
        await go('instructions/run-number/');
        assert.equal(await shows(), false, 'nothing to show before the program runs');
        await tryOut(page);
        await press(page, 'step-button');
        const first = await rows(), start = Number(first[0].split(' | ')[1]);
        assert.deepEqual(first.slice(0, 4), [`4 | ${start} | 0x01400293 | addi t0, x0, 20`, `▸Next: 5 | ${start + 4} | 0x01600313 | addi t1, x0, 22`, `8 | ${start + 8} | 0x006283b3 | add t2, t0, t1`, `11 | ${start + 12} | 0x00000513 | addi a0, x0, 0`]);
        // A screen reader hears the word, and not the mark.
        const spoken = await page.locator('[data-instructions] table').ariaSnapshot();
        assert.match(spoken, /table "What the processor gets"/);
        assert.match(spoken, /cell "Next: 5"/);
        assert.doesNotMatch(spoken, /▸/);
        const look = await page.evaluate(() => {
          const row = document.querySelector('.instructions .is-next'), marker = document.querySelector('[data-marker]'), box = row.closest('.rounds-box');
          return {same: [...row.cells].every(cell => getComputedStyle(cell).backgroundColor === getComputedStyle(marker).backgroundColor), line: document.querySelector('[data-numbers]').textContent.split('\n').find(text => text.includes('▸'))?.replace(/\D/g, ''),
            fits: box.scrollWidth <= box.clientWidth, page: document.documentElement.scrollWidth <= innerWidth, heads: [...box.querySelectorAll('th')].every(node => node.scrollWidth <= node.clientWidth), stop: box.tabIndex};
        });
        assert.deepEqual(look, {same: true, line: '5', fits: true, page: true, heads: true, stop: -1});
        await press(page, 'run');
        assert.ok((await rows()).every(row => !row.includes('Next')), 'nothing is next after the end');
        await write(page, (await code(page)).replace('22', '23'));
        assert.ok(await page.locator('.is-stale [data-instructions]').isVisible(), 'the old table stays, and looks old');
        // A line that is built as two instructions has two rows, and the widest line still fits.
        await write(page, '.data\nlong_name:\n    .dword 5\n.text\n.globl _start\n_start:\n    la t0, long_name\n    addiw t2, t1, -2048\n    ld t1, -2048(t0)\n    beq t1, x0, long_label\nlong_label:\n    .word 0\n');
        await press(page, 'step-button');
        const all = await rows();
        assert.equal(all.length, 6);
        assert.match(all[1], /^▸Next: /);
        assert.match(all[4], / \| beq t1, x0, long_label$/);
        assert.match(all[5], / \| 0x00000000 \| only a number$/);
        assert.ok(await page.evaluate(() => { const box = document.querySelector('[data-instructions] .rounds-box'); return box.scrollWidth <= box.clientWidth && document.documentElement.scrollWidth <= innerWidth; }), `fits at ${width} px`);
        // The chapter's other two forms: a distance in place of a label, and instructions in the Memory table.
        await go('instructions/branch-distance/'); await tryOut(page); await press(page, 'step-button');
        assert.match((await rows())[1], /^▸Next: .* \| beq t0, x0, \.\+12$/);
        await press(page, 'step-button');
        assert.ok((await rows()).every(row => !row.includes('Next')), 'the branch goes to the ending, and that ends the program');
        await go('instructions/find-registers/'); await tryOut(page); await press(page, 'step-button');
        assert.equal(await page.locator('[data-instructions]').count(), 0);
        assert.deepEqual(await page.$$eval('[data-memory] tr', nodes => nodes.slice(1).map(node => [...node.cells].slice(1).map(cell => cell.innerText.trim()).join(' | '))), ['code | 0x00628e33 | t0']);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('memory: no column is cut on any page, beside the program or under it', async () => {
      for (const width of [390, 820, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 1180}});
        for (const unit of units.filter(unit => unit.memory)) {
          await go(`${unit.key}/`); if (unit.question) await tryOut(page);
          await press(page, 'step-button');
          assert.ok(await page.locator('[data-memory] .rounds-box').isVisible(), `${unit.key} has a table`);
          const box = await page.evaluate(() => { const node = document.querySelector('[data-memory] .rounds-box'); return {holds: node.scrollWidth, has: node.clientWidth, page: document.documentElement.scrollWidth <= innerWidth}; });
          assert.ok(box.holds <= box.has && box.page, `${unit.key} at ${width} px: ${box.holds} in ${box.has}`);
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('a loop: each round in a table, out of a long one in one go, and Stop out of an endless one', async () => {
      for (const width of [320, 390, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 844}});
        const shown = () => page.$$eval('.controls button', nodes => nodes.filter(node => node.checkVisibility()).map(node => node.textContent));
        const status = () => page.locator('[data-status]').innerText();
        const rows = () => page.$$eval('[data-rounds] tr', nodes => nodes.map(node => [...node.cells].map(cell => cell.textContent).join(' ')));
        const next = async (button = 'round') => { await page.click(`[data-${button}]`); await settled(page); };
        const change = async (from, to) => { const source = await code(page); assert.ok(source.includes(from)); await write(page, source.replace(from, to)); };
        await go('decisions/loop/'); await tryOut(page);
        assert.deepEqual(await shown(), ['Run', 'Step', 'Next round']);
        await next();
        assert.equal(await status(), 'Round 1 of the loop begins. Next is line 9: blt t0, t1, done');
        assert.deepEqual(await shown(), ['Run', 'Step', 'Next round', 'Start again', 'Leave the loop']);
        const place = await page.locator('[data-round]').boundingBox();
        // Step and Next round go together.
        for (let i = 0; i < 4; i++) { await page.click('[data-step-button]'); await settled(page); }
        await next();
        assert.deepEqual(await rows(), ['Round t0 t1 t2', '1 3 1 0', '2 3 2 1', '3 3 3 3']);
        assert.deepEqual(await page.$$eval('.register .was', nodes => nodes.map(node => node.textContent)), ['', 'was 2', 'was 1']);
        assert.deepEqual(await page.locator('[data-round]').boundingBox(), place, 'the button stays where it is');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await next(); await next();
        // The lines that end every program are not what this lesson teaches, so they run at once.
        assert.equal(await status(), 'The loop has ended. Then lines 16 to 18 ended the program.');
        assert.deepEqual(await shown(), ['Run', 'Step', 'Next round']);
        // Out of a long loop, by the keyboard. The focus does not go away with the button.
        await change('li t0, 3', 'li t0, 100');
        await next();
        await page.focus('[data-leave]'); await page.keyboard.press('Enter'); await settled(page);
        assert.equal(await status(), 'The loop has ended. Then lines 16 to 18 ended the program.');
        assert.match(await page.locator('[data-rounds]').innerText(), /The last 5 of 101 rounds\./);
        assert.equal((await rows()).at(-1), '101 100 101 5050');
        assert.ok(await page.evaluate(() => document.activeElement.matches('[data-round]')), 'the focus is on Next round');
        // An endless one: it waits after 3 seconds and says so. Stop ends that sooner, with the
        // rounds that ran, and the program goes on from there. The focus does not go away with Stop.
        await change('addi t1, t1, 1', 'addi t1, t1, 0');
        await next(); await next('leave');
        assert.match(await status(), /^The loop has not ended after \d{2,} rounds, and it may never end\. Look at the table: does a number move towards the end of the loop\? Next is line 9/);
        const last = async () => Number((await rows()).at(-1).split(' ')[0]), long = await last();
        await page.focus('[data-leave]'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-stop]:visible'); await page.focus('[data-stop]'); await page.keyboard.press('Enter'); await settled(page);
        assert.match(await status(), /^You stopped the program\. Next is line \d+: /);
        assert.ok(await page.evaluate(() => document.activeElement.matches('[data-leave], [data-run]')), 'the focus is on a button');
        const then = await last();
        assert.ok(then > long, `${then} after ${long}`);
        await next();
        assert.equal(await last(), then + 1);
        // Run shows no rounds, and a program without a loop has no button for them.
        await change('addi t1, t1, 0', 'addi t1, t1, 1');
        await page.click('[data-run]'); await settled(page);
        assert.equal(await page.locator('[data-rounds]').isVisible(), false);
        await change('j loop', 'j done');
        assert.deepEqual(await shown(), ['Run', 'Step']);
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('loops in a loop are told apart, large numbers stay whole, and a round that never comes is not waited for', async () => {
      const END = '    li a0, 0\n    li a7, 93\n    ecall\n', nested = `.globl _start\n_start:\n    li t0, 2\nouter:\n    li t1, 0\ninner:\n    addi t1, t1, 1\n    li t2, 3\n    blt t1, t2, inner\n    addi t0, t0, -1\n    bnez t0, outer\n${END}`;
      for (const width of [320, 390, 820, 1280]) {
        const {page, context, errors, go} = await open(live, {viewport: {width, height: 844}});
        const status = () => page.locator('[data-status]').innerText(), title = () => page.locator('[data-rounds] h3').innerText();
        const press = async button => { await page.click(`[data-${button}]`); await settled(page); };
        const heads = () => page.locator('[data-rounds] tr').first().locator('th').allInnerTexts();
        await go('playground/');
        await write(page, nested);
        await press('round'); assert.match(await status(), /^Round 1 of the loop at line 5 begins\./);
        // a0 and a7 are not in the loop.
        assert.deepEqual(await heads(), ['Round', 't0', 't1', 't2']);
        await press('round'); assert.match(await status(), /^Round 1 of the loop at line 7 begins\./);
        assert.deepEqual(await heads(), ['Round', 't1', 't2']);
        await press('leave'); assert.match(await status(), /^The loop at line 7 has ended\. Next is line 10/);
        assert.equal(await title(), 'Each time line 7 was next');
        await press('round'); assert.match(await status(), /^Round 2 of the loop at line 5 begins\./);
        // Out of the outer loop. The table is its own, not that of the inner one.
        await press('leave'); assert.match(await status(), /^The loop at line 5 has ended\. Next is line 12/);
        assert.equal(await title(), 'Each time line 5 was next');
        // Seven registers with large numbers: each stays in one line, and the box scrolls, not the page.
        await write(page, `.globl _start\n_start:\n    li t0, -1\nloop:\n${[1, 2, 3, 4, 5, 6].map(n => `    srli t${n}, t0, ${n}\n    xor t${n}, t${n}, t0\n`).join('')}    j loop\n${END}`);
        await press('round'); await press('round');
        const table = await page.evaluate(() => {
          const box = document.querySelector('.rounds-box');
          box.scrollLeft = 1e4;
          const [head, row] = [...box.querySelectorAll('th[scope]')].filter(node => node.cellIndex === 0).map(node => node.getBoundingClientRect());
          return {lines: Math.max(...[...box.querySelectorAll('td,th')].map(node => node.getBoundingClientRect().height)), page: document.documentElement.scrollWidth <= innerWidth,
            stays: head.left >= box.getBoundingClientRect().left - 1 && row.right <= box.getBoundingClientRect().right, scrolls: box.scrollWidth > box.clientWidth, stop: box.tabIndex, role: box.getAttribute('role'),
            label: box.getAttribute('aria-label'), rows: box.querySelectorAll('th[scope=row]').length, name: document.getElementById(box.querySelector('table').getAttribute('aria-labelledby')).textContent};
        });
        assert.ok(table.lines < 45, `${table.lines} px high`);
        assert.deepEqual({...table, lines: 0}, {lines: 0, page: true, stays: true, scrolls: true, stop: 0, role: 'region', label: 'Each time line 5 was next', rows: 2, name: 'Each time line 5 was next'});
        if (width === 390) {
          // A jump through a register makes a loop that the page does not see.
          await write(page, `.globl _start\n_start:\n    la t0, again\nagain:\n    jr t0\nnever:\n    j never\n${END}`);
          await press('round');
          assert.match(await status(), /^No new round has begun after 3 seconds\. The program may go on for ever\. Next is line 5/);
          await press('step-button');
          assert.match(await status(), /^Line 5 ran\./);
          // A loop without a register has no table to look at.
          await write(page, `.globl _start\n_start:\na:\n    j a\n`);
          await press('round'); await press('leave');
          assert.match(await status(), /^The loop has not ended after \d+ rounds, and it may never end\. Next is line 4/);
          assert.equal(await page.locator('[data-rounds]').isVisible(), false);
          // Round 1 of a loop at the first instruction begins with the program, with 0 in each register.
          await write(page, `.globl _start\n_start:\n    addi t0, t0, 1\n    li t1, 3\n    blt t0, t1, _start\n${END}`);
          const begun = () => page.locator('[data-rounds] tr').allInnerTexts().then(all => all.slice(1).map(text => text.trim().split(/\s+/).join(' ')));
          await press('step-button');
          assert.match(await status(), /^Line 3 ran\. Now t0 holds 1\. Next is line 4/);
          assert.deepEqual(await begun(), ['1 0 0']);
          await press('round');
          assert.match(await status(), /^Round 2 of the loop begins\. Next is line 3/);
          assert.deepEqual(await begun(), ['1 0 0', '2 1 3']);
          await press('restart'); assert.deepEqual(await begun(), ['1 0 0']);
          await press('leave'); assert.match(await status(), /^The loop has ended\. Next is line 6/);
          assert.deepEqual(await begun(), ['1 0 0', '2 1 3', '3 2 3']);
          // The outer loop never ends, and the inner one does each time. Leave is about the outer one.
          await write(page, `.globl _start\n_start:\n    li t0, 0\nouter:\n    li t1, 2000\ninner:\n    addi t1, t1, -1\n    bnez t1, inner\n    j outer\n`);
          await press('round'); await press('leave');
          assert.match(await status(), /^The loop at line 5 has not ended after \d+ rounds, and it may never end\./);
          assert.equal(await title(), 'Each time line 5 was next');
        }
        assert.deepEqual(errors, []);
        await context.close();
      }
    });
    await check('a Stop that gets lost on its way is asked again, until the program has stopped', async () => {
      const {page, context, go} = await open(live);
      // The first two requests to stop never arrive, although the program runs already.
      await page.addInitScript(() => {
        const {postMessage} = MessagePort.prototype;
        window.lost = 0; window.running = false;
        MessagePort.prototype.postMessage = function (message, ...rest) { window.running ||= message?.cmd === 'run'; return message?.cmd === 'interrupt' && window.lost < 2 ? void window.lost++ : postMessage.call(this, message, ...rest); };
      });
      await go('first-programs/stepping/');
      await write(page, chapter.lessons[1].program.replace('    # End', 'again:\n    j again\n    # End'));
      await openStep(page, 'run');
      await page.click('[data-run]');
      await page.waitForFunction(() => window.running && !document.querySelector('[data-stop]').hidden);
      await page.click('[data-stop]');
      await settled(page);
      assert.match(await page.locator('.run-results').innerText(), /You stopped the program\./);
      assert.equal(await page.evaluate(() => window.lost), 2);
      await context.close();
    });
    await check('a Stop before the build, or between the build and the run, stops the program before it starts', async () => {
      const {page, context, go} = await open(live);
      await page.addInitScript(() => {
        const {postMessage} = MessagePort.prototype;
        let build;
        window.sent = []; window.stopAfterBuild = false;
        MessagePort.prototype.postMessage = function (message, ...rest) {
          if (message?.cmd) window.sent.push(message.cmd);
          if (message?.cmd === 'build') build = message.id;
          return postMessage.call(this, message, ...rest);
        };
        // This hears the reply to the build before the page does.
        window.MessageChannel = class extends MessageChannel {
          constructor() {
            super();
            this.port1.addEventListener('message', ({data}) => { if (window.stopAfterBuild && data.id === build) document.querySelector('[data-stop]').click(); });
          }
        };
      });
      await go('first-programs/stepping/');
      await openStep(page, 'run');
      const sent = () => page.evaluate(() => window.sent.splice(0).filter(name => name === 'build' || name === 'run' || name === 'step'));
      const stopped = async () => { await settled(page); assert.match(await page.locator('.run-results').innerText(), /You stopped the program\./); };
      // Run in step 2 answers the question. Then Step stands in step 3.
      await press(page, 'run'); await rest(page);
      for (const button of ['[data-run]', '[data-step-button]']) {
        if (button === '[data-step-button]') await openStep(page, 'why');
        // Another text, so that it has to be built.
        await write(page, chapter.lessons[1].program.replace('# End', `# End ${button.length}`));
        await sent();
        await page.evaluate(name => { document.querySelector(name).click(); document.querySelector('[data-stop]').click(); }, button);
        await stopped();
        assert.deepEqual(await sent(), [], `${button}: nothing is built`);
        await page.evaluate(() => { window.stopAfterBuild = true; });
        await page.click(button);
        await stopped();
        assert.deepEqual(await sent(), ['build'], `${button}: it is built, and does not run`);
        await page.evaluate(() => { window.stopAfterBuild = false; });
      }
      // The next one runs as always.
      await openStep(page, 'run');
      await page.click('[data-run]'); await settled(page);
      assert.deepEqual(await sent(), ['run']);
      assert.doesNotMatch(await page.locator('.run-results').innerText(), /You stopped the program\./);
      await context.close();
    });
    await check('the last page of each chapter asks what was unclear, and for a star once every part is done', async () => {
      const {page, context, go} = await open(plain);
      for (const chapter of COURSE.chapters) {
        const parts = [...chapter.lessons, chapter.task], last = parts.at(-1), star = page.locator('.chapter-star');
        await go(`${chapter.folder}/${last.folder}/`); await page.waitForSelector('.chapter-end');
        assert.equal(await star.isVisible(), false, chapter.folder);
        const form = new URL(await page.locator('.chapter-end > p a').getAttribute('href'));
        assert.equal(form.origin + form.pathname, 'https://github.com/snowch-labs/riscv-assembly-lab/issues/new');
        assert.equal(form.searchParams.get('chapter'), `Chapter ${chapter.number}: ${chapter.title}`);
        const done = keys => page.evaluate(keys => { for (const key of keys) localStorage.setItem('riscv-assembly:lesson:' + key, '{"done":true}'); }, keys);
        await done(parts.slice(1).map(part => part.key)); await page.reload(); await page.waitForSelector('.chapter-end');
        assert.equal(await star.isVisible(), false, `${chapter.folder}: one part is left`);
        await done([parts[0].key]); await page.reload(); await page.waitForSelector('.chapter-end');
        // Two chapters at the most.
        assert.equal(await star.isVisible(), chapter.number <= 2, chapter.folder);
        await go(`${chapter.folder}/${parts[0].folder}/`);
        assert.equal(await page.locator('.chapter-end').count(), 0, 'only the last page asks');
      }
      await context.close();
    });
    await check('a browser that keeps nothing says so in the lesson and on the home page', async () => {
      const {page, context, go} = await open(live);
      await page.addInitScript(() => { Storage.prototype.setItem = () => { throw Error('blocked'); }; });
      await go('first-programs/stepping/'); await page.check('input[value="A"]');
      assert.match(await text(page, 'storage'), /does not keep your changes/);
      await go('');
      assert.match(await text(page, 'next-progress'), /^This browser does not keep your progress/);
      await context.close();
    });
    await check('the keyboard alone does a lesson, and focus always shows', async () => {
      const {page, context, go} = await open(live, {viewport: {width: 1280, height: 800}});
      await go('first-programs/add/');
      const reach = async (selector, key = 'Tab') => {
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press(key);
          const [is, shows] = await page.evaluate(name => { const node = document.activeElement, style = getComputedStyle(node.matches('textarea') ? node.parentElement : node); return [node.matches(name), style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2]; }, selector);
          assert.ok(shows, 'focus does not show');
          if (is) return;
        }
        throw Error(`${key} does not reach ${selector}`);
      };
      await reach('input[type=radio]'); await page.keyboard.press('ArrowDown');
      await reach('[data-next=run]'); await page.keyboard.press('Enter'); await rest(page);
      assert.ok(await page.evaluate(() => document.activeElement.closest('[data-step=run] .step-title') !== null), 'the focus goes to the step');
      await reach('[data-run]', 'Shift+Tab'); await page.keyboard.press('Enter'); await settled(page);
      assert.match(await text(page, 'guess-feedback'), /^You chose B/);
      await reach('[data-next=why]'); await page.keyboard.press('Enter'); await rest(page);
      await reach('[data-step-button]', 'Shift+Tab');
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Enter'); await settled(page); }
      assert.match(await text(page, 'status'), /ended the program/);
      assert.ok(await page.evaluate(() => document.activeElement.matches('[data-step-button]')), 'Step keeps the focus');
      await reach('[data-next=fix]'); await page.keyboard.press('Enter'); await rest(page);
      await is(page, 'fix', 'Run and check');
      await context.close();
    });
    await check('Settings asks again for the runtime\'s address when it did not arrive', async () => {
      const {page, context, go} = await open(live, {serviceWorkers: 'block'});
      let down = true;
      await context.route(/\/runtime\.json$/, route => down ? route.abort() : route.continue());
      await go('first-programs/'); await page.click('#app-status-open'); await page.waitForSelector('#course-status:visible');
      assert.equal(await page.locator('#runtime-look').count(), 0);
      await page.keyboard.press('Escape'); down = false;
      await page.click('#app-status-open'); await page.waitForSelector('.runtime-storage-note:visible');
      await page.waitForSelector('#course-status', {state: 'hidden'});
      await context.close();
    });
    await check('only a learner who saved the course with an older version is offered the new one after a run', async () => {
      const {page, context, errors, go} = await open(live), offer = page.locator('.runtime-offer');
      await go('playground/'); await page.waitForFunction(() => window.courseCopyReady);
      await press(page, 'run'); await page.waitForTimeout(3000);
      assert.equal(await offer.count(), 0);
      await page.evaluate(async () => {
        localStorage.setItem('riscv-assembly-lab:runtime:saved', JSON.stringify({version: 'v0.0.1', sets: ['core']}));
        for (const name of await caches.keys()) if (name.includes('/runtime-')) await caches.delete(name);
      });
      await page.reload();  await page.waitForFunction(() => window.courseCopyReady);
      await press(page, 'run'); await offer.waitFor();
      assert.match(await offer.innerText(), /have a new version\. Update your saved course\?/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await offer.getByRole('button', {name: 'Not now'}).click();
      await page.reload();  await page.waitForFunction(() => window.courseCopyReady);
      await press(page, 'run'); await page.waitForTimeout(3000);
      assert.equal(await offer.count(), 0, 'one answer is enough');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Settings shows the files that the browser keeps after a run, and removes them', async () => {
      const {page, context, errors, go} = await open(live), box = page.locator('#app-status-dialog');
      const says = words => page.waitForFunction(source => new RegExp(source).test(document.getElementById('app-status-dialog').innerText), words);
      const kept = () => page.evaluate(async () => (await caches.keys()).filter(name => name.includes('/runtime-riscv/v')).length);
      await go('playground/'); await press(page, 'run');
      await page.waitForTimeout(1500);
      await go('first-programs/'); await page.click('#app-status-open'); await page.click('#runtime-look');
      // Files kept from a run are not a saved course.
      await says('This course is not saved on this device'); await says('Kept from your visits: 3\\.\\d MB');
      assert.equal(await page.locator('#runtime-keep').isVisible(), false, 'files are kept without a question');
      assert.ok(!/Linux|undefined/.test((await box.innerText()).replace(/Source of Linux/g, '')));
      await page.locator('#runtime-sources-line summary').click();
      assert.equal(await page.locator('#runtime-sources .runtime-sources a, #runtime-source-files a').count(), 17);
      await page.locator('#runtime-sources-line summary').click();
      for (const width of WIDTHS) {
        await page.setViewportSize({width, height: height(width)});
        assert.ok(await box.evaluate(node => node.scrollWidth <= node.clientWidth), `${width}`);
      }
      assert.deepEqual(await page.evaluate(contrast), []);
      await page.click('#runtime-remove'); await page.click('#runtime-confirm-remove'); await says('The files were removed');
      assert.equal(await kept(), 0);
      // Programs still run after that, and the browser keeps the files again.
      await go('playground/'); await press(page, 'run');
      assert.match(await text(page, 'status'), /^The program ran to its end/);
      await page.waitForFunction(async () => (await caches.keys()).some(name => name.includes('/runtime-riscv/v')));
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Settings speaks of files, not of Linux, when the details do not load', async () => {
      const {page, context, go} = await open(live), box = page.locator('#app-status-dialog');
      await context.route(/\/runtime-riscv\/.*frame\.html/, route => route.abort());
      await go('first-programs/'); await page.click('#app-status-open'); await page.click('#runtime-look');
      await page.waitForFunction(() => /could not be loaded/.test(document.getElementById('app-status-dialog').innerText));
      assert.doesNotMatch((await box.innerText()).replace(/Source of Linux/g, ''), /Linux/);
      await context.close();
    });
    await check('files that an older version left go by themselves after a run, and a file of anything else stays', async () => {
      const {page, context, errors, go} = await open(live), names = () => page.evaluate(async () => (await caches.keys()).map(name => name.replace(location.origin, '')).sort());
      await go('first-programs/');
      await page.evaluate(async () => { for (const folder of ['runtime-riscv/v0.1.0-rc.1/', 'runtime-riscv/v9.0.0/', 'runtime-linux/v0.2.0-rc.2/'])
        await (await caches.open(`runtime ${location.origin}/${folder}`)).put('/x', new Response('old')); });
      await page.click('#app-status-open'); await page.waitForTimeout(1500);
      assert.doesNotMatch(await page.locator('#app-status-dialog').innerText(), /rc\.1|other versions/i);
      assert.ok((await names()).includes('runtime /runtime-riscv/v0.1.0-rc.1/'), 'opening Settings removes nothing');
      await page.keyboard.press('Escape');
      await go('playground/'); await press(page, 'run');
      await page.waitForFunction(async () => !(await caches.keys()).some(name => name.includes('runtime-riscv/v0.1.0-rc.1')));
      const left = await names();
      assert.ok(left.includes('runtime /runtime-riscv/v9.0.0/') && left.includes('runtime /runtime-linux/v0.2.0-rc.2/'), left.join());
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('the lessons of Chapter 1 mark the lines to read, until the program has run or changed', async () => {
      const {page, context, errors, go} = await open(live);
      await go('first-programs/first-program/');
      const marked = () => page.evaluate(() => {
        const code = document.querySelector('[data-code]'), top = code.getBoundingClientRect().top + parseFloat(getComputedStyle(code).paddingTop);
        return [...document.querySelectorAll('.marker')].filter(node => !node.hidden).map(node => { const box = node.getBoundingClientRect(); return 1 + Math.round((box.top - top) / box.height); });
      });
      const at = [4], code = page.locator('[data-code]'), source = await code.inputValue();
      assert.deepEqual(await marked(), at);
      await code.fill(source + '#');
      assert.deepEqual(await marked(), []);
      await code.fill(source);
      assert.deepEqual(await marked(), at);
      await page.locator('[name=guess]').first().check();
      if (!await page.locator('[data-run]').isVisible()) await page.click('[data-step=run] .step-title button');
      await page.click('[data-run]'); await settled(page);
      assert.deepEqual(await marked(), []);
      // The program to mend has its line marked too, until the learner changes that program.
      // The page takes no tap while it glides to the result of the run.
      await page.waitForTimeout(1200);
      await openStep(page, 'fix');
      const broken = await code.inputValue();
      assert.equal(broken, chapter.lessons[0].fix.program);
      assert.deepEqual(await marked(), chapter.lessons[0].fix.focus);
      await code.fill(broken.replace('Hi Bye', 'Hi'));
      assert.deepEqual(await marked(), []);
      await code.fill(broken);
      for (const lesson of COURSE.chapters.slice(0, 2).flatMap(item => item.lessons)) { await go(`${lesson.key}/`); assert.deepEqual(await marked(), lesson.focus ?? [], lesson.key); }
      // Step, in step 3, marks only the line that is next, and no line once the program has ended.
      await go(`${chapter.lessons[1].key}/`);
      await page.locator('[name=guess]').first().check();
      await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      await page.click('[data-run]'); await settled(page); await page.waitForTimeout(1200);
      await page.click('[data-step=why] .step-title button'); await page.waitForTimeout(400);
      await page.click('[data-step-button]'); await settled(page);
      assert.equal((await marked()).length, 1);
      for (let i = 0; i < 4 && /Next is/.test(await text(page, 'status')); i++) { await page.click('[data-step-button]'); await settled(page); assert.ok((await marked()).length <= 1, `step ${i + 2}`); }
      assert.match(await text(page, 'status'), /ended the program/);
      assert.deepEqual(await marked(), []);
      assert.deepEqual(errors, []);
      await context.close();
    });
    for (const project of COURSE.projects) for (const width of [390, 1280]) await check(`project ${project.key} at ${width} px: every step, from the first to the last`, async () => {
      const {page, context, errors, go} = await open(live, {viewport: {width, height: height(width)}}), {solved} = await import('../src/answer.mjs');
      let asked = [];
      page.on('dialog', dialog => { asked.push(dialog.message()); dialog.accept(); });
      const at = `${project.key}/`, hint = () => text(page, 'fix-feedback'), openSteps = () => page.locator('.project-steps .step-body').evaluateAll(all => all.map(body => !body.hidden));
      const only = i => project.steps.map((_, n) => n === i), marks = () => page.locator('.project-steps > .step').evaluateAll(all => all.map(item => item.classList.contains('is-done')));
      const upTo = i => project.steps.map((_, n) => n < i);
      await go('');
      // The part may be closed, and the learner opens it.
      const part = page.locator('main > details.home-part').nth(project.part);
      if (!await part.evaluate(node => node.open)) await part.locator('summary').first().click();
      await page.click(`[data-project="${project.key}"]`); await page.waitForSelector('article[data-ready]');
      for (const [i, step] of project.steps.entries()) {
        const {fix} = step, wrong = ATTEMPTS[step.key].wrong;
        assert.deepEqual([await openSteps(), await marks()], [only(i), upTo(i)], step.id);
        assert.equal(await code(page), fix.program);
        assert.ok(await page.locator('.project-steps > .step').nth(i).locator('[data-code]').isVisible(), 'the program stands in the step');
        // A help text shows only when the learner asks for it.
        assert.equal(await page.locator('.project-steps > .step').nth(i).locator('details[open]').count(), 0);
        await press(page, 'run');
        assert.ok((await hint()).includes(plainText(ATTEMPTS[step.key].fault.hint)), await hint());
        // The vector registers and the table of instructions show only in a step that names them.
        const shows = async name => await page.locator(`[data-${name}]`).count() > 0 && page.locator(`[data-${name}]`).isVisible();
        assert.deepEqual([await shows('vectors'), await shows('instructions')], [Boolean(fix.vectors), Boolean(fix.instructions)], step.id);
        // A step of threads shows a box of registers for each thread, and a Step button for each.
        assert.deepEqual([await shows('threads'), await page.locator('[data-step-button]').allTextContents()], [Boolean(fix.threads), fix.threads ? fix.threads.start.map((_, k) => `Step ${'ABCD'[k]}`) : ['Step']], step.id);
        if (fix.threads) assert.equal(await page.locator('[data-threads] .thread-box').count(), fix.threads.start.length);
        if (fix.instructions === 'size') assert.match(await text(page, 'instructions'), /The instructions take \d+ bytes\./);
        assert.equal(await page.locator('[data-next-step]').isVisible(), false);
        // Three wrong programs, and then the answer.
        for (const [n, [change, words]] of wrong.slice(0, 3).entries()) {
          assert.equal(await page.locator('[data-answer] button').isVisible(), false);
          await write(page, mend(fix.program, change)); await press(page, 'run');
          assert.ok((await hint()).includes(plainText(words)), await hint());
          const [card, box] = await Promise.all([fix.threads ? '[data-threads]' : '[data-registers-box]', '[data-fix-feedback]'].map(name => page.locator(name).boundingBox()));
          assert.ok(box.y >= card.y + card.height, `the result stands below what the program did, try ${n}`);
        }
        await page.click('[data-answer] button');
        assert.equal(await page.locator('[data-answer] pre').textContent(), solved(fix).trimEnd());
        assert.deepEqual(await page.evaluate(contrast), []);
        const {wide, small} = await page.evaluate(layout);
        assert.deepEqual([Math.max(0, wide), small], [0, []]);
        // Undo brings the step's own program back.
        asked = [];
        await page.click('[data-reset]');
        assert.deepEqual(asked, ['Bring back your program as it was when this step began?']);
        assert.equal(await code(page), fix.program);
        await write(page, solved(fix));
        // Step goes through the program and does not count as the check.
        await press(page, 'step-button');
        assert.equal(await page.locator('[data-fix-feedback]').isVisible(), false);
        await press(page, 'run');
        assert.ok((await hint()).includes(plainText(fix.pass)), await hint());
        // A step about the model processor shows the Model panel in the open step.
        assert.equal(await page.locator('.project-steps > .step').nth(i).locator('[data-model]').isVisible(), Boolean(step.model));
        assert.deepEqual(await marks(), upTo(i + 1));
        // The pass is kept, also after a reload and after a change that breaks the program.
        await go(at);
        assert.deepEqual([await openSteps(), await marks()], [only(i), upTo(i + 1)]);
        assert.ok((await hint()).includes(plainText(fix.pass)));
        await write(page, fix.program); await press(page, 'run');
        assert.match(await hint(), new RegExp(`^Step ${i + 1} is done, but this program does not pass its check`));
        assert.deepEqual(await marks(), upTo(i + 1));
        const last = i === project.steps.length - 1;
        assert.deepEqual([await page.locator('[data-next-step]').isVisible(), await page.locator('[data-done]').isVisible()], [!last, last]);
        // Undo brings back the program that passed. Lines that are typed after the pass go along to the next step.
        await page.click('[data-reset]');
        assert.equal(asked.at(-1), 'Bring back your program as it was when it passed?');
        assert.equal(await code(page), solved(fix));
        if (!last) {
          await write(page, `${solved(fix)}# More\n`);
          await page.click('[data-next-step]');
          assert.equal(await code(page), `${solved(fix)}# More\n`);
          await page.click('[data-reset]');
          assert.ok(await page.locator('.step-title button').nth(i + 1).evaluate(node => node === document.activeElement) || await page.locator('[data-run]').evaluate(node => node === document.activeElement));
        }
      }
      // Another step can be read at any time, and the program stays where the learner is.
      await page.locator('.step-title button').first().click();
      assert.deepEqual((await openSteps())[0], true);
      await go('');
      assert.equal(await page.locator(`[data-project="${project.key}"] [data-state]`).textContent(), 'Done');
      await go(at);
      await page.click('text=Start this project again');
      assert.deepEqual([await openSteps(), await marks(), await code(page)], [only(0), upTo(0), project.steps[0].fix.program]);
      await go('');
      assert.equal(await page.locator(`[data-project="${project.key}"] [data-state]`).textContent(), 'Optional');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('a project in two tabs keeps the step that is further, also when a program still runs in the other tab', async () => {
      const {page, context, errors, go} = await open(live), {solved} = await import('../src/answer.mjs'), [project] = COURSE.projects, at = `${project.key}/`, [one, two] = project.steps;
      await go(at);
      const other = await context.newPage();
      other.on('dialog', dialog => dialog.accept());
      await other.goto(live + at); await other.waitForSelector('article[data-ready]');
      const stage = tab => tab.locator('.project-steps > .step').evaluateAll(all => all.findIndex(item => item.contains(document.querySelector('[data-code]'))));
      // A program without an end runs here. The other tab passes a step and goes on in that time.
      await page.locator('[data-code]').fill(one.fix.program.replace('_start:', '_start:\nround:\n    j round'));
      await page.click('[data-run]');
      await page.waitForFunction(() => document.querySelector('[data-run]').getAttribute('aria-disabled') === 'true');
      await other.locator('[data-code]').fill(solved(one.fix)); await press(other, 'run');
      await other.click('[data-next-step]');
      await other.locator('[data-code]').fill(solved(two.fix)); await press(other, 'run');
      await settled(page);
      await page.waitForFunction(() => document.querySelectorAll('.project-steps > .step.is-done').length === 2);
      assert.deepEqual([await stage(page), await stage(other)], [1, 1]);
      assert.equal(await page.locator('[data-code]').inputValue(), solved(two.fix));
      await go(at);
      assert.equal(await stage(page), 1);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('a project works without storage, and says that the program is not kept', async () => {
      const {page, context, errors, go} = await open(live), {solved} = await import('../src/answer.mjs'), [project] = COURSE.projects;
      await context.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; Storage.prototype.getItem = () => { throw new Error('blocked'); }; });
      await go(`${project.key}/`);
      await page.locator('[data-code]').fill(solved(project.steps[0].fix)); await press(page, 'run');
      // The introduction shows at each visit here, because nothing can remember it.
      await page.click('[data-intro-back]');
      assert.match(await text(page, 'storage'), /does not keep your changes/);
      await page.click('[data-next-step]');
      assert.equal(await page.locator('[data-code]').inputValue(), project.steps[1].fix.program);
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('nothing of the runtime loads before the introduction is closed. After that the page opens its frame early, and no more', async () => {
      const {page, context, go} = await open(live, {intro: true}), folder = new URL('/runtime-riscv/', live).href;
      let seen = [];
      context.on('request', request => seen.push(request.url()));
      const other = () => seen.filter(href => !href.startsWith(live)), wait = () => page.waitForTimeout(1500);
      await go('first-programs/first-program/'); await openStep(page, 'run'); await wait();
      assert.deepEqual(other(), []);
      await page.click('[data-run]'); await page.click('[data-intro-back]'); await settled(page);
      assert.ok(other().some(href => href.endsWith('/machine.gz')));
      assert.deepEqual(other().filter(href => !href.startsWith(folder)), []);
      await page.waitForTimeout(4000);
      seen = [];
      await go('first-programs/stepping/'); await wait();
      const early = new Set(other().map(href => href.split('/').at(-1)));
      assert.ok(early.has('frame.html'));
      assert.deepEqual([...early].filter(name => !['frame.html', 'frame.mjs', 'download.mjs', 'sw.js'].includes(name)), []);
      assert.equal(page.workers().length, 0, 'the machine does not start');
      assert.match(await page.locator('#code-runner-open').getAttribute('data-state'), /stopped/);
      await context.close();
    });
    await check('Code runner shows the middle of the last five start times, and leaves out the opening that downloads', async () => {
      const {page, context, errors, go} = await open(live), panel = page.locator('.start-times');
      await go('first-programs/first-program/'); await openStep(page, 'run'); await press(page, 'run');
      // The runtime keeps its files a moment after the first run.
      await page.waitForTimeout(6000);
      for (let i = 0; i <= 5; i++) {
        await page.click('#code-runner-open');
        if (i < 5) assert.match(await panel.innerText(), new RegExp(`^Start times on this device\\s+${i} of 5 page openings so far\\. runtime-riscv v[\\d.]+(-rc\\.\\d+)?\\.$`));
        else {
          assert.match(await panel.innerText(), /^Start times on this device\s+Ready: \d+\.\d s \(limit 2 s\)\s+First result: \d+\.\d s \(limit 3 s\)\s+Middle of the last 5 page openings\. runtime-riscv v/);
          assert.deepEqual(await page.evaluate(contrast), []);
          if (shots) await page.screenshot({path: path.join(shots, 'start-times-390.png')});
          break;
        }
        await page.reload(); await page.waitForSelector('article[data-ready]');
        // A step back or a second run changes nothing.
        await press(page, 'run'); await press(page, 'run');
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('a runtime that does not arrive is not the learner\'s mistake, and the next try works', async () => {
      const {page, context, go} = await open(live, {serviceWorkers: 'block'});
      page.setDefaultTimeout(150000);
      await context.route('**/machine.gz', route => route.abort());
      await go('first-programs/first-program/'); await openStep(page, 'run');
      await press(page, 'run');
      assert.match(await text(page, 'status'), /^The part that runs programs did not arrive\. Check your connection/);
      assert.equal(await page.locator('[data-problem]').isVisible(), false);
      assert.equal(await main(page), 'Run');
      await context.unroute('**/machine.gz');
      await press(page, 'run');
      assert.equal((await text(page, 'output')).trim(), 'Hi from RISC-V!');
      await context.close();
    });
  }
  if (live) {
    for (const width of [320, 390, 1280]) await check(`the first run at ${width} px opens the introduction, with both warnings and every source link`, async () => {
      const {page, context, errors, go} = await open(live, {intro: true, viewport: {width, height: width === 320 ? 568 : height(width)}});
      const intro = page.locator('#code-runner-intro-dialog'), phase = () => page.locator('[data-intro-phase]').getAttribute('data-intro-phase');
      const shown = selector => page.locator(selector).evaluate(node => { const box = node.getBoundingClientRect(), over = document.elementFromPoint(box.left + 5, box.top + box.height / 2); return box.top >= 0 && box.bottom <= innerHeight && node.contains(over); });
      await go('first-programs/first-program/'); await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      assert.equal(await intro.isVisible(), false);
      await page.click('[data-run]'); await intro.waitFor();
      assert.equal(await page.locator('#runner-intro-warnings').innerText(), 'Use trusted code only. Keep secrets out of the guest.');
      for (const part of ['#runner-intro-warnings', '[data-intro-sources] summary', '[data-intro-back]']) assert.ok(await shown(part), part);
      await page.waitForFunction(() => document.querySelector('[data-intro-phase]').dataset.introPhase === 'done');
      assert.match(await page.locator('[data-intro-status]').innerText(), /ran to its end/);
      const links = selector => page.$$eval(selector, nodes => nodes.map(node => node.href));
      assert.deepEqual(await links('[data-intro-sources] a'), await links('#source-and-licences a'));
      await page.click('[data-intro-sources] summary');
      assert.match(await page.locator('[data-intro-sources]').innerText(), /Source of the emulator \(tinyemu/);
      assert.deepEqual(await page.evaluate(contrast), []);
      const {wide, twice, unnamed} = await page.evaluate(layout);
      assert.deepEqual([wide <= 0, twice, unnamed], [true, [], 0]);
      if (shots && width === 390) { await page.click('[data-intro-sources] summary'); await page.screenshot({path: path.join(shots, 'first-run-390.png')}); }
      // A reload does not count as seen. Closing it does.
      await page.reload(); await page.waitForSelector('article[data-ready]');
      await page.click('[data-run]'); await intro.waitFor(); await page.click('[data-intro-back]');
      assert.ok(await page.evaluate(() => document.activeElement.matches('[data-run]')), 'the focus goes back to Run');
      await settled(page);
      await go('first-programs/stepping/'); await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      await press(page, 'run');
      assert.equal(await intro.isVisible(), false);
      assert.equal(await phase(), 'done');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('the introduction says it when the runtime does not arrive, and shows again until it is closed', async () => {
      const {page, context, go} = await open(live, {intro: true, serviceWorkers: 'block'});
      page.setDefaultTimeout(150000);
      await context.route('**/machine.gz', route => route.abort());
      await go('first-programs/first-program/'); await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      await page.click('[data-run]');
      await page.waitForFunction(() => document.querySelector('[data-intro-phase]').dataset.introPhase === 'start-failed');
      assert.equal(await page.locator('dialog[open]').count(), 1);
      await page.keyboard.press('Escape');
      assert.match(await text(page, 'status'), /^The part that runs programs did not arrive/);
      await context.close();
    });
    await check('Code runner in the header stops the machine, and the lesson says so and goes on', async () => {
      const {page, context, errors, go} = await open(live), panel = page.locator('#code-runner-dialog');
      // Step stands in step 3, after Run in step 2.
      await go('first-programs/stepping/'); await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      await press(page, 'run'); await page.waitForTimeout(1200);
      await page.click('[data-step=why] .step-title button'); await page.waitForTimeout(400);
      await press(page, 'step-button'); await press(page, 'step-button');
      await page.click('#code-runner-open');
      assert.deepEqual(await page.evaluate(contrast), []);
      await panel.locator('[data-runner-free]').click(); await page.keyboard.press('Escape');
      assert.match(await text(page, 'status'), /^The code runner has stopped\. Step starts this program again/);
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 5 ran\. Now t0 holds 3/);
      // While a program runs.
      await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(400);
      await write(page, chapter.lessons[1].program.replace('    # End', 'again:\n    j again\n    # End'));
      await page.click('[data-run]'); await page.waitForSelector('[data-stop]:visible');
      await page.click('#code-runner-open'); await panel.locator('[data-runner-stop]').click(); await settled(page);
      assert.match(await text(page, 'status'), /^You stopped the code runner\. Your program is kept/);
      await page.keyboard.press('Escape');
      await write(page, chapter.lessons[1].program); await press(page, 'run');
      assert.match(await text(page, 'status'), /ran to its end/);
      // It can start first, and it leads to the source links.
      await page.reload(); await page.waitForSelector('article[data-ready]');
      await page.click('#code-runner-open'); await panel.locator('[data-runner-start]').click();
      await page.waitForFunction(() => document.querySelector('#code-runner-open').dataset.runnerAvailability === 'ready');
      await panel.locator('.runner-sources a').click();
      assert.equal(await panel.isVisible(), false);
      assert.ok(await page.locator('#source-and-licences').isVisible());
      assert.deepEqual(errors, []);
      await context.close();
    });
  }
  await check('the calculator opens over a lesson, changes nothing in it, and closes back to its button', async () => {
    for (const width of [320, 390, 820, 1280]) {
      const {page, context, errors, go} = await open(live ?? plain, {viewport: {width, height: height(width)}});
      await go('numbers/hexadecimal/');
      const buttons = await page.$$eval('header button', all => all.map(node => [node.getBoundingClientRect().left, node.id]).sort(([a], [b]) => a - b).map(([, id]) => id));
      assert.deepEqual(buttons, [...live ? ['code-runner-open'] : [], 'manuals-open', 'calculator-open', 'app-status-open']);
      const before = await page.evaluate(() => [document.querySelector('[data-code]').value, JSON.stringify(localStorage)]);
      await page.click('#calculator-open'); await page.waitForSelector('#calculator[open]');
      await page.click('[data-size="8"]'); await page.keyboard.type('0-1'); await page.keyboard.press('Enter');
      assert.equal(await page.textContent('[data-reading=signed] b'), '−1');
      assert.deepEqual((await page.evaluate(contrast)), []);
      assert.ok(await page.evaluate(() => { const box = document.querySelector('#calculator').getBoundingClientRect(); return box.left >= 0 && box.right <= innerWidth && box.top >= 0; }));
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'calculator-open');
      assert.deepEqual(await page.evaluate(() => [document.querySelector('[data-code]').value, JSON.stringify(localStorage)]), before);
      assert.deepEqual(errors, []);
      await context.close();
    }
  });
  await check('Manuals: the lesson\'s instructions, all of them, a search, and the button beside a program to mend', async () => {
    const {CALLS, REFERENCE} = await import('../content/manuals.mjs');
    for (const width of [320, 820]) for (const colorScheme of ['light', 'dark']) {
      const {page, context, errors, go} = await open(live ?? plain, {viewport: {width, height: height(width)}, colorScheme});
      const panel = page.locator('#manuals-dialog'), entries = () => panel.locator('.manuals-call').evaluateAll(nodes => nodes.filter(node => node.checkVisibility()).map(node => node.dataset.call));
      await go(''); await page.click('#manuals-open');
      assert.equal((await entries()).length, CALLS.length, 'the home page shows all');
      await go('text/load-byte/'); await page.click('#manuals-open');
      assert.deepEqual((await entries()).sort(), [...REFERENCE.lessons['text/load-byte']].sort());
      assert.deepEqual(await page.evaluate(contrast), []);
      assert.ok(await panel.evaluate(node => { const box = node.getBoundingClientRect(); return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight; }));
      await page.fill('[data-manuals-search]', 'letter');
      assert.ok((await entries()).includes('sb'), 'the search looks through all');
      await page.keyboard.press('Escape');
      // A task begins with an almost empty program, so it lists what its chapter uses.
      await go('text/task/');
      const [before, after] = await page.evaluate(() => { const line = document.querySelector('[data-look-up]'), top = () => document.querySelector('[data-code]').getBoundingClientRect().top; const now = top(); line.classList.remove('is-ready'); const was = top(); line.classList.add('is-ready'); return [was, now]; });
      assert.equal(after, before, 'the program does not move when the line gets its button');
      assert.ok(!await panel.evaluate(node => node.matches(':popover-open')));
      await page.click('[data-open-manuals]');
      assert.ok(await panel.evaluate(node => node.matches(':popover-open')));
      assert.match(await panel.innerText(), /In this chapter/);
      assert.ok((await entries()).includes('sb'));
      assert.deepEqual(errors, []);
      await context.close();
    }
  });
  await check('Manuals: write(2), clone(2) and wait4(2) each open in the panel at their part, whole, with their licence at the end; exit links to man7.org', async () => {
    const PAGES = [['write', 'write.2', 'description', 'Read write(2) at DESCRIPTION', /Linux-man-pages-copyleft[^]*Copyright \(C\) 1992 Drew Eckhardt/],
      ['clone', 'clone.2', 'the-child-termination-signal', 'Read clone(2) at The child termination signal', /GPL-1\.0-or-later[^]*Copyright \(c\) 1992 Drew Eckhardt/],
      ['wait4', 'wait4.2', 'description', 'Read wait4(2) at DESCRIPTION', /Linux-man-pages-copyleft[^]*Copyright \(c\) 1993 by Thomas Koenig/]];
    for (const width of [390, 1280]) for (const colorScheme of ['light', 'dark']) {
      const {page, context, errors, go} = await open(live ?? plain, {viewport: {width, height: height(width)}, colorScheme, deviceScaleFactor: 2});
      const panel = page.locator('#manuals-dialog');
      await go('address-translation/own-copy/'); await page.click('#manuals-open');
      const reads = await panel.locator('[data-read-page]').evaluateAll(nodes => nodes.map(node => [node.dataset.readPage, node.textContent.trim()]));
      assert.deepEqual(reads, PAGES.map(([, id, , words]) => [id, words]));
      const links = await panel.locator('a[href*="man7.org"]').evaluateAll(nodes => nodes.map(node => node.href));
      assert.ok(links.includes('https://man7.org/linux/man-pages/man2/_exit.2.html'), 'exit keeps its link');
      assert.ok(!links.some(href => /\/(write|clone|wait4)\.2\.html/.test(href)), 'a page in the set has no man7.org link');
      for (const [call, id, anchor, , notice] of PAGES) {
        // A learner opens the entry first: its button is inside it.
        const entry = panel.locator(`details[data-call="${call}"]`);
        if (!await entry.evaluate(node => node.open)) await entry.locator('> summary').click();
        if (shots && call === 'clone') await page.screenshot({path: path.join(shots, `reader-entry-${width}-${colorScheme}.png`)});
        await panel.locator(`[data-read-page="${id}"]`).click();
        const article = panel.locator(`article.man-page[data-page="${id}"]`);
        await article.locator('#licence-notice').waitFor();
        // The page opens at its part: the part is marked, and its top is at the top of what the panel shows.
        const part = await article.evaluate((node, anchor) => {
          const target = [...node.querySelectorAll('[id]')].find(one => one.id === anchor), box = target.getBoundingClientRect();
          let scroller = target.parentElement;
          while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
          const view = scroller.getBoundingClientRect(), seen = document.elementFromPoint(box.left + 4, box.top + 4);
          return {marked: target.classList.contains('is-target'), seen: target.contains(seen), from: (box.top - view.top) / view.height};
        }, anchor);
        assert.ok(part.marked, `${id}: ${anchor} is marked`);
        // Nothing covers its first line, and it is in the top third of what the panel shows.
        assert.ok(part.seen && part.from >= 0 && part.from < 1 / 3, `${id}: ${anchor} is at the top of the panel (${part.seen}, ${part.from})`);
        if (shots && id === 'clone.2') await page.screenshot({path: path.join(shots, `reader-clone-${width}-${colorScheme}.png`)});
        assert.ok(await article.evaluate(node => node.lastElementChild.id === 'licence-notice' && node.lastElementChild.checkVisibility()), `${id}: the notice ends the page`);
        assert.match(await article.locator('#licence-notice').innerText(), notice);
        assert.match(await article.locator('#licence-notice').innerText(), /Converted from the original manual page to HTML[^]*on 2026-12-31/);
        assert.ok(await panel.evaluate(node => { const box = node.getBoundingClientRect(); return box.left >= 0 && box.right <= innerWidth + 0.5; }), 'the panel is in view');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scrolling');
        if (shots && id === 'clone.2') {
          // The start of the notice, with the licence link, and its end, with the source links and the dated note.
          await article.locator('#licence-notice').evaluate(node => node.scrollIntoView({block: 'start'}));
          await page.screenshot({path: path.join(shots, `reader-notice-start-${width}-${colorScheme}.png`)});
          await article.locator('#licence-notice > :last-child').evaluate(node => node.scrollIntoView({block: 'end'}));
          await page.screenshot({path: path.join(shots, `reader-notice-end-${width}-${colorScheme}.png`)});
        }
        await panel.locator('[data-manuals-back]').click();
      }
      await page.keyboard.press('Escape');
      assert.deepEqual(errors, []);
      await context.close();
    }
  });
  if (live) await check('playground: the calculator leaves Run, Step and the registers in view', async () => {
    for (const viewport of [{width: 820, height: 1180}, {width: 1024, height: 768}, {width: 1280, height: 800}, {width: 1440, height: 900}]) {
      const {page, context, go} = await open(live, {viewport});
      await go('playground/');
      await page.click('#calculator-open'); await page.waitForSelector('#calculator[open]');
      const hidden = await page.evaluate(() => {
        const box = document.querySelector('#calculator').getBoundingClientRect();
        return ['[data-run]', '[data-step-button]', '[data-registers]'].map(name => [name, document.querySelector(name)]).filter(([, node]) => { const {left, right, top, bottom, width} = node?.getBoundingClientRect() ?? {}; return !width || Math.min(right, box.right) - Math.max(left, box.left) > 0 && Math.min(bottom, box.bottom) - Math.max(top, box.top) > 0; }).map(([name]) => name);
      });
      assert.deepEqual(hidden, [], JSON.stringify(viewport));
      await context.close();
    }
  });
  await check('Source and licences is one closed line, and no link to it is in the header', async () => {
    const {page, context, go} = await open(live ?? plain);
    for (const address of ['', 'first-programs/stepping/']) {
      await go(address);
      assert.equal(await page.locator('#source-and-licences').isVisible(), false);
      assert.equal(await page.locator('header').getByText('Source and licences').count(), 0);
      await page.click('.source-details>summary'); await page.waitForTimeout(100);
      assert.ok(await page.locator('#source-and-licences').isVisible());
      assert.deepEqual(await page.evaluate(contrast), []);
      assert.ok((await page.evaluate(layout)).wide <= 0);
    }
    await context.close();
  });
  if (live) for (const width of WIDTHS) await check(`at ${width} px the link to Source and licences stands beside Run and leaves the lesson as it is`, async () => {
    const {page, context, go} = await open(live, {viewport: {width, height: height(width)}}), link = page.getByRole('link', {name: 'Source and licences', exact: true}).locator('visible=true');
    // The row of Run holds it, with room between the two, and it is high enough to tap.
    const beside = async () => {
      assert.equal(await link.count(), 1);
      const place = await link.evaluate(node => { const row = node.closest('.controls'), run = [...row.querySelectorAll('button')].find(button => button.checkVisibility()).getBoundingClientRect(), box = node.getBoundingClientRect(); return {gap: box.left >= run.right + 6 || box.top >= run.bottom, high: box.height, edge: innerWidth - box.right}; });
      assert.ok(place.gap && place.high >= 43.5 && place.edge >= 0, JSON.stringify(place));
    };
    for (const address of ['first-programs/task/', 'playground/', 'first-programs/first-program/']) { await go(address); await page.waitForTimeout(300); if (address.includes('first-program/')) { assert.equal(await link.count(), 1, 'in step 1'); await page.click('[data-step=run] .step-title button'); await page.waitForTimeout(450); } await beside(); }
    await link.click(); await page.waitForTimeout(450);
    assert.ok(await page.locator('#source-and-licences').isVisible());
    assert.equal(await page.locator('.lesson-form').getAttribute('data-current'), 'run');
    await context.close();
  });

  if (shots && live) for (const width of [390, 1280]) {
    const {page, context, go} = await open(live, {viewport: {width, height: height(width)}}), folder = path.join(shots, 'playground');
    const {ATTEMPTS} = await import('./attempts.mjs'), bill = COURSE.playground.challenges[1].fix.program;
    const shot = (name, fullPage = false) => page.screenshot({path: path.join(folder, `${name}-${width}.png`), fullPage});
    await go('playground/'); await shot('blank'); await shot('whole-page', true);
    await page.click('[data-challenge="play.bill"] button'); await shot('challenge');
    for (let i = 0; i < 4; i++) await press(page, 'step-button');
    await shot('step');
    await press(page, 'run'); await shot('not-right-yet');
    await write(page, ATTEMPTS['play.bill'].right[0].reduce((text, [from, to]) => text.replace(from, to), bill));
    await press(page, 'run'); await shot('right');
    await go('first-programs/end/'); await page.click('[data-to-playground]'); await page.waitForSelector('[data-playground][data-ready]'); await shot('from-lesson-1.7');
    await context.close();
  }
  if (shots) for (const [name, address] of [['home', ''], ['lesson-1.1', 'first-programs/first-program/'], ['lesson-1.2', 'first-programs/stepping/'], ['lesson-1.3', 'first-programs/add/'], ['lesson-1.5', 'first-programs/large-number/'], ['lesson-1.7', 'first-programs/end/']]) for (const width of [390, 820]) {
    const {page, context, go} = await open(live ?? plain, {viewport: {width, height: height(width)}, colorScheme: 'light'});
    await go(address);
    await page.screenshot({path: path.join(shots, `${name}-${width}.png`), fullPage: true});
    if (name === 'home' && live) { await page.goto(plain, {waitUntil: 'networkidle'}); await page.screenshot({path: path.join(shots, `home-no-runtime-${width}.png`), fullPage: true}); }
    if (/^lesson/.test(name) && live) {
      const shot = part => page.screenshot({path: path.join(shots, `${name}-${part}-${width}.png`)}), tap = async selector => { await page.click(selector); await page.waitForTimeout(450); };
      await page.locator('.lesson-choice input').first().check();
      await tap('[data-next=run]');
      if (['lesson-1.2', 'lesson-1.5'].includes(name)) { for (let i = 0; i < 2; i++) await press(page, 'step-button'); await shot('2-stepping'); }
      await through(page); await page.waitForTimeout(450); await shot('2-ran');
      await tap('[data-next=why]'); await shot('3-what-happened');
      await tap('[data-next=fix]'); await press(page, 'run'); await page.waitForTimeout(450); await shot('4-hint');
    }
    await context.close();
  }
  await browser.close();
  if (restarts) console.log(`the browser closed ${restarts} time${restarts > 1 ? 's' : ''}, and a new one went on each time`);
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exitCode = failed ? 1 : 0;
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { for (const child of servers) child.kill(); });
