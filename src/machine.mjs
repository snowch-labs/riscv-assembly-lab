// SPDX-License-Identifier: MIT
// The page's link to the runtime. Nothing else knows where it is or how it answers.
// runtime.json names the released runtime, or none. The runtime runs in its own frame,
// opened by the shared project's shell/runtime-frame.mjs at the first run.
import {checkPin, openRuntimeFrame} from './shell/runtime-frame.mjs';

const root = new URL('../', import.meta.url);
let pin, frame, starting;
// What the page may show while the machine gets ready: how far it is, and a late network.
export const progress = {part() {}, late() {}};

// The pinned runtime, or null when there is none yet.
export const available = () => pin ??= fetch(new URL('runtime.json', root), {cache: 'no-cache'})
  .then(reply => reply.ok ? reply.json() : null).then(data => checkPin(data, location.origin)).catch(() => null);

// None of these is about the learner's program. A program that does not build is an answer, not a failure.
const WORDS = {
  network: 'The part that runs programs did not arrive. Check your connection, and then try again.',
  'offline-missing': 'You are offline, and the part that runs programs is not on this device yet. Connect to the internet, and then try again.',
  'frame-load': 'The part that runs programs did not load. Check your connection, and then load this page again.',
  withdrawn: 'This version of the part that runs programs was withdrawn, so programs cannot run here now. You can still read the lessons.',
  damaged: 'The copy on this device of the part that runs programs is damaged, so programs cannot run here now.',
  crash: 'The machine that runs your programs broke down. Your program is kept. Try again.',
  'not-started': 'The machine that runs your programs has stopped. Your program is kept. Try again.',
};
const OTHER = 'Something went wrong on this page, not in your program. Load the page again.';

async function start() {
  const {runtime_url: address} = await available();
  if (!frame) {
    frame = openRuntimeFrame(address, {title: 'The machine that runs your programs'});
    frame.onEvent(({event, state}) => {
      if (event === 'crash') starting = undefined;
      if (event === 'network') progress.late(state === 'waiting');
    });
  }
  await frame.call('start', {}, (done, all) => progress.part(done / all));
  const {features} = await frame.call('hello');
  if (!['assembly', 'interrupt'].every(name => features?.includes(name))) throw Error('This runtime cannot do what the lessons need.');
}
// ask('start') only gets the machine ready. Every other name is one of the runtime's commands.
export async function ask(name, data = {}) {
  try {
    await (starting ??= start().catch(error => { starting = undefined; throw error; }));
    return name === 'start' ? undefined : await frame.call(name, data);
  } catch (error) {
    const code = error.detail?.frameCode ?? error.code;
    if (code === 'crash' || code === 'not-started') starting = undefined;
    throw Object.assign(Error(WORDS[code] ?? OTHER), {code, cause: error});
  }
}
