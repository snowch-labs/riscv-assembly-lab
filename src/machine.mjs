// SPDX-License-Identifier: MIT
// The page's link to the runtime. Nothing else knows where it is or how it answers.
// runtime.json names the runtime, or none. This is a stand-in: it starts the runtime's
// worker itself until a released runtime brings its own frame.
const base = new URL('../', import.meta.url);
let found, worker, ready, waiting = new Map(), next = 1;
export const progress = {listener: () => {}};

// The runtime's address, or null when there is none.
export const address = () => found ??= fetch(new URL('runtime.json', base)).then(reply => reply.json())
  .then(({runtimes}) => runtimes[0] ? new URL(runtimes[0].runtime_url, base) : null).catch(() => null);

function fail(message) {
  worker?.terminate();
  worker = ready = undefined;
  for (const {reject} of waiting.values()) reject(Error(message));
  waiting = new Map();
}
async function open() {
  worker = new Worker(new URL('worker.mjs', await address()), {type: 'module'});
  worker.onmessage = ({data: {id, reply, error, part}}) => {
    if (part !== undefined) { progress.listener(part); return; }
    const wait = waiting.get(id);
    waiting.delete(id);
    if (error !== undefined) wait?.reject(Error(error)); else wait?.resolve(reply);
  };
  worker.onerror = event => { event.preventDefault(); fail('The machine stopped.'); };
}
export async function ask(name, data) {
  await (ready ??= open());
  return new Promise((resolve, reject) => {
    waiting.set(next, {resolve, reject});
    worker.postMessage({id: next++, name, data});
  });
}
