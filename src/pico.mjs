// SPDX-License-Identifier: MIT
// A model of a Raspberry Pi Pico 2 that runs in the page (Part 7, chapter "A real board"). The runtime builds a
// program for the board's RISC-V cores (`machine: 'pico2'`) and gives back its bytes, but it cannot run them.
// So this file runs those bytes: an RV32 processor with the instructions that the assembler makes for the board
// (RV32IMC with Zcb, Zba, Zbb and Zbs, and the machine registers that a program reads), the flash and the SRAM, and
// the four parts of the RP2350 that switch a pin: RESETS, IO_BANK0, PADS_BANK0 and SIO. Their addresses and bits are
// those of the RP2350 datasheet and the Pico SDK's hardware_regs. The green LED of the Pico 2 is on pin 25. A
// button, wired from pin 15 to ground (or another pin that a page names), is the page's own.
//
// What it leaves out: the clocks, the other parts of the chip, the second core, interrupts and traps (a fault
// stops the model), and time. It counts instructions, not seconds.
//
// `pico(ask)` wraps the runtime's ask() of a page. `build` goes to the runtime; `run`, `step`, `read`, `end` and
// `trials` are answered here, in the shapes of the runtime's replies, with `board` beside them.
// No page code here, so tests can use it.
import {REGISTER} from './check.mjs';

export const FLASH = 0x10000000, FLASH_END = 0x10400000, SRAM = 0x20000000, SRAM_END = 0x20082000;
export const RESETS = 0x40020000, IO_BANK0 = 0x40028000, PADS_BANK0 = 0x40038000, SIO = 0xd0000000;
export const LED = 25, BUTTON = 15;
// The parts that a pin needs, as bits of the RESETS registers.
const BANK = 1 << 6, PADS = 1 << 9;
// IO_QSPI, PADS_QSPI, SHA256, SYSINFO, TIMER0, TRNG and USBCTRL: the other parts that the boot ROM releases.
const BOOT_ROM = 1 << 7 | 1 << 10 | 1 << 17 | 1 << 21 | 1 << 23 | 1 << 25 | 1 << 28;
// The pad bits: ISO cuts the pad off from the chip, OD turns its output off, IE lets its input in, PUE and PDE pull it up and down.
export const ISO = 0x100, OD = 0x80, IE = 0x40, PUE = 0x08, PDE = 0x04;
const PAD_RESET = 0x116, CTRL_RESET = 0x1f, SIO_FUNCTION = 5;
// Instructions that a run may take, and a trial if it does not say.
export const RUN_STEPS = 1000000;
// After the board starts, the reset of a part is released a few instructions after the store.
const RESET_TIME = 3;

// Words for an address in a part of the chip that the model leaves out.
const MISSING = 'This address is in a part of the chip that this model of the board leaves out, so the page stops here.';
// Words for a register of SIO, RESETS, IO_BANK0 or PADS_BANK0 that the model leaves out, and for an offset in one of
// them where the chip has no register at all.
const unmodelled = part => `This address is in ${part}, but this model of the board leaves out the register there, so the page stops here.`;
const noRegister = part => `This address is in ${part}, but ${part} has no register there.`;
// The offsets where the chip has registers, from the Pico SDK's hardware_regs (sio.h, resets.h, io_bank0.h, pads_bank0.h),
// as runs of words: [first, last].
const OFFSETS = {SIO: [[0x0, 0x8], [0x10, 0x5c], [0x80, 0x190], [0x1a0, 0x1a4], [0x1b0, 0x1e4]], RESETS: [[0x0, 0x8]],
  IO_BANK0: [[0x0, 0x17c], [0x200, 0x31c]], PADS_BANK0: [[0x0, 0xc8]]};
const hasRegister = (part, offset) => OFFSETS[part].some(([first, last]) => offset >= first && offset <= last);
const missing = (part, offset) => hasRegister(part, offset) ? unmodelled(part) : noRegister(part);
// The parts of the RP2350, from the Pico SDK's addressmap.h: the peripherals from 0x40000000, 0x8000 bytes apart (with
// gaps), and the larger ones from 0x50000000. An address outside them has nothing there.
const APB = [0x00, 0x08, 0x10, 0x18, 0x20, 0x28, 0x30, 0x38, 0x40, 0x48, 0x50, 0x58, 0x60, 0x68, 0x70, 0x78, 0x80, 0x88, 0x90, 0x98, 0xa0, 0xa8, 0xb0, 0xb8,
  0xc0, 0xc8, 0xd0, 0xd8, 0xe0, 0xe8, 0xf0, 0xf8, 0x100, 0x108, 0x120, 0x128, 0x130, 0x138, 0x140, 0x148, 0x150, 0x158, 0x160].map(k => 0x40000000 + k * 0x1000);
const AHB = [[0x50000000, 0x10000], [0x50100000, 0x20000], [0x50200000, 0x1000], [0x50300000, 0x1000], [0x50400000, 0x1000], [0x50500000, 0x1000], [0x50600000, 0x1000], [0x50700000, 0x1000]];
export const onChip = address => APB.some(base => address >= base && address < base + 0x8000) || AHB.some(([base, size]) => address >= base && address < base + size)
  || address >= SIO && address < SIO + 0x200 || address >= SIO + 0x20000 && address < SIO + 0x20200;
