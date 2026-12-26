// SPDX-License-Identifier: MIT
// The project of Part 2. The learner's program reads the instructions of another program as numbers
// and carries them out. The assembler makes the numbers: instructions may stand in .data too.
import {asm, ENDING} from '../system.mjs';

// The numbers of instructions that the page puts in the list to check a program.
const word = number => number | 0;
export const addi = (to, from, number) => word(number << 20 | from << 15 | to << 7 | 19);
export const add = (to, one, two) => word(two << 20 | one << 15 | to << 7 | 51);
export const bne = (one, two, far) => word((far < 0) << 31 | (far >> 5 & 63) << 25 | two << 20 | one << 15 | (1 << 12) | (far >> 1 & 15) << 8 | (far >> 11 & 1) << 7 | 99);

const program = (list, first, rest) => asm`
.data
regs:
    .dword 0, 0, 0, 0
code:
${list}
.text
.globl _start
_start:
    la t0, code
    la t1, regs
${first}
    # The number inside
    srai t3, t2, 20
    # Which register to read
    srli t4, t2, 15
    andi t4, t4, 31
    # Which one for the result
    srli t5, t2, 7
    andi t5, t5, 31

${rest}
${ENDING}`;
const ONE_LIST = '    addi x1, x0, 3\n', TWO_LIST = `${ONE_LIST}    addi x2, x1, 4\n    .word 0\n`, ADD_LIST = TWO_LIST.replace('    .word', '    add x3, x3, x2\n    .word');
const ZERO_LIST = '    addi x0, x0, 9\n' + ADD_LIST, LOOP_LIST = ZERO_LIST.replace('    add x3, x3, x2\n', '    add x3, x3, x2\n    addi x1, x1, -1\n    bne x1, x0, .-8\n');
const LOAD = '    lw t2, 0(t0)\n', NEXT = '\nnext:\n    lw t2, 0(t0)\n    beq t2, x0, done\n';
const READ = `    # Read the register
    slli t4, t4, 3
    add t4, t1, t4
    ld t4, 0(t4)
`;
const SECOND = `
    # An addi has its number
    andi t6, t2, 127
    li a0, 19
    beq t6, a0, sum
    # Read the second register
    srli t3, t2, 20
    andi t3, t3, 31
    slli t3, t3, 3
    add t3, t1, t3
    ld t3, 0(t3)
`;
const TEST = `    # Is this a branch?
    li a0, 99
    beq t6, a0, branch
`;
const KEEP = `    # Add, and keep the result
    add t3, t4, t3
    slli t5, t5, 3
    add t5, t1, t5
    sd t3, 0(t5)
`;
const ZERO = '    sd x0, 0(t1)\n';
const ONWARD = `
    # Go to the next instruction
    addi t0, t0, 4
    j next
`;
const BRANCH = `
branch:
    beq t4, t3, onward
    # Both parts of the distance
    srai t3, t2, 25
    slli t3, t3, 5
    add t0, t0, t3
    srli t3, t2, 8
    andi t3, t3, 15
    slli t3, t3, 1
    add t0, t0, t3
    j next
`;
const ONE = program(ONE_LIST, LOAD, READ + '\n' + KEEP), TWO = program(TWO_LIST, NEXT, READ + '\n' + KEEP + ONWARD + 'done:\n');
const THREE = program(ADD_LIST, NEXT, READ + SECOND + 'sum:\n' + KEEP + ONWARD + 'done:\n'), FOUR = program(ZERO_LIST, NEXT, READ + SECOND + 'sum:\n' + KEEP + ZERO + ONWARD + 'done:\n');
const FIVE = program(LOOP_LIST, NEXT, READ + SECOND + TEST + 'sum:\n' + KEEP + ZERO + ONWARD.replace('\n    #', '\nonward:\n    #') + BRANCH + 'done:\n');

