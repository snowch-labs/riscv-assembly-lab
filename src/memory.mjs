// SPDX-License-Identifier: MIT
// What the Memory table shows: a row for each doubleword that the program has given a name
// to, or that stands after one. It has no page code, so tests can use it.
import {signed} from './check.mjs';

const SIZE = 8, PLACES = 4, MOST = 256;

// The labels of a built program that name numbers in memory, as requests for their bytes.
export const places = labels => labels.filter(({section, size}) => section !== '.text' && size >= SIZE).slice(0, PLACES)
  .map(({name, address, size}) => ({label: name, address, length: Math.min(size, MOST)}));

const value = (bytes, at) => new DataView(bytes.buffer, bytes.byteOffset + at, SIZE).getBigInt64(0, true);
// `held` has the bytes of each place, in the same order, and `before` those of the step before.
// `registers` are [name, number] pairs. A register points to a row when it holds the
// address of any byte in it.
export function rows(wanted, held, before, registers) {
  return wanted.flatMap(({label, address}, i) => Array.from({length: Math.floor((held[i]?.length ?? 0) / SIZE)}, (_, n) => {
    const at = n * SIZE, start = address + at, now = value(held[i], at), then = before?.[i] && value(before[i], at);
    return {address: start, name: n ? '' : label, value: now, was: then === undefined || then === null || then === now ? undefined : then,
      here: registers.map(([name, number]) => ({name, into: signed(number) - BigInt(start)})).filter(({into}) => into >= 0n && into < SIZE)};
  }));
}
// What the last column says of a register that points into the row, and not to its start.
export const inside = into => into ? `${into} ${into === 1n ? 'byte' : 'bytes'} in` : '';