const SIO_NAMES = {0x004: 'GPIO_IN', 0x010: 'GPIO_OUT', 0x018: 'GPIO_OUT_SET', 0x020: 'GPIO_OUT_CLR', 0x028: 'GPIO_OUT_XOR',
  0x030: 'GPIO_OE', 0x038: 'GPIO_OE_SET', 0x040: 'GPIO_OE_CLR', 0x048: 'GPIO_OE_XOR'};
const ALIAS = ['', ' (XOR)', ' (SET)', ' (CLR)'];
// The name of a device register, as the datasheet writes it, or null.
export function registerName(address) {
  address >>>= 0;
  if (address >= SIO && address < SIO + 0x50) return SIO_NAMES[address - SIO] ? `SIO ${SIO_NAMES[address - SIO]}` : null;
  for (const [base, part, name] of [[RESETS, 'RESETS', offset => ({0: 'RESET', 8: 'RESET_DONE'})[offset]],
    [IO_BANK0, 'IO_BANK0', offset => offset < 0x180 ? `GPIO${offset >> 3}_${offset & 4 ? 'CTRL' : 'STATUS'}` : null],
    [PADS_BANK0, 'PADS_BANK0', offset => offset >= 4 && offset < 0xc4 ? `GPIO${(offset - 4) >> 2}` : offset === 0 ? 'VOLTAGE_SELECT' : null]]) {
    if (address >= base && address < base + 0x4000) {
      const own = name(address & 0xffc), alias = (address - base) >> 12;
      return own ? `${part} ${own}${ALIAS[alias]}` : null;
    }
  }
  return null;
}

// The left-over bytes of SRAM, the same on each run for one seed, as on a board that was just switched on.
function leftOver(bytes, seed) {
  let x = seed >>> 0 || 0x9e3779b9;
  for (let i = 0; i < bytes.length; i += 4) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    bytes[i] = x; bytes[i + 1] = x >>> 8; bytes[i + 2] = x >>> 16; bytes[i + 3] = x >>> 24;
  }
}

class Fault extends Error {
  constructor(cause, value, words) { super(words ?? `cause ${cause}`); this.cause = cause; this.value = value >>> 0; this.words = words; }
}

const sext = (value, bits) => (value << (32 - bits)) >> (32 - bits);
const clz = value => Math.clz32(value);
const ctz = value => value ? 31 - Math.clz32(value & -value) : 32;
const cpop = value => { let n = 0; for (value >>>= 0; value; value &= value - 1) n++; return n; };

export class Board {
  // `image` is the build's: {entry, segments}. `seed` makes the left-over bytes and, with `start`, the registers.
  constructor(image, {seed = 1, start = 0, button = false, buttonPin = BUTTON} = {}) {
    this.flash = new Uint8Array(0x10000).fill(0xff);
    this.sram = new Uint8Array(SRAM_END - SRAM);
    leftOver(this.sram, seed);
    for (const {load, bytes} of image.segments) {
      const at = load >>> 0;
      if (at >= FLASH && at + bytes.length <= FLASH_END) {
        if (at - FLASH + bytes.length > this.flash.length) { const more = new Uint8Array(Math.min(FLASH_END - FLASH, (at - FLASH + bytes.length + 0xffff) & ~0xffff)).fill(0xff); more.set(this.flash); this.flash = more; }
        this.flash.set(bytes, at - FLASH);
      } else if (at >= SRAM && at + bytes.length <= SRAM_END) this.sram.set(bytes, at - SRAM);
    }
    this.x = new Int32Array(32);
    if (start) { let n = start >>> 0; for (let r = 1; r < 32; r++) { n = (Math.imul(n, 1103515245) + 12345) >>> 0; this.x[r] = n; } }
    // The boot ROM starts the program at its entry, with the stack at the top of SRAM, as the block that the page adds asks.
    this.x[2] = SRAM_END | 0;
    this.pc = image.entry >>> 0;
    this.steps = 0;
    this.csr = {mstatus: 0, mie: 0, mtvec: 0, mepc: 0, mcause: 0, mtval: 0, mscratch: 0};
    // The parts of the chip, as the boot ROM leaves them on a boot from flash (pico-bootrom-rp2350, varm_boot_path.c):
    // it resets and releases IO_BANK0 and PADS_BANK0, so the pads start as after a reset, with ISO on. It also releases
    // IO_QSPI, PADS_QSPI, SHA256, SYSINFO, TIMER0, TRNG and USBCTRL. The other parts are held in reset.
    this.reset = 0x1fffffff & ~(BANK | PADS | BOOT_ROM); this.releasedAt = new Map();
    this.ctrl = new Uint32Array(48).fill(CTRL_RESET);
    this.pads = new Uint32Array(48).fill(PAD_RESET);
    this.out = 0; this.oe = 0;
    this.button = button; this.buttonPin = buttonPin;
    this.writes = [];
    // The instructions after which the LED changed: the first ones, and how many in all.
    this.changes = []; this.flips = 0;
    this.lit = this.led();
    this.end = null;
  }
  // Whether a part is out of reset.
  ready(bit) { return !(this.reset & bit) && this.steps >= (this.releasedAt.get(bit) ?? 0); }
  // How a pin is set up, from what the program wrote.
  pin(n) {
    const pad = this.pads[n], ctrl = this.ctrl[n];
    return {reset: !this.ready(BANK) || !this.ready(PADS), func: ctrl & 0x1f, iso: Boolean(pad & ISO), od: Boolean(pad & OD), ie: Boolean(pad & IE),
      pue: Boolean(pad & PUE), pde: Boolean(pad & PDE), float: !(pad & (PUE | PDE)), oe: Boolean(this.oe >>> n & 1), out: Boolean(this.out >>> n & 1)};
  }
  // Whether SIO drives a pin: the bank is out of reset, the pin's function is SIO, its pad is not cut off, and OE is on.
  driven(n) { const p = this.pin(n); return !p.reset && p.func === SIO_FUNCTION && !p.iso && !p.od && p.oe; }
  led() { return this.driven(LED) && this.pin(LED).out; }
  // What the chip reads at a pin: what it drives, the button, or the pull of the pad. Nothing comes in without IE.
  // A pin that nothing drives or pulls floats: a board may read either value. The model reads 0, and `float` says so.
  level(n) {
    const p = this.pin(n);
    if (p.reset || p.iso || !p.ie) return 0;
    if (this.driven(n)) return p.out ? 1 : 0;
    if (n === this.buttonPin && this.button) return 0;
    return p.pue ? 1 : 0;
  }
  gpioIn() { let value = 0; for (let n = 0; n < 30; n++) value |= this.level(n) << n; return value >>> 0; }

