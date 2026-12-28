// SPDX-License-Identifier: MIT
// Numbers that the page shows as recorded on a processor with Zbb, which the processor of the page does not
// have. They come from QEMU 8.2.2, and this test runs the same programs there again. It needs qemu-riscv64 and
// the RISC-V binutils (on Ubuntu: qemu-user and binutils-riscv64-linux-gnu), and is skipped without them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {CALLS, trial} from '../content/manuals.mjs';
import {COURSE} from '../content/course.mjs';
import {ENDING} from '../content/system.mjs';
import {REGISTER} from '../src/check.mjs';

const has = name => { try { execFileSync('which', [name], {stdio: 'ignore'}); return true; } catch { return false; } };
const ready = has('qemu-riscv64') && has('riscv64-linux-gnu-as') && has('riscv64-linux-gnu-ld');
// The options of the recording, as the lesson shows them.
const QEMU = ['-cpu', 'rv64,zbb=true', '-one-insn-per-tb', '-d', 'cpu', '-D', 'log'];
const skip = ready ? false : 'needs qemu-riscv64 and riscv64-linux-gnu-as';

// The registers when the program asks to exit, read from QEMU's log of each instruction.
function registers(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recorded-'));
  try {
    fs.writeFileSync(path.join(dir, 'program.s'), source);
    // The same options as the runtime's assembler.
    execFileSync('riscv64-linux-gnu-as', ['-march=rv64g', '-mabi=lp64d', '-mno-relax', '-o', 'program.o', 'program.s'], {cwd: dir});
    execFileSync('riscv64-linux-gnu-ld', ['-o', 'program', 'program.o'], {cwd: dir});
    execFileSync('qemu-riscv64', [...QEMU, './program'], {cwd: dir});
    const regs = {};
    for (const [, n, value] of fs.readFileSync(path.join(dir, 'log'), 'utf8').matchAll(/\bx(\d+)\/\w+\s+([0-9a-f]{16})/g)) regs[n] = BigInt.asIntN(64, BigInt('0x' + value));
    return regs;
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
}

test('Manuals: what a recorded entry gives, on QEMU with Zbb', {skip}, () => {
  for (const call of CALLS.filter(({recorded}) => recorded)) {
    const regs = registers(trial(call));
    for (const [name, value] of Object.entries(call.gives)) assert.equal(regs[REGISTER[name]], BigInt(value), `${call.id}: ${name}`);
  }
});

test('the table "Recorded on a processor with Zbb", on QEMU', {skip}, () => {
  const lesson = COURSE.chapters.flatMap(({lessons}) => lessons).find(({id}) => id === 'count-bits');
  const head = lesson.why.findIndex(item => item.head === 'Recorded on a processor with Zbb'), {table} = lesson.why.slice(head).find(item => item.table);
  const number = Number(/\d+$/.exec(table.head[2])[0]);
  assert.equal(table.rows.length, 3);
  // The page shows the command that made the recording.
  const shown = lesson.why.find(item => item.code?.startsWith('qemu-riscv64'))?.code.replace(/\\\n\s*/g, '');
  assert.equal(shown, `qemu-riscv64 ${QEMU.join(' ')} ./program`);
  for (const [code, , value] of table.rows) {
    const line = `${code.replaceAll('`', '')} t1, t0`;
    const regs = registers(`.option arch, +zbb\n.text\n.globl _start\n_start:\n    li t0, ${number}\n    ${line}\n${ENDING}`);
    assert.equal(regs[REGISTER.t1], BigInt(value), line);
  }
});
