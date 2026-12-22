// SPDX-License-Identifier: MIT
// What learners may write, and what each must lead to. programs.test.mjs runs all of
// it on the real runtime.
//
//   example  what the lesson's program does: regs, out, status, and the lines that
//            Step reports, in order
//   tries    each "Try it", as a change to the example, and what it does
//   fault    what the program to mend does before it is mended
//   right    changes to that program that must pass
//   wrong    [change, some words of the hint they must get]
//
// A change is a list of [old text, new text].
import practice from '../content/chapter-1/practice.mjs';

const EMPTY = practice.fix.program;
const COLOURS = String.raw`Red Green Blue\n`;
const S = String.raw;
const HI = 'Hi from RISC-V!\n';
const YOURS = '# Your code here';
const OLD_START = ['\n_start:\n', '\n'];

export const ATTEMPTS = {
  '1.1': {
    example: {out: HI, status: 0},
    tries: [{change: [['Hi from RISC-V!', 'Hi from Ada!']], out: 'Hi from Ada!\n', status: 0}],
    fault: {out: 'Hi from\nRISC-V!\n', status: 0, hint: 'still shows two lines'},
    right: [
      [[S`from\nRISC`, 'from RISC']],
      [[S`from\nRISC-V!\n`, 'from RISC-V!']],
      [[S`"Hi from\nRISC-V!\n"`, S`"Hi from " , "RISC-V!\n"`]],
      // Number 2 reaches Output too, as it does on Linux.
      [[S`from\nRISC`, 'from RISC'], ['li a0, 1', 'li a0, 2']],
      // The assembler drops a backslash that it does not know, so this shows the goal.
      [[S`from\nRISC`, S`from \RISC`]],
      [[S`.ascii "Hi from\nRISC-V!\n"`, S`.ascii "Hi from "` + '\n' + S`    .ascii "RISC-V!\n"`]],
    ],
    wrong: [
      [[[S`from\nRISC`, 'fromRISC']], 'space between the two words'],
      [[[S`from\nRISC`, 'fromnRISC']], 'One letter is left over'],
      [[[S`from\nRISC`, 'from nRISC']], 'One letter is left over'],
      [[[S`from\nRISC`, S`from\RISC`]], 'space between the two words'],
      [[[S`from\nRISC`, 'from  RISC']], 'Look at the spaces'],
      [[[S`from\nRISC`, S`from\n RISC`]], 'still shows two lines'],
      [[[S`from\nRISC`, S`from \nRISC`]], 'still shows two lines'],
      [[[S`"Hi from\nRISC-V!\n"`, '""']], 'Nothing showed'],
      [[[S`from\nRISC`, 'from RISC'], ['li a0, 1', 'li a0, 3']], 'Are the other lines as they were'],
      [[[S`from\nRISC`, 'from RISC'], ['li a2, length', 'li a2, 4']], 'Only the text on line 4'],
      [[[S`from\nRISC-V!`, 'from RISCV']], 'Only the text on line 4'],
      [[[S`RISC-V!\n"`, S`RISC-V!\n`]], 'One quotation mark is missing'],
      [[['"Hi from', 'Hi from']], 'One quotation mark is missing'],
      [[['"Hi from', '\u201cHi from'], [S`!\n"`, S`!\n\u201d`]], 'only looks like a quotation mark'],
      [[['.globl _start\n', '']], 'cannot find it'],
    ],
  },
  '1.2': {
    example: {regs: {t0: 3, t1: 4, t2: 5}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['x0, 4', 'x0, 9']], regs: {t0: 3, t1: 9, t2: 10}, status: 0}],
    fault: {regs: {t0: 3, t1: 7, t2: 8}, status: 0, hint: 'worked out 3 + 4'},
    right: [
      [['t1, t0, 4', 't1, x0, 4']],
      [['t1, t0, 4', 't1, zero, 4']],
      [['addi t1, t0, 4', 'li t1, 4']],
      [['addi t1, t0, 4', 'li t5, 4\n    mv t1, t5']],
      [['addi t1, t0, 4', 'li t5, 4\n    mv t1, t5'], ['t2, t1, 1', 't2, t5, 1']],
      [['    addi t0, x0, 3\n    addi t1, t0, 4\n', '    addi t1, x0, 4\n    addi t0, x0, 3\n']],
    ],
    wrong: [
      [[['t1, t0, 4', 't1, t0, 1']], 'only while `t0` holds 3'],
      [[['t1, t0, 4', 't1, x0, 4'], ['t2, t1, 1', 't2, x0, 5']], 'does not use `t1` for the answer'],
      [[['t1, t0, 4', 't1, x0, 4'], ['t2, t1, 1', 't2, t0, 2']], 'not for the right reason'],
      [[['t0, x0, 3', 't0, x0, 0']], 'has to go on putting 3'],
      [[['t1, t0, 4', 't1, x0, 4'], ['t2, t1, 1', 't2, t0, 1']], 'The first two are right'],
      [[['t1, t0, 4', 't1, t2, 4']], 'holds 0 before the program'],
      [[['t1, t0, 4', 't0, x0, 4']], 'After line 6'],
      [[['t1, t0, 4', 't1, x0, 3']], 'After line 6'],
      [[['t1, t0, 4', 't1, xo, 4']], 'with a zero'],
      [[['li a7, 93', 'li a7, 9']], 'three lines'],
      [[['li a0, 0', 'li a0, 1']], 'three lines'],
      [[['li a0, 0\n', 'li a0, 0\nagain:\n    j again\n']], 'did not end'],
    ],
  },
  '1.3': {
    example: {regs: {t0: 4097}, out: '', status: 0, lines: [5, 5, 8, 9, 10]},
    tries: [
      {change: [['4097', '2047']], regs: {t0: 2047}, status: 0, lines: [5, 8, 9, 10]},
      {change: [['4097', '2048']], regs: {t0: 2048}, status: 0, lines: [5, 5, 8, 9, 10]},
    ],
    fault: {build: true, hint: 'too small for this number'},
    right: [
      [['addi t0, x0, 4097', 'li t0, 4097']],
      [['addi t0, x0, 4097', 'li t0, 0x1001']],
      [['addi t0, x0, 4097', 'lui t0, 1\n    addi t0, t0, 1']],
      [['addi t0, x0, 4097', 'addi t0, x0, 2047\n    addi t0, t0, 2047\n    addi t0, t0, 3']],
    ],
    wrong: [
      [[['4097', '2047']], 'accepts 2047'],
      [[['4097', '4096']], 'too small for this number'],
      [[['addi t0, x0, 4097', 'li t0, 4096']], 'Now `t0` holds 4096'],
      [[['addi t0, x0, 4097', 'lui t0, 1']], 'Now `t0` holds 4096'],
      [[['addi t0, x0, 4097', 'lui t0, 4097']], 'steps of 4096'],
      [[['addi t0, x0, 4097', 'addi t0, x0, 1']], 'Look at how the example loaded it'],
      [[['addi t0, x0, 4097', 'lui t0, 1\n    addi t0, x0, 1']], 'the 4096 is lost'],
      [[['addi t0, x0, 4097', 'li t0 4097']], 'Put a comma between them'],
      [[['addi t0, x0, 4097', 'addi t0, t0, 2047\n    addi t0, t0, 2047\n    addi t0, t0, 3']], 'holds 0 before the program'],
    ],
  },
  '1.4': {
    example: {out: HI, status: 0, first: 11},
    tries: [{change: [['\n_start:\n', '\n    li a0, 5\n_start:\n']], out: HI, status: 0, first: 12, never: 9}],
    fault: {out: '', status: 0, hint: 'did not all run'},
    right: [
      [OLD_START, ['.globl _start\n', '.globl _start\n_start:\n']],
      [OLD_START, ['    li a0, 1\n', '_start:\n    li a0, 1\n']],
      [OLD_START, ['.globl _start\n', '_start:\n.globl _start\n']],
      // Before the first .section line the assembler collects instructions already.
      [OLD_START, ['# The message\n', '# The message\n_start:\n']],
      [['\n_start:\n', '\n    j end\n\n_start:\n    j show\nend:\n'], ['.globl _start\n', '.globl _start\nshow:\n']],
    ],
    wrong: [
      [[['.globl _start\n', '.globl _start\n_start:\n']], 'there twice'],
      [[OLD_START], 'is gone'],
      [[['\n_start:\n', '\nstart:\n']], 'is gone'],
      [[OLD_START, ['    la a1, message\n', '    la a1, message\n_start:\n']], 'did not all run'],
      [[OLD_START, ['message:\n', '_start:\nmessage:\n']], 'began where there are no instructions'],
      [[['\n_start:\n', '\n_start\n']], 'A label ends with a colon'],
      [[['.globl _start\n', '']], 'cannot find it'],
    ],
  },
  '1.5': {
    example: {regs: {t0: 7, t1: 5, t2: 12}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['t2, t0, t1', 't2, t0, t0']], regs: {t0: 7, t1: 5, t2: 14}, status: 0}],
    fault: {regs: {t0: 5, t1: 5, t2: 0}, status: 0, hint: 'changed `t0` because it is named first'},
    right: [
      [['t0, t1, t2', 't2, t0, t1']],
      [['t0, t1, t2', 't2, t1, t0']],
      [['add t0, t1, t2', 'mv t2, t0\n    add t2, t2, t1']],
      [['li t0, 7', 'li t5, 7\n    mv t0, t5'], ['add t0, t1, t2', 'add t2, t5, t1']],
    ],
    wrong: [
      [[['t0, t1, t2', 't1, t0, t2']], 'should only be read has changed'],
      [[['t0, t1, t2', 't0, t0, t1']], 'should only be read has changed'],
      [[['t0, t1, t2', 't2, t0, t0']], '14 is 7 + 7'],
      [[['t0, t1, t2', 't2, t1, t1']], '10 is 5 + 5'],
      [[['add t0, t1, t2', 'li t2, 12']], 'right for 7 and 5 only'],
      [[['add t0, t1, t2', 'addi t2, t0, 5']], 'put 6 in `t1`'],
      [[['add t0, t1, t2', 'addi t2, t1, 7']], 'put 19 in `t0`'],
      [[['add t0, t1, t2', 'add t2, t0']], 'three registers'],
      [[['add t0, t1, t2', '# nothing']], 'gets the sum'],
      [[['add t0, t1, t2', 'add t2, t2, t0\n    add t2, t2, t1']], 'holds 0 before the program'],
    ],
  },
  '1.6': {
    example: {regs: {t2: 12, a0: 0, a7: 93}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['li a0, 0', 'li a0, 3']], regs: {t2: 12}, status: 3}],
    fault: {crash: true, hint: 'ran on past its last line'},
    right: [
      [['li a7, 93\n', 'li a7, 93\n    ecall\n']],
      [['    li a0, 0\n    li a7, 93\n', '    li a7, 93\n    li a0, 0\n    ecall\n']],
      [['    li a0, 0\n    li a7, 93\n', '    mv a0, x0\n    addi a7, x0, 93\n    ecall\n']],
    ],
    wrong: [
      [[['    li a7, 93\n', '    ecall\n    li a7, 93\n']], 'came too early'],
      [[['li a7, 93\n', 'li a7, 92\n    ecall\n']], 'Compare `a7`'],
      [[['    li a0, 0\n    li a7, 93\n', '    li a0, 0\n    ecall\n']], 'Compare `a7`'],
      [[['li a7, 93\n', 'li a7, 93\n    # ecall\n']], 'ran on past its last line'],
      [[['li a0, 0', 'li a0, 1'], ['li a7, 93\n', 'li a7, 93\n    ecall\n']], 'exit status is not 0'],
      [[['    li a0, 0\n    li a7, 93\n', '    li a7, 93\n    li a0, 12\n    ecall\n']], 'exit status is not 0'],
      [[['add t2, t0, t1\n', '\n'], ['li a7, 93\n', 'li a7, 93\n    ecall\n']], 'as line 7 worked out'],
      [[['add t2, t0, t1', 'li t2, 12'], ['li a7, 93\n', 'li a7, 93\n    ecall\n']], 'come from line 7'],
      [[['li a7, 93\n', 'li a7, 93\n    ecal\n']], 'does not know `ecal`'],
      [[['    li a0, 0\n', ''], ['li a7, 93\n', 'li a7, 93\n    ecall\n']], 'holds 0 before the program'],
    ],
  },
  '1.7': {
    example: {regs: {t0: 7, t1: 5, t2: 21, t3: 9}, out: '', status: 0, lines: [5, 6, 7, 8, 9, 12, 13, 14]},
    tries: [{change: [['t2, t2, t3\n', 't2, t2, t3\n    li t4, 4\n    add t2, t2, t4\n']], regs: {t2: 25}, status: 0}],
    fault: {regs: {t0: 7, t1: 5, t2: 16, t3: 9}, status: 0, hint: 'which is 7 + 9'},
    right: [
      [['t2, t0, t3', 't2, t2, t3']],
      [['t2, t0, t3', 't2, t3, t2']],
      [['t2, t0, t1', 't2, t1, t3'], ['t2, t0, t3', 't2, t2, t0']],
      [['t2, t0, t1', 't4, t0, t1'], ['t2, t0, t3', 't2, t4, t3']],
    ],
    wrong: [
      [[['add t2, t0, t3', 'add t0, t0, t3']], 'One of the three numbers has changed'],
      [[['add t2, t0, t3', 'add t3, t2, t3']], 'One of the three numbers has changed'],
      [[['t2, t0, t3', 't2, t1, t3']], 'which is 5 + 9'],
      [[['t2, t0, t3', 't2, t2, t2']], '12 + 12'],
      [[['add t2, t0, t3', '# nothing']], 'The total is 12'],
      [[['add t2, t0, t3', 'li t2, 21']], 'right for these three numbers only'],
      [[['add t2, t0, t3', 'addi t2, t2, 9']], 'put 100 in `t3`'],
      [[['add t2, t0, t3', 'addi t2, t0, 14']], 'whatever they hold'],
      [[['add t2, t0, t1', 'add t2, t2, t0\n    add t2, t2, t1'], ['t2, t0, t3', 't2, t2, t3']], 'holds 0 before the program'],
      [[['add t2, t0, t3', 'add t2, t0, t1, t3']], 'too much here'],
    ],
  },
  '1.task': {
    fault: {regs: {t0: 8, t1: 5, t2: 0}, status: 0, hint: 'Nothing is in `t2` yet'},
    right: [
      [[YOURS, 'add t2, t0, t1\n    add t2, t2, t0\n    add t2, t2, t1']],
      [[YOURS, 'add t2, t0, t1\n    add t2, t2, t2']],
      [[YOURS, 'add t3, t0, t0\n    add t4, t1, t1\n    add t2, t3, t4']],
      [[YOURS, 'li t2, 0\n    add t2, t2, t0\n    add t2, t2, t1\n    add t2, t2, t0\n    add t2, t2, t1']],
      [[YOURS, 'add t2, t0, t1\n    slli t2, t2, 1']],
    ],
    wrong: [
      [[[YOURS, 'add t2, t0, t1']], 'Halfway round'],
      [[[YOURS, 'add t2, t0, t0\n    add t2, t2, t1']], 'One short side is missing'],
      [[[YOURS, 'add t2, t1, t1\n    add t2, t2, t0']], 'One long side is missing'],
      [[[YOURS, 'mul t2, t0, t1']], 'size of the ground inside'],
      [[[YOURS, 'add t0, t0, t0\n    add t1, t1, t1\n    add t2, t0, t1']], 'One of the two sides has changed'],
      [[[YOURS, 'li t2, 26']], 'right for this garden only'],
      [[[YOURS, 'addi t2, t0, 18']], 'right for this garden only'],
      [[[YOURS, 'add t2, t0, t0\n    addi t2, t2, 10']], 'tried another garden'],
      [[[YOURS, 'add t2, t2, t0\n    add t2, t2, t1\n    add t2, t2, t0\n    add t2, t2, t1']], 'only if `t2` holds 0'],
      [[[YOURS, 'add t2, t0, t0']], 'one side at a time'],
      [[[YOURS, 'add t2 t0 t1']], 'Put a comma between them'],
      [[[YOURS, 'add T2, t0, t1']], 'small letters'],
      [[[YOURS, 'add t2, t0, t1\n    addi t2, t2, t0']], 'a register where the number should be'],
      [[[YOURS, '\u2212']], 'only looks like a minus sign'],
    ],
  },
  '1.practice': {
    fault: {build: true, hint: 'where the program begins'},
    right: [
      [[EMPTY, practice.answer]],
      [[EMPTY, practice.answer.replace('.text\n', '')]],
      [[EMPTY, practice.answer.replace('li t0, 30', 'addi t0, x0, 30')]],
    ],
    wrong: [
      [[[EMPTY, practice.answer.slice(0, practice.answer.indexOf('    # End'))]], 'ran past its last line'],
      [[[EMPTY, practice.answer.replace(/li a7, \d+/, 'li a7, 1000')]], 'compare them with lesson 1.6'],
      [[[EMPTY, practice.answer.replace('li a0, 0', 'li a0, 21')]], 'exit status is not 0'],
      [[[EMPTY, practice.answer.replace(/    add .*\n/g, '')]], 'Nothing is in `t2` yet'],
      [[[EMPTY, practice.answer.replace('li t3, 8', 'li t2, 8')]], 'not where it should be'],
      [[[EMPTY, practice.answer.replace('t2, t2, t3', 't2, t0, t3')]], 'goes on from the last answer'],
      [[[EMPTY, practice.answer.replace(/    add .*\n/, '').replace(/add t2.*/, 'li t2, 50')]], 'these three numbers only'],
      [[[EMPTY, practice.answer.replace('.globl _start\n', '')]], 'cannot find it'],
    ],
  },
  'play.lines': {
    fault: {out: 'Red Green Blue\n', status: 0, hint: 'It still shows one line'},
    right: [
      [[COLOURS, String.raw`Red\nGreen\nBlue\n`]],
      [[COLOURS, String.raw`Red\nGreen\nBlue`]],
    ],
    wrong: [
      [[[COLOURS, String.raw`Red\n Green\n Blue\n`]], 'an extra space'],
      [[[COLOURS, String.raw`Red \nGreen \nBlue\n`]], 'an extra space'],
      [[[COLOURS, String.raw`Red\n\nGreen\n\nBlue\n`]], 'There is an empty line'],
      [[[COLOURS, String.raw`Red\nGreen\nBlue\n\n`]], 'There is an empty line'],
      [[[COLOURS, String.raw`Red\nGreen Blue\n`]], 'That is two lines'],
      [[[COLOURS, String.raw`red\ngreen\nblue\n`]], 'Capital letters count'],
      [[[COLOURS, 'Red/nGreen/nBlue/n']], 'Compare Output with the goal'],
      [[[COLOURS, '']], 'Nothing showed'],
    ],
  },
  'play.bill': {
    fault: {regs: {t0: 4, t1: 10, t3: 10, t2: 14}, status: 0, hint: 'One price has changed'},
    right: [
      [['add t1, t0, t1', 'add t2, t0, t1'], ['add t2, t0, t3', 'add t2, t2, t3']],
      [['add t1, t0, t1', 'add t4, t0, t1'], ['add t2, t0, t3', 'add t2, t4, t3']],
      [['add t1, t0, t1', 'li t2, 0\n    add t2, t2, t0\n    add t2, t2, t1'], ['add t2, t0, t3', 'add t2, t2, t3']],
    ],
    wrong: [
      [[['add t2, t0, t3', 'add t2, t1, t3']], 'the price in `t1` is lost'],
      [[['add t1, t0, t1', 'add t0, t0, t1']], 'One of the three prices has changed'],
      [[['add t1, t0, t1', 'add t2, t0, t1']], 'the second price is missing'],
      [[['add t1, t0, t1', 'add t2, t0, t1'], ['add t2, t0, t3', 'add t2, t1, t3']], 'the first price is missing'],
      [[['    add t1, t0, t1\n', ''], ['add t2, t0, t3', 'add t2, t2, t3']], 'part of the bill is missing'],
      [[['add t1, t0, t1', 'add t2, t2, t0\n    add t2, t2, t1'], ['add t2, t0, t3', 'add t2, t2, t3']], 'only if `t2` holds 0'],
      [[['add t1, t0, t1', 'li t2, 10'], ['add t2, t0, t3', 'add t2, t2, t3']], 'right for these prices only'],
      [[['add t1, t0, t1', 'add t2, t0, t1'], ['add t2, t0, t3', 'add t2, t2, t2\n    add t2, t2, t3']], 'ask which register got the sum'],
    ],
  },
  'play.swap': {
    fault: {regs: {t0: 3, t1: 8}, status: 0, hint: 'still where they began'},
    right: [
      [[YOURS, 'add t2, t0, x0\n    add t0, t1, x0\n    add t1, t2, x0']],
      [[YOURS, 'add t2, t1, x0\n    add t1, t0, x0\n    add t0, t2, x0']],
      [[YOURS, 'mv t5, t0\n    mv t0, t1\n    mv t1, t5']],
      [[YOURS, 'add t0, t0, t1\n    sub t1, t0, t1\n    sub t0, t0, t1']],
    ],
    wrong: [
      [[[YOURS, 'add t0, t1, x0\n    add t1, t0, x0']], 'both hold 8'],
      [[[YOURS, 'add t1, t0, x0\n    add t0, t1, x0']], 'both hold 3'],
      [[[YOURS, 'li t0, 8\n    li t1, 3']], 'right this time only'],
      [[[YOURS, 'add t2, t0, t4\n    add t0, t1, t4\n    add t1, t2, t4']], 'Only `x0` is always 0'],
      [[[YOURS, 'add t2, t0, x0\n    add t0, t2, x0\n    add t1, t2, t1']], 'two full glasses'],
    ],
  },
  'play.five': {
    fault: {regs: {t0: 4, t1: 0}, status: 0, hint: 'Nothing is in `t1` yet'},
    right: [
      [[YOURS, 'add t1, t0, t0\n    add t1, t1, t1\n    add t1, t1, t0']],
      [[YOURS, 'add t1, t0, t0\n    add t1, t1, t0\n    add t1, t1, t0\n    add t1, t1, t0']],
      [[YOURS, 'li t2, 5\n    mul t1, t0, t2']],
    ],
    wrong: [
      [[[YOURS, 'add t0, t0, t0\n    add t1, t0, t0']], 'The number in `t0` has changed'],
      [[[YOURS, 'add t1, t0, t0']], 'two times the number'],
      [[[YOURS, 'add t1, t0, t0\n    add t1, t1, t0']], 'three times the number'],
      [[[YOURS, 'add t1, t0, t0\n    add t1, t1, t1']], 'four times the number'],
      [[[YOURS, 'add t1, t0, t0\n    add t1, t1, t0\n    add t1, t1, t1']], 'one too many'],
      [[[YOURS, 'add t1, t0, t0\n    add t1, t1, t1\n    add t1, t1, t1']], 'eight times the number'],
      [[[YOURS, 'li t1, 20']], 'right for 4 only'],
      [[[YOURS, 'add t1, t0, t0\n    add t1, t1, t1\n    addi t1, t1, 4']], 'right for 4 only'],
      [[[YOURS, 'add t1, t1, t0\n    add t1, t1, t0\n    add t1, t1, t0\n    add t1, t1, t0\n    add t1, t1, t0']], 'only if `t1` holds 0'],
      [[[YOURS, 'add t1, t0, x0']], 'how many times'],
    ],
  },
};