  // A device register: what a load gets, and what a store does. `size` is 1, 2 or 4 bytes.
  device(address, size, value) {
    const store = value !== undefined, base = (address & ~3) >>> 0;
    // A store of 1 or 2 bytes reaches the register as the same bytes over all 4, as on the RP2350.
    if (store && size < 4) value = size === 1 ? (value & 0xff) * 0x01010101 : (value & 0xffff) * 0x00010001;
    value >>>= 0;
    const name = registerName(base);
    // SIO, and its copy for the non-secure state at 0xd0020000, which the model leaves out.
    if (base >= SIO + 0x20000 && base < SIO + 0x20200) throw new Fault(store ? 7 : 5, address, missing('SIO', base - SIO - 0x20000));
    if (base >= SIO && base < SIO + 0x200) {
      // CPUID reads 0 on core 0, and a store there changes nothing.
      if (base === SIO) return store ? this.wrote('SIO CPUID', base, value) : 0;
      if (!name) throw new Fault(store ? 7 : 5, address, missing('SIO', base - SIO));
      if (!store) return base === SIO + 0x004 ? this.gpioIn() : base === SIO + 0x010 ? this.out >>> 0 : base === SIO + 0x030 ? this.oe >>> 0 : 0;
      const off = base - SIO, mask = value | 0;
      if (off === 0x010) this.out = mask; else if (off === 0x018) this.out |= mask; else if (off === 0x020) this.out &= ~mask; else if (off === 0x028) this.out ^= mask;
      else if (off === 0x030) this.oe = mask; else if (off === 0x038) this.oe |= mask; else if (off === 0x040) this.oe &= ~mask; else if (off === 0x048) this.oe ^= mask;
      return this.wrote(name, base, value);
    }
    const parts = [[RESETS, null], [IO_BANK0, BANK], [PADS_BANK0, PADS]];
    for (const [part, bit] of parts) {
      if (base < part || base >= part + 0x4000) continue;
      const offset = base & 0xffc, alias = (base - part) >> 12;
      if (!name) throw new Fault(store ? 7 : 5, address, missing(['RESETS', 'IO_BANK0', 'PADS_BANK0'][parts.findIndex(([one]) => one === part)], offset));
      if (bit && !this.ready(bit)) throw new Fault(store ? 7 : 5, address, `${part === IO_BANK0 ? 'IO_BANK0' : 'PADS_BANK0'} is still held in reset, so its registers do not work yet.`);
      const apply = old => [value, old ^ value, old | value, old & ~value][alias] >>> 0;
      if (part === RESETS) {
        if (!store) return offset === 0 ? this.reset >>> 0 : offset === 8 ? (~this.reset & 0x1fffffff & [BANK, PADS].reduce((done, one) => done | (this.ready(one) ? one : 0), ~(BANK | PADS))) >>> 0 : 0;
        if (offset === 0) {
          const was = this.reset;
          this.reset = apply(was) & 0x1fffffff;
          for (const one of [BANK, PADS]) {
            if (was & one && !(this.reset & one)) this.releasedAt.set(one, this.steps + RESET_TIME);
            // A part that goes back into reset forgets what it held.
            if (!(was & one) && this.reset & one) { if (one === BANK) this.ctrl.fill(CTRL_RESET); else this.pads.fill(PAD_RESET); }
          }
        }
        return this.wrote(name, base, value);
      }
      if (part === IO_BANK0) {
        const n = offset >> 3;
        if (!(offset & 4)) return store ? this.wrote(name, base, value) : 0;
        if (!store) return this.ctrl[n];
        this.ctrl[n] = apply(this.ctrl[n]) & 0x3003f01f;
        return this.wrote(name, base, value);
      }
      const n = (offset - 4) >> 2;
      if (offset === 0) return store ? this.wrote(name, base, value) : 0;
      if (!store) return this.pads[n];
      this.pads[n] = apply(this.pads[n]) & 0x1ff;
      return this.wrote(name, base, value);
    }
    if (onChip(base)) throw new Fault(store ? 7 : 5, address, MISSING);
    throw new Fault(store ? 7 : 5, address);
  }
  wrote(name, address, value) {
    this.writes.push({step: this.steps + 1, name, address, value});
    if (this.writes.length > 64) this.writes.splice(0, this.writes.length - 64);
    return 0;
  }
  load(address, size, signed = false) {
    address >>>= 0;
    if (address % size) throw new Fault(4, address);
    let bytes, at;
    if (address >= SRAM && address < SRAM_END) { bytes = this.sram; at = address - SRAM; }
    // The flash, also through 0x14000000, where it is read without the cache.
    else if (address >= FLASH && address < FLASH_END || address >= 0x14000000 && address < 0x14400000) { address = FLASH + (address & 0x3fffff); at = address - FLASH; if (at >= this.flash.length) return size === 4 ? -1 : signed ? -1 : size === 2 ? 0xffff : 0xff; bytes = this.flash; }
    else if (address < 0x8000) return 0;
    else { const word = this.device(address, size); const part = word >>> ((address & 3) * 8); return size === 4 ? word | 0 : size === 2 ? (signed ? sext(part & 0xffff, 16) : part & 0xffff) : signed ? sext(part & 0xff, 8) : part & 0xff; }
    if (size === 1) return signed ? sext(bytes[at], 8) : bytes[at];
    if (size === 2) { const v = bytes[at] | bytes[at + 1] << 8; return signed ? sext(v, 16) : v; }
    return bytes[at] | bytes[at + 1] << 8 | bytes[at + 2] << 16 | bytes[at + 3] << 24;
  }
  store(address, size, value) {
    address >>>= 0;
    if (address % size) throw new Fault(6, address);
    if (address >= SRAM && address < SRAM_END) {
      const at = address - SRAM;
      for (let i = 0; i < size; i++) this.sram[at + i] = value >>> (8 * i);
      return;
    }
    if (address >= FLASH && address < FLASH_END) throw new Fault(7, address, 'This address is in flash, where the program is kept. A store cannot change flash.');
    if (address < 0x8000) throw new Fault(7, address, 'This address is in the boot ROM. A store cannot change it.');
    this.device(address, size, value);
  }
  fetch(pc) {
    if (pc & 1) throw new Fault(0, pc);
    const inFlash = pc >= FLASH && pc < FLASH_END, inSram = pc >= SRAM && pc < SRAM_END;
    if (!inFlash && !inSram) throw new Fault(1, pc);
    const low = this.load(pc, 2);
    return (low & 3) === 3 ? (low | this.load(pc + 2, 2) << 16) : low;
  }
  csrRead(number) {
    switch (number) {
      case 0x300: return this.csr.mstatus; case 0x304: return this.csr.mie; case 0x305: return this.csr.mtvec; case 0x340: return this.csr.mscratch;
      case 0x341: return this.csr.mepc; case 0x342: return this.csr.mcause; case 0x343: return this.csr.mtval; case 0x344: return 0;
      case 0xb00: case 0xc00: case 0xb02: case 0xc02: return this.steps | 0;
      case 0xb80: case 0xc80: case 0xb82: case 0xc82: return Math.floor(this.steps / 0x100000000);
      case 0xf11: case 0xf12: case 0xf13: case 0xf14: return 0;
      // misa: RV32 with A, C, I, M, U and X, as on Hazard3. This model does not run the atomic instructions of A.
      case 0x301: return 0x40901105 | 0;
      default: return null;
    }
  }
  csrWrite(number, value) {
    const name = {0x300: 'mstatus', 0x304: 'mie', 0x305: 'mtvec', 0x340: 'mscratch', 0x341: 'mepc', 0x342: 'mcause', 0x343: 'mtval'}[number];
    if (name) this.csr[name] = value | 0;
  }
  // One instruction. Returns the instruction's bits, and sets `end` when the program stops.
  step() {
    const x = this.x, pc = this.pc, i = this.fetch(pc), was = this.lit;
    let next = (i & 3) === 3 ? pc + 4 : pc + 2;
    const set = (r, v) => { if (r) x[r] = v; };
    if ((i & 3) !== 3) next = this.compressed(i, pc, next, set);
    else {
      const op = i & 0x7f, rd = (i >> 7) & 31, f3 = (i >> 12) & 7, rs1 = (i >> 15) & 31, rs2 = (i >> 20) & 31, f7 = i >>> 25;
      const a = x[rs1], b = x[rs2], immI = i >> 20;
      switch (op) {
        case 0x37: set(rd, i & 0xfffff000); break;
        case 0x17: set(rd, (pc + (i & 0xfffff000)) | 0); break;
        case 0x6f: { const off = ((i >> 31) << 20) | (i & 0xff000) | ((i >> 9) & 0x800) | ((i >> 20) & 0x7fe); set(rd, next); next = (pc + off) >>> 0; if (off === 0 && rd === 0) this.end = {idle: true}; break; }
        case 0x67: { const target = (a + immI) & ~1; set(rd, next); next = target >>> 0; break; }
        case 0x63: {
          const off = ((i >> 31) << 12) | ((i << 4) & 0x800) | ((i >> 20) & 0x7e0) | ((i >> 7) & 0x1e);
          const taken = [a === b, a !== b, null, null, a < b, a >= b, (a >>> 0) < (b >>> 0), (a >>> 0) >= (b >>> 0)][f3];
          if (taken === null) throw new Fault(2, i);
          if (taken) { next = (pc + off) >>> 0; if (off === 0) this.end = {idle: true}; }
          break;
        }
        case 0x03: { const size = [1, 2, 4, 0, 1, 2][f3]; if (!size) throw new Fault(2, i); set(rd, this.load(a + immI, size, f3 < 4)); break; }
        case 0x23: { const size = [1, 2, 4][f3]; if (!size) throw new Fault(2, i); this.store(a + (((i >> 25) << 5) | ((i >> 7) & 31)), size, b); break; }
        case 0x13: set(rd, this.opImm(f3, a, immI, rs2, f7, i)); break;
        case 0x33: set(rd, this.op(f3, f7, a, b, i)); break;
        case 0x0f: break;
        case 0x73: next = this.system(i, f3, rd, rs1, a, pc, next, set); break;
        default: throw new Fault(2, i);
      }
    }
    this.pc = next >>> 0;
    this.steps += 1;
    const now = this.led();
    if (now !== was) { this.lit = now; this.flips += 1; if (this.changes.length < 1000) this.changes.push(this.steps); }
    return i;
  }
  opImm(f3, a, imm, shamt, f7, i) {
    switch (f3) {
      case 0: return (a + imm) | 0;
      case 2: return a < imm ? 1 : 0;
      case 3: return (a >>> 0) < (imm >>> 0) ? 1 : 0;
      case 4: return a ^ imm;
      case 6: return a | imm;
      case 7: return a & imm;
      case 1:
        if (f7 === 0) return a << shamt;
        if (f7 === 0x14) return a | (1 << shamt);
        if (f7 === 0x24) return a & ~(1 << shamt);
        if (f7 === 0x34) return a ^ (1 << shamt);
        if (f7 === 0x30) return [clz(a), ctz(a), cpop(a), null, sext(a & 0xff, 8), sext(a & 0xffff, 16)][shamt] ?? this.illegal(i);
        return this.illegal(i);
      case 5:
        if (f7 === 0) return a >>> shamt;
        if (f7 === 0x20) return a >> shamt;
        if (f7 === 0x30) return (a >>> shamt) | (a << (32 - shamt));
        if (f7 === 0x24) return (a >>> shamt) & 1;
        if ((i >>> 20) === 0x287) { let v = 0; for (let k = 0; k < 4; k++) if ((a >>> (8 * k)) & 0xff) v |= 0xff << (8 * k); return v; }
        if ((i >>> 20) === 0x698) return ((a & 0xff) << 24) | ((a & 0xff00) << 8) | ((a >>> 8) & 0xff00) | (a >>> 24);
        return this.illegal(i);
    }
    return this.illegal(i);
  }
  op(f3, f7, a, b, i) {
    const s = b & 31, ua = a >>> 0, ub = b >>> 0;
    if (f7 === 0) return [(a + b) | 0, a << s, a < b ? 1 : 0, ua < ub ? 1 : 0, a ^ b, a >>> s, a | b, a & b][f3];
    if (f7 === 0x20) { if (f3 === 0) return (a - b) | 0; if (f3 === 5) return a >> s; if (f3 === 7) return a & ~b; if (f3 === 6) return a | ~b; if (f3 === 4) return ~(a ^ b); return this.illegal(i); }
    if (f7 === 1) {
      const A = BigInt(a), B = BigInt(b), UA = BigInt(ua), UB = BigInt(ub);
      switch (f3) {
        case 0: return Math.imul(a, b);
        case 1: return Number(BigInt.asIntN(32, (A * B) >> 32n));
        case 2: return Number(BigInt.asIntN(32, (A * UB) >> 32n));
        case 3: return Number(BigInt.asIntN(32, (UA * UB) >> 32n));
        case 4: return b === 0 ? -1 : a === -0x80000000 && b === -1 ? a : (a / b) | 0;
        case 5: return ub === 0 ? -1 : (ua / ub) >>> 0 | 0;
        case 6: return b === 0 ? a : a === -0x80000000 && b === -1 ? 0 : a % b | 0;
        case 7: return ub === 0 ? a : (ua % ub) | 0;
      }
    }
    if (f7 === 0x10 && [2, 4, 6].includes(f3)) return ((a << (f3 >> 1)) + b) | 0;
    if (f7 === 0x05) return [null, null, null, null, Math.min(a, b), (Math.min(ua, ub)) | 0, Math.max(a, b), (Math.max(ua, ub)) | 0][f3] ?? this.illegal(i);
    if (f7 === 0x30 && f3 === 1) return (a << s) | (a >>> (32 - s) & (s ? -1 : 0));
    if (f7 === 0x30 && f3 === 5) return (a >>> s) | (s ? a << (32 - s) : 0);
    if (f7 === 0x24 && f3 === 1) return a & ~(1 << s);
    if (f7 === 0x24 && f3 === 5) return (a >>> s) & 1;
    if (f7 === 0x14 && f3 === 1) return a | (1 << s);
    if (f7 === 0x34 && f3 === 1) return a ^ (1 << s);
    if (f7 === 0x04 && f3 === 4) return (a & 0xffff) | (b << 16);
    if (f7 === 0x04 && f3 === 7) return (a & 0xff) | ((b & 0xff) << 8);
    return this.illegal(i);
  }
  system(i, f3, rd, rs1, a, pc, next, set) {
    if (f3 === 0) {
      if (i === 0x00000073) throw new Fault(11, 0);
      if (i === 0x00100073) throw new Fault(3, pc);
      // A `wfi` with no interrupt that could come: the core sleeps for ever.
      if (i === 0x10500073) { this.end = {idle: true}; return next; }
      return this.illegal(i);
    }
    const number = i >>> 20, old = this.csrRead(number);
    if (old === null) this.illegal(i);
    const value = f3 & 4 ? rs1 : a;
    const op = f3 & 3;
    if (!(op !== 1 && (f3 & 4 ? rs1 : rs1) === 0)) this.csrWrite(number, op === 1 ? value : op === 2 ? old | value : old & ~value);
    set(rd, old);
    return next;
  }
  illegal(i) { throw new Fault(2, i); }
  compressed(i, pc, next, set) {
    const x = this.x, q = i & 3, f3 = (i >> 13) & 7, rdp = 8 + ((i >> 2) & 7), rs1p = 8 + ((i >> 7) & 7), rd = (i >> 7) & 31, rs2 = (i >> 2) & 31;
    const imm6 = sext(((i >> 7) & 0x20) | ((i >> 2) & 0x1f), 6);
    const cj = () => sext(((i >> 1) & 0x800) | ((i >> 7) & 0x10) | ((i >> 1) & 0x300) | ((i << 2) & 0x400) | ((i >> 1) & 0x40) | ((i << 1) & 0x80) | ((i >> 2) & 0xe) | ((i << 3) & 0x20), 12);
    const cb = () => sext(((i >> 4) & 0x100) | ((i >> 7) & 0x18) | ((i << 1) & 0xc0) | ((i >> 2) & 0x6) | ((i << 3) & 0x20), 9);
    if (i === 0) this.illegal(i);
    if (q === 0) {
      const lwImm = ((i >> 7) & 0x38) | ((i >> 4) & 4) | ((i << 1) & 0x40);
      if (f3 === 0) { const imm = ((i >> 7) & 0x30) | ((i >> 1) & 0x3c0) | ((i >> 4) & 4) | ((i >> 2) & 8); if (!imm) this.illegal(i); set(rdp, (x[2] + imm) | 0); return next; }
      if (f3 === 2) { set(rdp, this.load(x[rs1p] + lwImm, 4)); return next; }
      if (f3 === 6) { this.store(x[rs1p] + lwImm, 4, x[rdp]); return next; }
      if (f3 === 4) {
        const f6 = (i >> 10) & 0x3f, byteImm = ((i >> 6) & 1) | ((i >> 4) & 2), halfImm = (i >> 4) & 2;
        if (f6 === 0x20) { set(rdp, this.load(x[rs1p] + byteImm, 1)); return next; }
        if (f6 === 0x21) { set(rdp, this.load(x[rs1p] + halfImm, 2, Boolean(i & 0x40))); return next; }
        if (f6 === 0x22) { this.store(x[rs1p] + byteImm, 1, x[rdp]); return next; }
        if (f6 === 0x23 && !(i & 0x40)) { this.store(x[rs1p] + halfImm, 2, x[rdp]); return next; }
      }
      return this.illegal(i);
    }
    if (q === 1) {
      switch (f3) {
        case 0: set(rd, (x[rd] + imm6) | 0); return next;
        case 1: set(1, next); return (pc + cj()) >>> 0;
        case 2: set(rd, imm6); return next;
        case 3:
          if (rd === 2) { const imm = sext(((i >> 3) & 0x200) | ((i >> 2) & 0x10) | ((i << 1) & 0x40) | ((i << 4) & 0x180) | ((i << 3) & 0x20), 10); if (!imm) this.illegal(i); x[2] = (x[2] + imm) | 0; return next; }
          if (!imm6) this.illegal(i);
          set(rd, imm6 << 12); return next;
        case 4: {
          const f2 = (i >> 10) & 3, shamt = ((i >> 7) & 0x20) | ((i >> 2) & 0x1f);
          if (f2 === 0) { x[rs1p] = x[rs1p] >>> shamt; return next; }
          if (f2 === 1) { x[rs1p] = x[rs1p] >> shamt; return next; }
          if (f2 === 2) { x[rs1p] = x[rs1p] & imm6; return next; }
          const f = (i >> 5) & 3, a = x[rs1p], b = x[rdp];
          if (!(i & 0x1000)) { x[rs1p] = [(a - b) | 0, a ^ b, a | b, a & b][f]; return next; }
          if (f === 2) { x[rs1p] = Math.imul(a, b); return next; }
          if (f === 3) {
            const u = (i >> 2) & 7;
            const v = [a & 0xff, sext(a & 0xff, 8), a & 0xffff, sext(a & 0xffff, 16), null, ~a][u];
            if (v === null || v === undefined) this.illegal(i);
            x[rs1p] = v; return next;
          }
          return this.illegal(i);
        }
        case 5: { const off = cj(); if (off === 0) this.end = {idle: true}; return (pc + off) >>> 0; }
        case 6: case 7: { const off = cb(), taken = f3 === 6 ? x[rs1p] === 0 : x[rs1p] !== 0; if (taken && off === 0) this.end = {idle: true}; return taken ? (pc + off) >>> 0 : next; }
      }
    }
    if (q === 2) {
      switch (f3) {
        case 0: set(rd, x[rd] << (((i >> 7) & 0x20) | rs2)); return next;
        case 2: { if (!rd) this.illegal(i); set(rd, this.load(x[2] + (((i >> 7) & 0x20) | ((i >> 2) & 0x1c) | ((i << 4) & 0xc0)), 4)); return next; }
        case 4:
          if (!(i & 0x1000)) {
            if (!rs2) { if (!rd) this.illegal(i); return x[rd] & ~1; }
            set(rd, x[rs2]); return next;
          }
          if (!rd && !rs2) throw new Fault(3, pc);
          if (!rs2) { const target = x[rd] & ~1; x[1] = next; return target >>> 0; }
          set(rd, (x[rd] + x[rs2]) | 0); return next;
        case 6: this.store(x[2] + (((i >> 7) & 0x3c) | ((i >> 1) & 0xc0)), 4, x[rs2]); return next;
      }
    }
    return this.illegal(i);
  }
  // Runs until the program stops, or for `steps` instructions. A button list is [[step, pressed], ...] in order.
  // `after()` runs after each instruction, when it is given.
  run(steps, after) {
    const limit = this.steps + steps;
    while (!this.end && this.steps < limit) {
      try { this.step(); } catch (error) { this.stop(error); }
      after?.();
    }
    return this.end;
  }
  stop(error) {
    if (!(error instanceof Fault)) throw error;
    this.end = {fault: error.cause};
    this.fault = error;
  }
  // The pins that SIO drives to 1, as bits.
  onPins() { let on = 0; for (let n = 0; n < 30; n++) if (this.driven(n) && this.pin(n).out) on |= 1 << n; return on >>> 0; }
  regs() { return Array.from(this.x, value => BigInt.asUintN(64, BigInt(value))); }
  // What the page shows of the board, and what a check reads.
  view() {
    const writes = this.writes.slice(-8);
    return {led: this.lit, button: this.button, steps: this.steps, changes: this.flips,
      led25: this.pin(LED), buttonPin: this.buttonPin, input: {...this.pin(this.buttonPin), reads: this.level(this.buttonPin)}, on: this.onPins(), writes};
  }
}

