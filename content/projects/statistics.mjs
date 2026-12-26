// SPDX-License-Identifier: MIT
// The project of Part 3, the last part of the main course. The learner's own functions stand in a file
// of their own, and the program joins them from two and then three files.
import {asm, ENDING} from '../system.mjs';

const YOURS = '    # Your code here\n';
const START = `.text
.globl _start
_start:
`;
const CALL = (name, into) => `    la a0, list
    li a1, 4
    call ${name}
    mv ${into}, a0
`;
const COUNTED = (name, into) => `    la t0, count
    ld a1, 0(t0)
    la a0, list
    call ${name}
    mv ${into}, a0
`;
const SUM = `.globl sum
sum:
    li t0, 0
sum_next:
    beq a1, x0, sum_done
    ld t1, 0(a0)
    add t0, t0, t1
    addi a0, a0, 8
    addi a1, a1, -1
    j sum_next
sum_done:
    mv a0, t0
    ret
`;
const LARGEST = `
.globl largest
largest:
    ld t0, 0(a0)
largest_next:
    beq a1, x0, largest_done
    ld t1, 0(a0)
    bge t0, t1, largest_on
    mv t0, t1
largest_on:
    addi a0, a0, 8
    addi a1, a1, -1
    j largest_next
largest_done:
    mv a0, t0
    ret
`;
const MEAN = `
.globl mean
mean:
    addi sp, sp, -16
    sd ra, 8(sp)
    sd a1, 0(sp)
    call sum
    ld a1, 0(sp)
    div a0, a0, a1
    ld ra, 8(sp)
    addi sp, sp, 16
    ret
`;
const NUMBERS = shared => `.data
.globl list
list:
    .dword 8, -3, 12, 5
${shared ? '.globl count\n' : ''}count:
    .dword 4
`;
const program = (main, stats, shared) => asm`
#file main.s
${START}${main}${ENDING}#file stats.s
.text
${stats}#file numbers.s
${NUMBERS(shared)}`;

const ONE_GIVEN = program(CALL('sum', 's1'), YOURS, false);
const ONE = program(CALL('sum', 's1'), SUM, false);
const TWO = program(CALL('sum', 's1') + CALL('largest', 's2'), SUM + LARGEST, false);
const THREE = program(COUNTED('sum', 's1') + COUNTED('largest', 's2'), SUM + LARGEST, true);
const FOUR = program(COUNTED('sum', 's1') + COUNTED('largest', 's2') + COUNTED('mean', 's3'), SUM + LARGEST + MEAN, true);

const LOOP = 'Go through the list with a loop. In each round load a number, then go 8 bytes on and count `a1` down. Labels in one program need names that differ, also when they are in two files that give them to each other.';

