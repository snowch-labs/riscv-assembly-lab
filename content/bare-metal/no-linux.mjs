// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';
import {MACHINE_MAP} from '../pictures.mjs';

export default {
  id: 'no-linux',
  title: 'No Linux to ask',
  objective: 'Send a letter to the screen with a store, and turn the machine off.',
  intro: [
    'Every program so far asked Linux to print, with an `ecall` instruction. This machine has no Linux, so nothing answers an `ecall` here.',
    'The machine has a serial port, which sends bytes to your screen. Its address is 0x10000000. A byte that the program stores at that address is sent.',
    MACHINE_MAP,
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    li t0, 0x10000000
    li t1, 72
    sb t1, 0(t0)
${OFF}#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t0', 't1'],
  hex: true,
  question: {
    file: 'main.s', line: 6, until: 'end',
    text: 'The number 72 is the letter H. What does Output show when the program has run?',
    choices: [
      {value: 'A', label: 'H', right: true,
        head: 'You chose A. Your guess is right.',
        text: 'The store puts the byte 72 at the address of the serial port, and the port sends it to your screen as the letter H.'},
      {value: 'B', label: '72',
        mistake: 'A store prints the number in the register',
        head: 'You chose B, but Output shows H.',
        text: 'The serial port sends the byte as it is. The byte 72 is the letter H, as in a text.'},
      {value: 'C', label: 'Nothing, because no `ecall` asks for it',
        mistake: 'Only a system call can print',
        head: 'You chose C, but Output shows H.',
        text: 'Here a store is enough. The address 0x10000000 is not memory but the serial port, and the port sends what it gets.'},
    ],
    none: {head: 'Output shows H, as in A.', text: 'The store puts the byte 72 at the address of the serial port, and the port sends it to your screen.'},
  },
  run: 'Choose Run. The page shows the registers in hexadecimal, and Output shows what the serial port sent.',
  follow: 'Choose Step until the program ends. Watch Output when line 6 runs.',
  why: [
    'Line 6 stores one byte at the address in `t0` there. That address belongs to the serial port, so the byte goes to your screen, and Output shows H.',
    'A device that a program reaches with loads and stores at an address is called memory-mapped. Here the port sits at 0x10000000.',
    {head: 'The last three lines'},
    'With no Linux, no `ecall` can end the program. This machine has a test device at 0x100000. Storing the number 0x5555 there turns the machine off.',
    'The file `link.ld` puts the code at 0x80000000, where this machine has its memory. The next lesson shows why.',
    'QEMU, a well-known emulator, has the same devices at the same addresses in its machine `virt` here. So this program also runs there.',
  ],
  tries: ['Change 72 on line 5 to 105. Then run again. Which letter does Output show now?'],
  takeaway: 'Without Linux a program talks to a device by loading and storing at its address. A byte stored at 0x10000000 goes out through the serial port.',
  fix: {
    goal: ['The program should send two letters, but the second one does not arrive. Output should show exactly this:', {code: 'OK'}],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li t0, 0x10000000
    li t1, 79
    sb t1, 0(t0)
    li t1, 75
    sb t1, 1(t0)
${OFF}#file link.ld
${SCRIPT}`,
    registers: ['t0', 't1'],
    expect: {out: 'OK'},
    again: [{name: 'letters', register: 't1', from: 75, to: 33, expect: {out: 'O!'}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'output', out: '^O$', source: String.raw`sb\s+t1\s*,\s*1\s*\(\s*t0\s*\)`, text: 'The second store goes to 0x10000001, one byte after the port\u2019s address. That byte is another part of the port, and it sends nothing. Where does the first store go?',
        more: 'Store the K at 0(t0), as the O.'},
      {phase: 'output', out: '^OO$', text: 'Now both stores send a letter, but the second one sends the first letter again. Look at which number is in `t1` before the second store.'},
      {phase: 'crash', text: 'The machine stopped at a fault. Its words say which line. Keep the address 0x10000000 in `t0` as it is, and change only the second store.'},
      FAULTS.at(-1),
    ],
    general: 'Every byte for the screen goes to the same address, 0x10000000. Compare the two stores. Output should show exactly this:',
    solution: {change: [['sb t1, 1(t0)', 'sb t1, 0(t0)']], why: 'The serial port sends each byte that is stored at its one address, 0x10000000.'},
    pass: 'Both letters now go to the address of the serial port, one after the other. The page also tried another second letter.',
  },
};