// The facts of a run for a check: flat, so that a hint can name them, as {iso25: true}.
export function facts(board, events) {
  const gaps = board.changes.slice(1).map((step, i) => step - board.changes[i]);
  const all = {led: board.lit, on: board.onPins(), changes: board.flips, gap: gaps.length ? Math.min(...gaps) : null, reset: board.pin(LED).reset};
  // For the pins that the chapter uses: sio25, iso25, oe25, out25, ie15, pue15, pde15, float15 and the like.
  for (const n of [14, 15, 16, 25]) {
    const pin = board.pin(n);
    Object.assign(all, {[`sio${n}`]: pin.func === SIO_FUNCTION, [`func${n}`]: pin.func, [`iso${n}`]: pin.iso, [`oe${n}`]: pin.oe, [`out${n}`]: pin.out, [`od${n}`]: pin.od,
      [`ie${n}`]: pin.ie, [`pue${n}`]: pin.pue, [`pde${n}`]: pin.pde, [`float${n}`]: pin.float});
  }
  if (events) all.follows = events.every(Boolean);
  return all;
}

// The line of each address, from the build's `code`.
const linesOf = code => new Map(code.map(({address, line, file}) => [address >>> 0, {line, file: file ?? null}]));

// The board's answer in the shape of the runtime's state.
function state(board, lines, extra = {}) {
  const at = lines.get(board.pc) ?? {line: 0, file: null}, live = !board.end;
  const crash = board.fault ? {line: at.line, ...(at.file && {file: at.file}), past: !lines.has(board.pc), address: board.pc, cause: board.fault.cause, value: board.fault.value, words: board.fault.words} : null;
  return {live, line: live ? at.line : 0, pc: live ? board.pc : null, ...(at.file && {file: live ? at.file : null}),
    regs: board.regs(), out: '', cut: false,
    end: board.end?.idle ? {status: 0, idle: true} : board.end ?? null, exited: Boolean(board.end?.idle), crash, steps: board.steps, board: board.view(), ...extra};
}

