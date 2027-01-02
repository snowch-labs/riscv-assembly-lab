// SPDX-License-Identifier: MIT
// A model of a Raspberry Pi Pico 2 that runs in the page (Part 8, "A real computer: the Pico 2"). The runtime builds a
// program for the board's RISC-V cores (`machine: 'pico2'`) and gives back its bytes, but it cannot run them.
// So this file runs those bytes: an RV32 processor with the instructions that the assembler makes for the board
// (RV32IMC with Zcb, Zba, Zbb and Zbs, and the machine registers that a program reads), the flash and the SRAM, and
// the four parts of the RP2350 that switch a pin: RESETS, IO_BANK0, PADS_BANK0 and SIO. Their addresses and bits are
// those of the RP2350 datasheet and the Pico SDK's hardware_regs. The green LED of the Pico 2 is on pin 25. A
// button, wired from pin 15 to ground (or another pin that a page names), is the page's own.
//
// It also has time, traps, interrupts and the second core. Time: one instruction is one cycle of clk_sys, which
// the boot ROM leaves at about 48 MHz, with clk_ref at a quarter of that (pico-bootrom-rp2350, varm_boot_path.c).
// SIO's MTIME counts the ticks of the RISC-V tick generator in TICKS, which a program starts. Traps follow Hazard3:
// mtvec, mepc, mcause, mstatus and mret; a trap while mtvec is 0 stops the model, as before. Interrupts: the timer
// (MTIMECMP, each core's own) and IO_BANK0 (IRQ 21) through Hazard3's CSRs meiea and meipa. Core 1 waits in the boot
// ROM until core 0 sends it, through SIO's FIFO, the numbers that start it (riscv_bootrom_rt0.S); the cores then run
// in turn, an instruction each. Core 1's boot ROM runs h3.block before each read of the FIFO, so it takes a word only
// after core 0 has run h3.unblock (slt x0, x0, x1), as the SDK's __sev() does on RISC-V. Hazard3 latches an unblock
// that comes before the block, so the next block goes straight through.
//
// What it leaves out: the set-up of the clocks (so times are about right, as with the ring oscillator), the other
// parts of the chip, the priorities of interrupts, and h3.block in your own programs.
//
// `pico(ask)` wraps the runtime's ask() of a page. `build` goes to the runtime; `run`, `step`, `read`, `end` and
// `trials` are answered here, in the shapes of the runtime's replies, with `board` beside them.
// No page code here, so tests can use it.
import {REGISTER} from './check.mjs';

export const FLASH = 0x10000000, FLASH_END = 0x10400000, SRAM = 0x20000000, SRAM_END = 0x20082000;
export const RESETS = 0x40020000, IO_BANK0 = 0x40028000, PADS_BANK0 = 0x40038000, SIO = 0xd0000000, TICKS = 0x40108000;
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
// The cycles of clk_sys in one of clk_ref, as the boot ROM leaves the clocks. And the time that Run may take on the
// board: 10 seconds at about 48 MHz.
export const CLK_REF = 4, HZ = 48000000, RUN_CYCLES = 10 * HZ;
// The IRQ of IO_BANK0, and of SIO's FIFO, from the Pico SDK's intctrl.h.
export const IO_IRQ = 21, FIFO_IRQ = 25;
const LARGEST = 0xffffffff, TWO32 = 0x100000000;
// The words that core 1's side of the boot ROM waits for: 1, then mtvec, the stack and the address to start at.
const FIFO_DEPTH = 4;
// h3.unblock is slt x0, x0, x1 (Hazard3's custom_extensions.adoc).
const H3_UNBLOCK = 0x00102033;
// Where core 1 goes if its program returns: into the boot ROM, which the model does not run.
const ROM_DEAD = 0x7ffc;
// After the board starts, a part comes out of reset some instructions after the store that lets it go: RESET shows the
// store at once, and RESET_DONE the part once it is ready. The chip takes a few cycles of its slower clocks for that.
const RESET_TIME = 10;

// Words for an address in a part of the chip that the model leaves out.
const MISSING = 'This address is in a part of the chip that this model of the board leaves out, so the page stops here.';
// Words for a register of SIO, RESETS, IO_BANK0 or PADS_BANK0 that the model leaves out, and for an offset in one of
// them where the chip has no register at all.
const unmodelled = part => `This address is in ${part}, but this model of the board leaves out the register there, so the page stops here.`;
const noRegister = part => `This address is in ${part}, but ${part} has no register there.`;
// The offsets where the chip has registers, from the Pico SDK's hardware_regs (sio.h, resets.h, io_bank0.h, pads_bank0.h),
// as runs of words: [first, last].
const OFFSETS = {SIO: [[0x0, 0x8], [0x10, 0x5c], [0x80, 0x190], [0x1a0, 0x1a4], [0x1b0, 0x1e4]], RESETS: [[0x0, 0x8]],
  IO_BANK0: [[0x0, 0x17c], [0x200, 0x31c]], PADS_BANK0: [[0x0, 0xc8]], TICKS: [[0x0, 0x44]]};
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
  0x030: 'GPIO_OE', 0x038: 'GPIO_OE_SET', 0x040: 'GPIO_OE_CLR', 0x048: 'GPIO_OE_XOR',
  0x050: 'FIFO_ST', 0x054: 'FIFO_WR', 0x058: 'FIFO_RD', 0x1a4: 'MTIME_CTRL', 0x1b0: 'MTIME', 0x1b4: 'MTIMEH', 0x1b8: 'MTIMECMP', 0x1bc: 'MTIMECMPH'};
