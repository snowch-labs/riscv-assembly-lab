// SPDX-License-Identifier: MIT
// The project of Part 5. A bike computer counts the turns of the front wheel. The learner adds the turns of each
// day with vectors, works out kilometres with fractions, and then makes the program small with short instructions.
// One program goes through all the steps: each step begins with the program that passed the step before.
import {asm, ENDING} from '../system.mjs';

const VECTORS = '.option arch, +v  # use vectors\n';
const SHORT = '.option rvc  # short instructions\n';
const DATA = (days = 7) => `.data
days:
    .dword ${days}
morning:
    .word 2400, 2380, 0, 2410
    .word 2395, 5100, 0
evening:
    .word 2500, 2460, 0, 2390
    .word 2600, 4800, 3300
turns:
    .word 0, 0, 0, 0, 0, 0, 0
wheel:
    .double 0.0021  # km a turn
km:
    .double 0, 0, 0, 0, 0, 0, 0
week:
    .dword 0
.text
.globl _start
_start:
`;
const ADDRESSES = `    la t0, days
    ld a0, 0(t0)
    la t1, morning
    la t2, evening
    la t3, turns
`;
const ROUND = `    vsetvli t0, a0, e32
    vle32.v v1, (t1)
    vle32.v v2, (t2)
    vadd.vv v3, v1, v2
    vse32.v v3, (t3)
`;
const ONWARD = `    slli t4, t0, 2
    add t1, t1, t4
    add t2, t2, t4
    add t3, t3, t4
    sub a0, a0, t0
    bne a0, x0, add_days
`;
const FIRST = `${ADDRESSES}
    # The turns of the first days
${ROUND}`;
const EVERY = `${ADDRESSES}
    # The turns of each day
add_days:
${ROUND}${ONWARD}`;
const KM = week => `
    # The kilometres of each day
    la t0, days
    ld a0, 0(t0)
    la t1, turns
    la t2, km
    la t3, wheel
    fld ft1, 0(t3)
${week ? '    fcvt.d.l ft3, x0\n' : ''}    beq a0, x0, done
each_day:
    lw t4, 0(t1)
    fcvt.d.l ft0, t4
    fmul.d ft0, ft0, ft1
    fsd ft0, 0(t2)
${week ? '    fadd.d ft3, ft3, ft0\n' : ''}    addi t1, t1, 4
    addi t2, t2, 8
    addi a0, a0, -1
    bne a0, x0, each_day
done:
`;
const WEEK = `
    # The week, in whole km
    fcvt.l.d t4, ft3
    la t0, week
    sd t4, 0(t0)
`;
// The last step: the same program, with registers that fit in short instructions.
const SMALL = `    la a1, days
    ld a0, 0(a1)
    mv s1, a0
    la a1, morning
    la a2, evening
    la a3, turns

    # The turns of each day
add_days:
    vsetvli a4, a0, e32
    vle32.v v1, (a1)
    vle32.v v2, (a2)
    vadd.vv v3, v1, v2
    vse32.v v3, (a3)
    slli a5, a4, 2
    add a1, a1, a5
    add a2, a2, a5
    add a3, a3, a5
    sub a0, a0, a4
    bne a0, x0, add_days

    # The kilometres of each day
    la a1, turns
    la a2, km
    la a3, wheel
    fld ft1, 0(a3)
    fcvt.d.l ft3, x0
    beq s1, x0, done
each_day:
    lw a4, 0(a1)
    fcvt.d.l ft0, a4
    fmul.d ft0, ft0, ft1
    fsd ft0, 0(a2)
    fadd.d ft3, ft3, ft0
    addi a1, a1, 4
    addi a2, a2, 8
    addi s1, s1, -1
    bne s1, x0, each_day
done:

    # The week, in whole km
    fcvt.l.d a4, ft3
    la a1, week
    sd a4, 0(a1)
`;

const GIVEN = asm`
${VECTORS}${DATA()}    # Your code here

${ENDING}`;
const ONE = `${VECTORS}${DATA()}${FIRST}
${ENDING}`;
const TWO = `${VECTORS}${DATA()}${EVERY}
${ENDING}`;
const THREE = `${VECTORS}${DATA()}${EVERY}${KM(false)}
${ENDING}`;
const FOUR = `${VECTORS}${DATA()}${EVERY}${KM(true)}${WEEK}
${ENDING}`;
const FIVE = `${VECTORS}${SHORT}${DATA()}${SMALL}
${ENDING}`;