// The trials of a check, on the model. A trial may have `start` (other numbers in the registers), `seed` (other left-over
// bytes) and `button`: [[step, pressed], ...]. Each runs for `maxSteps`. A program that reaches its loop that does
// nothing ends there, with `status: 0`, as a program that ends does. One with a button list ends after the list's last
// step and some more, and `board.follows` says whether the LED showed the button each time.
export function trial(image, item, maxSteps = RUN_STEPS) {
  const board = new Board(image, {seed: item.seed ?? 1, start: item.start ?? 0, ...(item.buttonPin && {buttonPin: item.buttonPin})});
  const buttons = item.button ?? [], events = [];
  // As the runtime does: the first time a register holds `from`, `to` goes in. Each change is made once, in turn.
  const changes = (item.changes ?? []).map(({register, from, to}) => ({number: register ? REGISTER[register] : null, from: Number(from) | 0, to: Number(to) | 0}));
  let changed = 0;
  const after = changes.length ? () => {
    const next = changes[changed];
    if (!next) return;
    const number = next.number ?? board.x.findIndex((value, n) => n && value === next.from);
    if (number > 0 && board.x[number] === next.from) { board.x[number] = next.to; changed += 1; }
  } : undefined;
  if (buttons.length) {
    // Just before each change of the button, and some time after the last one, the LED should show the button as it was.
    // That time is `settle`, or else as long as the time between the last two changes.
    let pressed = false;
    const settle = item.settle ?? (buttons.length > 1 ? buttons.at(-1)[0] - buttons.at(-2)[0] : 2000);
    for (const [step, now] of [...buttons, [buttons.at(-1)[0] + settle, null]]) {
      board.run(step - board.steps, after);
      if (board.end && !board.end.idle) break;
      events.push(board.lit === pressed);
      if (now !== null) board.button = pressed = now;
    }
  } else board.run(maxSteps, after);
  const end = board.end?.idle ? {status: 0} : board.end ?? {steps: board.steps};
  return {regs: board.end?.fault !== undefined ? null : board.regs(), out: '', end, changed, steps: board.steps, entry: image.entry, board: facts(board, buttons.length ? events : null)};
}

