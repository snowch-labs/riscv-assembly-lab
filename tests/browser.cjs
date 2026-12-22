// SPDX-License-Identifier: MIT
// The pages in a real browser, with and without a runtime.
//   node tests/browser.cjs           without a runtime
//   RISCV_RUNTIME=DIR node tests/browser.cjs    both
// Playwright is found through NODE_PATH. CHROMIUM names the browser, and SHOTS=DIR
// saves pictures.
const assert = require('node:assert/strict');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');

const root = path.dirname(__dirname), runtime = process.env.RISCV_RUNTIME, shots = process.env.SHOTS;
const PORT = Number(process.env.PORT ?? 8351), WIDTHS = [320, 390, 820, 1280];
const height = width => width < 600 ? 844 : width === 820 ? 1180 : 800;
const servers = [];
async function serve(port, args = []) {
  const child = spawn(process.execPath, [path.join(root, 'serve.mjs'), '--port', String(port), ...args], {stdio: ['ignore', 'pipe', 'inherit']});
  servers.push(child);
  await new Promise((done, fail) => { child.stdout.once('data', done); child.once('exit', code => fail(Error(`serve.mjs ended: ${code}`))); });
  return `http://127.0.0.1:${port}/`;
}
let failed = 0;
async function check(name, task) {
  try { await task(); console.log(`ok   ${name}`); } catch (error) { failed++; console.log(`FAIL ${name}\n     ${String(error.stack ?? error).split('\n').slice(0, 6).join('\n     ')}`); }
}
const contrast = () => {
  const parse = text => (text.match(/[\d.]+/g) ?? []).map(Number), found = [];
  const light = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  for (const node of document.querySelectorAll('body *')) {
    if (!node.checkVisibility() || ![...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim())) continue;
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
  for (const node of document.querySelectorAll('button, a.button, .pager a, .place a, .lessons a, .choice, .brand, .header-actions a, .extras a, summary')) {
    if (!node.checkVisibility()) continue;
    const box = node.getBoundingClientRect();
    if (box.height < 43.5 || box.width < 43.5) small.push(`${node.textContent.trim().slice(0, 25)} ${box.width.toFixed()}x${box.height.toFixed()}`);
  }
  const header = document.querySelector('.site-header'), middles = [...header.querySelectorAll('a, button')].filter(node => node.checkVisibility()).map(node => { const box = node.getBoundingClientRect(); return (box.top + box.bottom) / 2; }), rows = Math.max(...middles) - Math.min(...middles) < 8 ? 1 : 2;
  const ids = [...document.querySelectorAll('[id]')].map(node => node.id), twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  const unnamed = [...document.querySelectorAll('button, a, input, textarea')].filter(node => node.checkVisibility() && !(node.getAttribute('aria-label') || node.textContent.trim() || node.labels?.length)).length;
  return {wide, small, twice, unnamed, rows};
};

(async () => {
  const {COURSE} = await import('../content/course.mjs');
  const chapter = COURSE.chapters[0], units = [...chapter.lessons, chapter.task, chapter.practice];
  const pages = ['', 'chapter-1/', ...units.map(unit => `chapter-1/${unit.folder}/`), `chapter-1/${chapter.extra.folder}/`];
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox']});
  const plain = await serve(PORT), live = runtime ? await serve(PORT + 1, ['--runtime', runtime]) : null;
  if (!live) console.log('skip everything that runs a program: RISCV_RUNTIME is not set');
  const open = async (base, options = {}) => {
    const context = await browser.newContext({viewport: {width: 390, height: 844}, reducedMotion: 'reduce', ...options});
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', reply => { if (reply.status() >= 400) errors.push(`${reply.status()} ${reply.url()}`); });
    const go = async address => {
      await page.goto(base + address, {waitUntil: 'networkidle'});
      if (/lesson-|task|practice/.test(address)) await page.waitForSelector('article[data-ready]');
    };
    return {page, context, errors, go};
  };
  const settled = page => page.waitForFunction(() => document.querySelector('[data-run]').getAttribute('aria-disabled') !== 'true');
  const press = async (page, name) => { await page.click(`[data-${name}]`); await settled(page); };
  const text = (page, name) => page.locator(`[data-${name}]`).innerText();

  for (const [kind, base] of [['no runtime', plain], ['runtime', live]].filter(([, base]) => base)) for (const theme of ['light', 'dark']) {
    await check(`every page, ${kind}, ${theme}: fits ${WIDTHS.join(', ')} px, targets, contrast, names`, async () => {
      const {page, context, errors, go} = await open(base, {colorScheme: theme});
      for (const address of pages) {
        await go(address);
        for (const width of WIDTHS) {
          await page.setViewportSize({width, height: height(width)});
          const {wide, small, twice, unnamed, rows} = await page.evaluate(layout);
          assert.ok(wide <= 0, `${address} at ${width}: ${wide} px too wide`);
          assert.deepEqual([small, twice, unnamed], [[], [], 0], `${address} at ${width}`);
          assert.equal(rows, 1, `${address} at ${width}: the header takes ${rows} rows`);
          const code = page.locator('[data-code]');
          if (await code.count()) assert.ok(await code.evaluate(node => node.scrollWidth <= node.clientWidth), `${address} at ${width}: a program line is cut`);
        }
        assert.deepEqual(await page.evaluate(contrast), [], address);
      }
      assert.deepEqual(errors, []);
      await context.close();
    });
  }

  await check('every link leads somewhere', async () => {
    const {page, context, go} = await open(plain), seen = new Set();
    for (const address of pages) {
      await go(address);
      for (const link of await page.$$eval('a[href]', nodes => nodes.map(node => node.href))) if (link.startsWith(plain)) seen.add(link);
    }
    for (const link of seen) {
      const reply = await page.request.get(link.split('#')[0]);
      assert.equal(reply.status(), 200, link);
      if (link.includes('#')) assert.ok((await reply.text()).includes(`id="${link.split('#')[1]}"`), link);
    }
    await context.close();
  });
  await check('without scripts every lesson can be read whole', async () => {
    const {page, context} = await open(plain, {javaScriptEnabled: false});
    for (const lesson of chapter.lessons) {
      await page.goto(`${plain}chapter-1/${lesson.folder}/`);
      const seen = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
      for (const words of ['Programs cannot run here yet', lesson.takeaway.replaceAll('`', ''), lesson.question.none.head.replaceAll('`', '')]) assert.ok(seen.includes(words), `${lesson.id}: ${words}`);
      assert.equal(await page.locator('[data-run]').isVisible(), false);
    }
    await context.close();
  });
  await check('without a runtime no control or text offers to run a program', async () => {
    const {page, context, go} = await open(plain);
    for (const unit of units) {
      await go(`chapter-1/${unit.folder}/`);
      const seen = await page.locator('main').innerText();
      assert.equal(/.*Choose (Run|Step).*/.exec(seen), null, unit.id);
      for (const button of ['run', 'step-button', 'fix-open']) assert.equal(await page.locator(`[data-${button}]:visible`).count(), 0, `${unit.id}: ${button}`);
      assert.ok(seen.includes('Programs cannot run here yet'));
    }
    await context.close();
  });
  await check('text at 200% still fits, at 390 and 1280 px', async () => {
    const {page, context, go} = await open(plain);
    for (const address of pages) for (const width of [390, 1280]) {
      await page.setViewportSize({width, height: height(width)});
      await go(address);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      const {wide} = await page.evaluate(layout);
      assert.ok(wide <= 0, `${address} at ${width}: ${wide} px too wide`);
    }
    await context.close();
  });
  await check('a device with a wider font still gets a header of one row', async () => {
    const {page, context, go} = await open(plain, {viewport: {width: 320, height: 844}});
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
  await check('the Theme button works and is kept', async () => {
    const {page, context, go} = await open(plain, {colorScheme: 'light'});
    await go(''); await page.click('[data-theme-button]');
    await go('chapter-1/');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await context.close();
  });

  if (live) {
    const ANSWERS = {
      '1.1': String.raw`from\nRISC=>from RISC`, '1.2': 't1, t0, 4=>t1, x0, 4', '1.3': 'addi t0, x0, 4097=>li t0, 4097', '1.4': null,
      '1.5': 't0, t1, t2=>t2, t0, t1', '1.6': 'li a7, 93=>li a7, 93\n    ecall', '1.7': 't2, t0, t3=>t2, t2, t3', '1.task': '# Your code here=>add t2, t0, t1\n    add t2, t2, t2',
    };
    for (const unit of units.filter(unit => unit !== chapter.practice)) await check(`${unit.id}: guess, run, read, fix a wrong and a right way`, async () => {
      const {page, context, errors, go} = await open(live);
      await go(`chapter-1/${unit.folder}/`);
      if (unit.question) {
        const shown = (await page.locator('.choice').allInnerTexts()).map(words => words.replace(/\s+/g, ' ').trim());
        assert.deepEqual(shown, unit.question.choices.map(choice => `${/^[A-Z]$/.test(choice.value) ? `${choice.value} ` : ''}${choice.output ?? choice.label ?? choice.value}`.replaceAll('`', '')));
        const wrong = unit.question.choices.find(choice => !choice.right), right = unit.question.choices.find(choice => choice.right);
        assert.equal(await page.locator('[data-explain]').isVisible(), false, 'the answer shows before the run');
        await page.check(`input[value="${wrong.value}"]`);
        await press(page, 'run');
        assert.ok((await text(page, 'guess-feedback')).startsWith(wrong.head.replaceAll('`', '')));
        assert.match(await text(page, 'status'), /The answer is below/);
        if (unit.output) assert.equal((await text(page, 'output')).trim(), unit.id === '1.6' ? '' : 'Hi from RISC-V!');
        await page.check(`input[value="${right.value}"]`);
        assert.ok((await text(page, 'guess-feedback')).startsWith(right.head.replaceAll('`', '')));
        await page.click('[data-fix-open]');
        assert.equal(await page.locator('[data-step=why]').isVisible(), false);
        assert.ok(await page.locator('[data-goal]').isVisible());
      }
      await press(page, 'run');
      const complaint = await page.locator('[data-problem]').isVisible() ? await text(page, 'problem') : await text(page, 'fix-feedback');
      assert.ok(complaint.length > 40, complaint);
      assert.equal(await page.locator('[data-done]').isVisible(), false);
      const source = unit.id === '1.4' ? unit.program : ANSWERS[unit.id].split('=>').reduce((from, to) => { assert.ok(unit.fix.program.includes(from)); return unit.fix.program.replace(from, () => to); });
      await page.fill('[data-code]', source);
      await press(page, 'run');
      await page.waitForSelector('[data-done]:not([hidden])');
      assert.ok((await text(page, 'fix-feedback')).includes(unit.fix.pass.replaceAll('`', '')));
      // A reload brings the work and the done mark back.
      await go(`chapter-1/${unit.folder}/`);
      assert.equal(await page.inputValue('[data-code]'), source);
      assert.ok(await page.locator('[data-done]').isVisible());
      await go('');
      assert.equal(await page.locator(`li[data-lesson="${unit.id}"] [data-state]`).innerText(), 'Done');
      assert.deepEqual(errors, []);
      await context.close();
    });
    await check('Step says which line ran and what changed, on a phone with no scrolling', async () => {
      const {page, context, go} = await open(live);
      await go('chapter-1/lesson-2/');
      await page.locator('[data-step-button]').scrollIntoViewIfNeeded();
      const top = await page.evaluate(() => scrollY), said = [];
      for (let i = 0; i < 6; i++) { await press(page, 'step-button'); said.push(await text(page, 'status')); }
      assert.equal(said[0], 'Line 5 ran. Now t0 holds 3. Next is line 6: addi t1, x0, 4');
      assert.match(said[1], /^Line 6 ran\. Now t1 holds 4\. .*The answer is below, in What happened\.$/);
      assert.match(said[2], /Now t2 holds 5/);
      assert.match(said[5], /^Line 12 ran, and the program ended\./);
      assert.ok(Math.abs(await page.evaluate(() => scrollY) - top) < 2);
      const cells = await page.$$eval('.register', nodes => nodes.map(node => node.getBoundingClientRect().top));
      assert.equal(new Set(cells).size, 1, 'the registers are in one row');
      await context.close();
    });
    await check('1.3 takes two steps for one line, and only then answers; 1.4 answers after one step', async () => {
      const {page, context, go} = await open(live);
      await go('chapter-1/lesson-3/');
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 5 ran\. Now t0 holds 4096\. Next is line 5/);
      assert.ok(await page.locator('[data-wait]').isVisible());
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /4097.*The answer is below/);
      await go('chapter-1/lesson-4/');
      await press(page, 'step-button');
      assert.match(await text(page, 'status'), /^Line 11 ran/);
      assert.ok(await page.locator('[data-explain]').isVisible());
      await context.close();
    });
    await check('a changed program does not answer the question, and Reset example does', async () => {
      const {page, context, go} = await open(live);
      page.on('dialog', dialog => dialog.accept());
      await go('chapter-1/lesson-2/');
      await page.fill('[data-code]', chapter.lessons[1].program.replace('x0, 4', 'x0, 9'));
      await press(page, 'run');
      assert.match(await text(page, 'status'), /The question is about the program as it was given/);
      assert.ok(await page.locator('[data-wait]').isVisible());
      await page.click('[data-reset]');
      await press(page, 'run');
      assert.match(await text(page, 'guess-feedback'), /^The answer is 4\./);
      await context.close();
    });
    await check('an endless program stops, by the learner or by itself, and the page works again', async () => {
      const {page, context, go} = await open(live);
      const loop = chapter.lessons[1].program.replace('    # End', 'again:\n    j again\n    # End');
      await go('chapter-1/lesson-2/');
      await page.fill('[data-code]', loop);
      await page.click('[data-run]');
      await page.waitForSelector('[data-stop]:not([hidden])');
      await page.click('[data-stop]'); await settled(page);
      // On a slow computer Stop can come while the program is still being built.
      assert.match(await page.locator('[data-step=run]').innerText(), /You stopped (it|the program)/);
      await press(page, 'run');
      assert.match(await text(page, 'problem'), /still running after 5 seconds/);
      await page.fill('[data-code]', chapter.lessons[1].program);
      await press(page, 'run');
      assert.match(await text(page, 'status'), /ran to its end/);
      await context.close();
    });
    await check('the keyboard alone does a lesson, and focus always shows', async () => {
      const {page, context, go} = await open(live, {viewport: {width: 1280, height: 800}});
      await go('chapter-1/lesson-5/');
      const reach = async selector => {
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press('Tab');
          const [is, shows] = await page.evaluate(name => { const node = document.activeElement, style = getComputedStyle(node.matches('textarea') ? node.parentElement : node); return [node.matches(name), style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2]; }, selector);
          assert.ok(shows, 'focus does not show');
          if (is) return;
        }
        throw Error(`Tab does not reach ${selector}`);
      };
      await reach('input[type=radio]'); await page.keyboard.press('ArrowDown');
      await reach('[data-step-button]');
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Enter'); await settled(page); }
      assert.ok(await page.evaluate(() => document.activeElement.matches('[data-step-button]')), 'Step keeps the focus');
      assert.match(await text(page, 'guess-feedback'), /^You chose B/);
      await reach('[data-fix-open]'); await page.keyboard.press('Enter');
      assert.ok(await page.evaluate(() => document.activeElement.matches('[data-code-card]')));
      await context.close();
    });
    await check('the runtime loads only from its own folder', async () => {
      const {page, context, go} = await open(live), hosts = new Set();
      page.on('request', request => hosts.add(new URL(request.url()).origin));
      await go('chapter-1/lesson-1/'); await press(page, 'run');
      assert.deepEqual([...hosts], [new URL(live).origin]);
      await context.close();
    });
  }

  if (shots) for (const [name, address] of [['home', ''], ['lesson-1.1', 'chapter-1/lesson-1/'], ['lesson-1.2', 'chapter-1/lesson-2/'], ['lesson-1.5', 'chapter-1/lesson-5/'], ['lesson-1.7', 'chapter-1/lesson-7/']]) for (const width of [390, 820]) {
    const {page, context, go} = await open(live ?? plain, {viewport: {width, height: height(width)}, colorScheme: 'light'});
    await go(address);
    await page.screenshot({path: path.join(shots, `${name}-${width}.png`), fullPage: true});
    if (name === 'home' && live) { await page.goto(plain, {waitUntil: 'networkidle'}); await page.screenshot({path: path.join(shots, `home-no-runtime-${width}.png`), fullPage: true}); }
    if (name === 'lesson-1.2' && live) {
      await page.check('input[value="7"]');
      for (let i = 0; i < 2; i++) await press(page, 'step-button');
      await page.screenshot({path: path.join(shots, `${name}-stepped-${width}.png`), fullPage: true});
      await page.click('[data-fix-open]'); await press(page, 'run');
      await page.waitForSelector('[data-fix-feedback]:not([hidden])');
      await page.screenshot({path: path.join(shots, `${name}-fix-${width}.png`), fullPage: true});
    }
    await context.close();
  }
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exitCode = failed ? 1 : 0;
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { for (const child of servers) child.kill(); });
