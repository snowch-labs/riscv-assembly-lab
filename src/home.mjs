// SPDX-License-Identifier: MIT
// Done marks beside the lessons, and the card that starts or continues the course.
import {isRecord, read, works} from './records.mjs';
import {available} from './machine.mjs';

// The first lesson that is not done is the one to continue with.
export function plan(done) {
  const count = done.filter(Boolean).length, next = done.indexOf(false);
  return {state: !count ? 'start' : next < 0 ? 'finished' : 'continue', next: next < 0 ? null : next, count};
}

function show() {
  const items = [...document.querySelectorAll('li[data-lesson]')], card = document.querySelector('[data-next]');
  const done = items.map(item => read(item.dataset.lesson).done === true), {state, next, count} = plan(done);
  for (const [i, item] of items.entries()) {
    item.classList.toggle('is-done', done[i]);
    item.querySelector('[data-state]').textContent = done[i] ? 'Done' : state === 'continue' && i === next ? 'Next' : '';
  }
  if (!card) return;
  const part = name => card.querySelector(`[data-next-${name}]`), link = part('link');
  const target = items[next ?? 0], title = `${target.querySelector('.n').textContent} ${target.querySelector('.name').textContent}`;
  const word = {start: 'Start', continue: 'Continue', finished: 'Go through the course again'}[state];
  part('label').textContent = {start: 'Start', continue: 'Continue where you left off', finished: 'Every lesson is done'}[state];
  part('title').textContent = title;
  part('progress').textContent = (count ? `${count} of ${items.length} done. ` : '') + (works() ? 'Your progress is kept in this browser.' : 'This browser does not keep your progress. Its settings may not allow it.');
  link.textContent = word;
  link.setAttribute('aria-label', `${word}: ${title}`);
  link.href = target.querySelector('a').getAttribute('href');
}

// The part with the lesson that the card leads to is open, once, when the page opens.
function openPart() {
  const here = [...document.querySelectorAll('li[data-lesson]')].find(item => item.querySelector('[data-state]').textContent === 'Next')?.closest('details');
  if (here) for (const part of document.querySelectorAll('details.part')) part.open = part === here;
}

if (globalThis.document) {
  show();
  openPart();
  addEventListener('storage', event => { if (isRecord(event.key)) show(); });
  available().then(found => document.documentElement.classList.toggle('can-run', Boolean(found)));
}