// IO_BANK0's registers of interrupts, 6 of each for the 48 pins: the raw ones, and for each core its enables, forces and
// what is left after both. From 0x230, 0x18 bytes apart (io_bank0.h).
const IRQ_NAMES = ['INTR', 'PROC0_INTE', 'PROC0_INTF', 'PROC0_INTS', 'PROC1_INTE', 'PROC1_INTF', 'PROC1_INTS'];
const irqName = offset => offset >= 0x230 && offset < 0x2d8 ? `${IRQ_NAMES[Math.floor((offset - 0x230) / 0x18)]}${((offset - 0x230) % 0x18) >> 2}` : null;
// The tick generator of the RISC-V cores in TICKS (ticks.h).
const TICK_NAMES = {0x3c: 'RISCV_CTRL', 0x40: 'RISCV_CYCLES', 0x44: 'RISCV_COUNT'};
const ALIAS = ['', ' (XOR)', ' (SET)', ' (CLR)'];
// The name of a device register, as the datasheet writes it, or null.
export function registerName(address) {
  address >>>= 0;
  if (address >= SIO && address < SIO + 0x200) return SIO_NAMES[address - SIO] ? `SIO ${SIO_NAMES[address - SIO]}` : null;
  for (const [base, part, name] of [[RESETS, 'RESETS', offset => ({0: 'RESET', 8: 'RESET_DONE'})[offset]],
    [IO_BANK0, 'IO_BANK0', offset => offset < 0x180 ? `GPIO${offset >> 3}_${offset & 4 ? 'CTRL' : 'STATUS'}` : irqName(offset)],
    [TICKS, 'TICKS', offset => TICK_NAMES[offset]],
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

// A fault at a register that the chip has but the model leaves out. It stops the model even with a handler, because a
// board would simply use the register.
const absent = (store, address, part, offset) => Object.assign(new Fault(store ? 7 : 5, address, missing(part, offset)), {model: hasRegister(part, offset)});

const sext = (value, bits) => (value << (32 - bits)) >> (32 - bits);
const clz = value => Math.clz32(value);
const ctz = value => value ? 31 - Math.clz32(value & -value) : 32;
const cpop = value => { let n = 0; for (value >>>= 0; value; value &= value - 1) n++; return n; };

// What each core keeps for itself: its registers, its CSRs, its copy of MTIMECMP, its enables of interrupts, the FIFO
// that it reads, whether it sleeps in a `wfi`, and an h3.unblock from the other core that no h3.block has taken yet
// (`unblocked`). Core 1 starts in the boot ROM (`rom`), until core 0 starts it.
function core(id) {
  return {id, x: new Int32Array(32), pc: 0, csr: {mstatus: 0, mie: 0, mtvec: 0, mepc: 0, mcause: 0, mtval: 0, mscratch: 0},
    cmp: [LARGEST, LARGEST], meiea: new Uint16Array(32), inte: new Uint32Array(6), intf: new Uint32Array(6), fifo: [], unblocked: false, unblocks: 0, wof: false, roe: false,
    asleep: false, rom: id ? {stage: 'zero', words: []} : null, end: null, fault: null, traps: 0, trap: null, enabled: false, lost: false, causes: {},
    // In a handler: the cause it serves, `ra` at the trap, what each cause's handler stored, and a `ret` to that `ra`.
    handling: 0, trapRa: 0, raSet: false, flipped: false, twice: false, pinLed: false, handlerSteps: 0, sleptMasked: false, did: {}, ran: {}, strayRet: false, faults: 0, faultCause: null};
}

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
    this.cores = [core(0), core(1)];
    this.use(this.cores[0]);
    if (start) { let n = start >>> 0; for (let r = 1; r < 32; r++) { n = (Math.imul(n, 1103515245) + 12345) >>> 0; this.x[r] = n; } }
    // The boot ROM starts the program at its entry, with the stack at the top of SRAM, as the block that the page adds asks.
    this.x[2] = SRAM_END | 0;
    this.pc = image.entry >>> 0;
    // `steps` counts core 0's instructions, and each trap that it takes; `cycles` is the time, in cycles of clk_sys.
    this.steps = 0; this.cycles = 0; this.ran = 0;
    // MTIME, and the tick generator: off until a program starts it. `part` counts cycles towards the next tick.
    this.mtime = 0; this.part = 0; this.mtimeCtrl = 0xd; this.tick = {ctrl: 0, cycles: 0};
    // The parts of the chip, as the boot ROM leaves them on a boot from flash (pico-bootrom-rp2350, varm_boot_path.c):
    // it resets and releases IO_BANK0 and PADS_BANK0, so the pads start as after a reset, with ISO on. It also releases
    // IO_QSPI, PADS_QSPI, SHA256, SYSINFO, TIMER0, TRNG and USBCTRL. The other parts are held in reset.
    this.reset = 0x1fffffff & ~(BANK | PADS | BOOT_ROM); this.releasedAt = new Map();
    this.ctrl = new Uint32Array(48).fill(CTRL_RESET);
    this.pads = new Uint32Array(48).fill(PAD_RESET);
    this.out = 0; this.oe = 0;
    this.held = button; this.buttonPin = buttonPin;
    // The edges that IO_BANK0 has caught, as the bits of INTR0 to INTR5, and the inputs that it saw last.
    this.edges = new Uint32Array(6); this.inputs = 0; this.fresh = true;
    this.writes = [];
    // The instructions after which the LED changed: the first ones, whether it came on there, and how many in all.
    this.changes = []; this.rises = []; this.flips = 0;
    this.lit = this.led();
    this.end = null;
  }
  // The core that runs now: its registers, pc and CSRs are the board's while it runs.
  use(one) {
    if (this.core) this.core.pc = this.pc;
    this.core = one; this.x = one.x; this.csr = one.csr; this.pc = one.pc;
  }
  get button() { return this.held; }
  set button(pressed) { if (pressed !== this.held) { this.held = pressed; this.fresh = true; } }
  // IO_BANK0 and PADS_BANK0 held in reset, as after the power comes on and before the boot ROM lets them go: a check
  // that the program lets them go itself.
  hold() { this.reset |= BANK | PADS; this.ctrl.fill(CTRL_RESET); this.pads.fill(PAD_RESET); this.lit = this.led(); }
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
    if (store) this.fresh = true;
    const name = registerName(base);
    // SIO, and its copy for the non-secure state at 0xd0020000, which the model leaves out.
    if (base >= SIO + 0x20000 && base < SIO + 0x20200) throw absent(store, address, 'SIO', base - SIO - 0x20000);
    if (base >= SIO && base < SIO + 0x200) {
      // CPUID reads 0 on core 0 and 1 on core 1, and a store there changes nothing.
      if (base === SIO) return store ? this.wrote('SIO CPUID', base, value) : this.core.id;
      if (!name) throw absent(store, address, 'SIO', base - SIO);
      const off = base - SIO, mask = value | 0;
      if (off >= 0x50 && off < 0x5c) return this.fifo(off, store, value, name, base);
      if (off >= 0x1a4) return this.timer(off, store, value, name, base);
      if (!store) return off === 0x004 ? this.gpioIn() : off === 0x010 ? this.out >>> 0 : off === 0x030 ? this.oe >>> 0 : 0;
      if (off === 0x010) this.out = mask; else if (off === 0x018) this.out |= mask; else if (off === 0x020) this.out &= ~mask; else if (off === 0x028) this.out ^= mask;
      else if (off === 0x030) this.oe = mask; else if (off === 0x038) this.oe |= mask; else if (off === 0x040) this.oe &= ~mask; else if (off === 0x048) this.oe ^= mask;
      return this.wrote(name, base, value);
    }
    if (base >= TICKS && base < TICKS + 0x4000) {
      const offset = base & 0xffc, alias = (base - TICKS) >> 12;
      if (!name) throw absent(store, address, 'TICKS', offset);
      const field = offset === 0x3c ? 'ctrl' : offset === 0x40 ? 'cycles' : null;
      if (!store) return offset === 0x3c ? this.tick.ctrl | (this.ticking() ? 2 : 0) : offset === 0x40 ? this.tick.cycles : 0;
      if (field) { const old = this.tick[field]; this.catchUp(); this.tick[field] = [value, old ^ value, old | value, old & ~value][alias] & (field === 'ctrl' ? 1 : 0x1ff); }
      return this.wrote(name, base, value);
    }
    const parts = [[RESETS, null], [IO_BANK0, BANK], [PADS_BANK0, PADS]];
    for (const [part, bit] of parts) {
      if (base < part || base >= part + 0x4000) continue;
      const offset = base & 0xffc, alias = (base - part) >> 12;
      if (!name) throw absent(store, address, ['RESETS', 'IO_BANK0', 'PADS_BANK0'][parts.findIndex(([one]) => one === part)], offset);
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
      if (part === IO_BANK0 && offset >= 0x230) {
        // The interrupts of the pins. INTR's edge bits are cleared by a store of 1 at INTR's own address, as the Pico SDK
        // clears them; this model leaves out the copies that flip, set and clear bits of INTR. Its level bits, and
        // PROCn_INTS, only read. INTE and INTF are each core's own.
        const group = Math.floor((offset - 0x230) / 0x18), k = ((offset - 0x230) % 0x18) >> 2, one = this.cores[group > 3 ? 1 : 0];
        this.sense();
        if (!store) return group === 0 ? this.intr(k) : group % 3 === 1 ? one.inte[k] : group % 3 === 2 ? one.intf[k] : this.ints(one, k);
        if (group === 0) { if (!alias) this.edges[k] &= ~(value & 0xcccccccc); this.did('clears'); }
        else if (group % 3 === 1) one.inte[k] = apply(one.inte[k]);
        else if (group % 3 === 2) one.intf[k] = apply(one.intf[k]);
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
    if (onChip(base)) throw Object.assign(new Fault(store ? 7 : 5, address, MISSING), {model: true});
    throw new Fault(store ? 7 : 5, address);
  }
  // SIO's FIFO between the cores: FIFO_ST (VLD bit 0, RDY bit 1, WOF bit 2, ROE bit 3), FIFO_WR and FIFO_RD. Each core
  // reads its own, and writes the other's. A store at FIFO_ST clears WOF and ROE.
  fifo(off, store, value, name, base) {
    const own = this.core, other = this.cores[1 - own.id];
    if (off === 0x50) {
      if (store) { own.wof = own.roe = false; return this.wrote(name, base, value); }
      return (own.fifo.length ? 1 : 0) | (other.fifo.length < FIFO_DEPTH ? 2 : 0) | (own.wof ? 4 : 0) | (own.roe ? 8 : 0);
    }
    if (off === 0x54) {
      if (!store) return 0;
      if (other.fifo.length < FIFO_DEPTH) other.fifo.push(value >>> 0); else own.wof = true;
      return this.wrote(name, base, value);
    }
    if (store) return this.wrote(name, base, value);
    if (!own.fifo.length) { own.roe = true; return 0; }
    return own.fifo.shift() | 0;
  }
  // What the handler that runs now did, for its cause: `moves` (a store to MTIMECMP) or `clears` (a store to INTR).
  did(what) { const one = this.core; if (one.handling) (one.did[one.handling] ??= {})[what] = true; }
  // SIO's timer: MTIME_CTRL, MTIME and MTIMEH, which both cores share, and MTIMECMP and MTIMECMPH, each core's own.
  timer(off, store, value, name, base) {
    this.catchUp();
    const high = Math.floor(this.mtime / TWO32), low = this.mtime % TWO32, cmp = this.core.cmp;
    if (!store) return [this.mtimeCtrl, 0, 0, low, high, cmp[0], cmp[1]][(off - 0x1a4) >> 2] | 0;
    if (off === 0x1a4) this.mtimeCtrl = value & 0xf;
    else if (off === 0x1b0) this.mtime = high * TWO32 + value;
    else if (off === 0x1b4) this.mtime = value * TWO32 + low;
    else if (off === 0x1b8) cmp[0] = value;
    else if (off === 0x1bc) cmp[1] = value;
    if (off >= 0x1b8) this.did('moves');
    return this.wrote(name, base, value);
  }
  // Whether MTIME goes up by itself: its enable, and the tick generator running with a number of cycles.
  ticking() { return Boolean(this.tick.ctrl & 1) && this.tick.cycles > 0; }
  counts() { return this.mtimeCtrl & 1 && (this.mtimeCtrl & 2 || this.ticking()); }
  // The cycles of clk_sys for one tick of MTIME.
  period() { return this.mtimeCtrl & 2 ? 1 : this.tick.cycles * CLK_REF; }
  // Time goes on by `cycles`: MTIME takes the ticks of that time.
  pass(cycles) {
    this.cycles += cycles;
    if (!this.counts()) return;
    this.part += cycles;
    const each = this.period();
    if (this.part >= each) { this.mtime += Math.floor(this.part / each); this.part %= each; }
  }
  // MTIME is kept up to date at each cycle, so there is nothing to catch up.
  catchUp() {}
  // The cycles until MTIME reaches a core's MTIMECMP, or Infinity if it never will.
  untilTimer(one) {
    const cmp = one.cmp[1] * TWO32 + one.cmp[0];
    if (one.cmp[1] === LARGEST && one.cmp[0] === LARGEST) return Infinity;
    if (this.mtime >= cmp) return 0;
    if (!this.counts()) return Infinity;
    return (cmp - this.mtime) * this.period() - this.part;
  }
  timerDue(one) { const high = Math.floor(this.mtime / TWO32); return high > one.cmp[1] || high === one.cmp[1] && this.mtime % TWO32 >= one.cmp[0]; }
  // IO_BANK0 looks at the inputs: a change of a pin catches an edge. It looks again only after something changed.
  sense() {
    if (!this.fresh) return;
    this.fresh = false;
    const now = this.gpioIn(), rose = now & ~this.inputs, fell = this.inputs & ~now;
    this.inputs = now;
    for (let n = 0; n < 30; n++) {
      if (rose >>> n & 1) this.edges[n >> 3] |= 8 << (4 * (n & 7));
      if (fell >>> n & 1) this.edges[n >> 3] |= 4 << (4 * (n & 7));
    }
  }
  // INTRk: the levels of its 8 pins now, and the edges caught.
  intr(k) {
    let levels = 0;
    for (let i = 0; i < 8; i++) { const n = 8 * k + i; if (n < 30) levels |= (this.inputs >>> n & 1 ? 2 : 1) << (4 * i); }
    return (levels | this.edges[k]) >>> 0;
  }
  ints(one, k) { return ((this.intr(k) | one.intf[k]) & one.inte[k]) >>> 0; }
  // The IRQs that are asserted for a core, as {number: true}: IO_BANK0's, and SIO's FIFO.
  irqs(one) {
    this.sense();
    const bank = [0, 1, 2, 3, 4, 5].some(k => this.ints(one, k)), fifo = one.fifo.length || one.wof || one.roe;
    return (bank ? 1 << IO_IRQ : 0) | (fifo ? 1 << FIFO_IRQ : 0);
  }
  // mip: bit 7 while the timer is due, bit 11 while an IRQ that meiea enables is asserted.
  mip(one) {
    const pending = this.irqs(one), enabled = one.meiea[0] | one.meiea[1] << 16;
    return (this.timerDue(one) ? 0x80 : 0) | (pending & enabled ? 0x800 : 0);
  }
  wrote(name, address, value) {
    this.writes.push({step: this.steps + 1, cycle: this.cycles, core: this.core.id, name, address, value});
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
      case 0x341: return this.csr.mepc; case 0x342: return this.csr.mcause; case 0x343: return this.csr.mtval; case 0x344: return this.mip(this.core);
      case 0xb00: case 0xc00: return this.cycles | 0;
      case 0xb02: case 0xc02: return this.steps | 0;
      case 0xb80: case 0xc80: return Math.floor(this.cycles / TWO32);
      case 0xb82: case 0xc82: return Math.floor(this.steps / TWO32);
      case 0xf11: case 0xf12: case 0xf13: return 0;
      case 0xf14: return this.core.id;
      // misa: RV32 with A, C, I, M, U and X, as on Hazard3. This model does not run the atomic instructions of A.
      case 0x301: return 0x40901105 | 0;
      default: return null;
    }
  }
  csrWrite(number, value) {
    const name = {0x300: 'mstatus', 0x304: 'mie', 0x305: 'mtvec', 0x340: 'mscratch', 0x341: 'mepc', 0x342: 'mcause', 0x343: 'mtval'}[number];
    // mstatus keeps MIE (bit 3) and MPIE (bit 7), and MPP reads machine mode. mie keeps the software, timer and external bits.
    if (name === 'mstatus') { this.csr.mstatus = value & 0x88 | 0x1800; if (value & 8) this.core.enabled = true; }
    else if (name === 'mie') this.csr.mie = value & 0x888;
    else if (name) this.csr[name] = value | 0;
  }
  // One instruction of the core that runs now. Returns the instruction's bits. A fault is thrown, for `advance`.
  execute() {
    const x = this.x, pc = this.pc, i = this.fetch(pc);
    let next = (i & 3) === 3 ? pc + 4 : pc + 2;
    const set = (r, v) => { if (r) x[r] = v; };
    if ((i & 3) !== 3) next = this.compressed(i, pc, next, set);
    else {
      const op = i & 0x7f, rd = (i >> 7) & 31, f3 = (i >> 12) & 7, rs1 = (i >> 15) & 31, rs2 = (i >> 20) & 31, f7 = i >>> 25;
      const a = x[rs1], b = x[rs2], immI = i >> 20;
      switch (op) {
        case 0x37: set(rd, i & 0xfffff000); break;
        case 0x17: set(rd, (pc + (i & 0xfffff000)) | 0); break;
        case 0x6f: { const off = ((i >> 31) << 20) | (i & 0xff000) | ((i >> 9) & 0x800) | ((i >> 20) & 0x7fe); set(rd, next); next = (pc + off) >>> 0; if (off === 0 && rd === 0) this.spin(); break; }
        case 0x67: { const target = (a + immI) & ~1; set(rd, next); next = target >>> 0; break; }
        case 0x63: {
          const off = ((i >> 31) << 12) | ((i << 4) & 0x800) | ((i >> 20) & 0x7e0) | ((i >> 7) & 0x1e);
          const taken = [a === b, a !== b, null, null, a < b, a >= b, (a >>> 0) < (b >>> 0), (a >>> 0) >= (b >>> 0)][f3];
          if (taken === null) throw new Fault(2, i);
          if (taken) { next = (pc + off) >>> 0; if (off === 0) this.spin(); }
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
    return i;
  }
  // A trap of the core that runs now: mepc keeps the address of the instruction that did not run, mcause the cause
  // (bit 31 for an interrupt), and MIE goes to MPIE. With bit 0 of mtvec, an interrupt goes 4 bytes on for each number of its cause.
  trap(cause, interrupt, value) {
    const c = this.csr;
    c.mepc = this.pc | 0; c.mcause = (interrupt ? 0x80000000 | cause : cause) | 0; c.mtval = interrupt ? 0 : value | 0;
    c.mstatus = c.mstatus & 8 ? 0x1880 : 0x1800;
    const base = c.mtvec & ~3;
    this.pc = (c.mtvec & 1 && interrupt ? base + 4 * cause : base) >>> 0;
    this.core.trap = {cause, interrupt, value: interrupt ? 0 : value >>> 0};
    this.core.traps += 1;
    // An exception's trap is no interrupt's handler, so what runs after it counts for none.
    if (interrupt) { this.core.causes[cause] = (this.core.causes[cause] ?? 0) + 1; this.core.handling = cause; this.core.trapRa = this.x[1]; this.core.raSet = false; this.core.flipped = false; this.core.handlerSteps = 0; } else { this.core.handling = 0; this.core.faults += 1; this.core.faultCause = cause; }
    if (!interrupt && cause === 1) this.core.lost = true;
  }
  // One instruction of a core, or the trap that comes before it. Returns whether the core did something.
  advance(one) {
    this.use(one);
    if (one.end) return false;
    if (one.rom) return this.rom(one);
    one.trap = null;
    const pending = this.mip(one) & this.csr.mie;
    if (one.asleep) { if (!pending) return false; one.asleep = false; }
    if (pending && this.csr.mstatus & 8) { this.trap(pending & 0x800 ? 11 : 7, true, 0); return true; }
    if (one.id && this.pc === ROM_DEAD) { one.end = {returned: true}; return false; }
    try {
      // The addresses that each cause's handler ran.
      if (one.handling) { (one.ran[one.handling] ??= new Set()).add(this.pc); one.handlerSteps += 1; }
      // A `ret` in a handler that goes back to `ra` as it was at the trap: the handler ran on past its end into a function.
      // Once the handler has changed `ra`, with a `call` of its own, a `ret` goes back into the handler.
      if (one.handling && !one.raSet) { const i = this.fetch(this.pc); if ((i === 0x00008067 || (i & 0xffff) === 0x8082) && this.x[1] === one.trapRa) one.strayRet = true; }
      // h3.unblock (slt x0, x0, x1) wakes the other core from its h3.block, or lets its next one go straight through.
      if (this.fetch(this.pc) === H3_UNBLOCK) { this.cores[one.id ? 0 : 1].unblocked = true; one.unblocks += 1; }
      const ra = this.x[1];
      this.execute();
      if (one.handling && this.x[1] !== ra) one.raSet = true;
    } catch (error) {
      if (!(error instanceof Fault)) throw error;
      if (this.csr.mtvec && !error.model) this.trap(error.cause, false, error.value); else this.stop(error);
    }
    return true;
  }
  // Core 1's side of the boot ROM (riscv_bootrom_rt0.S): it empties its FIFO and sends 0; then it waits for 1, mtvec, the
  // stack and the address to start at, and sends each back. A 0, or a first word that is not 1, starts it all again.
  // Before each read it runs h3.block, so it reads only after an h3.unblock of core 0, and blocks again if the FIFO is empty.
  rom(one) {
    const rom = one.rom, zero = this.cores[0];
    if (rom.send !== undefined) {
      if (zero.fifo.length >= FIFO_DEPTH) return false;
      zero.fifo.push(rom.send >>> 0); delete rom.send;
      if (rom.stage === 4) {
        const [mtvec, sp, entry] = rom.words;
        one.rom = null; this.pc = entry >>> 0; this.x[2] = sp | 0; this.x[1] = ROM_DEAD; this.x[8] = this.x[10] = entry | 0; this.csr.mtvec = mtvec | 0;
      }
      return true;
    }
    if (rom.stage === 'zero') { one.fifo.length = 0; rom.send = 0; rom.stage = 0; rom.words = []; return true; }
    if (!one.unblocked) return false;
    one.unblocked = false;
    if (!one.fifo.length) return true;
    const word = one.fifo.shift() >>> 0;
    if (word === 0 || rom.stage === 0 && word !== 1) { rom.stage = 'zero'; return true; }
    if (rom.stage > 0) rom.words.push(word);
    rom.send = word; rom.stage += 1;
    return true;
  }
  // Whether a core could do something now, without time going on.
  busy(one) {
    if (one.end) return false;
    if (one.rom) return one.rom.stage === 'zero' || (one.rom.send !== undefined ? this.cores[0].fifo.length < FIFO_DEPTH : one.unblocked);
    return !one.asleep || Boolean(this.mip(one) & one.csr.mie);
  }
  // One cycle: each core runs an instruction, then time goes on by one cycle.
  cycle() {
    const [zero, one] = this.cores;
    if (this.advance(zero)) { this.steps += 1; this.ran += 1; }
    if (!this.end && this.advance(one) && !one.rom) this.ran += 1;
    this.use(zero);
    this.pass(1);
    this.look();
  }
  // The LED after a cycle: the cycles when it changed, the first ones, and how many in all.
  look() {
    const now = this.led();
    // A second change of the LED in one interrupt of core 0 undoes the first.
    const zero = this.cores[0];
    if (now !== this.lit && zero.handling) { if (zero.flipped) zero.twice = true; zero.flipped = true; if (zero.handling === 11) zero.pinLed = true; }
    if (now !== this.lit) { this.lit = now; this.flips += 1; if (this.changes.length < 1000) { this.changes.push(this.cycles); this.rises.push(now); } }
  }
  // While no core can do anything, time goes on to the first interrupt that can come, but not past `until`. If none can,
  // the board stays as it is for ever, and the run ends there.
  // The cycles until the timer wakes a core that sleeps, or Infinity.
  nextWake() {
    let soon = Infinity;
    for (const one of this.cores) if (!one.end && !one.rom && one.asleep && one.csr.mie & 0x80) soon = Math.min(soon, this.untilTimer(one));
    return soon;
  }
  wait(until) {
    const soon = this.nextWake(), [zero, one] = this.cores;
    // A core 0 in a loop that does nothing, with no interrupt to come, has ended, and no press can change that.
    const over = zero.end && (one.rom || one.end);
    if (soon === Infinity && (until === Infinity || !this.waits || over)) { this.end = {idle: true}; return; }
    const step = Math.max(1, Math.min(soon, until - this.cycles));
    this.pass(step);
  }
  // Whether core 0 can go on by itself: null if it can. 'waits' if core 1 runs on or a press could wake core 0, and
  // 'over' if nothing more can come.
  // A timer further away than Run's 10 seconds counts as none: a program may park MTIMECMP far ahead to wait for the
  // button, and Step should wait for the press, not jump on 71 minutes. With MTIMECMPH far ahead too, MTIME is past
  // 2^53 when it is due, where a step of one cycle no longer moves it, so a jump there would never end.
  stuck() {
    const [zero, one] = this.cores;
    const waiting = zero.asleep && !this.busy(zero) && this.nextWake() > RUN_CYCLES;
    if (!(zero.end || waiting)) return null;
    return !one.rom && !one.end || zero.asleep && this.pressWakes(zero) ? 'waits' : 'over';
  }
  // Whether a press of the button could wake a sleeping core: `mie` bit 11, IRQ 21 in `meiea`, and a level or an edge of the
  // button's pin enabled in INTE.
  pressWakes(one) {
    const k = this.buttonPin >> 3, bits = 0xf << (4 * (this.buttonPin & 7));
    return Boolean(one.csr.mie & 0x800) && Boolean(one.meiea[1] & 1 << (IO_IRQ - 16)) && Boolean(one.inte[k] & bits);
  }
  // One instruction of core 0, or the trap that comes before it, with core 1 alongside. While core 0 sleeps, time goes on
  // to the timer's interrupt. With `hold`, a board that only a press of the button could wake stays asleep, and the step
  // returns 'asleep', so that the learner can hold the button and step again.
  step(until = Infinity, hold = false) {
    const before = this.steps;
    const zero = this.cores[0];
    while (!this.end && this.steps === before && this.cycles < until) {
      // Core 0 waits for ever, or for the button, while core 1 may run on: a step stops there, and Run shows the rest.
      // It stops there only while something can still happen: core 1 runs, or a press could wake core 0. Otherwise the
      // board stays as it is for ever, and the step ends it, as in chapter 25.
      const stuck = hold && this.stuck();
      if (stuck === 'waits') return 'asleep';
      if (stuck === 'over') { this.end = {idle: true}; break; }
      if (this.busy(zero) || this.busy(this.cores[1])) this.cycle(); else this.wait(until);
    }
    // The step that leaves the board with nothing more to come ends it at once, as a jump to itself did in chapter 25.
    if (hold && !this.end && this.stuck() === 'over') this.end = {idle: true};
    return this.end ? 'end' : 'ran';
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
      // `mret`: back to mepc, with MIE as it was before the trap.
      if (i === 0x30200073) { const c = this.csr; this.core.handling = 0; c.mstatus = c.mstatus & 0x80 ? 0x1888 : 0x1880; return c.mepc >>> 0; }
      // `wfi`: the core sleeps until an interrupt that mie enables is pending, even while mstatus keeps it out.
      // A `wfi` after a trap and before its `mret`: a part of the handler went back to the sleep without `mret`.
      if (i === 0x10500073) { if (this.core.handling) this.core.sleptMasked = true; if (!(this.mip(this.core) & this.csr.mie)) this.core.asleep = true; return next; }
      return this.illegal(i);
    }
    const number = i >>> 20;
    if (number >= 0xbe0 && number <= 0xbe5) return this.array(number, f3, rd, rs1, a, next, set);
    const old = this.csrRead(number);
    if (old === null) this.illegal(i);
    const value = f3 & 4 ? rs1 : a;
    const op = f3 & 3;
    if (!(op !== 1 && (f3 & 4 ? rs1 : rs1) === 0)) this.csrWrite(number, op === 1 ? value : op === 2 ? old | value : old & ~value);
    set(rd, old);
    return next;
  }
  // Hazard3's CSRs of external interrupts (meiea 0xbe0, meipa 0xbe1, meifa, meipra, meinext, meicontext). meiea and meipa
  // are windows of 16 IRQs in bits 31:16: bits 4:0 of what an instruction writes choose the window, and the write goes there.
  array(number, f3, rd, rs1, a, next, set) {
    const op = f3 & 3, given = f3 & 4 ? rs1 : a >>> 0, writes = op === 1 || rs1 !== 0, index = writes ? given & 31 : 0, one = this.core;
    let old = 0;
    if (number === 0xbe0) {
      old = one.meiea[index] << 16;
      if (writes) { const bits = given >>> 16; one.meiea[index] = op === 1 ? bits : op === 2 ? one.meiea[index] | bits : one.meiea[index] & ~bits; }
    } else if (number === 0xbe1) old = index < 2 ? (this.irqs(one) >>> (16 * index) & 0xffff) << 16 : 0;
    else if (number === 0xbe4) {
      const ready = this.irqs(one) & (one.meiea[0] | one.meiea[1] << 16);
      old = ready ? ctz(ready) << 2 : 0x80000000;
    }
    set(rd, old | 0);
    return next;
  }
  // A jump to itself. While an interrupt can come, the core waits there, as a `wfi` does. Otherwise it stays for ever.
  spin() {
    if (this.csr.mstatus & 8 && this.csr.mie & 0x880) this.core.asleep = true;
    else { if (this.core.handling) this.core.sleptMasked = true; this.core.end = {idle: true}; }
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
        case 5: { const off = cj(); if (off === 0) this.spin(); return (pc + off) >>> 0; }
        case 6: case 7: { const off = cb(), taken = f3 === 6 ? x[rs1p] === 0 : x[rs1p] !== 0; if (taken && off === 0) this.spin(); return taken ? (pc + off) >>> 0 : next; }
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
  // Stops after `steps` instructions of both cores, or at the cycle `until`. `waits`: the button may still change, so a board
  // that sleeps waits for it until `until`, as a check that holds the button later needs.
  run(steps, after, until = RUN_CYCLES) {
    const limit = this.ran + steps;
    while (!this.end && this.ran < limit && this.cycles < until) {
      if (!after && this.skipWait(limit, until)) continue;
      if (this.busy(this.cores[0]) || this.busy(this.cores[1])) this.cycle(); else this.wait(until);
      after?.();
    }
    return this.end;
  }
  // A wait that counts a register down: `addi r, r, -1` and then `bne r, x0` back to it, either of them compressed or not.
  // Round after round it changes only that register, so while core 1 has nothing to do and no interrupt can come, run()
  // goes past all its rounds but the last at once: the register, the steps and the time are as after each round in turn.
  // A wait of millions of rounds, such as a blink that a board shows, then takes no longer to check than a short one.
  skipWait(limit, until) {
    const [zero, one] = this.cores;
    if (zero.end || zero.asleep || zero.handling || zero.rom || !(one.end || one.rom && !this.busy(one))) return false;
    this.use(zero);
    if (this.csr.mstatus & 8) return false;
    let first, second;
    try { first = this.fetch(this.pc); second = this.fetch(this.pc + ((first & 3) === 3 ? 4 : 2)); } catch { return false; }
    const wide = (first & 3) === 3, r = (first >> 7) & 31, length = wide ? 4 : 2;
    if (!r || (wide ? (first & 0xfff0707f) >>> 0 !== 0xfff00013 || ((first >> 15) & 31) !== r : (first & 0xf07f) !== 0x107d)) return false;
    const back = (second & 3) === 3
      ? (second & 0x707f) === 0x1063 && ((second >> 15) & 31) === r && !((second >> 20) & 31) && (((second >> 31) << 12) | ((second << 4) & 0x800) | ((second >> 20) & 0x7e0) | ((second >> 7) & 0x1e)) === -length
      : (second & 0xe003) === 0xe001 && 8 + ((second >> 7) & 7) === r && sext(((second >> 4) & 0x100) | ((second << 1) & 0xc0) | ((second << 3) & 0x20) | ((second >> 7) & 0x18) | ((second >> 2) & 6), 9) === -length;
    if (!back) return false;
    // Rounds still to go, with the register as it is now: 0 goes round 2^32 times. The last round runs one by one.
    const rounds = (this.x[r] >>> 0) || TWO32, skip = Math.min(rounds - 1, Math.floor((limit - this.ran) / 2) - 1, Math.floor((until - this.cycles) / 2) - 1);
    if (!(skip >= 1)) return false;
    this.x[r] = (this.x[r] - skip) | 0;
    this.steps += 2 * skip; this.ran += 2 * skip;
    this.pass(2 * skip);
    return true;
  }
  // A fault with no handler stops the board. `core` and `pc` say where.
  stop(error) {
    if (!(error instanceof Fault)) throw error;
    this.end = {fault: error.cause};
    error.core = this.core.id; error.pc = this.pc;
    this.fault = error;
  }
  // The pins that SIO drives to 1, as bits.
  onPins() { let on = 0; for (let n = 0; n < 30; n++) if (this.driven(n) && this.pin(n).out) on |= 1 << n; return on >>> 0; }
  regs() { return Array.from(this.x, value => BigInt.asUintN(64, BigInt(value))); }
  // What the page shows of the board, and what a check reads.
  view() {
    const writes = this.writes.slice(-8);
    const one = this.cores[1];
    return {led: this.lit, button: this.button, steps: this.steps, cycles: this.cycles, changes: this.flips,
      led25: this.pin(LED), buttonPin: this.buttonPin, input: {...this.pin(this.buttonPin), reads: this.level(this.buttonPin)}, on: this.onPins(), writes,
      // The time: MTIME, whether it counts, and core 1: in the boot ROM, running at `pc`, asleep, or stopped.
      mtime: this.mtime, ticking: Boolean(this.counts()), tick: this.period(), asleep: this.cores[0].asleep,
      core1: one.rom ? {rom: true} : {rom: false, pc: one.pc, asleep: one.asleep, end: one.end}};
  }
  // The CSRs of core 0, for the panel "Machine registers", as the runtime gives them: unsigned BigInts.
  csrs() {
    const c = this.cores[0].csr, big = value => BigInt(value >>> 0);
    return {mstatus: big(c.mstatus), mie: big(c.mie), mip: big(this.mip(this.cores[0])), mtvec: big(c.mtvec), mepc: big(c.mepc), mcause: big(c.mcause),
      mtval: big(c.mtval), mscratch: big(c.mscratch), mtime: BigInt(this.mtime), mtimecmp: BigInt(this.cores[0].cmp[1]) << 32n | BigInt(this.cores[0].cmp[0])};
  }
}

// The facts of a run for a check: flat, so that a hint can name them, as {iso25: true}.
// Whether the timer's handler ran on into the button's part: it ran every address that a press's handler ran, and more.
const runsOn = (timer, pin) => Boolean(timer && pin && timer.size > pin.size && [...pin].every(at => timer.has(at)));

export function facts(board, events, windows = []) {
  const gaps = board.changes.slice(1).map((step, i) => step - board.changes[i]);
  // How long the LED stayed on each time it came on and went off again: the shortest and the longest.
  const lit = gaps.filter((gap, i) => board.rises[i]);
  const all = {led: board.lit, on: board.onPins(), changes: board.flips, gap: gaps.length ? Math.min(...gaps) : null, reset: board.pin(LED).reset,
    litShortest: lit.length ? Math.min(...lit) : null, litLongest: lit.length ? Math.max(...lit) : null};
  // For the pins that the chapter uses: sio25, iso25, oe25, out25, ie15, pue15, pde15, float15 and the like.
  for (const n of [14, 15, 16, 25]) {
    const pin = board.pin(n);
    Object.assign(all, {[`sio${n}`]: pin.func === SIO_FUNCTION, [`func${n}`]: pin.func, [`iso${n}`]: pin.iso, [`oe${n}`]: pin.oe, [`out${n}`]: pin.out, [`od${n}`]: pin.od,
      [`ie${n}`]: pin.ie, [`pue${n}`]: pin.pue, [`pde${n}`]: pin.pde, [`float${n}`]: pin.float, [`pad${n}`]: board.pads[n]});
  }
  if (events) all.follows = events.every(Boolean);
  // The time, core 1, and the changes of the LED between the changes of the button: window0, window1 and so on.
  Object.assign(all, {ticking: Boolean(board.counts()), mtime: board.mtime, core1: board.cores[1].rom ? 'rom' : board.cores[1].end ? 'stopped' : 'running',
    mtvec: board.cores[0].csr.mtvec >>> 0, mtvecLow: board.cores[0].csr.mtvec & 3, mie: board.cores[0].csr.mie,
    // Whether the program ever set bit 3 of mstatus (a handler runs with it off), and whether a trap came from an address with no program.
    enabled: board.cores[0].enabled ? 1 : 0, lost: board.cores[0].lost,
    // Whether bit 3 of mstatus is off again after a trap: a part of the handler went back without mret.
    masked: board.cores[0].enabled && board.cores[0].traps > 0 && !(board.cores[0].csr.mstatus & 8) && board.cores[0].sleptMasked,
    // How many instructions core 0 has run in its handler when the check stops: 0 when it is not in one.
    handlerSteps: board.cores[0].handling ? board.cores[0].handlerSteps : 0,
    // How often the timer's interrupt and a pin's came, and what their handlers stored; and a `ret` out of a handler.
    timerTraps: board.cores[0].causes[7] ?? 0, pinTraps: board.cores[0].causes[11] ?? 0,
    timerMoves: Boolean(board.cores[0].did[7]?.moves), timerClears: Boolean(board.cores[0].did[7]?.clears),
    timerRunsOn: runsOn(board.cores[0].ran[7], board.cores[0].ran[11]),
    // The traps of exceptions, which a handler gets too once `mtvec` is set, and the cause of the last.
    faults: board.cores[0].faults, faultCause: board.cores[0].faultCause, pinMoves: Boolean(board.cores[0].did[11]?.moves), pinClears: Boolean(board.cores[0].did[11]?.clears), strayRet: board.cores[0].strayRet, twice: board.cores[0].twice, pinLed: board.cores[0].pinLed,
    // The traps of core 1's exceptions: a start at an address with no program of its own.
    core1Faults: board.cores[1].faults,
    // How often core 0 ran h3.unblock (slt x0, x0, x1), which wakes core 1 in the boot ROM.
    unblocks: board.cores[0].unblocks,
    cmphigh: board.cores[0].cmp[1], cmplow: board.cores[0].cmp[0], tickOn: board.tick.ctrl & 1, tickCycles: board.tick.cycles,
    traps: board.cores[0].traps, timerDue: board.timerDue(board.cores[0]), pinDue: [0, 1, 2, 3, 4, 5].some(k => board.ints(board.cores[0], k)), inte15: Boolean(board.cores[0].inte[1] >>> 28 & 0xf), level15: Boolean(board.cores[0].inte[1] >>> 28 & 3), meiea21: Boolean(board.cores[0].meiea[1] & 0x20)});
  windows.forEach((count, k) => { all[`window${k}`] = count; });
  return all;
}

// The line of each address, from the build's `code`.
const linesOf = code => new Map(code.map(({address, line, file}) => [address >>> 0, {line, file: file ?? null}]));

// Core 1's line, for the panel.
function withLine(view, lines) {
  const at = view.core1.rom ? null : lines.get(view.core1.pc);
  return at ? {...view, core1: {...view.core1, line: at.line, file: at.file}} : view;
}
// The board's answer in the shape of the runtime's state.
function state(board, lines, extra = {}) {
  const at = lines.get(board.pc) ?? {line: 0, file: null}, live = !board.end, where = board.fault?.pc ?? board.pc, there = lines.get(where) ?? {line: 0, file: null};
  const crash = board.fault ? {line: there.line, ...(there.file && {file: there.file}), past: !lines.has(where), address: where, cause: board.fault.cause, value: board.fault.value, words: board.fault.words,
    ...(board.fault.core && {core: 1})} : null;
  const trap = extra.changed && board.cores[0].trap;
  if (trap) extra = {trap: {cause: trap.cause, interrupt: trap.interrupt, value: BigInt(trap.value)}, ...extra};
  return {live, line: live ? at.line : 0, pc: live ? board.pc : null, ...(at.file && {file: live ? at.file : null}),
    regs: board.regs(), out: '', cut: false,
    end: board.end?.idle ? {status: 0, idle: true} : board.end ?? null, exited: Boolean(board.end?.idle), crash, steps: board.steps, csrs: board.csrs(), board: withLine(board.view(), lines), ...extra};
}

// The trials of a check, on the model. A trial may have `start` (other numbers in the registers), `seed` (other left-over
// bytes) and `button`: [[step, pressed], ...]. Each runs for `maxSteps`. A program that reaches its loop that does
// nothing ends there, with `status: 0`, as a program that ends does. One with a button list ends after the list's last
// step and some more, and `board.follows` says whether the LED showed the button each time.
export function trial(image, item, maxSteps = RUN_STEPS) {
  const board = new Board(image, {seed: item.seed ?? 1, start: item.start ?? 0, ...(item.buttonPin && {buttonPin: item.buttonPin})});
  if (item.held) board.hold();
  const buttons = item.button ?? [], events = [], windows = [];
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
    // The times are cycles. While the board sleeps it waits for the next change of the button. `windows` counts the
    // changes of the LED from one change of the button to the next.
    board.waits = true;
    for (const [cycle, now] of [...buttons, [buttons.at(-1)[0] + settle, null]]) {
      const flips = board.flips;
      // A program that runs on and on, as one that is interrupted again and again, stops after `maxSteps` in all.
      if (board.ran >= maxSteps) break;
      board.run(maxSteps - board.ran, after, cycle);
      windows.push(board.flips - flips);
      if (board.end && !board.end.idle) break;
      events.push(board.lit === pressed);
      if (now !== null) board.button = pressed = now;
    }
  } else board.run(maxSteps, after, item.cycles ?? RUN_CYCLES);
  const end = board.end?.idle ? {status: 0} : board.end ?? {steps: board.steps};
  return {regs: board.end?.fault !== undefined ? null : board.regs(), out: '', end, changed, steps: board.steps, entry: image.entry, board: facts(board, buttons.length ? events : null, windows)};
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
      // A page whose lesson presses the button during Run: [[cycle, pressed], ...]. The board then waits for each press.
      const presses = typeof options.presses === 'function' ? options.presses() : options.presses;
      if (presses?.length) {
        board.waits = true;
        // One budget of instructions for the whole run: a program that uses it up gets no more presses.
        const limit = data.steps ?? RUN_STEPS;
        for (const [cycle, now] of presses) { board.run(limit - board.ran, undefined, cycle); if (board.end || board.ran >= limit) break; board.button = now; }
        board.waits = false;
        if (!board.end && board.ran < limit) board.run(limit - board.ran, undefined, presses.at(-1)[0] + HZ);
        if (!board.end && board.cores[0].asleep && board.nextWake() === Infinity) board.end = {idle: true};
      } else board.run(data.steps ?? RUN_STEPS);
      const result = state(board, lines);
      if (!board.end) Object.assign(result, {live: false, end: {steps: board.steps, running: true}, line: 0, pc: null});
      board = null;
      return result;
    }
    if (name === 'step') {
      if (data.restart || !board || board.end) board = new Board(image, {button: pressed(), ...wired()});
      else board.button = pressed();
      const before = Array.from(board.x), ranAt = lines.get(board.pc) ?? {line: 0, file: null}, steps = board.steps;
      // Run to a line steps too, and then the page presses the button at its times, as a whole Run does.
      const presses = data.run && (typeof options.presses === 'function' ? options.presses() : options.presses);
      let how;
      if (presses?.length) {
        board.waits = true;
        for (;;) {
          const now = presses.filter(([cycle]) => cycle <= board.cycles).at(-1), next = presses.find(([cycle]) => cycle > board.cycles)?.[0] ?? Infinity;
          if (now) board.button = now[1];
          how = board.step(next, next === Infinity);
          if (board.steps !== steps || board.end || how === 'asleep') break;
        }
        board.waits = false;
      } else how = board.step(Infinity, true);
      const changed = before.flatMap((value, n) => value !== board.x[n] ? [n] : []);
      // `asleep`: core 0 sleeps in a `wfi`, and only the button could wake it. A step that took an interrupt names the
      // line that the interrupt came before, as the runtime does.
      return state(board, lines, {ran: board.fault || how === 'asleep' ? 0 : ranAt.line, ...(ranAt.file && {ranFile: ranAt.file}), changed, ...(how === 'asleep' && {asleep: board.cores[0].asleep && board.pressWakes(board.cores[0]) ? 'button' : 'core1'})});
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
