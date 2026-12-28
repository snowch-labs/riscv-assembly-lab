// SPDX-License-Identifier: MIT
// How the page writes a number with a fraction. A register of 8 bytes holds either a number of
// 8 bytes (`.double`) or one of 4 bytes (`.float`) in its lower half, with 1 in every bit of the
// upper half. The page shows 17 digits of a number of 8 bytes and 9 of one of 4 bytes: enough to
// tell any two numbers apart, so a number that is not exact shows it. No page code, so tests can use it.
const view = new DataView(new ArrayBuffer(8));

// Whether the 64 bits of a register hold a number of 4 bytes.
export const isSingle = bits => BigInt.asUintN(64, bits) >> 32n === 0xffffffffn;
// A number as the page writes it: 2.5, 0.10000000000000001, -40.
export function digits(number, size) {
  if (!Number.isFinite(number)) return Number.isNaN(number) ? 'NaN' : number > 0 ? 'Infinity' : '-Infinity';
  if (Object.is(number, -0)) return '-0';
  const text = number.toPrecision(size === 4 ? 9 : 17);
  // Zeros at the end of the digits go, and never those of the exponent after e.
  const [digits, exponent] = text.split('e');
  return (digits.includes('.') ? digits.replace(/\.?0+$/, '') : digits) + (exponent ? 'e' + exponent : '');
}
export const fromBits = (bits, size) => {
  if (size === 4) { view.setUint32(0, Number(BigInt.asUintN(32, bits))); return view.getFloat32(0); }
  view.setBigUint64(0, BigInt.asUintN(64, bits)); return view.getFloat64(0);
};
// The value of a register, and its bits in hexadecimal: 8 digits for a number of 4 bytes, 16 for one of 8.
export const fraction = bits => digits(fromBits(bits, isSingle(bits) ? 4 : 8), isSingle(bits) ? 4 : 8);
export const fractionBits = bits => isSingle(bits) ? '0x' + BigInt.asUintN(32, bits).toString(16).padStart(8, '0') : '0x' + BigInt.asUintN(64, bits).toString(16).padStart(16, '0');
