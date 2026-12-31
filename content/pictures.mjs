// SPDX-License-Identifier: MIT
// The small still pictures that stand before the program of a lesson. A picture shows parts that
// the learner cannot see in the code, and does not give the answer of the question away.
// `label` says the same in words, for a learner who cannot see the picture.
const text = (kind, x, y, words, anchor = 'middle') => `<text class="${kind}" x="${x}" y="${y}" text-anchor="${anchor}">${words}</text>`;
const box = (x, y, width, height, words = '', marked = false) => `<rect class="box${marked ? ' is-marked' : ''}" x="${x}" y="${y}" width="${width}" height="${height}"/>${text('value', x + width / 2, y + height / 2 + 5, words)}`;
const picture = (height, label, caption, ...parts) => ({picture: {label, caption, svg: `<svg class="pic" viewBox="0 0 320 ${height}" role="img" aria-label="${label}">${parts.join('')}</svg>`}});
// The 32 bits of an instruction, with the bits `high` to `low` marked.
const instruction = (high, low, label, caption) => {
  const at = bit => 2 + (31 - bit) * 9.875, left = at(high), right = at(low - 1), middle = (left + right) / 2;
  return picture(79, label, caption, `<rect class="box" x="2" y="28" width="316" height="28"/><rect class="box is-marked" x="${left}" y="28" width="${right - left}" height="28"/>`,
    ...Array.from({length: 31}, (_, i) => `<path class="pic-line" d="M${at(30 - i)} 28V56"/>`),
    text('note', middle, 19, `bits ${low} to ${high}`), high < 31 ? text('note', 2, 73, 'bit 31', 'start') : '', text('note', 318, 73, 'bit 0', 'end'));
};

