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
// A change is a list of [old text, new text]. A program goes by its chapter and its name,
// because each chapter has a `task`. A challenge of the playground goes by its name.
import practice from '../content/first-programs/practice.mjs';

const EMPTY = practice.fix.program;
const S = String.raw;
const COLOURS = S`Red Green Blue\n`;
const HI = 'Hi from RISC-V!\n';
const YOURS = '# Your code here';
const FAR = 'addi t1, t0, 3000';
const LATE = ['_start:\n', ''];

export const ATTEMPTS = {
  'first-programs/first-program': {
    example: {out: HI, status: 0},
    tries: [{change: [['Hi from RISC-V!', 'Hi from Ada!']], out: 'Hi from Ada!\n', status: 0}],
    fault: {out: 'Hi Bye\n', status: 0, hint: 'still shows one line'},
    right: [
      [['Hi Bye', S`Hi\nBye`]],
      [[S`Hi Bye\n`, S`Hi\nBye`]],
      [[S`"Hi Bye\n"`, S`"Hi\n" , "Bye\n"`]],
      // Number 2 reaches Output too, as it does on Linux.
      [['Hi Bye', S`Hi\nBye`], ['li a0, 1', 'li a0, 2']],
      [[S`.ascii "Hi Bye\n"`, S`.ascii "Hi\n"` + '\n' + S`    .ascii "Bye\n"`]],
    ],
    wrong: [
      [[['Hi Bye', 'Hi/nBye']], 'The slash leans the wrong way'],
      [[['Hi Bye', 'Hi /n Bye']], 'The slash leans the wrong way'],
      [[['Hi Bye', 'HinBye']], 'The backslash is missing'],
      [[['Hi Bye', 'Hi nBye']], 'The backslash is missing'],
      [[['Hi Bye', 'HiBye']], 'Nothing is between the two words'],
      [[['Hi Bye', 'Hi  Bye']], 'still shows one line'],
      [[['Hi Bye', S`Hi \nBye`]], 'an extra space'],
      [[['Hi Bye', S`Hi\n Bye`]], 'an extra space'],
      [[['Hi Bye', S`Hi\n\nBye`]], 'an empty line'],
      [[['Hi Bye', S`Hi\nBye`], ['.ascii', '.asciz']], 'a zero that does not show'],
      [[['Hi Bye', S`Hi\nBye`], ['.ascii', '.string']], 'a zero that does not show'],
      [[[S`"Hi Bye\n"`, '""']], 'Nothing showed'],
      [[['Hi Bye', S`Hi\nBye`], ['li a0, 1', 'li a0, 3']], 'Are the other lines as they were'],
      [[['Hi Bye', S`Hi\nBye`], ['li a2, length', 'li a2, 4']], 'Only the text on line 4'],
      [[['Hi Bye', S`hi\nbye`]], 'Only the text on line 4'],
      [[[S`Bye\n"`, S`Bye\n`]], 'One quotation mark is missing'],
      [[['"Hi Bye', 'Hi Bye']], 'One quotation mark is missing'],
      [[['"Hi Bye', '\u201cHi Bye'], [S`Bye\n"`, S`Bye\n\u201d`]], 'only looks like a quotation mark'],
      [[['.globl _start\n', '']], 'cannot find it'],
    ],
  },
  'first-programs/stepping': {
    example: {regs: {t0: 3, t1: 4, t2: 5}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['x0, 4', 'x0, 9']], regs: {t0: 3, t1: 9, t2: 10}, status: 0}],
    fault: {regs: {t0: 10, t1: 30, t2: 35}, status: 0, hint: 'worked out 10 + 20'},
    right: [
      [['t1, t0, 20', 't1, x0, 20']],
      [['t1, t0, 20', 't1, zero, 20']],
      [['addi t1, t0, 20', 'li t1, 20']],
      [['addi t1, t0, 20', 'li t5, 20\n    mv t1, t5']],
      [['addi t1, t0, 20', 'li t5, 20\n    mv t1, t5'], ['t2, t1, 5', 't2, t5, 5']],
      [['    addi t0, x0, 10\n    addi t1, t0, 20\n', '    addi t1, x0, 20\n    addi t0, x0, 10\n']],
      // The register gets the same number twice.
      [['addi t1, t0, 20', 'addi t1, x0, 20\n    addi t1, x0, 20']],
      [['addi t1, t0, 20', 'addi t1, t0, 20\n    addi t1, x0, 20']],
    ],
    wrong: [
      [[['t1, t0, 20', 't1, t0, 10']], 'only while `t0` holds 10'],
      [[['t1, t0, 20', 't1, x0, 20'], ['t2, t1, 5', 't2, x0, 25']], 'does not use `t1` for the answer'],
      [[['t1, t0, 20', 't1, x0, 20'], ['t2, t1, 5', 't2, t0, 15']], 'not for the right reason'],
      [[['t0, x0, 10', 't0, x0, 0']], 'has to go on putting 10'],
      [[['t1, t0, 20', 't1, x0, 20'], ['t2, t1, 5', 't2, t0, 5']], 'The first two are right'],
      [[['t1, t0, 20', 't1, t2, 20']], 'holds 0 before the program'],
      [[['t1, t0, 20', 't0, x0, 20']], 'After line 6'],
      [[['t1, t0, 20', 't1, x0, 4']], 'After line 6'],
      [[['t0, x0, 10', 't0, x0, 3'], ['t1, t0, 20', 't1, x0, 4'], ['t2, t1, 5', 't2, t1, 1']], 'After line 6'],
      [[['t1, t0, 20', 't1, xo, 20']], 'with a zero'],
      [[['li a7, 93', 'li a7, 9']], 'three lines'],
      [[['li a0, 0', 'li a0, 1']], 'three lines'],
      [[['li a0, 0\n', 'li a0, 0\nagain:\n    j again\n']], 'did not end'],
    ],
  },
  'first-programs/add': {
    example: {regs: {t0: 7, t1: 5, t2: 12}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['t2, t0, t1', 't2, t0, t0']], regs: {t0: 7, t1: 5, t2: 14}, status: 0}],
    fault: {regs: {t0: 0, t1: 5, t2: 5}, status: 0, hint: 'changed `t1` because it is named first'},
    right: [
      [['t1, t2, t0', 't0, t1, t2']],
      [['t1, t2, t0', 't0, t2, t1']],
      [['add t1, t2, t0', 'mv t0, t1\n    add t0, t0, t2']],
      [['li t1, 7', 'li t5, 7\n    mv t1, t5'], ['add t1, t2, t0', 'add t0, t5, t2']],
      [['li t1, 7', 'li t1, 7\n    li t1, 7'], ['t1, t2, t0', 't0, t1, t2']],
    ],
    wrong: [
      // The line of the example.
      [[['t1, t2, t0', 't2, t0, t1']], 'should only be read has changed'],
      [[['t1, t2, t0', 't2, t1, t0']], 'should only be read has changed'],
      [[['t1, t2, t0', 't1, t1, t2']], 'should only be read has changed'],
      [[['t1, t2, t0', 't0, t1, t1']], '14 is 7 + 7'],
      [[['t1, t2, t0', 't0, t2, t2']], '10 is 5 + 5'],
      [[['add t1, t2, t0', 'li t0, 12']], 'right for 7 and 5 only'],
      [[['add t1, t2, t0', 'addi t0, t1, 5']], 'put 6 in `t2`'],
      [[['add t1, t2, t0', 'addi t0, t2, 7']], 'put 19 in `t1`'],
      [[['add t1, t2, t0', 'add t0, t1']], 'three registers'],
      [[['add t1, t2, t0', '# nothing']], 'gets the sum'],
      [[['add t1, t2, t0', 'add t0, t0, t1\n    add t0, t0, t2']], 'holds 0 before the program'],
    ],
  },
  'first-programs/running-total': {
    example: {regs: {t0: 7, t1: 5, t2: 21, t3: 9}, out: '', status: 0, lines: [5, 6, 7, 8, 9, 12, 13, 14]},
    tries: [{change: [['t2, t2, t3', 't2, t2, t2']], regs: {t2: 24}, status: 0}],
    fault: {regs: {t0: 7, t1: 5, t2: 11, t3: 9, t4: 4}, status: 0, hint: 'which is 7 + 4'},
    right: [
      [['t2, t0, t4', 't2, t2, t4']],
      [['t2, t0, t4', 't2, t4, t2']],
      [['t2, t0, t1', 't5, t0, t1'], ['t2, t2, t3', 't6, t3, t4'], ['t2, t0, t4', 't2, t5, t6']],
      [['t2, t0, t1', 't2, t1, t3'], ['t2, t2, t3', 't2, t2, t4'], ['t2, t0, t4', 't2, t2, t0']],
    ],
    wrong: [
      [[['add t2, t0, t4', 'add t0, t2, t4']], 'One of the four numbers has changed'],
      [[['add t2, t0, t4', 'add t4, t2, t4']], 'One of the four numbers has changed'],
      [[['t2, t0, t4', 't2, t1, t4']], 'which is 5 + 4'],
      [[['t2, t0, t4', 't2, t3, t4']], 'which is 9 + 4'],
      [[['t2, t0, t4', 't2, t2, t2']], '21 + 21'],
      [[['add t2, t0, t4', '# nothing']], 'The total is 21'],
      [[['add t2, t0, t4', 'li t2, 25']], 'right for these four numbers only'],
      [[['add t2, t0, t4', 'addi t2, t2, 4']], 'put 50 in `t4`'],
      [[['add t2, t0, t4', 'addi t2, t0, 18']], 'whatever they hold'],
      [[['t2, t0, t4', 't2, t2, t3']], 'go on from that total'],
      [[['add t2, t0, t1', 'add t2, t2, t0\n    add t2, t2, t1'], ['t2, t0, t4', 't2, t2, t4']], 'holds 0 before the program'],
      [[['add t2, t0, t4', 'add t2, t2, t3, t4']], 'too much here'],
    ],
  },
  'first-programs/large-number': {
    example: {regs: {t0: 4097}, out: '', status: 0, lines: [5, 5, 8, 9, 10]},
    tries: [
      {change: [['4097', '2047']], regs: {t0: 2047}, status: 0, lines: [5, 8, 9, 10]},
      {change: [['4097', '2048']], regs: {t0: 2048}, status: 0, lines: [5, 5, 8, 9, 10]},
    ],
    fault: {build: true, hint: 'no room for 3000'},
    right: [
      [[FAR, 'li t2, 3000\n    add t1, t0, t2']],
      [[FAR, 'li t1, 3000\n    add t1, t1, t0']],
      [[FAR, 'addi t1, t0, 2047\n    addi t1, t1, 953']],
      [[FAR, 'addi t1, t0, 1500\n    addi t1, t1, 1500']],
      [[FAR, 'lui t2, 1\n    addi t2, t2, -1096\n    add t1, t0, t2']],
      [[FAR, 'li t2, 0xbb8\n    add t1, t2, t0']],
    ],
    wrong: [
      [[['3000\n\n', '2047\n\n']], 'not enough'],
      [[['3000\n\n', '2048\n\n']], 'no room for 3000'],
      [[[FAR, 'li t1, 3000']], 'has not been added'],
      [[[FAR, 'li t2, 3000']], 'Nothing is in `t1` yet'],
      [[[FAR, 'li t0, 3000\n    add t1, t0, t0']], 'The 500 in `t0` is lost'],
      [[[FAR, 'li t1, 3500']], 'right for this number only'],
      [[[FAR, 'li t2, 3000\n    addi t1, t2, 500']], 'right for this number only'],
      [[[FAR, 'lui t2, 3000\n    add t1, t0, t2']], 'steps of 4096'],
      [[[FAR, 'li t2, 3000\n    add t1, t0, t3']], 'Which register holds the 3000'],
      [[[FAR, 'add t1, t0, 3000']], 'number where a register should be'],
      [[[FAR, 'li t2, 3000\n    addi t1, t0, t2']], 'a register where the number should be'],
      [[[FAR, 'li t2, 3000\n    add t0, t0, t2']], 'The 500 in `t0` is lost'],
      [[[FAR, 'li t2, 30000\n    add t1, t0, t2']], 'Two things have to happen'],
    ],
  },
  'first-programs/start': {
    example: {out: HI, status: 0, first: 11},
    tries: [{change: [['\n_start:\n', '\n    li a0, 5\n_start:\n']], out: HI, status: 0, first: 12, never: 9}],
    fault: {regs: {t0: 0, t1: 4}, status: 0, hint: 'Line 3 did not run'},
    right: [
      [LATE, ['.globl _start\n', '.globl _start\n_start:\n']],
      [LATE, ['.globl _start\n', '_start:\n.globl _start\n']],
      // Before the first .section line the assembler collects instructions already.
      [LATE, ['.text\n', '_start:\n.text\n']],
      [['    addi t0, x0, 3\n_start:\n', '_start:\n    addi t0, x0, 3\n']],
      [['    addi t0, x0, 3\n', ''], ['_start:\n', '_start:\n    li t0, 3\n']],
      [['    addi t0, x0, 3\n_start:\n', 'three:\n    addi t0, x0, 3\n    j go\n_start:\n    j three\ngo:\n']],
    ],
    wrong: [
      [[['.globl _start\n', '.globl _start\n_start:\n']], 'there twice'],
      [[LATE], 'is gone'],
      [[['_start:\n', 'start:\n']], 'is gone'],
      [[LATE, ['    addi t1, t0, 4\n', '    addi t1, t0, 4\n_start:\n']], 'which line runs first'],
      [[LATE, ['    ecall\n', '    ecall\n_start:\n']], 'ran past its last line'],
      [[['_start:\n', '_start\n']], 'A label ends with a colon'],
      [[['.globl _start\n', '']], 'cannot find it'],
      [[['t1, t0, 4', 't1, x0, 7']], 'Only the start is in the wrong place'],
      [[['t1, t0, 4', 't1, t0, 7']], 'holds 0 before the program'],
      [[LATE, ['.globl _start\n', '.globl _start\n_start:\n'], ['    addi t1, t0, 4\n', '']], 'nothing was added to it'],
    ],
  },
  'first-programs/end': {
    example: {regs: {t2: 12, a0: 0, a7: 93}, crash: true, out: ''},
    tries: [
      {change: [['li a7, 93\n', 'li a7, 93\n    ecall\n']], regs: {t2: 12}, out: '', status: 0},
      {change: [['li a7, 93\n', 'li a7, 93\n    ecall\n'], ['li a0, 0', 'li a0, 3']], regs: {t2: 12}, out: '', status: 3},
    ],
    fault: {crash: true, hint: 'came too early'},
    right: [
      [['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']],
      [['    li a0, 0\n    ecall\n    li a7, 93\n', '    li a7, 93\n    li a0, 0\n    ecall\n']],
      [['    li a0, 0\n    ecall\n    li a7, 93\n', '    mv a0, x0\n    addi a7, x0, 93\n    ecall\n']],
    ],
    wrong: [
      // What "Try it" has just told the learner to do.
      [[['    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'There are two requests now'],
      [[['    ecall\n    li a7, 93\n', '    li a7, 92\n    ecall\n']], 'Compare `a7`'],
      [[['    ecall\n    li a7, 93\n', '    ecall\n']], 'Compare `a7`'],
      [[['    ecall\n', '']], 'ran on past its last line'],
      [[['    ecall\n', '    # ecall\n']], 'ran on past its last line'],
      [[['    li a0, 0\n    ecall\n    li a7, 93\n', '    li a0, 1\n    li a7, 93\n    ecall\n']], 'exit status is not 0'],
      [[['    li a0, 0\n    ecall\n    li a7, 93\n', '    li a7, 93\n    li a0, 42\n    ecall\n']], 'exit status is not 0'],
      [[['    add t2, t0, t1\n', ''], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'as line 7 worked out'],
      [[['add t2, t0, t1', 'li t2, 42'], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'come from line 7'],
      [[['add t2, t0, t1', 'addi t2, t0, 22'], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'come from line 7'],
      [[['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecal\n']], 'does not know `ecal`'],
      [[['    li a0, 0\n    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'holds 0 before the program'],
    ],
  },
  'first-programs/task': {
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
  'first-programs/more-practice': {
    fault: {build: true, hint: 'where the program begins'},
    right: [
      [[EMPTY, practice.answer]],
      [[EMPTY, practice.answer.replace('.text\n', '')]],
      [[EMPTY, practice.answer.replace('li t0, 30', 'addi t0, x0, 30')]],
    ],
    wrong: [
      [[[EMPTY, practice.answer.slice(0, practice.answer.indexOf('    # End'))]], 'ran past its last line'],
      [[[EMPTY, practice.answer.replace(/li a7, \d+/, 'li a7, 1000')]], 'compare them with lesson'],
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
      [[[COLOURS, 'Red/nGreen/nBlue/n']], 'The slash leans the wrong way'],
      [[[COLOURS, S`RednGreennBlue\n`]], 'The backslash is missing'],
      [[[COLOURS, S`Red\nGreen\nBlue\n`], ['.ascii', '.asciz']], 'a zero that does not show'],
      [[['"Red', 'Red']], 'One quotation mark is missing'],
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
      // Typed the other way round where the program starts, so nothing changes places.
      [[['li t0, 3', 'li t0, 8'], ['li t1, 8', 'li t1, 3']], 'starts with other numbers'],
      [[['    li t0, 3\n    li t1, 8\n', '    li t1, 3\n    li t0, 8\n']], 'starts with other numbers'],
      [[['li t0, 3', 'addi t0, x0, 8'], ['li t1, 8', 'addi t1, x0, 3']], 'starts with other numbers'],
      [[['li t0, 3', 'li t0, 8'], ['li t1, 8', 'li t1, 3'], [YOURS, 'mv t2, t0\n    mv t0, t1\n    mv t1, t2']], 'starts with other numbers'],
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
