// SPDX-License-Identifier: MIT
// The model of the Pico 2 (src/pico.mjs) and the file for a board (src/uf2.mjs).
//   node --test tests/pico.test.mjs
//   RISCV_RELEASE=DIR node --test tests/pico.test.mjs    also builds programs with the real runtime
import test from 'node:test';
import assert from 'node:assert/strict';
import {Board, ISO, IE, PUE, facts, pico, registerName, trial} from '../src/pico.mjs';
import {bootBlock, uf2} from '../src/uf2.mjs';
import {open} from './runtime.mjs';

const folder = process.env.RISCV_RELEASE, real = {skip: folder ? false : 'RISCV_RELEASE is not set, so no program was built'};
// A program of 32-bit words, at the start of flash.
const image = words => ({entry: 0x10000000, segments: [{name: '.text', address: 0x10000000, load: 0x10000000, bytes: new Uint8Array(new Uint32Array(words).buffer)}]});

test('the registers have the names of the datasheet', () => {
  assert.equal(registerName(0xd0000018), 'SIO GPIO_OUT_SET');
  assert.equal(registerName(0x400280cc), 'IO_BANK0 GPIO25_CTRL');
  assert.equal(registerName(0x4003b068), 'PADS_BANK0 GPIO25 (CLR)');
  assert.equal(registerName(0x40023000), 'RESETS RESET (CLR)');
  assert.equal(registerName(0x40020008), 'RESETS RESET_DONE');
  assert.equal(registerName(0xd0000014), null);
});

test('a pin drives the LED once it is out of reset, with the function SIO, no ISO, OE and its output bit', () => {
  const board = new Board(image([0x0000006f]));
  const led = () => board.led();
  board.device(0xd0000018, 4, 1 << 25); board.device(0xd0000038, 4, 1 << 25);
  // As the boot ROM leaves the chip: IO_BANK0 and PADS_BANK0 are out of reset, and the pads are cut off.
  assert.equal(board.load(0x40020008, 4) & 0x240, 0x240, 'RESET_DONE');
  assert.equal(board.pads[25], 0x116);
  // A store that holds them in reset again: their registers do not work until they are released.
  board.device(0x40022000, 4, 0x240);
  assert.throws(() => board.device(0x400280cc, 4, 5), /held in reset/);
  board.device(0x40023000, 4, 0x240);
  assert.equal(board.load(0x40020008, 4) & 0x240, 0, 'not done at once');
  board.steps += 10;
  assert.equal(board.load(0x40020008, 4) & 0x240, 0x240, 'RESET_DONE');
  board.device(0x400280cc, 4, 5);
  assert.equal(led(), false, 'the pad is cut off');
  board.device(0x4003b068, 4, ISO);
  assert.equal(board.pads[25], 0x16, 'the store at the copy clears only ISO');
  assert.equal(led(), true);
  board.device(0xd0000028, 4, 1 << 25);
  assert.equal(led(), false, 'XOR flips the bit');
  // A byte stored at a register reaches it as the same byte four times.
  board.device(0xd0000038, 1, 0x02);
  assert.equal(board.oe >>> 0, (1 << 25) | 0x02020202);
});

test('each piece of the set-up alone keeps the LED off, and CTRL keeps only the RP2350\u2019s bits', () => {
  const ready = ({func = 5, iso = false, oe = true, out = true} = {}) => {
    const board = new Board(image([0x0000006f]));
    board.device(0x40023000, 4, 0x240); board.steps += 10;
    board.device(0x400280cc, 4, func);
    if (!iso) board.device(0x4003b068, 4, ISO);
    if (oe) board.device(0xd0000038, 4, 1 << 25);
    if (out) board.device(0xd0000018, 4, 1 << 25);
    return board;
  };
  assert.equal(ready().led(), true);
  assert.deepEqual([ready({func: 2}).led(), ready({iso: true}).led(), ready({oe: false}).led(), ready({out: false}).led()], [false, false, false, false]);
  const board = ready();
  board.device(0x400280cc, 4, 0xffffffff);
  assert.equal(board.load(0x400280cc, 4) >>> 0, 0x3003f01f);
  assert.deepEqual(facts(ready({iso: true}), null).iso25, true);
});

