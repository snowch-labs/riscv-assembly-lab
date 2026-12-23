// SPDX-License-Identifier: MIT
// The loops of a program. This knows nothing about the page, so a test can use it with the
// runtime alone.

// Whether a line of the source jumps back. This is known before the program is built.
export function jumpsBack(source) {
  const labels = new Set();
  for (const line of source.replace(/#.*/g, '').split('\n')) {
    const [, label, code] = /^\s*(?:([\w.$]+)\s*:)?\s*(.*?)\s*$/.exec(line);
    if (label) labels.add(label);
    const to = /^(?:b\w+\s.*,|j\s|jal\s+(?:x0|zero)\s*,)\s*([\w.$]+)$/.exec(code)?.[1];
    if (labels.has(to) || /^\d+b$/.test(to)) return true;
  }
  return false;
}

// A loop goes from the instruction that a later one jumps back to, its first, to the last
// one that jumps back there. A call goes back too, but it is not a loop.
export function loopsOf(code) {
  const ends = new Map();
  for (const {address, text} of code) {
    const to = parseInt(/^(?:b\w+ .*,|jal zero,)([0-9a-f]+) </.exec(text)?.[1], 16);
    if (to <= address) ends.set(to, Math.max(address, ends.get(to) ?? 0));
  }
  return [...ends].map(([first, end]) => ({first, end}));
}

const KEEP = 5;
// Follows one run of a program, step by step. `round` is the last one that began: its line, its
// number, and what `values(state)` gave at the start of the last few.
export function follow(code, values) {
  const loops = loopsOf(code).sort((a, b) => a.end - a.first - (b.end - b.first)).map(loop => ({...loop, inside: false, away: false, count: 0, rows: []}));
  const calls = new Set(code.filter(({text}) => /^jalr? (?!zero)/.test(text)).map(({address}) => address));
  let from = null, round = null;
  return {
    get round() { return round; },
    // The smallest loop that the program is in now.
    get loop() { return loops.find(loop => loop.inside); },
    // Takes in the state after a step. Says if a round has begun.
    step(state) {
      const {line, live} = state, pc = Number(state.pc);
      let begins = false;
      for (const loop of loops) {
        if (live && pc >= loop.first && pc <= loop.end) {
          if (!loop.inside) Object.assign(loop, {inside: true, count: 0, rows: []});
          loop.away = false;
          if (pc !== loop.first) continue;
          begins = true;
          loop.rows = [...loop.rows, {number: ++loop.count, values: values(state)}].slice(-KEEP);
          round = {line, number: loop.count, rows: loop.rows};
        } else if (live && loop.inside && (loop.away || calls.has(from))) loop.away = true;   // It called something, and comes back.
        else loop.inside = false;
      }
      from = pc;
      return begins;
    },
  };
}
