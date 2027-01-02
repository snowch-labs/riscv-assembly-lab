// SPDX-License-Identifier: MIT
// The course without a connection: a learner saves the course in Settings, and then the
// server is gone. Every page opens, also one never seen, a program runs, and a manual page
// opens in the Manuals panel. Work goes to a file and comes back.
//   RISCV_RELEASE=DIR node tests/offline.cjs    DIR is as in serve.mjs. BROWSER=firefox or webkit
//   HOSTED=ADDRESS node tests/offline.cjs    the published site. The browser is offline instead of the server
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const playwright = require('playwright');

const root = path.dirname(__dirname), release = process.env.RISCV_RELEASE, hosted = process.env.HOSTED, ENGINE = process.env.BROWSER ?? 'chromium', shots = process.env.SHOTS;
const PORT = Number(process.env.PORT ?? 8371);
(async () => {
  if (!release && !hosted) throw Error('RISCV_RELEASE is not set');
  const server = hosted ? null : spawn(process.execPath, [path.join(root, 'serve.mjs'), '--port', String(PORT), '--release', release], {stdio: ['ignore', 'pipe', 'inherit']});
  if (server) await new Promise((done, fail) => { server.stdout.once('data', done); server.once('exit', code => fail(Error(`serve.mjs ended: ${code}`))); });
  const course = hosted ?? `http://127.0.0.1:${PORT}/riscv-assembly-lab/`;
  const browser = await playwright[ENGINE].launch(ENGINE === 'chromium' ? {executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox']}
    : ENGINE === 'firefox' ? {firefoxUserPrefs: {'dom.storageManager.prompt.testing': true, 'dom.storageManager.prompt.testing.allow': true}} : {});
  try {
    const context = await browser.newContext({viewport: {width: 390, height: 740}, reducedMotion: 'reduce'}), errors = [];
    // WebKit reports a request that failed here too, also one that the course handles.
    context.on('page', page => page.on('pageerror', error => { if (!/access control checks/.test(error)) errors.push(String(error)); }));
    await context.addInitScript(() => { try { localStorage.setItem('riscv-assembly-lab:code-runner-intro:1', '1'); } catch { /* Not a page. */ } });
    const page = await context.newPage(), box = page.locator('#app-status-dialog');
    const shot = async name => { if (shots) await page.screenshot({path: path.join(shots, `offline-${name}.png`)}); };
    const says = (words, ms = 60_000) => page.waitForFunction(words => document.getElementById('app-status-dialog').innerText.includes(words), words, {timeout: ms});
    const fits = async () => assert.ok(await box.evaluate(node => node.scrollHeight <= node.clientHeight && node.scrollWidth <= node.clientWidth), 'Settings fits on one screen');
    const settled = () => page.waitForFunction(() => document.querySelector('[data-run]').getAttribute('aria-disabled') !== 'true');

    // Nothing of the runtime is read until the learner asks.
    const asked = [];
    context.on('request', request => { if (request.url().includes('/runtime-riscv/')) asked.push(request.url()); });
    await page.goto(course);
    await page.waitForFunction(() => window.courseCopyReady);
    await page.click('#app-status-open');
    await says('You can save this course on this device, to use every lesson without a connection.');
    assert.deepEqual(asked, []);
    assert.equal(await page.isVisible('#runtime-name'), false);
    await fits(); await shot('settings');
    await page.click('#runtime-look');
    await says('This course is not saved on this device.');
    await page.locator('#runtime-save:enabled').waitFor();
    assert.match(await page.textContent('#runtime-size'), /^About \d+\.\d MB\.$/);
    await shot('before');
    await page.click('#runtime-save');
    await says('Every lesson is saved on this device, with the files that run your programs. Every file was checked.');
    await shot('saved');
    assert.doesNotMatch((await box.innerText()).replace(/Source of Linux/g, ''), /Linux|undefined/);

    // The server is gone. Every page of the list opens, each as a new load.
    const pages = await page.evaluate(async () => (await (await fetch('course-files.json')).json()).files.map(({path}) => path).filter(name => name.endsWith('index.html')));
    if (server) {
      server.removeAllListeners('exit');
      await new Promise(done => { server.once('exit', done); server.kill(); });
    } else await context.setOffline(true);
    // Nothing comes from the network now, also not through the course's worker.
    assert.equal(await page.evaluate(() => fetch(`deploy.py?${Math.random()}`).then(reply => reply.status, () => 'no connection')), 'no connection');
    assert.ok(pages.length > 50, String(pages.length));
    for (const name of pages) {
      const answer = await page.goto(course + name.replace(/index\.html$/, ''));
      assert.equal(answer.status(), 200, name);
      await page.locator('main h1').waitFor({state: 'attached'});
    }
    // A manual page from the saved copy: clone(2), which no page has opened before, opens whole at its part,
    // with its notice at the end.
    await page.goto(course + 'address-translation/own-copy/');
    await page.waitForSelector('article[data-ready]');
    await page.click('#manuals-open');
    await page.locator('#manuals-dialog details[data-call="clone"] > summary').click();
    await page.click('#manuals-dialog [data-read-page="clone.2"]');
    const manual = page.locator('#manuals-dialog article.man-page[data-page="clone.2"]');
    await manual.locator('#licence-notice').waitFor();
    assert.ok(await manual.evaluate(node => node.lastElementChild.id === 'licence-notice' && node.querySelector('#the-child-termination-signal').classList.contains('is-target')));
    await shot('manual');
    await page.keyboard.press('Escape');

    // A program runs in the playground.
    await page.goto(course + 'playground/');
    await page.waitForSelector('[data-playground][data-ready]');
    await page.click('[data-run]'); await settled();
    assert.match(await page.textContent('[data-status]'), /^The program ran to its end/);
    await shot('run');

    // The calculator, which no page has opened before.
    await page.click('#calculator-open'); await page.waitForSelector('#calculator[open]');
    await page.keyboard.type('7+8'); await page.keyboard.press('Enter');
    assert.equal(await page.textContent('[data-reading=unsigned] b'), '15');
    await page.keyboard.press('Escape');

    // Work goes to a file, and comes back after the browser forgot everything but the course.
    await page.locator('[data-code]').focus();
    await page.keyboard.type('# mine\n');
    await page.waitForFunction(() => localStorage.getItem('riscv-assembly:playground')?.includes('# mine'));
    await page.click('#app-status-open');
    await says('This course is saved on this device.');
    if (ENGINE !== 'webkit') {
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#work-file-export')]);
      const file = await download.path();
      // The board's first lesson is done once it is opened, and the walk through every page above opened it.
      assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file)).work).sort(), ['riscv-assembly:lesson:pico-start/get-ready', 'riscv-assembly:playground']);
      await page.evaluate(() => localStorage.removeItem('riscv-assembly:playground'));
      await page.reload();
      await page.waitForSelector('[data-playground][data-ready]');
      assert.doesNotMatch(await page.inputValue('[data-code]'), /# mine/);
      await page.setInputFiles('#work-file-input', {name: 'work.json', mimeType: 'application/json', buffer: fs.readFileSync(file)});
      await page.waitForSelector('.work-file-notice');
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('riscv-assembly:playground')).programs.filter(({source}) => source.includes('# mine')).length), 1);
      await shot('import');
    }
    assert.deepEqual(errors, []);
    console.log(`PASS the course without a connection, ${pages.length} pages`);
  } finally {
    await browser.close();
    server?.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