test('pin 15 reads its button through the pad: no input without IE, 1 with the pull-up, 0 while held', () => {
  const board = new Board(image([0x0000006f]));
  board.device(0x40023000, 4, 0x240); board.steps += 10;
  board.device(0x4003b040, 4, ISO);
  assert.equal(board.gpioIn() >>> 15 & 1, 0, 'no IE');
  board.device(0x40038040, 4, IE | PUE);
  assert.equal(board.gpioIn() >>> 15 & 1, 1);
  board.button = true;
  assert.equal(board.gpioIn() >>> 15 & 1, 0);
  // Pulled down, the free button reads 0. With no pull, the pin floats: the model reads 0, and says that it floats.
  board.button = false;
  board.device(0x40038040, 4, IE | 0x04);
  assert.deepEqual([board.gpioIn() >>> 15 & 1, facts(board, null).pde15, facts(board, null).float15], [0, true, false]);
  board.device(0x40038040, 4, IE);
  assert.deepEqual([board.gpioIn() >>> 15 & 1, facts(board, null).float15], [0, true]);
});

test('a page can wire the button to another pin', () => {
  const board = new Board(image([0x0000006f]), {buttonPin: 14, button: true});
  board.device(0x40023000, 4, 0x240); board.steps += 10;
  board.device(0x4003803c, 4, IE | PUE);
  board.device(0x40038040, 4, IE | PUE);
  assert.deepEqual([board.gpioIn() >>> 14 & 1, board.gpioIn() >>> 15 & 1], [0, 1]);
  board.button = false;
  assert.equal(board.gpioIn() >>> 14 & 1, 1);
});

test('a jump to itself ends the program, and a fault stops it with its cause', () => {
  // li t0, 5 ; j .
  const ends = trial(image([0x00500293, 0x0000006f]), {});
  assert.deepEqual(ends.end, {status: 0});
  assert.equal(ends.regs[5], 5n);
  // sw t0, 0(t0) with t0 = 0x10000000: flash cannot be changed.
  const board = new Board(image([0x100002b7, 0x0052a023]));
  board.run(10);
  assert.deepEqual(board.end, {fault: 7});
  assert.match(board.fault.words, /cannot change flash/);
  // Step ends the board on the step that runs that loop's jump, as in chapter 23: core 1 waits in the boot ROM, and no press could wake core 0.
  const stepping = new Board(image([0x00500293, 0x0000006f]));
  assert.deepEqual([stepping.step(Infinity, true), stepping.step(Infinity, true)], ['ran', 'end']);
  assert.deepEqual(stepping.end, {idle: true});
  // CPUID reads 0, as on core 0. The flash reads the same through 0x14000000, without the cache.
  assert.deepEqual([board.load(0xd0000000, 4), board.load(0x14000000, 4), board.load(0x10000000, 4)], [0, 0x100002b7, 0x100002b7]);
  // A part that the model leaves out says so. An address with no part of the RP2350 there says nothing of the kind.
  for (const [address, words] of [[0x40100000, /in a part of the chip that this model/], [0x40108000, /in TICKS, but this model/], [0x40108048, /^This address is in TICKS, but TICKS has no register there\.$/], [0x4030b000, undefined], [0x4300b000, undefined], [0xd000001c, /in SIO, but this model/], [0x400281c0, /^This address is in IO_BANK0, but IO_BANK0 has no register there\.$/],
    [0xd0000080, /in SIO, but this model/], [0x4003b324, /^This address is in PADS_BANK0, but PADS_BANK0 has no register there\.$/], [0x40028200, /in IO_BANK0, but this model/], [0xd0020018, /in SIO, but this model/]]) {
    const one = new Board(image([0x0000006f]));
    assert.throws(() => one.device(address, 4, 1), error => (words ? words.test(error.words) : error.words === undefined) && error.cause === 7, address.toString(16));
  }
});