// The numbers of the program, and other numbers that the page tries. The page works out what each should give.
const MORNING = [2400, 2380, 0, 2410, 2395, 5100, 0], EVENING = [2500, 2460, 0, 2390, 2600, 4800, 3300];
const OTHER_MORNING = [3000, 1250, 2222, 0, 4100, 2000, 1999], OTHER_EVENING = [3100, 1250, 2000, 2700, 0, 2600, 2001];
const WHEEL = 0.0021, PLACES = 4;
const turnsOf = (days, morning = MORNING, evening = EVENING, most = 7) => morning.map((turns, i) => i < Math.min(days, most) ? turns + evening[i] : 0);
const kmOf = turns => turns.map(each => each * WHEEL);
const weekOf = turns => Math.round(kmOf(turns).reduce((sum, km) => sum + km, 0));
const memory = (days, morning, evening, {most = 7, km = false, week = false} = {}) => {
  const turns = turnsOf(days, morning, evening, most);
  return {turns: {words: turns}, ...(km && {km: {doubles: kmOf(turns), within: 1e-9}}), ...(week && {week: [weekOf(turns)]})};
};
const OTHERS = {morning: {words: OTHER_MORNING}, evening: {words: OTHER_EVENING}};
// The checks of a step: the numbers as given, other numbers, and other numbers of days.
const checks = (options, lengths) => ({
  expect: {memory: memory(7, MORNING, EVENING, options)},
  again: [
    {name: 'numbers', set: OTHERS, expect: {memory: memory(7, OTHER_MORNING, OTHER_EVENING, options)}},
    ...lengths.map(days => ({name: `days-${days}`, set: {days: [days]}, expect: {memory: memory(days, MORNING, EVENING, options)}})),
  ],
});
// A loop of one pair in each round runs 75 instructions for 7 days, and the vector loop 33.
const MOST = 40;
const SIZE = 164;

const LOOPS = 'The program did not end. Use the Next round button, and watch the register that each loop counts down. It should come to exactly 0, and then the loop should stop.';
const CRASH = 'The program broke off before its last lines. The page marks the line where it stopped, and says why. Step to that line, and look at the registers that it uses.';
// A vector instruction with no vsetvli before it.
const UNSET = String.raw`^(?:(?!\bvsetvli\b)[^])*\bv(?:le\d+|se\d+|add)\.v`;
const UNSET_TEXT = 'A vector instruction ran before `vsetvli` had set up the vector registers. Put the line with `vsetvli` before the loads.';
const FOUR_BYTES = 'The numbers of the lists take 4 bytes each. Ask `vsetvli` for places of 4 bytes, and load and store 4 bytes in each place.';
const OTHER_DAYS = 'The page also put another number of days in memory, and then the sums were wrong. Load the number of days from `days` here, and do not type it.';
const NOTHING = 'Nothing is in `turns` at the end. Step to the store, and read the vector registers and the line above them. Does `vl` say that places are in use? Does the store write the sums to the address of `turns` here?';
// The first run is right, so the general text of a step would find nothing wrong.
const OTHERS_TRIED = 'Your program is right for these rides. The page also tried other rides and other numbers of days, and then the memory was wrong. Which line is right for these numbers only?';
const SAME_SUMS = 'The page also put other numbers of days in memory, and the sums stayed as they were. Does `vsetvli` get the number of days that the program loaded from memory?';
const ENDLESS = 'The loop never ends. In each round the number of days that are left should go down by the number that `vsetvli` gives back. When it is 0, the loop should stop.';
const NO_DAYS = 'The page also tried 0 days. Then the program should store nothing, and end. Does a branch skip the loop when `a0` is 0 at first?';