// The board of a page. `over(ask)` wraps the runtime's ask(): the runtime builds for the board, and the model runs
// what it built last, as the runtime runs the program that it built last. `image` is that build's, for the file
// that the board takes. `button` says whether the page's button is held, for a run or a step.
export function pico(options = {}) {
  let image = null, lines = new Map(), board = null;
  const pressed = () => typeof options.button === 'function' ? options.button() : Boolean(options.button);
  // The pin of the button, when a page names another than 15.
  const wired = () => ({buttonPin: (typeof options.buttonPin === 'function' ? options.buttonPin() : options.buttonPin) || BUTTON});
  const over = ask => async (name, data = {}) => {
    if (name === 'build') {
      const reply = await ask('build', {...data, machine: 'pico2'});
      image = reply.ok && reply.image ? reply.image : null; lines = reply.ok ? linesOf(reply.code) : new Map(); board = null;
      return reply;
    }
    if (!image) return ask(name, data);
    if (name === 'run') {
      board = new Board(image, {button: pressed(), ...wired()});
      board.run(data.steps ?? RUN_STEPS);
      const result = state(board, lines);
      if (!board.end) Object.assign(result, {live: false, end: {steps: board.steps, running: true}, line: 0, pc: null});
      board = null;
      return result;
    }
    if (name === 'step') {
      if (data.restart || !board || board.end) board = new Board(image, {button: pressed(), ...wired()});
      else board.button = pressed();
      const before = Array.from(board.x), ranAt = lines.get(board.pc) ?? {line: 0, file: null};
      try { board.step(); } catch (error) { board.stop(error); }
      const changed = before.flatMap((value, n) => value !== board.x[n] ? [n] : []);
      return state(board, lines, {ran: board.fault ? 0 : ranAt.line, ...(ranAt.file && {ranFile: ranAt.file}), changed});
    }
    if (name === 'end') return board ? state(board, lines) : ask(name, data);
    if (name === 'read') {
      if (!board || board.end) return {address: data.address, bytes: null};
      const bytes = [];
      for (let k = 0; k < data.length; k++) { try { bytes.push(board.load(Number(data.address) + k, 1)); } catch { break; } }
      return {address: data.address, bytes: new Uint8Array(bytes)};
    }
    if (name === 'trials') return data.trials.map(item => trial(image, item, data.maxSteps ?? RUN_STEPS));
    return ask(name, data);
  };
  return {over, get image() { return image; }};
}