test('a wait that counts down runs at once, and leaves the board as each round in turn would', () => {
  class OneByOne extends Board { skipWait() { return false; } }
  // Counts the waits that went past at once, so that the test knows the fast path ran.
  class Counted extends Board { skipped = 0; skipWait(...args) { const done = super.skipWait(...args); this.skipped += done; return done; } }
  // li t0, 1000 ; addi t0, t0, -1 ; bne t0, x0, -4 ; j .   and the same with a2 and compressed instructions:
  // li a2, 500 ; c.addi a2, -1 ; c.bnez a2, -2 ; c.j . ; c.nop
  for (const words of [[0x3e800293, 0xfff28293, 0xfe029ee3, 0x0000006f], [0x1f400613, 0xfe7d167d, 0x0001a001]]) for (const limit of [1000000, 7, 600]) {
    const [fast, slow] = [Counted, OneByOne].map(Kind => { const board = new Kind(image(words)); board.run(limit); return board; });
    if (limit === 1000000) assert.equal(fast.skipped, 1, `the fast path, ${words[0].toString(16)}`);
    assert.deepEqual([Array.from(fast.x), fast.steps, fast.cycles, fast.ran, fast.end], [Array.from(slow.x), slow.steps, slow.cycles, slow.ran, slow.end], `${words[0].toString(16)}, ${limit}`);
  }
  // A time limit too: the wait stops where one round at a time would.
  const [fast, slow] = [Board, OneByOne].map(Kind => { const board = new Kind(image([0x3e800293, 0xfff28293, 0xfe029ee3, 0x0000006f])); board.run(1000000, undefined, 501); return board; });
  assert.deepEqual([fast.x[5], fast.cycles], [slow.x[5], slow.cycles]);
});

test('the file for a board: UF2 blocks for the RISC-V cores, after the block that the boot ROM ignores', () => {
  const {bytes} = uf2(image([0x0000006f]));
  const view = new DataView(bytes.buffer), word = (block, at) => view.getUint32(block * 512 + at, true);
  assert.equal(bytes.length, 1024);
  assert.deepEqual([word(0, 0), word(0, 4), word(0, 8), word(0, 12), word(0, 16), word(0, 20), word(0, 24), word(0, 28), word(0, 32 + 256), word(0, 508)],
    [0x0A324655, 0x9E5D5157, 0xa000, 0x10ffff00, 256, 0, 2, 0xe48bff57, 0x9957e304, 0x0AB16F30]);
  assert.deepEqual([word(1, 8), word(1, 12), word(1, 20), word(1, 24), word(1, 28), word(1, 32)], [0x2000, 0x10000000, 0, 1, 0xe48bff5a, 0x0000006f]);
  // The block of the boot ROM comes right after the program, in the same page.
  assert.deepEqual(Array.from(bytes.slice(512 + 32 + 4, 512 + 32 + 36)), Array.from(bootBlock(0x10000000)));
  assert.deepEqual(Array.from(new Uint32Array(bootBlock(0x10000000).buffer)), [0xffffded3, 0x11010142, 0x344, 0x10000000, 0x20082000, 0x4ff, 0, 0xab123579]);
  assert.match(uf2({entry: 0x20000000, segments: [{load: 0x20000000, bytes: new Uint8Array(4)}]}).error, /SRAM/);
  // Data in the next 4 KB of flash, as the runtime puts .data: the block goes right after the code.
  const data = uf2({entry: 0x10000000, segments: [{load: 0x10000000, bytes: new Uint8Array(26)}, {load: 0x1000101a, bytes: new Uint8Array([1, 2])}]});
  const pages = new DataView(data.bytes.buffer);
  assert.deepEqual([pages.getUint32(512 + 12, true), pages.getUint32(1024 + 12, true)], [0x10000000, 0x10001000]);
  assert.equal(pages.getUint32(512 + 32 + 28, true), 0xffffded3, 'the block at 0x1000001c');
});