const regs = (...numbers) => ({memory: {regs: numbers}});
const list = (...words) => ({code: {words}});
const moved = expect => ({name: 'moved', address: 0x40000, expect});
const ends = (...numbers) => ({phase: 'memory', holds: {regs: numbers}});
const CRASH = 'The program used an address where it has no memory. The place of a register counts from 0, and each register takes 8 bytes. Step to the line that breaks off, and look at the address in that line.';
const LOST = 'The page puts other instructions in the list to check your program. The names `code` and `regs` have to stay in front of the two lists.';
const NAMES = {phase: 'again', source: String.raw`^(?![^]*\bcode\s*:)|^(?![^]*\bregs\s*:)`, text: LOST};
const OTHERS = 'Your program is right for this list. The page also tried other instructions in the list, and then a register was wrong. Which line of your program is right for this list only?';
const ENDLESS = 'The program never ends. It should end at the number 0 after the last instruction. Is that 0 in the list, and does `t0` go up by 4 in every round?';

export default {
  id: 'small-processor',
  part: 1,
  title: 'Build a small processor',
  objective: 'Write a program that carries out instructions.',
  intro: [
    'A processor reads an instruction from memory as a number. Then it does what the number says, and goes on to the next one. In this project you write a program that does the same.',
    'Your small processor knows only three instructions, and they are enough to run a loop. It has four registers. They are numbered from 0 to 3.',
    'You build the program in five steps, with what you learned in Parts 1 and 2. The project is optional. You can stop at any time, because your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program carries out a list of instructions that works out 3 times 7. These are three of them:',
    table: {head: ['The number in memory', 'What your program does'], rows: [
      ['0x00300093', 'Puts 3 in register 1'],
      ['0x002181b3', 'Adds register 2 to register 3'],
      ['0xfe009ce3', 'Goes back 8 bytes, until register 1 is 0'],
    ]},
  },
  memory: {regs: 'numbers', code: 'instructions'},
  steps: [{
    id: 'one-instruction',
    title: 'Carry out one instruction',
    registers: ['t2', 't3', 't4', 't5'],
    goal: [
      'The program has two lists in memory:',
      {list: ['At `regs` stand the four registers of your small processor, with 8 bytes for each', 'At `code` stands the instruction that your program should carry out']},
      'The assembler turns the `addi` in the list into a number, as always. But the real processor never comes to that line. For your program it is only a number to read, and `x1` means register 1 of your small processor.',
      'The program already takes the number apart, as in Lesson {find-registers}. Now do what the instruction says:',
      {list: ['Read the register whose place is in `t4`', 'Add the number in `t3`', 'Store the sum in the register whose place is in `t5`']},
      'Leave the addresses in `t0` and `t1` as they are, because the next steps need them.',
      'At the end the list at `regs` should hold 0, 3, 0 and 0. In the Memory table its first row is register 0.',
    ],
    help: [
      'Lesson {place} finds a number in a list by its place. Here `t1` holds the address of the list, and each number takes 8 bytes.',
      'You need the address of two places: one to load from, and one to store to. Work out the second address in `t5` in the same way.',
    ],
    outline: ['multiply the place in t4 by 8', 'add the address of the list', 'load the number from there', 'add the number in t3', 'multiply the place in t5 by 8', 'add the address of the list', 'store the sum there'],
    program: program(ONE_LIST, LOAD, '    # Your code here\n\n\n'),
    expect: regs(0, 3, 0, 0),
    again: [
      {name: 'reads', set: {...list(addi(3, 1, -12)), regs: [0, '5000000010', 0, 0]}, expect: regs(0, '5000000010', 0, '4999999998')},
      {name: 'last', set: {...list(addi(2, 3, 100)), regs: [0, 5, 6, 7]}, expect: regs(0, 5, 107, 7)},
      moved(regs(0, 3, 0, 0)),
    ],
    hints: [
      {phase: 'crash', text: CRASH},
      {phase: 'endless', text: 'The program never ends. This step needs no loop, because there is only one instruction.'},
      {...ends(0, 0, 0, 0), source: String.raw`^(?![^]*\bsd\b)`, text: 'All four registers of your small processor still hold 0. Your program has to store the sum in one of them.'},
      {...ends(3, 0, 0, 0), text: 'The 3 went into register 0, but it belongs in register 1. Here `t5` holds the place for the result.'},
      {...ends(0, 0, 0, 3), text: 'The 3 went to the wrong register. Here `t5` holds the place for the result, and `t3` holds the number to add.'},
      {phase: 'again', source: NAMES.source, text: LOST},
      {phase: 'again', fails: ['moved'], text: 'Nearly. The page moved the program to another part of memory, and then an address was wrong. Use the address in `t1` and do not type one.'},
      {phase: 'again', fails: ['last', 'reads'], source: String.raw`^(?![^]*\bld\b)`, text: 'Nearly. The page also tried an instruction that reads register 1, with another number in that register. Your program has to load the number from the list.'},
      {phase: 'again', fails: ['last', 'reads'], text: 'Nearly. The page also tried instructions that read register 1 and register 3, and then a register was wrong. Your program should load the number from the place in `t4` first. Then it should add the number in `t3` and store the sum at the place that `t5` holds. Which of the three goes wrong?'},
      {phase: 'again', fails: ['reads'], text: 'Nearly. The page also put a very large number in register 1. Each register of your small processor has 8 bytes. Do your load, your addition and your store take all 8?'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end the list at `regs` should hold 0, 3, 0 and 0. Choose Step, and look at the Memory table after each store.',
    answer: ONE,
    why: 'A place times 8 is the distance from the start of the list, for the register to read and for the result.',
    pass: 'Your small processor has carried out its first instruction. The page also tried two others.',
  }, {
    id: 'one-after-another',
    title: 'Carry out one after another',
    registers: ['t2', 't3', 't4', 't5'],
    goal: [
      'A processor goes on with the next instruction. For your program the register `t0` is the program counter and holds the address of the instruction. Put two more lines at the end of the list at `code` first:',
      {code: '    addi x2, x1, 4\n    .word 0'},
      'The 0 is not an instruction. It marks the end of the list. Then make a loop:',
      {list: ['Go on to the next instruction when one is done', 'End the program when the number from the list is 0']},
      'At the end the list at `regs` should hold 0, 3, 7 and 0.',
    ],
    help: [
      'Every instruction takes 4 bytes, so the next one stands 4 bytes further on. The Memory table shows which instruction `t0` points to.',
      'A label belongs above the `lw` so that each round loads a new number. The question about 0 belongs right below the `lw` line.',
      'Do not work out the address of `code` again in the loop. Then every round would begin with the first instruction.',
    ],
    outline: ['the label next, above the lw', 'if t2 is 0, go to done', 'after the store: add 4 to t0', 'jump to next', 'the label done, above the last lines'],
    program: ONE,
    expect: regs(0, 3, 7, 0),
    again: [
      {name: 'none', set: list(0, addi(1, 0, 3), 0), expect: regs(0, 0, 0, 0)},
      {name: 'same', set: list(addi(3, 0, 5), addi(3, 3, 5), 0), expect: regs(0, 0, 0, 10)},
      moved(regs(0, 3, 7, 0)),
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Perhaps it went on past the end of the list. Is the number 0 in the list, and does the program end there? Does another line change `t0` too?'},
      {phase: 'endless', text: ENDLESS},
      {...ends(0, 3, 0, 0), source: String.raw`^(?![^]*\baddi\s+x2\b)`, text: 'Only the first instruction has been carried out, and the list has no second one yet. Put the two new lines below the first `addi` in the list.'},
      {phase: 'memory', source: String.raw`^(?![^]*\.word\s+0\b)`, text: 'The list has no 0 at its end yet, so your program goes on past the last instruction. The two new lines belong at the end of the list, and the `.word` line comes last.'},
      {...ends(0, 3, 0, 0), text: 'Only the first instruction has been carried out. After the store the program should add 4 to `t0` and go back to the line that loads the number.'},
      {phase: 'again', source: NAMES.source, text: LOST},
      {phase: 'again', fails: ['none'], text: 'Nearly. The page also tried a list that begins with 0. Then nothing should be carried out. Ask about the 0 right after the load.'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end the list at `regs` should hold 0, 3, 7 and 0. Use the Next round button, and look at the Memory table after each round.',
    answer: TWO,
    why: 'Each round carries out one instruction and moves `t0` on by 4 bytes, until the number 0 comes.',
    pass: 'Your small processor now runs a whole list. The page also tried a list that begins with 0, and one that uses the same register twice.',
  }, {
    id: 'add-registers',
    title: 'Tell two instructions apart',
    registers: ['t3', 't4', 't5', 't6'],
    goal: [
      'An `addi` holds the number to add. An `add` holds the place of a second register instead. Put this line in the list, just above the `.word` line:',
      {code: '    add x3, x3, x2'},
      'The number itself says which instruction it is:',
      {table: {head: ['Bits', 'What they say'], rows: [['0 to 6', 'Which instruction: 19 for addi, 51 for add'], ['20 to 24', 'For an add: the place of the second register']]}},
      'For an `add` load the second number from the list of registers. Put that number in `t3` and the rest of your program can stay as it is.',
      'At the end the list at `regs` should hold 0, 3, 7 and 7.',
    ],
    help: [
      'The mask 127 keeps bits 0 to 6. Lesson {test-bit} shows how a mask works.',
      'For an `addi` the number in `t3` is right already. So one branch can skip your new lines.',
      'The second register is read as the first one is: shift, mask, times 8, add the address of the list, load.',
    ],
    outline: ['keep bits 0 to 6 of t2, in t6', 'if t6 is 19, go to sum', 'shift bit 20 of t2 to the right end, in t3', 'keep 5 bits', 'multiply by 8 and add the address of the list', 'load the number into t3', 'the label sum, above the addition'],
    program: TWO,
    expect: regs(0, 3, 7, 7),
    again: [
      {name: 'both', set: list(addi(2, 0, 30), add(1, 2, 2), add(3, 2, 1), 0), expect: regs(0, 60, 30, 90)},
      {name: 'numbers', set: list(addi(1, 0, 51), addi(2, 1, 19), addi(3, 2, -2048), 0), expect: regs(0, 51, 70, -1978)},
      moved(regs(0, 3, 7, 7)),
    ],
    hints: [
      {phase: 'crash', text: CRASH},
      {phase: 'endless', text: ENDLESS},
      {...ends(0, 3, 7, 0), text: 'Register 3 still holds 0. Is the line with the `add` in the list, above the `.word` line? Then step through the round that carries it out.'},
      {...ends(0, 3, 7, 2), text: 'Register 3 holds 2, which is the place of the second register. Your program should load the number that stands at this place.'},
      {...ends(0, 3, 7, 16), text: 'Register 3 holds 16, which is the distance of the second register from the start of the list. Now add the address of the list, and load the number from there.'},
      {phase: 'again', source: NAMES.source, text: LOST},
      {phase: 'again', fails: ['numbers'], text: 'Nearly. The page also tried three `addi` instructions with other numbers, and one of them went wrong. For an `addi` the number in `t3` should stay as it is. Only bits 0 to 6 say which instruction it is.'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end the list at `regs` should hold 0, 3, 7 and 7. Use the Next round button, and look at `t3` in the round for each instruction.',
    answer: THREE,
    why: 'Bits 0 to 6 say which instruction it is, and for an `add` the program loads the second number from the list.',
    pass: 'Your small processor can tell the two instructions apart. The page also tried other lists.',
  }, {
    id: 'register-zero',
    title: 'Keep register 0 at 0',
    registers: ['t3', 't4', 't5', 't6'],
    goal: [
      'On a RISC-V processor the register `x0` is always 0. An instruction may put its result there, but the result is lost. Put this line at the top of the list at `code` above the other instructions:',
      {code: '    addi x0, x0, 9'},
      'Run the program once as it is. Now the first register in the list holds 9, and the numbers after it are too large, because an `addi` reads that register.',
      'Change the program so that register 0 holds 0 again when the next instruction runs. At the end the list at `regs` should hold 0, 3, 7 and 7 as before.',
    ],
    help: ['One line is enough. The address of register 0 is the address of the whole list, and `t1` holds that address.', 'The line belongs in the loop, below the line that stores the result.'],
    outline: ['after the store: store 0 at the start of the list'],
    program: THREE,
    expect: regs(0, 3, 7, 7),
    again: [
      {name: 'last', set: list(addi(1, 0, 6), addi(0, 1, 6), 0, 0, 0), expect: regs(0, 6, 0, 0)},
      {name: 'add', set: list(addi(1, 0, 6), add(0, 1, 1), add(2, 0, 1), 0, 0), expect: regs(0, 6, 6, 0)},
      {name: 'before', set: list(addi(1, 0, 6), add(2, 1, 0), addi(3, 0, 2), 0, 0), expect: regs(0, 6, 6, 2)},
      moved(regs(0, 3, 7, 7)),
    ],
    hints: [
      {phase: 'crash', text: CRASH},
      {phase: 'endless', text: ENDLESS},
      {...ends(9, 12, 16, 16), text: 'Register 0 holds 9, and the other registers got too much. Store 0 in the first place of the list again after each instruction.'},
      {...ends(0, 12, 16, 16), text: 'Register 0 is 0 at the end, but the `addi` lines after the first one still read 9 there. Your new line has to run in every round, right after the line that stores the result.'},
      {...ends(0, 0, 0, 0), text: 'All the registers hold 0 at the end. Your new line may only change register 0, and `t1` holds the address of that place.'},
      {phase: 'again', source: NAMES.source, text: LOST},
      {phase: 'again', source: String.raw`^(?![^]*\baddi\s+x0\b)`, text: 'The list at `code` has no instruction that writes to register 0 yet. Put the new line at the top of the list, and run the program again.'},
      {phase: 'again', fails: ['last'], text: 'Nearly. The page also tried a list whose last instruction writes to register 0. Then register 0 should be 0 at the end too.'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end the list at `regs` should hold 0, 3, 7 and 7. Choose Step, and look at the first number in the Memory table after each store.',
    answer: FOUR,
    why: 'Whatever an instruction puts in register 0, the next line of your program puts 0 there again.',
    pass: 'Register 0 of your small processor is always 0 when an instruction reads it. The page also tried other lists.',
  }, {
    id: 'go-back',
    title: 'Run a loop',
    registers: ['t0', 't3', 't4', 't6'],
    goal: [
      'With a `bne` your small processor can run a loop. Put two more lines in the list, below the `add` line:',
      {code: '    addi x1, x1, -1\n    bne x1, x0, .-8'},
      'The `bne` holds a distance in place of a label. Write the line as it stands here, without a label in the list. The branch goes back 8 bytes to the `add` line, until register 1 is 0.',
      'For a `bne` bits 0 to 6 hold 99. It reads two registers as an `add` does, and it stores no result:',
      {list: ['When the two numbers are the same, go on to the next instruction', 'When the two numbers differ, add the distance to `t0` and not 4']},
      'A short distance like this one has two parts. Add both:',
      {table: {head: ['Bits', 'What they give'], rows: [['25 to 31', 'A signed number, times 32'], ['8 to 11', 'A number, times 2']]}},
      'At the end the list at `regs` should hold 0, 0, 7 and 21, because the loop adds 7 three times.',
    ],
    help: [
      'When your program has loaded both registers, ask whether bits 0 to 6 are 99. If so, go to a new label. Put the lines for the branch below the jump at the end of the loop, and above the label `done` there.',
      'The first part is signed. Lesson {number-inside} shows which shift keeps the sign.',
      'A shift to the left by 5 places is times 32. A shift by 1 place is times 2.',
    ],
    outline: ['after the second load: if t6 is 99, go to branch', 'at branch: if the two numbers are the same, go to the line that adds 4', 'shift bit 25 of t2 to the right end and keep the sign', 'multiply by 32 and add to t0', 'shift bit 8 of t2 to the right end and keep 4 bits', 'multiply by 2 and add to t0', 'jump to next'],
    program: FOUR,
    expect: regs(0, 0, 7, 21),
    again: [
      {name: 'forward', set: list(addi(1, 0, 1), bne(1, 0, 8), addi(2, 0, 5), addi(3, 0, 6), 0, 0), expect: regs(0, 1, 0, 6)},
      {name: 'same', set: list(addi(1, 0, 4), addi(2, 0, 4), bne(1, 2, 8), addi(3, 0, 6), 0, 0), expect: regs(0, 4, 4, 6)},
      {name: 'differ', set: list(addi(1, 0, 2), addi(2, 2, 1), add(3, 3, 1), bne(2, 1, -8), 0, 0), expect: regs(0, 2, 2, 4)},
      moved(regs(0, 0, 7, 21)),
    ],
    hints: [
      {phase: 'crash', text: 'The program used an address where it has no memory. Look at `t0` in the round that carries out the `bne` line. The address there should go down by 8 from the address of the branch.'},
      {phase: 'endless', text: 'The program never ends. Use the Next round button and watch register 1 in the Memory table. It should count from 3 down to 0, and then the `bne` should not go back.'},
      {...ends(0, 3, 7, 7), text: 'The registers are as they were in the last step. Put the two new lines in the list at `code` first.'},
      {...ends(0, 2, 7, 7), text: 'The loop in the list ran only once. Register 1 holds 2 and register 0 holds 0, so the two numbers differ. Step through the round that carries out the `bne` line. There `t0` should go down by 8, which is both parts of the distance together. Then your program should jump to `next` again.'},
      {phase: 'again', source: NAMES.source, text: LOST},
      {phase: 'again', source: String.raw`\bcode\s*:(?:(?!\.text|\bregs\s*:)[^])*?\b(?!regs\b)\w+\s*:`, text: 'Your list at `code` has a label of its own. So the page cannot put other instructions there to check your program. Take that label out, and write `.-8` in the `bne` line.'},
      {phase: 'again', fails: ['forward'], text: 'Nearly. The page also tried a branch that goes 8 bytes further on. Take both parts of the distance from the number of the instruction.'},
      {phase: 'again', fails: ['differ'], text: 'Nearly. The page also tried a branch that compares registers 1 and 2. Compare the two numbers that your program has loaded, and not one of them with 0.'},
      {phase: 'again', fails: ['same'], text: 'Nearly. The page also tried a branch that compares registers 1 and 2. Compare the two numbers that your program has loaded, and not one of them with 0.'},
      {phase: 'again', fails: ['differ', 'same'], text: 'Nearly. The page also tried a branch that compares registers 1 and 2. Compare the two numbers that your program has loaded, and not one of them with 0.'},
      {phase: 'again', text: OTHERS},
    ],
    general: 'At the end the list at `regs` should hold 0, 0, 7 and 21. Use the Next round button, and look at the Memory table. What does `t0` hold after the round that carries out the `bne` line?',
    answer: FIVE,
    why: 'A `bne` stores no result, but the distance that is added to `t0` decides which instruction comes next.',
    pass: 'Your small processor runs a loop. A program like yours is called an emulator, and the RISC-V computer in this page is a much larger one.',
  }],
};
