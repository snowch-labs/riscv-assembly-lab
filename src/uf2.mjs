// SPDX-License-Identifier: MIT
// The file that a Raspberry Pi Pico 2 takes: UF2, made from the `image` of a build for the board (`machine: 'pico2'`).
// The board shows up as a drive while its BOOTSEL button is held as it is plugged in, and a UF2 file copied there
// goes into its flash. The format is Microsoft's UF2 (github.com/microsoft/uf2), with the family number of the
// RP2350's RISC-V cores. The boot ROM starts only a program that has a block of its own in the first 4 KB of
// flash, so the page adds one after the program, as the Pico SDK's start code has it: the image is for RISC-V on
// an RP2350, and it starts at the program's entry with the stack at the top of SRAM. As picotool does with
// `--abs-block`, the file begins with a block that the boot ROM ignores, at the end of the flash, so that an RP2350
// of the first revision writes it to the right place (erratum RP2350-E10). On other chips the block does nothing.
// No page code here, so tests can use it.

import {FLASH, SRAM_END} from './pico.mjs';

const START0 = 0x0A324655, START1 = 0x9E5D5157, END = 0x0AB16F30, FAMILY = 0x2000, EXTENSIONS = 0x8000;
const RISCV = 0xe48bff5a, ABSOLUTE = 0xe48bff57, IGNORE = 0x9957e304, PAGE = 256;
// The block that the boot ROM looks for (pico-sdk src/common/boot_picobin_headers/include/boot/picobin.h).
const BLOCK_START = 0xffffded3, BLOCK_END = 0xab123579, IMAGE_TYPE = 0x42, ENTRY_POINT = 0x44, LAST = 0xff;
// EXE, for the RISC-V cores, on an RP2350.
const EXE_RISCV_RP2350 = 0x0001 | 1 << 8 | 1 << 12;
// The block must lie in the first 4 KB of the flash.
export const BLOCK_WITHIN = 0x1000;

export function bootBlock(entry) {
  const words = [BLOCK_START, IMAGE_TYPE | 1 << 8 | EXE_RISCV_RP2350 << 16, ENTRY_POINT | 3 << 8, entry >>> 0, SRAM_END,
    LAST | 4 << 8, 0, BLOCK_END];
  return new Uint8Array(new Uint32Array(words).buffer);
}

// The bytes of the UF2 file, or {error} with the words for the learner.
export function uf2(image) {
  const parts = image.segments.filter(({bytes}) => bytes.length);
  if (parts.some(({load, bytes}) => load < FLASH || load + bytes.length > FLASH + 0x400000)) return {error: 'A part of this program is loaded into the board\u2019s memory for data, its SRAM, not into flash. A file from this page fills only the flash.'};
  // Right after a part, in the first 4 KB, where no other part lies: after the code, or after the data that follow it.
  const free = at => at + 32 <= FLASH + BLOCK_WITHIN && parts.every(({load, bytes}) => at + 32 <= load || at >= load + bytes.length);
  const at = parts.map(({load, bytes}) => (load + bytes.length + 3) & ~3).sort((a, b) => a - b).find(free);
  if (at === undefined) return {error: 'The first 4 KB of flash have no room left for the block that the boot ROM of the board looks for. A program that long needs a file made with Raspberry Pi\u2019s own tools.'};
  const pages = new Map();
  const put = (address, bytes) => {
    for (let i = 0; i < bytes.length; i++) {
      const where = address + i, page = where - where % PAGE;
      if (!pages.has(page)) pages.set(page, new Uint8Array(PAGE));
      pages.get(page)[where - page] = bytes[i];
    }
  };
  for (const {load, bytes} of parts) put(load, bytes);
  put(at, bootBlock(image.entry));
  const order = [...pages.keys()].sort((a, b) => a - b), blocks = [];
  const block = (flags, address, number, count, family, data, extension) => {
    const bytes = new Uint8Array(512), view = new DataView(bytes.buffer);
    [START0, START1, flags, address, PAGE, number, count, family].forEach((word, i) => view.setUint32(i * 4, word >>> 0, true));
    bytes.set(data, 32);
    if (extension) view.setUint32(32 + PAGE, extension, true);
    view.setUint32(508, END, true);
    return bytes;
  };
  blocks.push(block(FAMILY | EXTENSIONS, FLASH + 0xffff00, 0, 2, ABSOLUTE, new Uint8Array(PAGE).fill(0xef), IGNORE));
  order.forEach((page, i) => blocks.push(block(FAMILY, page, i, order.length, RISCV, pages.get(page))));
  const file = new Uint8Array(blocks.length * 512);
  blocks.forEach((bytes, i) => file.set(bytes, i * 512));
  return {bytes: file};
}
