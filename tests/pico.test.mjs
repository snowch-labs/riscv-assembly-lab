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
  board.steps += 3;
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
    board.device(0x40023000, 4, 0x240); board.steps += 3;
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
  board.device(0x40023000, 4, 0x240); board.steps += 3;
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
  board.device(0x40023000, 4, 0x240); board.steps += 3;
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
  // CPUID reads 0, as on core 0. The flash reads the same through 0x14000000, without the cache.
  assert.deepEqual([board.load(0xd0000000, 4), board.load(0x14000000, 4), board.load(0x10000000, 4)], [0, 0x100002b7, 0x100002b7]);
  // A part that the model leaves out says so. An address with no part of the RP2350 there says nothing of the kind.
  for (const [address, words] of [[0x40108000, /in a part of the chip that this model/], [0x4030b000, undefined], [0x4300b000, undefined], [0xd000001c, /in SIO, but this model/], [0x400281c0, /^This address is in IO_BANK0, but IO_BANK0 has no register there\.$/],
    [0xd0000080, /in SIO, but this model/], [0x4003b324, /^This address is in PADS_BANK0, but PADS_BANK0 has no register there\.$/], [0x40028200, /in IO_BANK0, but this model/], [0xd0020018, /in SIO, but this model/]]) {
    const one = new Board(image([0x0000006f]));
    assert.throws(() => one.device(address, 4, 1), error => (words ? words.test(error.words) : error.words === undefined) && error.cause === 7, address.toString(16));
  }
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