test('the model runs what the runtime built: a build with short instructions gives the registers of one without', real, async () => {
  const engine = await open(folder), board = pico().over((name, data) => engine[name](data));
  const body = `
    li s0, -7
    li s1, 3
    li a0, 0x12345678
    li a1, 0x80000000
    add a2, s0, s1
    sub a3, s0, s1
    mul a4, s0, s1
    mulh a5, a1, s1
    mulhu s0, a0, a1
    div s1, a0, s1
    srai a0, a1, 4
    srli a3, a1, 4
    andi a4, a0, 0x7f
    xor a5, a5, a1
    sltu a2, s1, s0
    or s0, s0, a5
    slli s1, s1, 3
    sw s1, 0(sp)
    lw a1, 0(sp)
    lbu a0, 1(sp)
    sh a0, 4(sp)
    lh a2, 4(sp)
    sh2add a3, s1, a1
    andn a4, a3, a0
    rori a5, a4, 7
    cpop s0, a5
    bseti s1, s0, 20
    beqz a2, skip
    addi a2, a2, 1
skip:
    bnez s0, over
    li a3, 0
over:
    addi sp, sp, -16
    sw a3, 12(sp)
    lw a3, 12(sp)
    addi sp, sp, 16
    jal ra, leaf
    j stop
leaf:
    max a4, a4, a3
    ret
stop:
    j stop
`;
  const results = [];
  for (const head of ['.option rvc', '.option norvc']) {
    const reply = await board('build', {source: `.globl _start\n_start:\n    ${head}\n    li sp, 0x20001000${body}`});
    assert.ok(reply.ok, reply.out);
    results.push({short: reply.code.some(({word}) => (word & 3) !== 3), texts: reply.code.map(({text}) => text), regs: (await board('run', {})).regs.map(value => BigInt.asIntN(32, value))});
  }
  assert.deepEqual(results.map(({short}) => short), [true, false], 'one build has short instructions, the other none');
  // The short forms that the test is for: branches on zero, loads and stores on the stack, a return, and some arithmetic.
  for (const text of ['c.beqz', 'c.bnez', 'c.swsp', 'c.lwsp', 'c.jr', 'c.j', 'c.li', 'c.xor', 'c.slli']) assert.ok(results[0].texts.some(line => line.startsWith(text)), text);
  // Only `ra` differs: it holds an address, and the short instructions make the program shorter.
  assert.deepEqual(results[0].regs.filter((_, n) => n !== 1), results[1].regs.filter((_, n) => n !== 1));
  // The same, worked out here in 32 bits.
  const w = value => BigInt.asIntN(32, BigInt(value));
  const s0a = -7n, s1a = 3n, a0a = 0x12345678n, a1a = w(0x80000000), a5a = (a1a * s1a) >> 32n, s0b = (0x12345678n * 0x80000000n) >> 32n, s1b = a0a / s1a;
  const a0b = a1a >> 4n, a3b = 0x80000000n >> 4n, a5b = w(BigInt.asUintN(32, a5a) ^ 0x80000000n), s1c = w(s1b << 3n), a0c = (BigInt.asUintN(32, s1c) >> 8n) & 0xffn;
  // Then Zba, Zbb and Zbs, short branches, the stack pointer and a call.
  const u = value => BigInt.asUintN(32, value), a3c = w(u(s1c) * 4n + u(s1c)), a4c = w(u(a3c) & ~u(a0c)), a5c = w((u(a4c) >> 7n) | (u(a4c) << 25n));
  const s0c = BigInt([...u(a5c).toString(2)].filter(bit => bit === '1').length), s1d = w(u(s0c) | (1n << 20n));
  const want = {8: s0c, 9: s1d, 10: a0c, 11: s1c, 12: a0c ? a0c + 1n : 0n, 13: a3c, 14: a4c > a3c ? a4c : a3c, 15: a5c};
  assert.ok(s1b < s0b && s0a + s1a === -4n && a0b < 0n && a3b > 0n && a5b !== 0n && s0b > 0n);
  for (const [number, value] of Object.entries(want)) assert.equal(results[0].regs[number], value, `x${number}`);
  assert.deepEqual(facts(new Board(image([0x0000006f])), null).led, false);
});

