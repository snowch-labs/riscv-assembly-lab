// SPDX-License-Identifier: MIT
// What the table of instructions says: the address, the number and the words of each instruction.
// With RISCV_RELEASE the instructions come from the real runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instructions, size} from '../src/instructions.mjs';
import {buildHelp} from '../src/messages.mjs';
import {open} from './runtime.mjs';

const short = rows => rows.map(({address, number, text}) => [address, number, text]);
const at = (address, word, text, line = 1) => ({address, line, word, text});

test('words as the lessons write them', () => {
  const code = [at(65768, 0x00500293, 'addi t0,zero,5'), at(65772, 0x00c0006f, 'jal zero,100f4 <done>'), at(65776, 0x4143d393, 'srai t2,t2,0x14'), at(65780, 0x00033283, 'ld t0,0(t1)'), at(65784, 0x73, 'ecall')];
  assert.deepEqual(short(instructions(code)), [[65768, '0x00500293', 'addi t0, x0, 5'], [65772, '0x00c0006f', 'jal x0, done'], [65776, '0x4143d393', 'srai t2, t2, 20'], [65780, '0x00033283', 'ld t0, 0(t1)'], [65784, '0x00000073', 'ecall']]);
  assert.deepEqual(instructions([at(1, 1, 'ecall', 7)])[0].line, 7);
});

test('a jump shows its label, or how far it goes', () => {
  const back = at(65780, 0xfe629ce3, 'bne t0,t1,100ec <loop>'), inside = at(65780, 0, 'beq t0,zero,10100 <loop+0x14>');
  assert.equal(instructions([back])[0].text, 'bne t0, t1, loop');
  assert.equal(instructions([back], true)[0].text, 'bne t0, t1, .-8');
  // A place without a label has only a distance.
  assert.equal(instructions([inside])[0].text, 'beq t0, x0, .+12');
});

test('data has only its number, and an instruction of 2 bytes has four digits', () => {
  assert.deepEqual(short(instructions([at(4, 0x628e, '.insn 2,0x628e'), at(6, 0, '.word 0x0'), at(10, 0x73, 'ecall')])), [[4, '0x628e', 'only a number'], [6, '0x00000000', 'only a number'], [10, '0x00000073', 'ecall']]);
});

test('a short instruction in the last row has four digits, and the filling after the last one is no row', () => {
  // As rc.4 lists a program with .option rvc: the last 2 bytes are the linker's filling, with the line of ecall.
  const code = [at(65712, 0x4295, 'c.li t0,5', 5), at(65714, 0x0285, 'c.addi t0,1', 6), at(65716, 0x73, 'ecall', 12), at(65720, 0x0001, 'c.addi zero,0', 12)];
  assert.deepEqual(short(instructions(code)), [[65712, '0x4295', 'c.li t0, 5'], [65714, '0x0285', 'c.addi t0, 1'], [65716, '0x00000073', 'ecall']]);
  assert.equal(size(code), 8);
  // A function of 2 bytes at the end, as `c.jr ra`, still has four digits.
  assert.deepEqual(short(instructions([at(4, 0x73, 'ecall', 1), at(8, 0x8082, 'c.jr ra', 3)])), [[4, '0x00000073', 'ecall'], [8, '0x8082', 'c.jr ra']]);
  assert.equal(size([at(4, 0x73, 'ecall', 1), at(8, 0x8082, 'c.jr ra', 3)]), 6);
  // Data after the last instruction keeps its 4 bytes.
  assert.deepEqual(short(instructions([at(4, 0x73, 'ecall', 1), at(8, 0, '.word 0x0', 2)])), [[4, '0x00000073', 'ecall'], [8, '0x00000000', 'only a number']]);
});

test('the words for an instruction of a group that no line allows', () => {
  const said = (line, op) => buildHelp(`.text\n${line}\n`, {stage: 'assemble', messages: [{line: 2, kind: 'error', text: `unrecognized opcode \`${line.trim()}', ${op}`}], out: ''}).text;
  assert.equal(said('    cpop t1, t0', "extension `zbb' required"), 'The assembler knows `cpop` but it belongs to the group Zbb, and no line above it lets the assembler use that group.');
  assert.match(said('    c.li t0, 5', "extension `c' or `zca' required"), /^The assembler knows `c\.li` as an instruction of 2 bytes\./);
});

test('the list of a real program', {skip: !process.env.RISCV_RELEASE && 'needs RISCV_RELEASE'}, async () => {
  const engine = await open(process.env.RISCV_RELEASE);
  try {
    const reply = await engine.build({source: `.text\n.globl _start\n_start:\n    li t0, 5\nagain:\n    mv t1, t0\n    neg t2, t1\n    srai t2, t2, 20\n    beq t0, x0, done\n    bne t0, t1, again\n    j done\n    .insn 0x006283b3\n    .word 0\ndone:\n    ecall\n` });
    assert.equal(reply.ok, true);
    const words = form => instructions(reply.code, form).map(({text}) => text);
    assert.deepEqual(words(), ['addi t0, x0, 5', 'addi t1, t0, 0', 'sub t2, x0, t1', 'srai t2, t2, 20', 'beq t0, x0, done', 'bne t0, t1, again', 'jal x0, done', 'add t2, t0, t1', 'only a number', 'ecall']);
    assert.deepEqual(words(true).slice(4, 7), ['beq t0, x0, .+20', 'bne t0, t1, .-16', 'jal x0, .+12']);
    const rows = instructions(reply.code);
    assert.ok(rows.every(({address}, i) => address === rows[0].address + 4 * i));
    assert.equal(rows[7].line, 12);
    // With .option rvc: rows of four digits, and no row for the filling after ecall.
    const short = await engine.build({source: '.option rvc\n.text\n.globl _start\n_start:\n    li t0, 5\n    addi t0, t0, 1\n    add t1, t0, t0\n    li a0, 0\n    li a7, 93\n    ecall\n'});
    assert.equal(short.ok, true);
    assert.deepEqual(instructions(short.code).map(({number}) => number.length), [6, 6, 10, 6, 10, 10]);
    assert.equal(size(short.code), 18);
  } finally { await engine.close?.(); }
});