export const BITS = picture(65, 'The lowest eight bits of t0 are 1, 0, 1, 1, 0, 1, 0, 0. They are counted from the right: the bit on the right is bit 0, and the bit on the left is bit 7. Bit 5 is marked.',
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

// Openings: only what a learner needs to picture the parts of the program.
const down = (x, y1, y2) => `<path class="pic-arrow" d="M${x} ${y1}V${y2 - 9}"/><path class="pic-head" d="M${x} ${y2}l-5 -9h10z"/>`;
export const WALK = picture(116, 'Three numbers stand after each other in memory: 4, 7 and 2. Each takes 8 bytes. An arrow from t0 points to the first number, the 4.',
  'The list before the first round.',
  text('pic-name', 60, 16, 't0'), down(60, 22, 50), ...[4, 7, 2].map((value, i) => box(10 + 100 * i, 54, 100, 34, value) + text('note', 60 + 100 * i, 106, '8 bytes')));
export const PLACES = picture(66, 'Four numbers stand after each other in memory: 5, 9, 4 and 7. Above the first number stands place 0.',
  'The list. Each number takes 8 bytes.',
  text('note', 44, 18, 'place 0'), ...[5, 9, 4, 7].map((value, i) => box(5 + 78 * i, 28, 78, 34, value)));
export const EIGHT_BYTES = picture(88, 'Eight places in memory, one after the other. Each holds one byte that is not known yet. The first one has the first address, and the last one has the last address.',
  'The number takes eight places. Which byte is in which place?',
  text('pic-name', 8, 18, 'number', 'start'), ...Array.from({length: 8}, (_, i) => box(8 + 38 * i, 28, 38, 34, '?')), text('note', 8, 82, 'first address', 'start'), text('note', 312, 82, 'last address', 'end'));
export const PRODUCTS = picture(88, 'Four numbers stand after each other in memory. The first two, 12 and 250, belong to the first product. The next two, 30 and 400, belong to the second product. Each number takes 4 bytes.',
  'For each product, how many are left and then the price.',
  text('note', 85, 18, 'first product'), text('note', 235, 18, 'second product'), '<path class="pic-axis" d="M160 6V20"/>', ...[12, 250, 30, 400].map((value, i) => box(10 + 75 * i, 28, 75, 34, value) + text('note', 47.5 + 75 * i, 80, '4 bytes')));
export const FREE_ROOM = picture(108, 'The stack is a part of memory. On the left is free room. On the right is the part that is used. An arrow from sp points to the place where the used part begins.',
  'The stack before the function takes room.',
  text('pic-name', 190, 16, 'sp'), down(190, 22, 48), box(5, 52, 185, 34), box(190, 52, 125, 34, '', true), text('note', 97, 74, 'free room'), text('on-mark', 252, 74, 'used'), text('note', 5, 104, 'lower addresses', 'start'), text('note', 315, 104, 'higher addresses', 'end'));
const right = (x1, x2, y) => `<path class="pic-arrow" d="M${x1} ${y}H${x2 - 9}"/><path class="pic-head" d="M${x2} ${y}l-9 -5v10z"/>`;
export const CALLS = picture(112, 'The program calls fourfold, and fourfold calls double. Below them stands the one register ra, which holds a way back.',
  'Every call puts its way back in the same register.',
  box(3, 24, 78, 36), text('note', 42, 47, 'program'), box(121, 24, 78, 36, 'fourfold'), box(239, 24, 78, 36, 'double'), right(83, 119, 42), right(201, 237, 42), text('note', 101, 32, 'call'), text('note', 219, 32, 'call'), text('pic-name', 130, 95, 'ra', 'end'), box(138, 74, 110, 32, 'a way back'));

export const STRUCT_BYTES = picture(88, 'The struct takes 16 bytes. Byte 0 holds the kind, 3. Bytes 1 to 7 are empty padding. Bytes 8 to 15 hold the count, 500, and they are marked.',
  'The compiled function reads the count from the 8 marked bytes.',
  text('note', 32.5, 18, 'kind'), text('note', 100.5, 18, 'padding'), text('note', 228, 18, 'count'),
  box(24, 26, 17, 32, 3), ...Array.from({length: 7}, (_, i) => box(41 + 17 * i, 26, 17, 32)), box(160, 26, 136, 32, 500, true),
  text('note', 32.5, 76, '1 byte'), text('note', 100.5, 76, '7 bytes'), text('note', 228, 76, '8 bytes'));

// The five stages of the model processor in a row, as an instruction goes through them.
export const STAGES = picture(84, 'Five boxes in a row, from left to right: F for fetch, D for decode, E for execute, M for memory and W for write back. An instruction goes through them in this order, one box in each cycle.',
  'An instruction goes through the five stages from left to right, one stage in each cycle.',
  ...['F', 'D', 'E', 'M', 'W'].map((letter, i) => box(4 + 63 * i, 10, 60, 36, letter)),
  ...['fetch', 'decode', 'execute', 'memory', 'write back'].map((name, i) => text('note', 34 + 63 * i, 66, name)),
  ...[0, 1, 2, 3].map(i => `<path class="pic-line" d="M${64 + 63 * i} 28H${67 + 63 * i}"/>`));

// Part 7: the machine without Linux. Its devices at their addresses, and the serial port's two places.
export const MACHINE_MAP = picture(150, 'The machine has no Linux. A column of addresses: the test device at 0x100000, the serial port at 0x10000000, and the memory from 0x80000000, where the program is. Each is at its own address.',
  'Each device of the machine answers at an address of its own.',
  text('head', 12, 20, 'Address', 'start'), text('head', 150, 20, 'What is there', 'start'),
  ...[['0x100000', 'test device: off'], ['0x10000000', 'serial port: screen'], ['0x80000000', 'memory: program']].map(([at, what], i) =>
    text('pic-name', 12, 58 + 40 * i, at, 'start') + box(150, 38 + 40 * i, 166, 30) + text('note', 158, 58 + 40 * i, what, 'start')));
export const PORT_PLACES = picture(108, 'The serial port has two places. One byte is being sent from the place on the right to the screen. The place on the left holds the next byte, which waits. A store puts a byte in the waiting place.',
  'While one byte goes out, the port keeps one more waiting.',
  text('note', 60, 18, 'waiting'), text('note', 190, 18, 'being sent'), box(10, 26, 100, 36, 'e'), box(140, 26, 100, 36, 'H', true),
  '<path class="pic-line" d="M110 44H140M240 44H272"/>', text('note', 296, 49, 'screen'), text('note', 60, 92, 'a store goes here'));
// The lowest 39 bits of an address, as the page table of Chapter 20 reads them: 9 bits for each of
// three levels, and 12 bits for the place in the page.
const BIT = 316 / 39, edge = bits => 2 + BIT * bits;
export const ADDRESS_PARTS = picture(64, 'The lowest 39 bits of an address in four parts. Bits 30 to 38 choose the entry at level 2, bits 21 to 29 at level 1, and bits 12 to 20 at level 0. Bits 0 to 11 are the place in the page.',
  'The lowest 39 bits of an address, numbered above each part. Three parts of 9 bits choose an entry at each level, and 12 bits are the place in the page.',
  ...[[0, 9, 'level 2', '30 to 38'], [9, 18, 'level 1', '21 to 29'], [18, 27, 'level 0', '12 to 20'], [27, 39, 'place', '0 to 11']].map(([from, to, words, bits]) =>
    box(edge(from), 26, edge(to) - edge(from), 34, words) + text('note', (edge(from) + edge(to)) / 2, 18, bits)));