// Time, traps, the pins' interrupt and core 1. Each program is built by the runtime and run on the model.
const built = async source => {
  const engine = await open(folder), reply = await engine.build({source: `.globl _start\n_start:\n${source}`, machine: 'pico2'});
  assert.ok(reply.ok, reply.out);
  return reply;
};
const TICK = `    li t0, 0x40108000
    li t1, 12
    sw t1, 0x40(t0)
    li t1, 1
    sw t1, 0x3c(t0)
`;
const COUNT = `    li t2, 2000
again:
    addi t2, t2, -1
    bnez t2, again
    li t0, 0xd0000000
    lw s0, 0x1b0(t0)
stop:
    j stop
`;

test('the tick: MTIME counts one tick each 12 cycles of clk_ref, and nothing without it', real, async () => {
  for (const [head, each] of [[TICK, 12 * 4], ['', 0]]) {
    const {image} = await built(head + COUNT), board = new Board(image);
    board.run(100000);
    assert.deepEqual(board.end, {idle: true});
    // The loop of 2000 rounds takes about 4000 cycles of clk_sys.
    assert.ok(board.cycles > 4000 && board.cycles < 4100, String(board.cycles));
    // The tick starts a few cycles in, so MTIME is one tick short at most.
    if (each) assert.ok(board.mtime >= Math.floor(board.cycles / each) - 1 && board.mtime <= board.cycles / each, String(board.mtime));
    else assert.equal(board.mtime, 0);
    assert.equal(board.x[8], each ? board.mtime : 0, 'the program read MTIME');
  }
});

const TIMER = `${TICK}    li t0, 0xd0000000
    sw zero, 0x1bc(t0)
    li t1, 100
    sw t1, 0x1b8(t0)
    la t1, handler
    csrw mtvec, t1
    li t1, 0x80
    csrw mie, t1
    li s0, 0
    csrsi mstatus, 8
sleep:
    wfi
    j sleep
.balign 4
handler:
    addi s0, s0, 1
    csrr s1, mcause
    csrr s2, mepc
    csrr s3, mstatus
    li t0, 0xd0000000
    lw t1, 0x1b8(t0)
    addi t1, t1, 100
    sw t1, 0x1b8(t0)
    li t2, 3
    bne s0, t2, back
    csrw mie, zero
back:
    mret
`;

test('MTIMECMP: the timer\u2019s interrupt traps to mtvec with mcause and mepc, and mret goes back with MIE on', real, async () => {
  const {image, code} = await built(TIMER), board = new Board(image);
  board.run(100000);
  // The third interrupt turns mie off, so the core sleeps for ever after it.
  assert.deepEqual(board.end, {idle: true});
  assert.ok(board.cores[0].asleep);
  const after = code.find(({text}) => text === 'wfi').address + 4;
  assert.deepEqual([board.x[8], board.x[9] >>> 0, board.x[18] >>> 0, board.x[19]], [3, 0x80000007, after, 0x1880]);
  assert.equal(board.cores[0].csr.mstatus & 8, 8, 'mret put MPIE back into MIE');
  assert.ok(board.mtime >= 300 && board.mtime < 310, String(board.mtime));
  assert.equal(board.cores[0].traps, 3);
  // Without bit 3 of mstatus the timer still wakes the wfi, but no trap comes.
  const off = new Board((await built(TIMER.replace('csrsi mstatus, 8', 'nop'))).image);
  off.run(20000);
  assert.equal(off.cores[0].traps, 0);
  assert.ok(off.mtime > 100);
  // A register that the chip has but the model leaves out stops the model even with a handler: no trap for it.
  const gap = new Board((await built(TIMER.replace('    addi s0, s0, 1\n', '    addi s0, s0, 1\n    li t0, 0xd0000000\n    lw t1, 0x8(t0)\n'))).image);
  gap.run(20000);
  assert.equal(gap.cores[0].traps, 1);
  assert.deepEqual(gap.end, {fault: 5});
  assert.match(gap.fault.words, /leaves out the register/);
});

