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

// The lowest 32 bits of a register in two parts, as a `lui` and an `addi` fill them.
const parts = (upper, lower, marked, label, caption) => picture(62, label, caption, text('note', 101, 18, 'bits 12 to 31'), text('note', 259, 18, 'bits 0 to 11'), box(2, 26, 198, 32, upper, marked), box(200, 26, 118, 32, lower));
export const FIVE_ABOVE = parts(5, 0, true, 'The lowest 32 bits of t1 in two parts. The upper part, bits 12 to 31, holds 5. The lower part, bits 0 to 11, holds 0.', 'The lowest 32 bits of `t1` after the `lui` has run.');
export const TWO_PARTS = parts(1, 904, false, 'The lowest 32 bits of a register that holds 5000, in two parts. The upper part, bits 12 to 31, holds 1. The lower part, bits 0 to 11, holds 904.', 'The number 5000 in a register. The `lui` fills the left part, and the `addi` fills the right part.');

// An arrow from x1 to x2 above or below a line, with its head on x2.
const arrow = (x1, x2, y, top) => { const down = top < y ? 1 : -1; return `<path class="pic-arrow" d="M${x1} ${y - 4 * down}V${top}H${x2}V${y - 12 * down}"/><path class="pic-head" d="M${x2} ${y - 4 * down}l-5 ${-9 * down}h10z"/>`; };
export const BACK_FROM_ABOVE = picture(126, 'A line of numbers from 0 to 8192. The lui goes from 0 to 8192. From there the addi goes back by 1192, to 7000. The number 4096 is in the middle.',
  'The `lui` goes too far, and the `addi` goes back to 7000.',
  '<path class="pic-axis" d="M16 62H276"/>', ...[20, 145, 234, 270].map(x => `<path class="pic-axis" d="M${x} 56V68"/>`), text('note', 20, 84, 0), text('note', 145, 84, 4096), text('note', 280, 67, 8192, 'start'),
  text('pic-name', 145, 16, 'lui'), arrow(20, 270, 58, 26), arrow(270, 234, 66, 98), text('pic-name', 222, 103, 'addi -1192', 'end'), text('value', 234, 120, 7000));

export const DISTANCE = picture(116, 'A row of places in memory. On the left is the auipc at the address 65768. On the right is the 25 with the name coins, at the address 69888. Between the two addresses are 4120 bytes.',
  'The two instructions hold 4120, in two parts: 1 times 4096, plus 24.',
  text('pic-name', 48, 18, 'auipc'), text('pic-name', 272, 18, 'coins'), box(2, 26, 92, 32, '…'), box(94, 26, 132, 32, '…'), box(226, 26, 92, 32, 25), text('note', 2, 76, 65768, 'start'), text('note', 226, 76, 69888, 'start'),
  '<path class="pic-arrow" d="M4 92H214"/><path class="pic-head" d="M226 92l-12 -5v10z"/>', text('note', 114, 111, '4120 bytes'));

// The stack, with low addresses on the left, as in the other pictures of memory.
export const STACK = picture(112, 'A row of places on the stack. In the function sp points to a place that holds the 100 from s1. The next 8 bytes are not used. After these 16 bytes comes the part that was used before, where sp pointed before the call.',
  'The stack while the function works. The function made `sp` 16 smaller, and stored the 100 from `s1` there.',
  text('pic-name', 10, 18, 'sp in the function', 'start'), text('pic-name', 202, 18, 'sp before', 'start'), box(10, 26, 96, 32, 100, true), box(106, 26, 96, 32, '?'), box(202, 26, 108, 32, '…'),
  text('note', 58, 76, '8 bytes'), text('note', 154, 76, '8 bytes'), text('note', 256, 76, 'used before'), text('note', 106, 102, 'room of the function'));
export const FRAMES = picture(94, 'Six places on the stack in three pairs. The first pair, from the call with 1, holds the number 1 and an address. The second pair, from the call with 2, holds 2 and an address. The third pair, from the call with 3, holds 3 and an address.',
  'The stack when the number has reached 0. Each call has 16 bytes of its own, for its number and its `ra` with the way back.',
  ...[1, 2, 3].map((number, i) => text('note', 60 + 100 * i, 18, `call with ${number}`) + box(12 + 100 * i, 26, 34, 32, number, true) + box(46 + 100 * i, 26, 62, 32, 'ra')), text('pic-name', 12, 80, 'sp', 'start'));
