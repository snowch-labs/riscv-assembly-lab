// SPDX-License-Identifier: MIT
// The small still pictures that stand before the program of a lesson. A picture shows parts that
// the learner cannot see in the code, and does not give the answer of the question away.
// `label` says the same in words, for a learner who cannot see the picture.
const text = (kind, x, y, words, anchor = 'middle') => `<text class="${kind}" x="${x}" y="${y}" text-anchor="${anchor}">${words}</text>`;
const box = (x, y, width, height, words = '', marked = false) => `<rect class="box${marked ? ' is-marked' : ''}" x="${x}" y="${y}" width="${width}" height="${height}"/>${text('value', x + width / 2, y + height / 2 + 5, words)}`;
const picture = (height, label, caption, ...parts) => ({picture: {label, caption, svg: `<svg viewBox="0 0 320 ${height}" role="img" aria-label="${label}">${parts.join('')}</svg>`}});
// The 32 bits of an instruction, with the bits `high` to `low` marked.
const instruction = (high, low, label, caption) => {
  const at = bit => 2 + (31 - bit) * 9.875, left = at(high), right = at(low - 1), middle = (left + right) / 2;
  return picture(79, label, caption, `<rect class="box" x="2" y="28" width="316" height="28"/><rect class="box is-marked" x="${left}" y="28" width="${right - left}" height="28"/>`,
    ...Array.from({length: 31}, (_, i) => `<path class="pic-line" d="M${at(30 - i)} 28V56"/>`),
    text('note', middle, 19, `bits ${low} to ${high}`), high < 31 ? text('note', 2, 73, 'bit 31', 'start') : '', text('note', 318, 73, 'bit 0', 'end'));
};

export const BITS = picture(74, 'The lowest eight bits of t0 are 1, 0, 1, 1, 0, 1, 0, 0. They are counted from the right: the bit on the right is bit 0, and the bit on the left is bit 7. Bit 5 is marked.',
  'The lowest 8 bits of `t0` with the number of each bit above it.',
  ...[1, 0, 1, 1, 0, 1, 0, 0].map((bit, i) => text('note', 34 + 36 * i, 18, 7 - i) + box(16 + 36 * i, 26, 36, 36, bit, i === 2)));

export const MEMORY = picture(142, 'The processor has registers, such as t0 and t1. Memory is a separate row of places, and each place has an address. The place with the name price holds 250.',
  'Registers are inside the processor. Memory is outside it.',
  '<rect class="part" x="1" y="1" width="126" height="140" rx="10"/><rect class="part" x="147" y="1" width="171" height="140" rx="10"/>', text('head', 12, 22, 'Processor', 'start'), text('head', 158, 22, 'Memory', 'start'),
  ...['t0', 't1'].map((name, i) => text('pic-name', 38, 60 + 40 * i, name, 'end') + box(46, 40 + 40 * i, 70, 30)),
  ...['…', 250, '…'].map((value, i) => box(222, 34 + 32 * i, 86, 32, value)), text('pic-name', 214, 87, 'price', 'end'));

export const LIST = picture(82, 'Three numbers stand straight after each other in memory: 110, 98 and 125. Each number takes 8 bytes. The name heights marks the place of the first number.',
  'The name `heights` marks the place of the first number.',
  text('pic-name', 10, 18, 'heights', 'start'), ...[110, 98, 125].map((value, i) => box(10 + 100 * i, 26, 100, 32, value) + text('note', 60 + 100 * i, 76, '8 bytes')));

export const ROOM = picture(82, 'Four bytes with the name room hold 0 each. Straight after them stands the price, 45.',
  'Each small box is one byte. The price takes 8 bytes.',
  text('pic-name', 10, 18, 'room', 'start'), text('pic-name', 154, 18, 'price', 'start'), ...[0, 0, 0, 0].map((value, i) => box(10 + 36 * i, 26, 36, 32, value)), box(154, 26, 156, 32, 45), text('note', 82, 76, '4 bytes'), text('note', 232, 76, '8 bytes'));

export const REGISTER_BITS = instruction(11, 7, 'The 32 bits of the instruction in a row, bit 31 on the left and bit 0 on the right. The five bits 7 to 11 are marked.', 'Lines 11 and 12 cut out the five marked bits.');
export const TOP_BITS = instruction(31, 20, 'The 32 bits of the instruction in a row, with bit 0 on the right. The top twelve bits, 20 to 31, are marked.', 'The marked bits hold the number. The other bits say which instruction it is, and which registers it uses.');