export default {
  id: 'bike-computer',
  part: 4,
  title: 'A bike computer',
  objective: 'Add many numbers at once, work out kilometres with fractions, and make the program small.',
  intro: [
    'A bike computer counts how often the front wheel turns. From that it works out how far you rode. In this project you write its program, with what you learned in Part 5.',
    'The computer is small, so its program has to be small too. Vectors add the turns of several days at once. Numbers with a fraction give the kilometres, and short instructions make the program fit.',
    'You build one program in five steps. After each step you run the program, and the page checks your work. The project is optional. Your program is kept in this browser.',
  ],
  finished: {
    text: 'Your finished program adds the turns of a morning ride and an evening ride for each day. It works out the kilometres of each day and of the week, and its instructions take at most 164 bytes.',
    table: {head: ['Day', 'Turns', 'Kilometres'], rows: [['1', '4900', '10.29'], ['2', '4840', '10.164'], ['3', '0', '0'], ['4', '4800', '10.08'], ['5', '4995', '10.4895'], ['6', '9900', '20.79'], ['7', '3300', '6.93'], ['Week', '32735', '69']]},
  },
  // The Memory table has room for four labels. The numbers of the rides stand in the program and in the vector registers.
  memory: {days: false, morning: false, evening: false, turns: 'words', wheel: 'doubles', km: 'doubles', week: 'numbers'},
  steps: [{
    id: 'first-days',
    title: 'Add the first days at once',
    registers: ['a0', 't0', 't1', 't3'],
    vectors: ['v1', 'v2', 'v3'],
    goal: [
      'The computer keeps the turns of each ride in memory. The list `morning` has the ride of each morning, and `evening` that of each evening. Each number takes 4 bytes.',
      'Begin with one round of vector instructions:',
      {list: ['Load the number of days from `days` into a register', 'Ask for that many places, for numbers of 4 bytes', 'Load both lists, add them with one instruction, and store the sums at `turns` in memory']},
      'A vector here holds 4 numbers of 4 bytes. So after this step `turns` should hold 4900, 4840, 0 and 4800, and then zeros.',
    ],
    help: [
      'Lesson {how-many} shows how `vsetvli` asks for places. Lesson {use-vl} uses numbers of 4 bytes.',
      'Lessons {vector-load} and {vector-add} show a load, an addition and a store. Each needs the address of its list in a register.',
    ],
    outline: ['the address of days, and the number there in a0', 'the addresses of morning, evening and turns', 'vsetvli for a0 places of 4 bytes', 'load morning and evening into two vector registers', 'add them into a third', 'store the third at turns'],
    program: GIVEN,
    ...checks({most: PLACES}, [3, 0]),
    hints: [
      {phase: 'crash', source: UNSET, text: UNSET_TEXT},
      {phase: 'crash', source: String.raw`\bv[ls]e64\.v\b|\be(?:8|16|64)\b`, text: FOUR_BYTES},
      {phase: 'crash', text: CRASH},
      {phase: 'memory', source: String.raw`\be(?:8|16|64)\b`, text: FOUR_BYTES},
      {phase: 'memory', source: String.raw`^(?![^]*\bvse\d+\.v)`, text: 'Nothing is in `turns` at the end, because no line stores a vector register yet. Write the lines of this step where the comment says Your code here.'},
      {phase: 'memory', holds: {turns: {words: [0, 0, 0, 0, 0, 0, 0]}}, text: NOTHING},
      {phase: 'memory', holds: {turns: {words: [2400, 2380, 0, 2410, 0, 0, 0]}}, text: 'The memory at `turns` holds the morning rides alone. Add the evening rides to them before the store.'},
      {phase: 'memory', holds: {turns: {words: [5000, 4920, 0, 4780, 0, 0, 0]}}, text: 'The memory at `turns` holds each evening ride twice. Load the morning rides into another vector register, and add that one.'},
      {phase: 'memory', holds: {turns: {words: [4800, 4760, 0, 4820, 0, 0, 0]}}, text: 'The memory at `turns` holds each morning ride twice. Load the evening rides into another vector register, and add that one.'},
      {phase: 'again', source: String.raw`\be64\b`, fails: ['days-3'], text: 'The page also tried 3 days, and then 4 sums were stored. ' + FOUR_BYTES},
      {phase: 'again', fails: ['days-3', 'days-0'], text: SAME_SUMS},
      {phase: 'again', fails: ['days-3'], text: OTHER_DAYS},
      {phase: 'again', fails: ['days-0'], text: 'The page also tried 0 days. Then no sum should be stored. Ask `vsetvli` for the number of days that is in memory.'},
      {phase: 'again', fails: ['numbers'], text: 'The page also tried other rides, and the sums were wrong. Load the numbers from the two lists, and do not type them.'},
      {phase: 'again', text: OTHERS_TRIED},
    ],
    general: 'After this step `turns` should hold 4900, 4840, 0 and 4800 and then zeros. Step through your lines, and watch the vector registers and the memory.',
    answer: ONE,
    why: 'The instruction `vsetvli` gives 4 places for the 7 days, so the load, the addition and the store each work on 4 numbers at once.',
    pass: 'One vector addition gave the sums of 4 days. The other 3 days come in the next step.',
  }, {
    id: 'every-day',
    title: 'Do every day',
    registers: ['a0', 't0', 't1', 't3'],
    vectors: ['v1', 'v2', 'v3'],
    goal: [
      'Now let the vector instructions run in a loop, until every day has its sum. The number of days may change, so use the number that `vsetvli` gives back.',
      {list: ['The memory at `turns` should hold 4900, 4840, 0, 4800, 4995, 9900 and 3300', 'The page also tries 3, 5 and 0 days, and other rides', `For 7 days the program may run at most ${MOST} instructions`]},
    ],
    help: [
      'Lesson {any-length} shows a loop over a list of any length. Lesson {use-vl} moves the addresses on for numbers of 4 bytes.',
      'In each round, take the number that `vsetvli` gave back from the days that are left. Each address goes on by 4 bytes for each place.',
    ],
    outline: ['the label add_days before vsetvli', 'after the store: the bytes of this round in a register', 'move each of the three addresses on by them', 'take the places of this round from a0', 'if a0 is not 0, go back to add_days'],
    ...checks({}, [3, 5, 0]),
    expectSteps: MOST,
    hints: [
      {phase: 'endless', text: ENDLESS},
      {phase: 'crash', text: 'The program broke off. Step to the line where it stopped, and look at the address in its register. If the loop ran on past the lists, the days left did not come to exactly 0.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bvse\d+\.v[^]*\n\s*(?:\w+:\s*)?(?:b[a-z]+|j)\s)`, holds: {turns: {words: [4900, 4840, 0, 4800, 0, 0, 0]}}, text: 'Only the first 4 days have their sums, because nothing makes the vector lines run again. Put a label before `vsetvli` here, and a branch back to it after the store.'},
      {phase: 'memory', holds: {turns: {words: [4900, 4840, 0, 4800, 0, 0, 0]}}, text: 'Only the first 4 days have their sums. Use the Next round button. Does the loop run a second round, and where do the three addresses stand then?'},
      {phase: 'again', fails: ['days-5'], source: String.raw`^(?![^]*\bsub\b)`, text: 'The page also tried 5 days, and the sums were wrong. Each round does as many days as `vsetvli` gives back. Take that number from the days that are left.'},
      {phase: 'again', fails: ['days-0'], text: 'The page also tried 0 days, and then `turns` was wrong. With 0 days nothing should be stored. What does your loop do when `a0` is 0 at first?'},
      {phase: 'again', fails: ['days-3'], text: OTHER_DAYS},
      {phase: 'again', text: OTHERS_TRIED},
      {phase: 'steps', text: `The sums are right, but the program runs more than ${MOST} instructions. Use the Next round button and count the rounds. Two rounds of vector instructions are enough for 7 days.`},
    ],
    general: 'The memory at `turns` should hold the sums of all 7 days. Use the Next round button, and see where the addresses stand in each round.',
    answer: TWO,
    why: 'Each round adds as many days as `vsetvli` gives back, and moves each address on by 4 bytes for each of them.',
    pass: 'The loop takes 2 rounds for 7 days: 4 days, then 3. On a processor with longer vectors it would take fewer.',
  }, {
    id: 'kilometres',
    title: 'Work out the kilometres',
    registers: ['a0', 't4', 'ft0', 'ft1'],
    goal: [
      'The wheel goes 0.0021 km in one turn, which is in memory at `wheel` here. Work out how far the bike went on each day:',
      {list: ['Turn the sum of each day into a number with a fraction', 'Multiply it by the number at `wheel`', 'Store the kilometres of the days at `km` in memory, with 8 bytes each']},
      'For the first day this is 4900 times 0.0021, which is 10.29 km. The page also tries 3 and 0 days, and other rides.',
    ],
    help: [
      'Lesson {whole-numbers} turns a whole number into a fraction. Lesson {fraction-register} loads and stores 8 bytes for fractions.',
      'After the first loop `a0` holds 0, so load the number of days again. In this loop, the address of `turns` goes on by 4 bytes, and that of `km` by 8.',
    ],
    outline: ['the number of days in a0 again', 'the addresses of turns and km', 'the number at wheel in a register for fractions', 'if a0 is 0, skip the loop', 'the label each_day', 'load one sum, and turn it into a fraction', 'multiply it, and store it at km', 'move both addresses on, and count a0 down', 'if a0 is not 0, go back to each_day'],
    ...checks({km: true}, [3, 0]),
    hints: [
      {phase: 'endless', text: 'The loop never ends. It should count `a0` down by 1 in each round and stop at 0. Is that number of days still there after the first loop?'},
      {phase: 'crash', text: 'The program broke off. Step to the line where it stopped, and look at the address in its register. If the new loop ran on past the lists, `a0` did not come down to exactly 0.'},
      {phase: 'memory', source: String.raw`\bf[ls]w\b`, text: 'The number at `wheel` takes 8 bytes, like the numbers at `km` here. Load and store them with the instructions for 8 bytes.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bfs[dw]\b)`, text: 'Nothing is in `km` at the end, because no line stores a number with a fraction yet. Write the new loop after the first one, before the lines that end the program.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bdays\b[^]*\bdays\b[^]*\bdays\b)`, holds: {km: {doubles: [0, 0, 0, 0, 0, 0, 0]}}, text: 'Nothing is in `km` at the end. Does the new loop run at all? After the first loop `a0` holds 0. Load the number of days again before this loop.'},
      {phase: 'memory', holds: {km: {doubles: [0, 0, 0, 0, 0, 0, 0]}}, text: 'Nothing is in `km` at the end. Step through one round of the new loop, and watch the registers for fractions. Does a store put each result at the address of `km` here?'},
      {phase: 'memory', holds: {km: {doubles: [4900, 4840, 0, 4800, 4995, 9900, 3300]}}, text: 'The memory at `km` holds the turns, as numbers with a fraction. Multiply each of them by the number at `wheel` before the store.'},
      {phase: 'memory', source: String.raw`\bld\s+\w+\s*,\s*-?\d*\(\s*t1\s*\)`, text: 'Each sum at `turns` takes 4 bytes. An instruction that loads 8 bytes reads two sums as one number.'},
      {phase: 'again', fails: ['days-0'], text: NO_DAYS},
      {phase: 'again', fails: ['days-3'], text: 'The page also tried 3 days, and `km` was wrong. Each register that the new loop uses should get its address there, and not keep one from the first loop.'},
      {phase: 'again', text: OTHERS_TRIED},
    ],
    general: 'The memory at `km` should hold 10.29 for the first day, and the kilometres of each other day after it. Step through one round of your new loop, and watch the registers for fractions.',
    answer: THREE,
    why: 'Each round turns one sum into a fraction, multiplies it by the number at `wheel` and stores the 8 bytes at `km` here.',
    pass: 'The kilometres of each day are in memory. Each multiplication was rounded a little, but 8 bytes keep them very near.',
  }, {
    id: 'week',
    title: 'Show the week in whole kilometres',
    registers: ['a0', 't4', 'ft0', 'ft3'],
    goal: [
      'The screen of the computer has room for whole kilometres only. Add up the kilometres of the week, and round once, at the end:',
      {list: ['Begin with 0 in a register for fractions, and add the kilometres of each day to it', 'After the loop, turn the sum into the nearest whole number', 'Store that whole number at `week` in memory, with 8 bytes']},
      'The week has 68.7435 km, so `week` should hold 69. The page also tries other rides.',
    ],
    help: [
      'Lesson {whole-numbers} shows how a fraction becomes a whole number, and how it is cut off or rounded to the nearest one.',
      'A whole number turned into a fraction gives a 0 to begin with. The register `x0` always holds 0.',
    ],
    outline: ['before the loop: 0 in a register for fractions', 'in the loop: add the kilometres of the day to it', 'after the loop: turn it into the nearest whole number', 'store that at week'],
    ...checks({km: true, week: true}, [3, 0]),
    hints: [
      {phase: 'endless', text: LOOPS},
      {phase: 'crash', text: CRASH},
      {phase: 'memory', source: String.raw`\brtz\b`, holds: {week: [68]}, text: 'The memory at `week` holds 68, so the fraction was cut off. The week has 68.7435 km, and the nearest whole number is 69. Leave out `rtz` there.'},
      {phase: 'memory', holds: {week: [68]}, text: 'The memory at `week` holds 68, and the week has 68.7435 km. Were the kilometres of each day rounded first? Add them as fractions, and round only the sum.'},
      {phase: 'memory', source: String.raw`^(?![^]*\bla\s+\w+\s*,\s*week\b)`, text: 'Nothing is stored at `week` yet. Add the sum to the loop, and after the loop the lines that round it and store it.'},
      {phase: 'memory', holds: {week: [0]}, text: 'The memory at `week` holds 0 at the end. Step through the loop, and watch the sum in its register for fractions. Does it grow by the kilometres of each day, and is it stored at `week` after the loop?'},
      {phase: 'memory', source: String.raw`\bla\s+(\w+)\s*,\s*week\b[^]*?\bfsd\s+\w+\s*,\s*-?\d*\(\s*\1\s*\)`, text: 'The memory at `week` holds the bits of a number with a fraction. The screen needs a whole number there, so turn the sum into one first.'},
      {phase: 'again', fails: ['days-0'], text: 'The page also tried 0 days, and `week` was wrong. Then the sum should be 0. Does your program put 0 there before the loop, and store the sum after it?'},
      {phase: 'again', fails: ['numbers'], text: 'The page also tried other rides, and `week` was wrong. Add the kilometres of each day to the sum, as numbers with a fraction, and round only at the end.'},
      {phase: 'again', text: OTHERS_TRIED},
    ],
    general: 'The memory at `week` should hold 69 at the end, and `km` the kilometres of each day as before. Step through the last lines, and watch the registers for fractions.',
    answer: FOUR,
    why: 'The sum of the week stays a fraction until the end, and `fcvt.l.d` rounds it once, to the nearest whole number.',
    pass: 'The week is rounded once. Rounded day by day it would come to 68, because each rounding moves a day a little, and those changes add up.',
  }, {
    id: 'fit',
    title: 'Make the program fit',
    registers: ['a0', 'a1', 'a2', 'a3'],
    instructions: 'size',
    goal: [
      `The bike computer has little room for its program. Make the instructions take at most ${SIZE} bytes, without a change in what the program stores.`,
      {list: ['Let the assembler use short instructions', 'Then choose registers so that more lines fit in 2 bytes', 'The page tries 3 and 0 days again, and other rides']},
      'The table of instructions shows which lines take 2 bytes, and how many bytes they take in all.',
    ],
    help: [
      'Lesson {two-bytes} shows the line that lets the assembler use short instructions.',
      'Lesson {fit-short} shows which lines fit. Some loads, stores and branches are short only with the registers s0, s1 and a0 to a5.',
      'A load or a store of a fraction can be short too. Some are short when their register is among fs0, fs1 and fa0 to fa5, and their address is in s0, s1 or a0 to a5.',
    ],
    outline: ['the line for short instructions, at the top', 'in the table: find the lines that stay at 4 bytes', 'for a load, a store or a branch among them: change its registers to s0, s1 or a0 to a5', 'run again, and read the new size'],
    ...checks({km: true, week: true}, [3, 0]),
    expectSize: SIZE,
    hints: [
      {phase: 'endless', text: LOOPS},
      {phase: 'crash', text: CRASH},
      {phase: 'size', source: String.raw`^(?![^]*\.option\s+(?:rvc|arch\s*,[^\n]*\+c))`, text: 'The program is right, but every instruction takes 4 bytes. Lesson {two-bytes} shows the line at the top that lets the assembler use instructions of 2 bytes.'},
      {phase: 'size', size: 172, text: 'The program is right and takes 172 bytes. Now find the lines that stay at 4 bytes in the table. A load, a store or a branch is short only with some registers.', more: 'Some instructions fit in 2 bytes only when all their registers are among s0, s1 and a0 to a5. Give a load, a store or a branch such registers.'},
      {phase: 'size', text: `The program is right, but it takes more than ${SIZE} bytes. Look in the table for more lines of 4 bytes whose registers could change.`, more: 'A load or a store of a fraction can be short too. Some are short when their register is among fs0, fs1 and fa0 to fa5, and their address is in s0, s1 or a0 to a5.'},
      {phase: 'again', text: OTHERS_TRIED},
    ],
    general: 'The program should store the same numbers as before. Undo your last change, run again, and change one line at a time.',
    answer: FIVE,
    why: 'Short instructions take 2 bytes where their registers are among s0, s1 and a0 to a5, and a copy in `s1` saves loading the days again.',
    pass: 'Your program fits. The vector instructions still take 4 bytes each, but each of them does the work of several.',
  }].map((step, i, all) => {
    const {expectSteps, expectSize, ...rest} = step, expect = {...step.expect, ...(expectSteps && {steps: {atMost: expectSteps}}), ...(expectSize && {size: {atMost: expectSize}})};
    return {...rest, expect, program: step.program ?? all[i - 1].answer};
  }),
};