const PRESS = `    li t0, 0x40038000
    li t1, 0x48
    sw t1, 0x40(t0)
    la t0, press
    csrw mtvec, t0
    li t0, 0x4002824c
    li t1, 1 << 30
    sw t1, 0(t0)
    li t1, 0x00200001
    csrs 0xbe0, t1
    li t1, 0x800
    csrs mie, t1
    li s0, 0
    csrsi mstatus, 8
sleep:
    wfi
    j sleep
.balign 4
press:
    addi s0, s0, 1
    csrr s1, mcause
    li t0, 0x40028234
    li t1, 1 << 30
    sw t1, 0(t0)
    mret
`;

test('IRQ 21: a fall of pin 15 interrupts through PROC0_INTE1, meiea and mie, and a store to INTR1 clears it', real, async () => {
  const {image} = await built(PRESS);
  // Two presses: the handler runs once for each fall, not for the rise.
  const board = new Board(image);
  board.waits = true;
  for (const [cycle, held] of [[5000, true], [10000, false], [15000, true], [20000, false]]) { board.run(100000, undefined, cycle); board.button = held; }
  board.run(100000, undefined, 30000);
  assert.equal(board.end, null);
  assert.deepEqual([board.x[8], board.x[9] >>> 0], [2, 0x8000000b]);
  assert.deepEqual([board.intr(1) >>> 28 & 0xf, board.cores[0].meiea[1]], [0b1010, 0x20], 'the rise stays caught, only the fall is enabled');
  // Without the store to INTR1 the interrupt comes again at once.
  const again = new Board((await built(PRESS.replace('sw t1, 0(t0)\n    mret', 'mret'))).image);
  again.waits = true;
  again.run(100000, undefined, 5000); again.button = true;
  again.run(1000, undefined, 6000);
  assert.ok(again.x[8] > 100, String(again.x[8]));
  // With MTIMECMP parked 2^32 ticks ahead, Step waits for the press instead of jumping on to the timer.
  const parked = new Board((await built(PRESS.replace('    li s0, 0\n', `${TICK}    li t0, 0xd0000000
    sw zero, 0x1bc(t0)
    li t1, -1
    sw t1, 0x1b8(t0)
    li t1, 0x80
    csrs mie, t1
    li s0, 0
`))).image);
  let said = 'ran';
  for (let n = 0; n < 100 && said === 'ran'; n++) said = parked.step(Infinity, true);
  assert.equal(said, 'asleep');
  assert.ok(parked.cycles < 1000, String(parked.cycles));
  parked.button = true;
  assert.equal(parked.step(Infinity, true), 'ran');
  assert.equal(parked.cores[0].trap?.cause, 11);
  // A timer alone with MTIMECMPH left at its reset value: no press can wake core 0, and Step ends the board.
  const never = new Board((await built(`${TICK}    li t0, 0xd0000000
    sw zero, 0x1b8(t0)
    li t1, 0x80
    csrs mie, t1
sleep:
    wfi
    j sleep
`)).image);
  said = 'ran';
  for (let n = 0; n < 100 && said === 'ran'; n++) said = never.step(Infinity, true);
  assert.deepEqual([said, never.end], ['end', {idle: true}]);
  assert.ok(never.cycles < 1000, String(never.cycles));
});