export default {
  id: 'statistics-in-files',
  part: 2,
  title: 'Statistics in files',
  objective: 'Write your own functions in a file of their own, and join them into one program.',
  intro: [
    'A program that people use is kept in several files. In this project you write a small library of functions in the file `stats.s` and the main program in `main.s` calls them. The numbers are in a third file, `numbers.s` here.',
    'You build one program in four steps. After each step you run the program, and the page checks your work. The project is optional. You can stop at any time, because your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program is in three files. It works out the sum, the largest number and the mean of a list, with functions that you wrote in `stats.s` yourself.',
    table: {head: ['Numbers', 'Sum', 'Largest', 'Mean'], rows: [['8, -3, 12, 5', '22', '12', '5'], ['10, 20, 30, 40', '100', '40', '25']]},
  },
  steps: [{
    id: 'sum',
    title: 'A function in a file of its own',
    registers: ['a0', 'a1', 's1'],
    goal: [
      'The main file calls the function `sum` with the address of the list in `a0` here. It also gives how many numbers the list has in `a1` there. Write the function in the file `stats.s` here:',
      {list: ['It leaves the sum of the numbers in `a0`', 'The file `stats.s` gives the name `sum` to the other files']},
      'The list holds 8, -3, 12 and 5, so at the end `s1` should hold 22. The main file keeps each result in an s register, because a function may change the t registers.',
    ],
    help: [
      'Lesson {missing-name} shows how a file gives a name to the others.',
      'Lesson {walk} shows how a loop goes through a list of numbers.',
    ],
    outline: ['a line .globl for sum', 'the label sum', '0 in t0', 'a loop: load a number, add it to t0, go 8 bytes on, count a1 down', 'copy t0 to a0', 'ret'],
    program: ONE_GIVEN,
    expect: {s1: 22},
    again: [
      {name: 'numbers', set: {list: [1, 2, 3, -10]}, expect: {s1: -4}},
      {name: 'length', register: 'a1', from: 4, to: 2, expect: {s1: 5}},
    ],
    hints: [
      {phase: 'build', message: "undefined reference to `sum'", text: 'The files could not be joined, because no file gives the name `sum` to the main file yet. The file `stats.s` needs that label, and a line `.globl` with that name.'},
      {phase: 'endless', text: 'The program goes round and round. Does each round of your loop count `a1` down, and does the loop stop when it reaches 0?'},
      {phase: 'crash', text: 'The program broke off. Does your function end with `ret` and does its loop stop after `a1` numbers?'},
      {phase: 'again', fails: ['length'], text: 'Nearly. The page tried a list of 2 numbers, and your function added more of them. Let the loop count `a1` down to 0.'},
      {phase: 'again', text: 'The answer is right for this list only. Let the function read the numbers in memory each time.'},
    ],
    general: LOOP,
    answer: ONE,
    why: 'The loop adds each number to `t0` and the line `.globl` gives the name to the main file.',
    pass: 'Your function `sum` is in a file of its own, and `main.s` found it by its name. The page also tried other lists.',
  }, {
    id: 'largest',
    title: 'A second function',
    registers: ['s1', 's2'],
    goal: [
      'Write a second function `largest` in the file `stats.s` under the first one. Call it from the main file too:',
      {list: ['It gets the list as `sum` does, and leaves its largest number in `a0`', 'The file gives the name `largest` to the others', 'After the first call the main program calls `largest` in the same way, and copies the answer to `s2` there', 'The function `sum` stays as it is']},
      'At the end `s1` should still hold 22, and `s2` should hold 12.',
    ],
    help: [
      'Start with the first number of the list in a register. Then keep each number that is larger, as the chapter task of Chapter 4 does.',
      'Each label in a program has a name of its own. Give the labels of the loop in `largest` other names than those in `sum` there.',
    ],
    outline: ['in main.s: the lines of the call of sum again, with largest and s2', 'in stats.s: a line .globl for largest, and the label', 'the first number in t0', 'a loop: load a number, keep it in t0 if it is larger', 'copy t0 to a0', 'ret'],
    expect: {s1: 22, s2: 12},
    again: [
      {name: 'first', set: {list: [30, 1, 2, 3]}, expect: {s1: 36, s2: 30}},
      {name: 'below', set: {list: [-9, -2, -7, -4]}, expect: {s1: -22, s2: -2}},
    ],
    hints: [
      {phase: 'build', message: 'already defined', text: 'Two labels in `stats.s` have the same name. Give the labels of the loop in `largest` names of their own.'},
      {phase: 'build', message: "undefined reference to `largest'", text: 'No file gives the name `largest` to `main.s` yet. The file `stats.s` needs a line `.globl` with that name too.'},
      {phase: 'endless', text: 'The program goes round and round. Does each round of the loop in `largest` count `a1` down?'},
      {phase: 'registers', wrong: ['s1'], text: 'The sum in `s1` is not right any more. Leave `sum` and its call as they were. A function may change the t registers but should leave the s registers as they were.'},
      {phase: 'crash', text: 'The program broke off. Does the function `largest` end with a line `ret`? Its loop should stop after `a1` numbers.'},
      {phase: 'again', fails: ['below'], text: 'Nearly. The page tried a list of numbers below 0, and the answer was wrong. Start with the first number of the list, and not with 0.'},
      {phase: 'again', text: 'The answer is right for this list only. Let `largest` read the numbers in memory each time.'},
    ],
    general: LOOP,
    answer: TWO,
    why: 'The new function has labels of its own, and its line `.globl` gives the name `largest` to the main file.',
    pass: 'Your file `stats.s` now gives two functions to the main program. The page also tried other lists.',
  }, {
    id: 'numbers-file',
    title: 'The count from the file of numbers',
    registers: ['a1', 's1', 's2'],
    goal: [
      'The file `numbers.s` also holds how many numbers the list has, at the label `count` there. Use it, so that a longer list needs no change in the main file:',
      {list: ['The file `numbers.s` gives the name `count` to the others', 'Before each call the main file loads the number at `count` into `a1` in place of the typed 4']},
      'At the end `s1` should still hold 22, and `s2` should hold 12.',
    ],
    help: [
      'Lesson {fill-address} shows how an `la` finds a label in another file.',
      'Lesson {load} shows how a number comes from memory into a register.',
    ],
    outline: ['in numbers.s: a line .globl for count', 'in main.s, before each call: the address of count in t0', 'load the number there into a1'],
    expect: {s1: 22, s2: 12},
    again: [
      {name: 'count', set: {count: [2]}, expect: {s1: 5, s2: 8}},
      {name: 'numbers', set: {list: [1, 1, 1, 1]}, expect: {s1: 4, s2: 1}},
    ],
    hints: [
      {phase: 'build', message: "undefined reference to `count'", text: 'No file gives the name `count` to the main file yet. The file `numbers.s` has the label, but it needs a line `.globl` too.'},
      {phase: 'crash', text: 'The program broke off. Does the main file load the count into `a1` before each call? Both functions should stay as they were in the last step.'},
      {phase: 'registers', wrong: ['s1', 's2'], text: 'The sum or the largest number is wrong now. Leave both functions as they were in the last step, and change only how `a1` gets its count.'},
      {phase: 'again', fails: ['count'], text: 'Nearly. The page put another number at `count` and the functions still went through 4 numbers. Load `a1` from memory before each call.'},
      {phase: 'again', text: 'The answer is right for these numbers only. Let the functions read the numbers in memory each time.'},
    ],
    general: 'The file `numbers.s` should give the name `count` to the others. The main file should load the count from memory before each call.',
    answer: THREE,
    why: 'The line `.globl` gives the name `count` to the main file, so the program can load the count from memory there.',
    pass: 'The program reads the count from the file of numbers now. The page also tried another count.',
  }, {
    id: 'mean',
    title: 'A function that calls another',
    registers: ['s1', 's2', 's3'],
    goal: [
      'Write a third function `mean` in the file `stats.s` under the others. Call it from the main file too:',
      {list: ['It gets the list as `sum` does, and calls your function `sum` for it', 'It divides the sum by how many numbers there are, and leaves the result in `a0`', 'The file gives the name `mean` to the others', 'The main program calls `mean` last, in the same way as the others, and copies the answer to `s3`']},
      'The sum 22 divided by 4 is 5, with 2 left over. So at the end `s3` should hold 5.',
    ],
    help: [
      'Lesson {nested-call} shows a function that calls another one and keeps `ra` on the stack. Here `mean` also needs the count in `a1` again after its call.',
      'Lesson {divide} shows the instruction that divides.',
    ],
    outline: ['in main.s: the lines of a call again, with mean and s3', 'in stats.s: a line .globl for mean, and the label', 'make room on the stack, and store ra and a1 there', 'call sum', 'load a1 back, and divide a0 by a1', 'load ra back, give the room back', 'ret'],
    expect: {s1: 22, s2: 12, s3: 5},
    again: [
      {name: 'numbers', set: {list: [10, 20, 30, 40]}, expect: {s1: 100, s2: 40, s3: 25}},
      {name: 'count', set: {count: [2]}, expect: {s1: 5, s2: 8, s3: 2}},
    ],
    hints: [
      {phase: 'build', message: "undefined reference to `mean'", text: 'No file gives the name `mean` to `main.s` yet. The file `stats.s` needs a line `.globl` with that name too.'},
      {phase: 'endless', text: 'The program goes round and round. After the call in your new function the register `ra` points into that function itself. Store `ra` on the stack before the call, and load it back before the end.'},
      {phase: 'crash', source: String.raw`^(?![^]*\bsd\s+ra\b)`, text: 'The program broke off. The call in your new function changes `ra` and the other function changes `a1` there. Store both on the stack before the call, and load them back after it.'},
      {phase: 'crash', text: 'The program broke off. Does each function end with a line `ret`? The function `mean` should load the registers that it stored back after its call.'},
      {phase: 'registers', regs: {s3: 22}, text: 'The register `s3` holds the sum. Divide it by how many numbers there are.'},
      {phase: 'registers', wrong: ['s1', 's2'], text: 'The sum or the largest number is wrong now. Leave both functions and their calls as they were in the last step.'},
      {phase: 'again', fails: ['count'], text: 'Nearly. The page put another count at `count` and the mean was wrong. Divide by the count that the function got in `a1` and not by a typed number.'},
      {phase: 'again', text: 'The answer is right for this list only. Let `mean` call `sum` for the list each time.'},
    ],
    general: 'The function `mean` calls `sum` and then divides. The call changes `ra` and the other function changes `a1` there. So store both on the stack before the call and load them back after it.',
    answer: FOUR,
    why: 'The function `mean` keeps `ra` and the count on the stack during its call, and then it divides the sum by the count.',
    pass: 'Your program is in three files, and one of your functions calls another. You have finished the project and the main course.',
  }].map((step, i, all) => ({...step, program: step.program ?? all[i - 1].answer})),
};