const CORE1 = `    li s0, 0
    la s1, words
next:
    slli t2, s0, 2
    add t2, s1, t2
    lw a0, 0(t2)
    li t0, 0xd0000000
    bnez a0, room
empty:
    lw t1, 0x50(t0)
    andi t1, t1, 1
    beqz t1, room
    lw t1, 0x58(t0)
    j empty
room:
    lw t1, 0x50(t0)
    andi t1, t1, 2
    beqz t1, room
    sw a0, 0x54(t0)
    slt x0, x0, x1
answer:
    lw t1, 0x50(t0)
    andi t1, t1, 1
    beqz t1, answer
    lw a1, 0x58(t0)
    addi s0, s0, 1
    bne a0, a1, wrong
    li t2, 6
    bne s0, t2, next
sleep:
    wfi
    j sleep
wrong:
    li s0, 0
    j next
.balign 4
core1:
    csrr s2, mhartid
    li s3, 0x12345
stay:
    j stay
.section .rodata
.balign 4
words:
    .word 0, 0, 1, core1, 0x20081000, core1
`;

test('core 1: the boot ROM\u2019s handshake 0, 0, 1, mtvec, sp, entry, each echoed, starts it with its registers', real, async () => {
  const board = new Board((await built(CORE1)).image);
  board.run(100000);
  const one = board.cores[1];
  assert.equal(one.rom, null);
  assert.deepEqual([one.x[18], one.x[19], one.x[2] >>> 0, one.csr.mtvec >>> 0 === one.x[8] >>> 0], [1, 0x12345, 0x20081000, true]);
  assert.equal(board.cores[0].x[8], 6, 'core 0 had each word back');
  // A 0 for mtvec is a 0 like any other, so the boot ROM starts again, and core 1 stays in it.
  const zero = new Board((await built(CORE1.replace('.word 0, 0, 1, core1,', '.word 0, 0, 1, 0,'))).image);
  zero.run(20000);
  assert.ok(zero.cores[1].rom);
  assert.notEqual(zero.cores[0].x[8], 6);
  // Core 1's boot ROM sleeps in h3.block before each read, so with no h3.unblock it never takes a word, and core 0 waits.
  const asleep = new Board((await built(CORE1.replace('    slt x0, x0, x1\n', ''))).image);
  asleep.run(20000);
  assert.deepEqual(asleep.cores[1].rom, {stage: 0, words: []});
  assert.equal(asleep.cores[0].x[8], 0);
  // An h3.unblock before the store lets core 1 through only once, before the word is there, so it sleeps again.
  const early = new Board((await built(CORE1.replace('    sw a0, 0x54(t0)\n    slt x0, x0, x1\n', '    slt x0, x0, x1\n    sw a0, 0x54(t0)\n'))).image);
  early.run(20000);
  assert.ok(early.cores[1].rom);
});

test('a board held in reset, as after the power comes on: its pins work only once a program lets both parts go', async () => {
  const {whyDark} = await import('../src/board.mjs');
  const board = new Board(image([0x0000006f]));
  board.hold();
  assert.equal(board.load(0x40020000, 4) & 0x240, 0x240, 'RESET holds both');
  assert.throws(() => board.device(0x400280cc, 4, 5), /held in reset/);
  assert.equal(whyDark(board.pin(25), 0, true), 'IO_BANK0 or PADS_BANK0 is still held in reset');
  assert.equal(whyDark(board.pin(25), 0), 'the set-up has not got it ready yet');
  board.device(0x40023000, 4, 0x240); board.steps += 10;
  assert.equal(whyDark(board.pin(25), 0, true), 'pin 25 has the function 31, not 5 for SIO');
  board.device(0x400280cc, 4, 5);
  assert.equal(whyDark(board.pin(25), 0, true), 'the pad of pin 25 is still cut off by ISO');
  board.device(0x4003b068, 4, ISO);
  assert.equal(whyDark(board.pin(25), 0, true), 'pin 25 is not an output, because its bit in GPIO_OE is 0');
  board.device(0xd0000038, 4, 1 << 25);
  assert.equal(whyDark(board.pin(25), 0, true), 'the program hasn\u2019t switched it on yet');
  // A check item with `held` starts its board so.
  const done = trial(image([0x0000006f]), {held: true});
  assert.equal(done.board.reset, true);
});
