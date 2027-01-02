// SPDX-License-Identifier: MIT
// What learners may write, and what each must lead to. programs.test.mjs runs all of
// it on the real runtime.
//
//   example  what the lesson's program does: regs, out, status, and the lines that
//            Step reports, in order. `build` names the stage at which a program stops
//            that a lesson shows not building
//   tries    each "Try it", as a change to the example, and what it does
//   fault    what the program to mend does before it is mended
//            `phase` names the kind of hint when it is not the one for how the program ran
//   right    changes to that program that must pass
//   passes   [a change in `right`, some words of its own text], when it is not the usual one
//   wrong    [change, some words of the hint they must get, some words of the plainer hint
//            that comes when they make the same kind of mistake again]
//
// A change is a list of [old text, new text]. A program goes by its chapter and its name,
// because each chapter has a `task`. A challenge of the playground goes by its name.
import practice from '../content/first-programs/practice.mjs';
import {EXIT, WRITE} from '../content/system.mjs';
import {FUNCTION, OUTPUT, PAD, RELEASE} from '../content/pico-led/steps.mjs';

// Chapters 17 and 18: right answers that get words of their own.
const PLAIN_FREE = [['    sd t4, 0(t3)\n', '    sd t4, 0(t3)\n    sd x0, 0(t0)\n']];
const FENCE_FREE = [['    sd x0, 0(t0)  # free the lock\n', '    fence rw, w\n    sd x0, 0(t0)\n']];
const FENCE_PLAIN = [['    sd x0, 0(t0)  # free the lock\n', '    fence\n    sd x0, 0(t0)\n']];
const FENCE_LEFT = [['    sd x0, 0(t0)  # free the lock\n', '    fence r, w\n    amoswap.d.rl x0, x0, (t0)\n']];
const FENCE_WW = [['    sd x0, 0(t0)  # free the lock\n', '    fence w, w\n    sd x0, 0(t0)\n']];

// Chapter 16: the task's loop, and its inside with vectors. `vec` changes one part of that inside.
const OLD = '    # One pair in each round\n    lw t4, 0(t1)\n    lw t5, 0(t2)\n    add t4, t4, t5\n    sw t4, 0(t3)\n    addi t1, t1, 4\n    addi t2, t2, 4\n    addi t3, t3, 4\n    addi a0, a0, -1\n';
const vec = ({e = 'e32', load = 'vle32.v', store = 'vse32.v', shift = 2, sub = '    sub a0, a0, t6\n'} = {}) => `    vsetvli t6, a0, ${e}\n    ${load} v1, (t1)\n    ${load} v2, (t2)\n    vadd.vv v3, v1, v2\n    ${store} v3, (t3)\n    slli t4, t6, ${shift}\n    add t1, t1, t4\n    add t2, t2, t4\n    add t3, t3, t4\n${sub}`;
const VEC = vec();
const USE_VL_LONG = [['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4'], ['vle32.v', 'vle64.v'], ['vse32.v', 'vse64.v']];
const TOTAL_NONE = [['    vmv.s.x v2, x0\n', '']];
const TOTAL_EARLY = [['loop:\n    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\n', '    vmv.s.x v2, x0\nloop:\n    vsetvli t3, a0, e64\n']];

// Chapter 10 and the project of Part 3: parts of their programs that an attempt changes.
// Chapter 14: right answers that get words of their own.
const FLOAT_SIX = [['.word 0x40400000', '.float 6.0']], NO_SUM = [['    fadd.d ft2, ft0, ft1\n', '']];
const PARTS_MAIN = [['#file more.s\n', '#file more.s\n.data\n'], ['    la t1, scores\n    ld t2, 8(t1)', '    la t1, extra\n    ld t2, 0(t1)']];
const CALL_INLINE = [['    call cube', '    mul t0, a0, a0\n    mul a0, t0, a0']];
const SPREAD_GIVEN = '.text\nspread:\n    # Your code here\n\n';
const SPREAD = `.text
.globl spread
spread:
    ld t0, 0(a0)
    mv t1, t0
next:
    beq a1, x0, done
    ld t2, 0(a0)
    bge t0, t2, small
    mv t0, t2
small:
    bge t2, t1, on
    mv t1, t2
on:
    addi a0, a0, 8
    addi a1, a1, -1
    j next
done:
    sub a0, t0, t1
`;
const STATS_YOURS = '#file stats.s\n.text\n    # Your code here\n';
const SUM_FN = `.globl sum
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
const STATS_SUM = `#file stats.s\n.text\n${SUM_FN}`;
const LARGEST_FN = `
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
const MEAN_FN = `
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
const STATS_END = '#file numbers.s\n';
const CALL_OF = (name, into) => `    la a0, list\n    li a1, 4\n    call ${name}\n    mv ${into}, a0\n`;
const COUNTED_OF = (name, into) => `    la t0, count\n    ld a1, 0(t0)\n    la a0, list\n    call ${name}\n    mv ${into}, a0\n`;
const CALLED_SUM = CALL_OF('sum', 's1');
const COUNTED_LARGEST = COUNTED_OF('largest', 's2');
const COUNTING = [[CALL_OF('sum', 's1'), COUNTED_OF('sum', 's1')], [CALL_OF('largest', 's2'), COUNTED_OF('largest', 's2')]];
const EMPTY = practice.fix.program;
const S = String.raw;
const COLOURS = S`Red Green Blue\n`;
const HI = 'Hi from RISC-V!\n';
// A line break inside the quotation marks, as somebody makes it who presses Enter there.
const BREAKS = [['Hi Bye', 'Hi\nBye']];
const PLAINLY = 'put `\\n` in that place';
const YOURS = '# Your code here';
// The project of Part 1: lines of its program that an attempt changes.
const STOP = 'skip:\n', LOOK = '    # Is the last bit of t1 on?\n', BACK = '    slli t0, t0, 1\n    srli t1, t1, 1\n';
const NEW = [['li t0, 13', 'li t0, 5'], ['li t1, 11', 'li t1, 1000']], LOOP = 'loop:\n', TALLY = '    addi t4, t4, 1\n';
const SWAP = '    li t4, 0\n    bgeu t0, t1, small\n    mv t3, t0\n    mv t0, t1\n    mv t1, t3\nsmall:\n';
const BELOW = [['li t0, 5', 'li t0, -5'], ['li t1, 1000', 'li t1, -1000']], ZERO = '    li t4, 0\n', LOOP_FOUR = 'loop:\n';
const SIGNS = '    bge t0, x0, signs\n    bge t1, x0, signs\n    sub t0, x0, t0\n    sub t1, x0, t1\nsigns:\n';
const COUNT_ABOVE = `    li t0, 0
next:
    beq a1, x0, done
    ld t1, 0(a0)
    bge a2, t1, skip
    addi t0, t0, 1
skip:
    addi a0, a0, 8
    addi a1, a1, -1
    j next
done:
    mv a0, t0`;
const STRUCT_EDIT = [['ld a0, 8(a0)', 'ld a0, 4(a0)']];
const SQUARES_EDIT = [['    mv s0, a1\n', '    mv t0, a1\n'], ['    mv a0, s0\n', '    mv a0, t0\n']];
const SQUARE_KEEPS = [['    mv s0, a0\n    mul a0, s0, s0', '    addi sp, sp, -16\n    sd s0, 0(sp)\n    mv s0, a0\n    mul a0, s0, s0\n    ld s0, 0(sp)\n    addi sp, sp, 16']];
// Right answers of the chapter Functions that get another word than `pass`. Each is named, so that `passes` can say which.
const OTHER_REGISTER = [['mv t1, a0', 'mv t1, t0']], T3 = [['mv t1, a0\n    li', 'mv t3, a0\n    li'], ['t2, t1, a0', 't2, t3, a0']], IN_FUNCTION = [['mv t1, a0\n    mul a0, a0, t1', 'mul a0, a0, a0']];
const TYPED = [['a0, s2, a0\n', 'a0, s2, a0\n    li s2, 1000\n']];
const NO_S = [['mul s2, a0, a0\n    mul a0, s2, a0', 'mul t0, a0, a0\n    mul a0, t0, a0']], STORE = ['    mv t2, a0\n', '    sd a0, 8(sp)\n'];
const AVERAGE = 'addi sp, sp, -16\n    sd ra, 8(sp)\n    sd a1, 0(sp)\n    call total\n    ld a1, 0(sp)\n    ld ra, 8(sp)\n    addi sp, sp, 16\n    beq a1, x0, empty\n    div a0, a0, a1\nempty:';
const KEEPS_S = [[YOURS, AVERAGE.replace('    sd a1, 0(sp)\n', '    mv s3, a1\n').replace('    ld a1, 0(sp)\n', '    mv a1, s3\n')]];
// Answers that work and break the agreement between functions: the page says so.
const KEEP_CUBE = ['a0, s2, a0\n', 'a0, s2, a0\n    ld s2, 8(sp)\n'];
const CUBE_FULL = [KEEP_CUBE, ['    addi sp, sp, 16\n', '']], CUBE_LW = [['a0, s2, a0\n', 'a0, s2, a0\n    lw s2, 8(sp)\n']];
const CUBE_COPY = [['sd s2, 8(sp)', 'mv t3, s2'], ['a0, s2, a0\n', 'a0, s2, a0\n    mv s2, t3\n']];
const EVEN = ['    call double\n    sd ra, 0(sp)\n', '    sd ra, 0(sp)\n    call double\n'];
const EVEN_FULL = [EVEN, ['    addi sp, sp, 16\n', '']], EVEN_ROOM = [EVEN, ['    addi sp, sp, -16\n', ''], ['    addi sp, sp, 16\n', '']];
const EVEN_T = [['    call double\n    sd ra, 0(sp)\n', '    mv t3, ra\n    call double\n'], ['ld ra, 0(sp)', 'mv ra, t3']];
const EVEN_S = [['    addi sp, sp, -16\n    call double\n    sd ra, 0(sp)', '    mv s1, ra\n    call double'], ['    ld ra, 0(sp)\n    addi sp, sp, 16', '    mv ra, s1']];
const LIST_FULL = [[YOURS, AVERAGE.replace('    addi sp, sp, 16\n', '')]], LIST_ROOM = [[YOURS, AVERAGE.replace('addi sp, sp, -16\n    ', '').replace('    addi sp, sp, 16\n', '')]];
const LIST_T = [[YOURS, 'mv t3, ra\n    mv t4, a1\n    call total\n    mv ra, t3\n    beq t4, x0, empty\n    div a0, a0, t4\nempty:']];
const DRAW = 'mulw t0, t0, t1\n    addw t0, t0, t2\n    li t3, 52\n    remuw t3, t0, t3\n    addi t3, t3, 1';
const FAR = 'addi t1, t0, 3000';
const COUNT = 'mv t1, t0\n    li t2, 0\n    li t3, 10\nloop:\n    divu t1, t1, t3\n    addi t2, t2, 1\n    bne t1, x0, loop';
const LATE = ['_start:\n', ''];

const LARGEST = 'ld t2, 0(t0)\nloop:\n    ld t3, 0(t0)\n    ble t3, t2, next\n    mv t2, t3\nnext:\n    addi t0, t0, 8\n    addi t1, t1, -1\n    bne t1, x0, loop';
const REVERSE = 'slli t2, t1, 3\n    add t2, t0, t2\nloop:\n    addi t2, t2, -8\n    bgeu t0, t2, done\n    ld t3, 0(t0)\n    ld t4, 0(t2)\n    sd t4, 0(t0)\n    sd t3, 0(t2)\n    addi t0, t0, 8\n    j loop\ndone:';
// A copy that stays in its room, and a loop that makes capitals.
const COPY = 'loop:\n    addi t2, t2, -1\n    beq t2, x0, done\n    lbu t3, 0(t0)\n    beq t3, x0, done\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    j loop\ndone:\n    sb x0, 0(t1)';
// An `addi` taken apart, a count of the branches in a list, and the distance of a branch.
const TAKE_APART = 'lw t0, 0(t0)\n    srli t1, t0, 7\n    andi t1, t1, 31\n    srli t2, t0, 15\n    andi t2, t2, 31\n    srai t3, t0, 20';
const COUNT_BRANCHES = 'li t2, 0\n    li t3, 99\nloop:\n    lwu t1, 0(t0)\n    beq t1, x0, done\n    addi t0, t0, 4\n    andi t1, t1, 127\n    bne t1, t3, loop\n    addi t2, t2, 1\n    j loop\ndone:';
const DISTANCE = 'lw t1, 0(t0)\n    # Bits 1 to 4\n    srli t2, t1, 7\n    andi t2, t2, 30\n    # Bits 5 to 10\n    srli t3, t1, 20\n    andi t3, t3, 0x7e0\n    or t2, t2, t3\n    # Bit 11\n    srli t3, t1, 7\n    andi t3, t3, 1\n    slli t3, t3, 11\n    or t2, t2, t3\n    # The sign\n    srai t3, t1, 31\n    slli t3, t3, 12\n    or t2, t2, t3';
const SPLIT = 'li t3, 4096\n    div t1, t0, t3\n    rem t2, t0, t3\n    li t4, 2048\n    blt t2, t4, done\n    addi t1, t1, 1\n    sub t2, t2, t3\ndone:';
const CAPITALS = "li t2, 'a'\n    li t3, 'z'\nloop:\n    lbu t1, 0(t0)\n    beq t1, x0, done\n    bltu t1, t2, next\n    bltu t3, t1, next\n    addi t1, t1, -32\n    sb t1, 0(t0)\nnext:\n    addi t0, t0, 1\n    j loop\ndone:";
// The small processor, in parts.
const READ1 = '    slli t4, t4, 3\n    add t4, t1, t4\n    ld t4, 0(t4)\n', KEEP1 = '    slli t5, t5, 3\n    add t5, t1, t5\n    sd t3, 0(t5)\n';
const LIST2 = ['    addi x1, x0, 3\n', '    addi x1, x0, 3\n    addi x2, x1, 4\n    .word 0\n'], LIST3 = ['    .word 0', '    add x3, x3, x2\n    .word 0'], LIST4 = ['    addi x1, x0, 3', '    addi x0, x0, 9\n    addi x1, x0, 3'];
const LIST5 = ['    .word 0', '    addi x1, x1, -1\n    bne x1, x0, .-8\n    .word 0'], SUM = '    # Add, and keep the result', ON = '    # Go to the next instruction';
const SECOND3 = '    srli t3, t2, 20\n    andi t3, t3, 31\n    slli t3, t3, 3\n    add t3, t1, t3\n    ld t3, 0(t3)\n', GO99 = ['sum:', '    li a0, 99\n    beq t6, a0, branch\nsum:'], STOP5 = '    j next\ndone:\n', STORED = '    sd t3, 0(t5)\n';
const PARTS5 = '    srai t3, t2, 25\n    slli t3, t3, 5\n    add t0, t0, t3\n    srli t3, t2, 8\n    andi t3, t3, 15\n    slli t3, t3, 1\n    add t0, t0, t3\n';
const LAST5 = [GO99, [STOP5, '    j next\nbranch:\n    beq t4, t3, onward\n' + PARTS5 + '    j next\ndone:\n'], ['    addi t0, t0, 4\n', 'onward:\n    addi t0, t0, 4\n']];
// The project of Part 5: lines of its program that an attempt changes.
const BIKE_ADDRESSES = '    la t0, days\n    ld a0, 0(t0)\n    la t1, morning\n    la t2, evening\n    la t3, turns\n';
const BIKE_ROUND = '    vsetvli t0, a0, e32\n    vle32.v v1, (t1)\n    vle32.v v2, (t2)\n    vadd.vv v3, v1, v2\n    vse32.v v3, (t3)\n';
const BIKE_FIRST = BIKE_ADDRESSES + '\n    # The turns of the first days\n' + BIKE_ROUND;
const BIKE_ONWARD = '    slli t4, t0, 2\n    add t1, t1, t4\n    add t2, t2, t4\n    add t3, t3, t4\n    sub a0, a0, t0\n    bne a0, x0, add_days\n';
const BIKE_LOOP = [['    # The turns of the first days\n' + BIKE_ROUND, '    # The turns of each day\nadd_days:\n' + BIKE_ROUND + BIKE_ONWARD]];
const BIKE_KM = '    la t0, days\n    ld a0, 0(t0)\n    la t1, turns\n    la t2, km\n    la t3, wheel\n    fld ft1, 0(t3)\n    beq a0, x0, done\neach_day:\n    lw t4, 0(t1)\n    fcvt.d.l ft0, t4\n    fmul.d ft0, ft0, ft1\n    fsd ft0, 0(t2)\n    addi t1, t1, 4\n    addi t2, t2, 8\n    addi a0, a0, -1\n    bne a0, x0, each_day\ndone:\n';
const BIKE_AFTER = '    bne a0, x0, add_days\n';
const BIKE_KM_IN = (km = BIKE_KM) => [[BIKE_AFTER, BIKE_AFTER + '\n' + km]];
const BIKE_SUM = [['    fld ft1, 0(t3)\n', '    fld ft1, 0(t3)\n    fcvt.d.l ft3, x0\n'], ['    fsd ft0, 0(t2)\n', '    fsd ft0, 0(t2)\n    fadd.d ft3, ft3, ft0\n']];
const BIKE_WEEK = '    fcvt.l.d t4, ft3\n    la t0, week\n    sd t4, 0(t0)\n';
const BIKE_STORE = week => [['done:\n', 'done:\n' + week]];
const BIKE_SHORT = ['# use vectors\n', '# use vectors\n.option rvc\n'];
// The address of days, of week and the length of a round in registers that fit in short instructions.
const BIKE_FITS = [BIKE_SHORT, ['    la t0, days\n    ld a0, 0(t0)\n    la t1, morning', '    la a1, days\n    ld a0, 0(a1)\n    la t1, morning'],
  ['    la t0, days\n    ld a0, 0(t0)\n    la t1, turns', '    la a1, days\n    ld a0, 0(a1)\n    la t1, turns'], ['    fcvt.l.d t4, ft3\n    la t0, week\n    sd t4, 0(t0)', '    fcvt.l.d a4, ft3\n    la a1, week\n    sd a4, 0(a1)'],
  ['vsetvli t0, a0', 'vsetvli a5, a0'], ['slli t4, t0, 2', 'slli t4, a5, 2'], ['sub a0, a0, t0', 'sub a0, a0, a5']];
// The project of Part 6. Each step begins with the answer of the step before.
const VOTE_LOOP = 'count:\n    beq s2, x0, counted\n    lbu t3, 0(t0)\n    bne t3, t5, not_yes\n    addi t1, t1, 1\nnot_yes:\n    bne t3, t6, next\n    addi t2, t2, 1\nnext:\n    addi t0, t0, 1\n    addi s2, s2, -1\n    j count\ncounted:\n';
const VOTE_START = "la t0, votes\n    add t0, t0, s1\n    li t1, 0  # Yes\n    li t2, 0  # No\n    li t5, 'Y'\n    li t6, 'N'\n";
const VOTE_ADDS = '    la t4, yes\n    amoadd.d x0, t1, (t4)\n    la t4, no\n    amoadd.d x0, t2, (t4)\n';
const VOTE_COUNT = VOTE_START + VOTE_LOOP + VOTE_ADDS;
const VOTE_WITH = (from, to) => [[YOURS, VOTE_COUNT.replace(from, () => to)]];
const VOTE_DONE = '    la t4, done\n    li t3, 1\n    amoadd.d t3, t3, (t4)\n    beq t3, x0, finish\n';
const VOTE_LOADS = '    la t4, yes\n    ld t1, 0(t4)\n    la t4, no\n    ld t2, 0(t4)\n';
const VOTE_WINNER = `    la a1, yes_wins\n    li a2, 9\n    blt t2, t1, say\n    la a1, no_wins\n    li a2, 8\n    blt t1, t2, say\n    la a1, tie\n    li a2, 6\nsay:\n    li a0, 1\n    li a7, ${WRITE}\n    ecall\nfinish:\n`;
const VOTE_LAST = (done = VOTE_DONE, loads = VOTE_LOADS, winner = VOTE_WINNER) => [[VOTE_ADDS, VOTE_ADDS + done + loads + winner]];
const VOTE_FENCES = [[VOTE_DONE, '    fence w, w\n' + VOTE_DONE + '    fence r, r\n']];
const VOTE_BOARD = 'board: .ascii "Yes 00, No 00\\n"\n';
const VOTE_MOVE = [VOTE_BOARD, '.data\n' + VOTE_BOARD];
const VOTE_DIGITS = (yes = [4, 5], no = [11, 12]) => `    la a3, board\n    li t5, 10\n    divu t6, t1, t5\n    addi t6, t6, 48\n    sb t6, ${yes[0]}(a3)\n    remu t6, t1, t5\n    addi t6, t6, 48\n    sb t6, ${yes[1]}(a3)\n    divu t6, t2, t5\n    addi t6, t6, 48\n    sb t6, ${no[0]}(a3)\n    remu t6, t2, t5\n    addi t6, t6, 48\n    sb t6, ${no[1]}(a3)\n`;
const VOTE_WRITE = `    li a0, 1\n    mv a1, a3\n    li a2, 14\n    li a7, ${WRITE}\n    ecall\n`;
const VOTE_SHOW = (digits = VOTE_DIGITS(), move = [VOTE_MOVE]) => [...move, ['    ld t2, 0(t4)\n', '    ld t2, 0(t4)\n' + digits + VOTE_WRITE]];
// The project of Part 4: parts of its program that an attempt changes.
const HOT_LOOP = '    ld t2, 0(t0)\n    addi t0, t0, 8\n    add s1, s1, t2\n';
const HOT_ROUND = 'loop:\n' + HOT_LOOP + '    addi t1, t1, -1\n    bne t1, x0, loop';
const HOT_WARM = [['    li s1, 0\nloop:', '    li s1, 0\n    li t5, 24\n    li s2, 0\nloop:']];
const HOT_ADD = '    add s1, s1, t2\n', HOT_COUNT = '    add s2, s2, t3\n';
const HOT_SLT = [[HOT_ADD, HOT_ADD + '    slt t3, t5, t2\n' + HOT_COUNT]];
const HOT_ZERO = [['    li s2, 0\nloop:', '    li s2, 0\n    li s3, 0\nloop:']];
const HOT_OUT = far => [...HOT_ZERO, ['    ld t2, 0(t0)\n', `    ld t2, 0(t0)\n    ld t4, ${far}(t0)\n`], [HOT_COUNT, HOT_COUNT + '    slt t3, t4, t2\n    add s3, s3, t3\n']];
const HOT_THEN = (more = '') => [...HOT_ZERO, [HOT_COUNT, HOT_COUNT + more + '    add s3, s3, t3\n']];
const HOT_NEAR = ['    .dword 28, 26, 23, 20\n.balign 128\noutside:', '    .dword 28, 26, 23, 20\noutside:'];

// Chapter 21: the pieces of the task's answer, and of the practice's.
const BARE_START = ['    # Start code here\n', '    la sp, stack_top\n    la t0, bss_start\n    la t1, bss_end\nclear:\n    bgeu t0, t1, cleared\n    sd x0, 0(t0)\n    addi t0, t0, 8\n    j clear\ncleared:\n'];
const BARE_WAIT = ['    li t0, 0x10000000\n    sb a0, 0(t0)\n', '    li t0, 0x10000000\nwait:\n    lbu t1, 5(t0)\n    andi t1, t1, 0x20\n    beq t1, x0, wait\n    sb a0, 0(t0)\n'];
const BARE_COUNT = ['    call put\n    addi s0, s0, 1\n', '    call put\n    la t0, sent\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n    addi s0, s0, 1\n'];
const BSS16 = [['    addi t1, t0, 8\n', '    addi t1, t0, 16\n']];
const WAIT4 = 'wait:\n    lbu t2, 5(t0)\n    andi t2, t2, 0x20\n    beq t2, x0, wait\n';
const DIGITS = ['digits:\n    ret\n', `digits:
    addi sp, sp, -32
    sd ra, 0(sp)
    sd s0, 8(sp)
    sd s1, 16(sp)
    mv s0, a0
    li s1, 100
    blt s0, s1, tens
    divu a0, s0, s1
    addi a0, a0, 48
    call put
tens:
    li s1, 10
    blt s0, s1, ones
    li t2, 100
    remu a0, s0, t2
    divu a0, a0, s1
    addi a0, a0, 48
    call put
ones:
    li s1, 10
    remu a0, s0, s1
    addi a0, a0, 48
    call put
    ld s1, 16(sp)
    ld s0, 8(sp)
    ld ra, 0(sp)
    addi sp, sp, 32
    ret
`];


// Chapter 19: the parts of its programs that an attempt changes.
const SC_BEFORE = '    mv s1, a0  # keep the answer\n    ecall\n', SC_AFTER = '    ecall\n    mv s1, a0  # keep the answer\n';
const REF_CHECK = '    beq a0, x0, done', LO_KEEP = '    csrw sscratch, t0  # keep t0', LO_BACK = '    csrr t1, sscratch';
const FP_ROOM = 'table: .zero 16', RO_PART = '.section .rodata\nword';
const TASK_PART = '.section .rodata\ntext', WH_DATA = [TASK_PART, '.data\ntext'];
const WHISPER = `mv t4, t0\n    li t2, 'A'\n    li t3, 'Z'\nloop:\n    lbu t1, 0(t0)\n    beq t1, x0, done\n    bltu t1, t2, next\n    bltu t3, t1, next\n    addi t1, t1, 32\n    sb t1, 0(t0)\nnext:\n    addi t0, t0, 1\n    j loop\ndone:\n    li a0, 1\n    mv a1, t4\n    sub a2, t0, t4\n    li a7, ${WRITE}\n    ecall\n    mv s1, a0`;
const BACKWARDS = `mv t1, t0\nfind:\n    lbu t2, 0(t1)\n    beq t2, x0, back\n    addi t1, t1, 1\n    j find\nback:\n    beq t1, t0, done\n    addi t1, t1, -1\n    li a0, 1\n    mv a1, t1\n    li a2, 1\n    li a7, ${WRITE}\n    ecall\n    j back\ndone:`;

// Chapter 22: the lines that mend its programs.
const MEPC4 = '    csrr t0, mepc\n    addi t0, t0, 4\n    csrw mepc, t0\n';
const NEXT4 = '    li t0, 0x02004000\n    ld t1, 0(t0)\n    addi t1, t1, 10\n    sd t1, 0(t0)\n';
const ON_TIMER = ['    # Start the timer here\n', '    la t0, period\n    ld t1, 0(t0)\n    li t0, 0x02004000\n    sd t1, 0(t0)\n    li t0, 0x80\n    csrs mie, t0\n    li t0, 8\n    csrs mstatus, t0\n'];
const TICKS = (move = '    la t0, period\n    ld t2, 0(t0)\n    li t0, 0x02004000\n    ld t1, 0(t0)\n    add t1, t1, t2\n    sd t1, 0(t0)\n') => ['    # Your handler here\n',
  `    addi sp, sp, -24\n    sd t0, 0(sp)\n    sd t1, 8(sp)\n    sd t2, 16(sp)\n    la t0, ticks\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n${move}    ld t2, 16(sp)\n    ld t1, 8(sp)\n    ld t0, 0(sp)\n    addi sp, sp, 24\n`];
const MEPC4T1 = MEPC4.replace(/t0/g, 't1');
const SAVE = ['handler:\n    addi a2', 'handler:\n    addi sp, sp, -16\n    sd t2, 0(sp)\n    sd t3, 8(sp)\n    addi a2'];
const LOAD = ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t3, 8(sp)\n    ld t2, 0(sp)\n    addi sp, sp, 16\n    mret\n'];
// The handler of More practice: it sends the result that `sent` points to, and moves the time on.
const BEAT = (save = ['ra', 'a0', 't0', 't1', 't2'], body = `    la t0, sent
    ld t1, 0(t0)
    addi t2, t1, 1
    sd t2, 0(t0)
    slli t1, t1, 3
    la t0, results
    add t0, t0, t1
    ld a0, 0(t0)
    call digits
    la t0, period
    ld t1, 0(t0)
    li t0, 0x02004000
    ld t2, 0(t0)
    add t2, t2, t1
    sd t2, 0(t0)
`) => ['    # Your handler here\n', `    addi sp, sp, -48\n${save.map((name, i) => `    sd ${name}, ${i * 8}(sp)\n`).join('')}${body}${save.map((name, i) => `    ld ${name}, ${i * 8}(sp)\n`).reverse().join('')}    addi sp, sp, 48\n`];

// The task and the practice page of chapter 23: parts of their programs that an attempt changes.
const T24_YOURS = '    # Your handler here\n';
const T24_HANDLER = '    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n    xori s0, s0, 1 # flip s0\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    mret\ntimer:\n    li t0, 0xd0000000 # SIO\n    bne s0, x0, later\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x28(t0) # flips\nlater:\n    lw t1, 0x1b8(t0) # MTIMECMP\n    li t2, 250000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n';
const T24 = (from, to) => [[T24_YOURS, T24_HANDLER.replace(from, to)]];
const P24_HANDLER = '    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0) # sets\n    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    mret\ntimer:\n    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x20(t0) # clears\n    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n';
const P24 = (from, to) => [[T24_YOURS, P24_HANDLER.replace(from, to)]];
// The handler with its last `mret`, the timer's, in place of `to`.
// The cause with its top bit masked off, then compared with 7: right, as the chapter task allows.
const MASKED = ['    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '    andi t0, t0, 0xff\n    li t1, 7\n    beq t0, t1, timer\n'];
// The handler with the timer's part first: `bne` to the button's part, or `beq` with the button's cause.
const timerFirst = (handler, test = '    li t1, 0x80000007 # the timer\n    bne t0, t1, button\n') => {
  const [head, timer] = handler.split('timer:\n'), button = head.split('    beq t0, t1, timer\n')[1];
  return '    csrr t0, mcause\n' + test + timer + 'button:\n' + button;
};
const BUTTON_TEST = '    li t1, 0x8000000b # the button\n    beq t0, t1, button\n';
// Without the mret that ends the timer's part, which comes first.
const noMiddle = handler => handler.replace(/    mret\nbutton:/, 'button:');
const lastMret = (handler, to) => handler.slice(0, handler.lastIndexOf('    mret\n')) + to;
// The project of Part 7: parts of its program that an attempt changes.
const RG_SETUP = '    # Set up the timer here\n', RG_HANDLER = '    # Your handler here\n';
const RG_VECTOR = '    la t0, handler\n    csrw mtvec, t0\n';
const RG_DUE = '    li t0, 0xd0000000 # SIO\n    sw x0, 0x1bc(t0) # high half\n    li t1, 500000\n    sw t1, 0x1b8(t0) # MTIMECMP\n';
const RG_ON = bits => `    li t1, ${bits}\n    csrs mie, t1\n    csrsi mstatus, 8 # MIE, bit 3\n`;
const RG_LIGHT = '    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0) # sets\n    lw s0, 0x1b0(t0) # MTIME\n    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n';
const RG_ONE = [[RG_SETUP, RG_VECTOR + RG_DUE + RG_ON('0x80 # timer, bit 7')], [RG_HANDLER, RG_LIGHT]];
const RG_ONE_WITH = (from, to) => RG_ONE.map(([a, b]) => [a, b.replace(from, to)]);
// Step 2: the pins, and the press's part before `light`.
const RG_PINS = '    li t0, 0x4002824c # INTE1\n    li t1, 1 << 30 # pin 15 falls\n    sw t1, 0(t0)\n    li t1, 0x00200001 # IRQ 21\n    csrs 0xbe0, t1 # meiea\n';
const RG_WHICH = '    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    beq t0, t1, light\n';
const RG_CLEAR = '    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n';
const RG_MEASURE = '    li t0, 0xd0000000 # SIO\n    lw t1, 0x1b0(t0) # MTIME\n    sub s1, t1, s0\n    li t2, 1 << 25 # pin 25\n    sw t2, 0x20(t0) # clears\n    li s0, 0\n';
const RG_ON1 = RG_ON('0x80 # timer, bit 7');
const RG_TWO = (press = RG_CLEAR + RG_MEASURE, pins = RG_PINS) => [[RG_ON1, pins + RG_ON('0x880 # timer and pins')], ['handler:\n', 'handler:\n' + RG_WHICH + press + '    mret\nlight:\n']];
// Step 3: s3, and the early part.
const RG_S3 = ['    li s1, 0 # reaction, in ticks\n', '    li s1, 0 # reaction, in ticks\n    li s3, 0 # early presses\n'];
const RG_EARLY = test => [RG_S3, [RG_CLEAR + RG_MEASURE + '    mret\n', RG_CLEAR + test + RG_MEASURE + '    mret\nearly:\n    addi s3, s3, 1\n    mret\n']];
// Step 4: s2 and s4, and the end of a round.
const RG_MORE = ['    li s1, 0 # reaction, in ticks\n', '    li s1, 0 # reaction, in ticks\n    li s2, -1 # best time\n    li s4, 0 # rounds\n'];
const RG_ROUND = '    addi s4, s4, 1\n    bgeu s1, s2, slower\n    mv s2, s1\nslower:\n    li t2, 500000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n';
const RG_FOUR = (round = RG_ROUND, more = RG_MORE) => [more, ['    li s0, 0\n    mret\nearly:', '    li s0, 0\n' + round + '    mret\nearly:']];
// New lines typed at the left edge, as a learner on a phone may type them.
const RG_FLAT = ([from, to]) => [from, to.replace(/^[ \t]+/gm, '')];
// The goal does not name the early part's label, so a learner may call it `too_early` or another name.
const RG_TOO = ([from, to]) => [from, to.replace(/\bearly(?=:|\n)/g, 'too_early')];
// The goal names the timer's part `light` but a learner may call it `timer` as a lesson of this part does.
const RG_TIMER = change => [...change, ['beq t0, t1, light', 'beq t0, t1, timer'], ['\nlight:', '\ntimer:']];
// The loop of lesson 23.4 to mend, and the lines that mend it.
const FOLLOW = '    bne a2, x0, loop\n    sw a1, 0(a3)\n    j loop\n', FOLLOW_FIXED = '    bne a2, x0, free\n    sw a1, 0(a3)\n    j loop\nfree:\n    sw a1, 0(a4)\n    j loop\n';
// Chapter 24's task: the set-up with the copies that set and clear bits, and the same with the lessons' loads and stores.
const SETUP_OWN = '    li t0, 0x40023000 # RESET clr\n    li t1, 0x240 # bits 6, 9\n    sw t1, 0(t0)\n    li t0, 0x40020000 # RESETS\nwait:\n    lw t2, 8(t0) # RESET_DONE\n    and t2, t2, t1\n    bne t2, t1, wait\n    li t0, 0x40028000 # IO_BANK0\n    li t1, 5 # SIO\n    sw t1, 0xcc(t0) # GPIO25_CTRL\n    li t0, 0x4003b000 # PADS clr\n    li t1, 0x100 # ISO\n    sw t1, 0x68(t0) # GPIO25\n    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25\n    sw t1, 0x38(t0) # GPIO_OE_SET\n';
const LESSON_STEPS = [RELEASE, FUNCTION, PAD, OUTPUT].join('');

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
      BREAKS,
    ],
    passes: [[BREAKS, 'goes on to the next line']],
    wrong: [
      // Two lines of the program for two lines of Output.
      [[['Hi Bye', S`Hi"` + '\n    .ascii "Bye']], 'at the end of the first text', 'only `Hi` with'],
      [[['Hi Bye', S`Hi "` + '\n    .ascii "Bye']], 'at the end of the first text', 'only `Hi` with'],
      [[['Hi Bye', S`Hi and"` + '\n    .ascii "Bye']], 'at the end of the first text', 'only `Hi` with'],
      [[['Hi Bye', S`Hi\n"` + '\n    .ascii "and Bye']], 'Take that word out of the text'],
      [[['Hi Bye', S`Hi\n"` + '\n    .ascii " Bye']], 'Look at both texts'],
      [[['Hi Bye', S`Hi \n"` + '\n    .ascii "Bye']], 'Look at both texts'],
      [[[S`Hi Bye\n`, 'Hi Bye']], 'has no `\\n` any more', PLAINLY],
      [[[S`Hi Bye\n`, 'HiBye']], 'has no `\\n` any more', PLAINLY],
      // The goal once had the word "and" between the two words, and a learner typed it.
      [[['Hi Bye', 'Hi and Bye']], 'The word `and` should not show', PLAINLY],
      [[['Hi Bye', 'HiBye']], 'where the space was', PLAINLY],
      [[['Hi Bye', 'Hi  Bye']], 'Which word should have', PLAINLY],
      [[['Hi Bye', 'Hi, Bye']], 'Which word should have', PLAINLY],
      [[['Hi Bye', 'Hi & Bye']], 'Which word should have', PLAINLY],
      [[['Hi Bye', S`Hi\ Bye`]], 'Which word should have', PLAINLY],
      [[['Hi Bye', S`Hi Bye\n`]], 'stands after `Bye`', PLAINLY],
      [[['Hi Bye', S`Hi and Bye\n`]], 'stands after `Bye`', PLAINLY],
      [[['Hi Bye', S`\nHi Bye`]], 'stands before `Hi`', PLAINLY],
      [[['Hi Bye', S`Hi and\nBye`]], 'the first line should be only the word `Hi`'],
      [[['Hi Bye', S`Hi and \n Bye`]], 'the first line should be only the word `Hi`'],
      [[['Hi Bye', S`Hi\nand Bye`]], 'the second line should be only the word `Bye`'],
      [[['Hi Bye', S`Hi\n and Bye`]], 'the second line should be only the word `Bye`'],
      [[['Hi Bye', S`Hi \n and Bye`]], 'the second line should be only the word `Bye`'],
      [[['Hi Bye', S`Hi\nand\nBye`]], 'There are three lines now'],
      [[['Hi Bye', 'Hi and\nBye']], 'the first line should be only the word `Hi`'],
      [[['Hi Bye', 'Hi\nand Bye']], 'the second line should be only the word `Bye`'],
      [[['Hi Bye', 'Hi\n    Bye']], 'the second line begins with a space'],
      [[['Hi Bye', 'Hi"\n    "Bye']], 'a text needs `.ascii` before it'],
      [[['Hi Bye', S`Hi\n"Bye`]], 'a quotation mark inside the text'],
      [[['Hi Bye', 'Hi/nBye']], 'leans the wrong way'],
      [[['Hi Bye', 'Hi /n Bye']], 'leans the wrong way'],
      [[['Hi Bye', 'Hi and/nBye']], 'leans the wrong way'],
      [[['Hi Bye', 'HinBye']], 'Put a backslash right before the letter'],
      [[['Hi Bye', 'Hi nBye']], 'Put a backslash right before the letter'],
      [[['Hi Bye', 'Hi n Bye']], 'Put a backslash right before the letter'],
      [[['Hi Bye', 'Hi and nBye']], 'Put a backslash right before the letter'],
      [[['Hi Bye', S`Hi\NBye`]], 'has to be a small `n`'],
      [[['Hi Bye', S`Hi\\nBye`]], 'Take one backslash out'],
      [[['Hi Bye', S`Hi \nBye`]], 'the first line ends with a space'],
      [[['Hi Bye', S`Hi\n Bye`]], 'the second line begins with a space'],
      [[['Hi Bye', S`Hi \n Bye`]], 'the first line ends with a space'],
      [[['Hi Bye', S` Hi\nBye`]], 'beside a quotation mark'],
      [[['Hi Bye', S`Hi\n\nBye`]], 'an empty line above `Bye`'],
      [[['Hi Bye', S`Hi\nBye\n`]], 'an empty line follows'],
      [[['Hi Bye', S`Hi\nBye`], ['.ascii', '.asciz']], 'a zero that does not show'],
      [[['Hi Bye', S`Hi\nBye`], ['.ascii', '.string']], 'a zero that does not show'],
      [[[S`"Hi Bye\n"`, '""']], 'Nothing showed'],
      [[['Hi Bye', 'Hi']], '`Bye` is missing'],
      [[['Hi Bye', S`Hi\nBye`], ['li a0, 1', 'li a0, 3']], 'Are the other lines as they were'],
      [[['Hi Bye', S`Hi\nBye`], ['li a2, length', 'li a2, 4']], 'should show exactly this'],
      [[['Hi Bye', S`hi\nbye`]], 'a large or a small letter is wrong'],
      [[['Hi Bye', 'Hello']], 'should show exactly this'],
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
      [[['t0, x0, 10', 't0, x0, 0']], 'should hold 10 as before'],
      [[['t1, t0, 20', 't1, x0, 20'], ['t2, t1, 5', 't2, t0, 5']], 'Put the `addi` for `t2` back as it was'],
      [[['t1, t0, 20', 't1, t2, 20']], 'holds 0 before you'],
      [[['t1, t0, 20', 't0, x0, 20']], 'When the `addi` for `t1` has run'],
      [[['t1, t0, 20', 't1, x0, 4']], 'When the `addi` for `t1` has run'],
      [[['t0, x0, 10', 't0, x0, 3'], ['t1, t0, 20', 't1, x0, 4'], ['t2, t1, 5', 't2, t1, 1']], 'When the `addi` for `t1` has run'],
      [[['t1, t0, 20', 't1, xo, 20']], 'with a zero'],
      [[['li a7, 93', 'li a7, 9']], 'three lines'],
      [[['li a0, 0', 'li a0, 1']], 'three lines'],
      [[['li a0, 0\n', 'li a0, 0\nagain:\n    j again\n']], 'did not end'],
    ],
  },
  'first-programs/add': {
    example: {regs: {t0: 7, t1: 5, t2: 12}, out: '', status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['t2, t0, t1', 't2, t0, t0']], regs: {t0: 7, t1: 5, t2: 14}, status: 0}],
    fault: {regs: {t0: 0, t1: 5, t2: 5}, status: 0, hint: 'changed `t1` because that register is named first'},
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
      [[['add t1, t2, t0', 'add t0, t0, t1\n    add t0, t0, t2']], 'holds 0 before you'],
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
      [[['add t2, t0, t1', 'add t2, t2, t0\n    add t2, t2, t1'], ['t2, t0, t4', 't2, t2, t4']], 'holds 0 before you'],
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
      [[[FAR, 'li t2, 3000\n    addi t1, t0, 3000']], 'cannot add a register'],
      [[['t0, 3000', 't0, 3,000']], 'write 3000 without a comma'],
      [[[FAR, 'add t1, t0, 3000']], 'takes registers only'],
      [[[FAR, 'li t2, 3000\n    add t1, t0, 3000']], 'in a register already'],
      [[[FAR, 'li t2, 3000\n    addi t1, t0, t2']], 'Which instruction adds two registers'],
      [[['3000\n\n', '2047\n\n']], 'not enough'],
      [[['3000\n\n', '2048\n\n']], 'no room for 3000'],
      [[[FAR, 'li t1, 3000']], 'has not been added'],
      [[[FAR, 'li t2, 3000']], 'Nothing is in `t1` yet'],
      [[[FAR, 'li t0, 3000\n    add t1, t0, t0']], 'The 500 in `t0` is lost'],
      [[[FAR, 'li t1, 3500']], 'right for 500 only'],
      [[[FAR, 'li t2, 3000\n    addi t1, t2, 500']], 'right for 500 only'],
      [[[FAR, 'lui t2, 3000\n    add t1, t0, t2']], 'steps of 4096'],
      [[[FAR, 'li t2, 3000\n    add t1, t0, t3']], 'Which register holds the 3000'],
      [[[FAR, 'li t2, 3000\n    add t0, t0, t2']], 'The 500 in `t0` is lost'],
      [[[FAR, 'li t2, 30000\n    add t1, t0, t2']], 'Two things have to happen'],
    ],
  },
  'first-programs/start': {
    example: {out: HI, status: 0, first: 11},
    tries: [{change: [['\n_start:\n', '\n    li a0, 5\n_start:\n']], out: HI, status: 0, first: 12, never: 9}],
    fault: {regs: {t0: 0, t1: 4}, status: 0, hint: 'The line that puts 3 in `t0` did not run'},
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
      [[['.globl _start\n', '.globl _start\n_start:\n']], 'label `_start` twice'],
      [[LATE], 'is gone'],
      [[['_start:\n', 'start:\n']], 'is gone'],
      [[LATE, ['    addi t1, t0, 4\n', '    addi t1, t0, 4\n_start:\n']], 'which line runs first'],
      [[LATE, ['    ecall\n', '    ecall\n_start:\n']], 'ran past its last line'],
      [[['_start:\n', '_start\n']], 'A label ends with a colon'],
      [[['.globl _start\n', '']], 'cannot find it'],
      [[['t1, t0, 4', 't1, x0, 7']], 'Only the start is in the wrong place'],
      [[['t1, t0, 4', 't1, t0, 7']], 'holds 0 before you'],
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
      [[['    add t2, t0, t1\n', ''], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'the sum that the `add` worked out'],
      [[['add t2, t0, t1', 'li t2, 42'], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'come from the `add` of the two registers'],
      [[['add t2, t0, t1', 'addi t2, t0, 22'], ['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'come from the `add` of the two registers'],
      [[['    ecall\n    li a7, 93\n', '    li a7, 93\n    ecal\n']], 'does not know `ecal`'],
      [[['    li a0, 0\n    ecall\n    li a7, 93\n', '    li a7, 93\n    ecall\n']], 'holds 0 before you'],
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
      [[[YOURS, 'add t2, t0, t1']], 'You are halfway round'],
      [[[YOURS, 'add t2, t0, t0\n    add t2, t2, t1']], 'One short side is missing'],
      [[[YOURS, 'add t2, t1, t1\n    add t2, t2, t0']], 'One long side is missing'],
      [[[YOURS, 'mul t2, t0, t1']], 'size of the ground inside'],
      [[[YOURS, 'add t0, t0, t0\n    add t1, t1, t1\n    add t2, t0, t1']], 'One of the two sides has changed'],
      [[[YOURS, 'li t2, 26']], 'right for this garden only'],
      [[[YOURS, 'addi t2, t0, 18']], 'right for this garden only'],
      [[[YOURS, 'add t2, t0, t0\n    addi t2, t2, 10']], 'tried another garden'],
      [[[YOURS, 'add t2, t2, t0\n    add t2, t2, t1\n    add t2, t2, t0\n    add t2, t2, t1']], 'only if `t2` holds 0'],
      [[[YOURS, 'add t2, t0, t0']], 'one side at a time'],
      [[[YOURS, 'add t2 t0 t1']], 'Put a comma after each part'],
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
  'numbers/hexadecimal': {
    example: {regs: {t0: 42}, status: 0, lines: [5, 8, 9, 10]},
    tries: [{change: [['0x2a', '42']], regs: {t0: 42}, status: 0}, {change: [['0x2a', '0b101010']], regs: {t0: 42}, status: 0}],
    fault: {regs: {t0: 0x2f, t2: 0x43}, status: 0, hint: 'The processor added twenty'},
    right: [[['t0, 20', 't0, 0x20']], [['t0, 20', 't0, 32']], [['t0, 20', 't0, 0b100000']], [['addi t2, t0, 20', 'li t1, 0x20\n    add t2, t1, t0']]],
    wrong: [
      [[['t0, 20', 't0, 0x14']], 'two sixteens and no ones'],
      [[['t0, 20', 't0, 16']], 'You added one sixteen'],
      [[['addi t2, t0, 20', 'li t2, 0x4f']], 'right for 0x2f only'],
      [[['addi t2, t0, 20', 'addi t0, t0, 0x20\n    mv t2, t0']], 'should only read'],
      [[['t0, 20', 't0, x20']], 'number'],
      [[['t0, 20', 't0, 0x2a']], 'What is that number worth'],
    ],
  },
  'numbers/negative': {
    example: {regs: {t0: -5}, status: 0, lines: [5, 8, 9, 10]},
    tries: [{change: [['-5', '-1']], regs: {t0: -1}, status: 0}, {change: [['-5', '-16']], regs: {t0: -16}, status: 0}],
    fault: {regs: {t0: 9, t2: -10}, status: 0, hint: 'one too low'},
    right: [[['not t2, t0', 'not t2, t0\n    addi t2, t2, 1']], [['not t2, t0', 'sub t2, x0, t0']], [['not t2, t0', 'neg t2, t0']], [['not t2, t0', 'addi t2, t0, -1\n    not t2, t2']]],
    wrong: [
      [[['not t2, t0', 'li t2, -9']], 'right for 9 only'],
      [[['    not', '    addi t2, t2, 1\n    not']], 'Should you add 1 before'],
      [[['not t2, t0', 'not t2, t0\n    addi t2, t2, -1']], 'two too low'],
      [[['not t2, t0', 'not t2, t0\n    addi t2, t2, 2']], 'one too high'],
      [[['not t2, t0', 'not t0, t0\n    addi t2, t0, 1']], 'should only read'],
      [[['not t2, t0', 'mv t2, t0']], 'Two steps make a negative'],
      [[['li t0, 9', 'li t0, -9']], 'should only read'],
    ],
  },
  'numbers/wrap': {
    example: {regs: {t0: 0}, status: 0, lines: [5, 8, 11, 12, 13]},
    tries: [{change: [['t0, 1', 't0, 3']], regs: {t0: 2}, status: 0}],
    fault: {regs: {t2: -5}, status: 0, hint: 'the answer is negative'},
    right: [[['t2, t0, t1', 't2, t1, t0']], [['sub t2, t0, t1', 'sub t2, t0, t1\n    neg t2, t2']], [['sub t2, t0, t1', 'neg t2, t0\n    add t2, t2, t1']]],
    wrong: [
      [[['sub t2', 'add t2']], 'the sum of the two readings'],
      [[['sub t2, t0, t1', 'li t2, 5']], 'right for these readings only'],
      [[['sub t2, t0, t1', 'addi t2, t1, 2']], 'right for these readings only'],
      [[['    sub t2, t0, t1\n', '']], 'Nothing is in'],
      [[['sub t2, t0, t1', 'mv t2, t1']], 'How far the counter went is'],
    ],
  },
  'numbers/carry': {
    example: {regs: {t0: -1, t1: 2, t2: 1}, status: 0, lines: [5, 6, 9, 12, 13, 14]},
    tries: [{change: [['0xffffffffffffffff', '6']], regs: {t1: 9, t2: 0}, status: 0}],
    fault: {regs: {t2: 4, t3: 0}, status: 0, hint: 'The program says that the sum fits'},
    right: [
      [['t3, t0, t2', 't3, t2, t0']], [['t3, t0, t2', 't3, t2, t1']],
      [['sltu t3, t0, t2', 'sgtu t3, t0, t2']],
      [['sltu t3, t0, t2', 'li t3, 0\n    bgeu t2, t0, ok\n    li t3, 1\nok:']],
    ],
    wrong: [
      [[['sltu t3, t0, t2', 'sgtu t3, t2, t0']], 'asks if the sum is greater'],
      [[['t3, t0, t2', 't3, t1, t2']], 'The program says that the sum fits'],
      [[['t3, t0, t2', 't3, t2, 20']], 'wrong for other numbers'],
      [[['t3, t0, t2', 't3, t0, t1']], 'The program says that the sum fits'],
      [[['t3, t0, t2', 't3, t1, t0']], 'wrong for other numbers'],
      [[['sltu t3, t0, t2', 'li t3, 1']], 'wrong for other numbers'],
      [[['sltu t3, t0, t2', 'slt t3, t2, t0']], 'reads the numbers as signed'],
      [[['sltu t3, t0, t2', 'slt t3, t0, t2']], 'wrong for other numbers'],
      [[['sltu t3, t0, t2', 'sltu t2, t2, t0']], 'has changed'],
      [[['sltu t3, t0, t2', 'sltu t3, t2, 0\n    addi t3, t3, 5']], 'Which register holds the sum'],
      [[['sltu t3', 'sltv t3']], 'does not know `sltv`'],
    ],
  },
  'numbers/words': {
    example: {regs: {t0: 0x7fffffff, t1: 1, t2: -0x80000000}, status: 0, lines: [6, 6, 7, 10, 13, 14, 15]},
    tries: [{change: [['addw', 'add']], regs: {t2: 0x80000000}, status: 0}],
    fault: {regs: {t2: -0x80000001}, status: 0, hint: 'has more than 32 bits'},
    right: [
      [['sub t2', 'subw t2']], [['sub t2, t0, t1', 'sub t2, t0, t1\n    addiw t2, t2, 0']],
      [['sub t2, t0, t1', 'negw t2, t1\n    addw t2, t0, t2']],
    ],
    wrong: [
      [[['sub t2', 'addw t2']], 'the sum of the two numbers'],
      [[['sub t2, t0, t1', 'addiw t2, t0, -1']], 'another number in `t1`'],
      [[['sub t2, t0, t1', 'li t2, 0x7fffffff']], 'for these two numbers only'],
      [[['sub t2, t0, t1', 'subw t2, t1, t0']], 'the wrong way round'],
    ],
  },
  'numbers/test-bit': {
    example: {regs: {t0: 0xb4, t1: 0x20}, status: 0, lines: [5, 8, 11, 12, 13]},
    tries: [{change: [['li t0, 0xb4', 'li t0, 0x94']], regs: {t1: 0}, status: 0}],
    fault: {regs: {t0: 0xb5, t2: 0xb6}, status: 0, hint: 'carried into the next bit'},
    right: [
      [['addi t2, t0, 1', 'ori t2, t0, 1']], [['addi t2, t0, 1', 'li t1, 1\n    or t2, t0, t1']],
      [['addi t2, t0, 1', 'andi t2, t0, -2\n    addi t2, t2, 1']],
    ],
    wrong: [
      [[['addi t2, t0, 1', 'ori t0, t0, 1']], 'Nothing is in `t2` yet'],
      [[['addi t2, t0, 1', 'andi t2, t0, 1']], 'loses all the other bits'],
      [[['addi t2, t0, 1', 'xori t2, t0, 1']], 'turns a bit round'],
      [[['addi t2, t0, 1', 'mv t2, t0']], 'when bit 0 is on already'],
      [[['addi t2, t0, 1', 'li t2, 0xb5']], 'when bit 0 is on already'],
      [[['addi t2, t0, 1', 'andi t2, t0, 0xff\n    ori t2, t2, 1']], 'a number with more bits'],
      [[['addi t2, t0, 1', 'ori t0, t0, 2\n    mv t2, t0']], 'should only read'],
      [[['addi t2, t0, 1', 'ori t2, t0, 0x20\n    addi t2, t2, 9']], 'The program needs that instruction'],
      [[['addi t2, t0, 1', 'ori t2, t0, t1']], 'a register where the number should be'],
    ],
  },
  'numbers/flip-bit': {
    example: {regs: {t0: 0xb4, t1: 0x94}, status: 0, lines: [5, 8, 11, 12, 13]},
    tries: [{change: [['xori t1, t0, 0x20\n', 'xori t1, t0, 0x20\n    xori t1, t1, 0x20\n']], regs: {t1: 0xb4}, status: 0}],
    fault: {regs: {t0: 0x1b4, t2: 0xa4}, status: 0, hint: 'has a ninth bit'},
    right: [
      [['t0, 0xef', 't0, ~0x10']], [['t0, 0xef', 't0, -17']],
      [['andi t2, t0, 0xef', 'li t1, 0x10\n    not t1, t1\n    and t2, t0, t1']],
      [['andi t2, t0, 0xef', 'ori t2, t0, 0x10\n    xori t2, t2, 0x10']],
      [['andi t2, t0, 0xef', 'andi t1, t0, 0x10\n    sub t2, t0, t1']],
    ],
    wrong: [
      [[['t0, 0xef', 't0, ~0x20']], 'bit 4 is still on'],
      [[['andi t2, t0, 0xef', 'xori t2, t0, 0x10']], 'with bit 4 off already'],
      [[['andi t2, t0, 0xef', 'addi t2, t0, -0x10']], 'with bit 4 off already'],
      [[['t0, 0xef', 't0, 0x1ef']], 'not the bits above it'],
      [[['t0, 0xef', 't0, 0x10']], 'loses the other bits'],
      [[['andi t2, t0, 0xef', 'li t2, 0x1a4']], 'not the bits above it'],
      [[['andi t2, t0, 0xef', 'ori t2, t0, 0x10']], 'needs a 0 in bit 4'],
      [[['andi t2, t0, 0xef', 'andi t0, t0, ~0x10\n    mv t2, t0']], 'should only read'],
    ],
  },
  'numbers/shift': {
    example: {regs: {t0: -8, t1: 0x3ffffffffffffffen}, status: 0, lines: [5, 8, 11, 12, 13]},
    tries: [{change: [['-8', '8']], regs: {t1: 2}, status: 0}, {change: [['-8', '8'], ['srli', 'slli']], regs: {t1: 32}, status: 0}],
    fault: {regs: {t0: -40}, status: 0, hint: 'zeros came in from the left'},
    right: [
      [['srli', 'srai']], [['srli t2, t0, 3', 'srai t2, t0, 1\n    srai t2, t2, 2']],
      [['srli t2, t0, 3', 'li t1, 3\n    sra t2, t0, t1']], [['srli t2, t0, 3', 'li t1, 8\n    div t2, t0, t1']],
    ],
    wrong: [
      [[['srli t2, t0, 3', 'sra t2, t0, 8']], 'How many halves make an eighth'],
      [[['srli t2, t0, 3', 'srai t0, t0, 3']], 'Nothing is in `t2` yet'],
      [[['srli t2, t0, 3', 'srai t2, t0, 64']], 'by 0 to 63 places'],
      [[['srli', 'slli']], 'moved to the left'], [[['srli t2, t0, 3', 'srai t2, t0, 2']], 'Your answer is a quarter'],
      [[['srli t2, t0, 3', 'srai t2, t0, 1']], 'Your answer is a half'], [[['srli t2, t0, 3', 'srai t2, t0, 8']], 'How many halves make an eighth'],
      [[['srli t2, t0, 3', 'srai t2, t0, 4']], 'How many halves make an eighth'],
      [[['srli t2, t0, 3', 'li t2, -5']], 'right for -40 only'],
      [[['srli t2, t0, 3', 'neg t2, t0\n    srli t2, t2, 3']], 'the sign is lost'],
      [[['srli t2, t0, 3', 'neg t2, t0\n    srli t2, t2, 3\n    neg t2, t2']], 'right for -40 only'],
    ],
  },
  'numbers/compare': {
    example: {regs: {t0: -0x8000000000000000, t1: 5, t2: 1}, status: 0, lines: [5, 5, 8, 9, 12, 13, 14]},
    tries: [{change: [['slt t2', 'sltu t2']], regs: {t2: 0}, status: 0}],
    fault: {regs: {t1: -3, t2: 12, t0: 0}, status: 0, hint: 'reads -3 as a very large number'},
    right: [
      [['sltu', 'slt']], [['sltu t0, t1, t2', 'sgt t0, t2, t1']],
      [['sltu t0, t1, t2', 'li t0, 0\n    bge t1, t2, ok\n    li t0, 1\nok:']],
      [['sltu t0, t1, t2', 'sub t0, t1, t2\n    slt t0, t0, x0']],
    ],
    wrong: [
      [[['sltu t0', 'sgt t0']], 'if the second temperature is colder'],
      [[['sltu t0, t1, t2', 'slt t0, t2, t1']], 'the order of the last two registers'],
      [[['sltu t0, t1, t2', 'sltu t0, t2, t1']], 'only by luck'],
      [[['sltu t0, t1, t2', 'li t0, 1']], 'wrong for other temperatures'],
      [[['sltu t0, t1, t2', 'slt t0, t1, x0']], 'wrong for other temperatures'],
      [[['sltu t0, t1, t2', 'sub t0, t1, t2']], 'reads its two numbers as signed'],
      [[['li t1, -3', 'li t1, 3']], 'should only read'],
    ],
  },
  'numbers/overflow': {
    example: {regs: {t0: 0x7fffffffffffffffn, t1: 1, t2: -0x8000000000000000, t3: 1}, status: 0, lines: [5, 5, 5, 6, 9, 10, 13, 14, 15]},
    tries: [{change: [['0x7fffffffffffffff', '100']], regs: {t2: 101, t3: 0}, status: 0}],
    fault: {regs: {t2: 2, t3: 1, t4: 1, t5: 1}, status: 0, hint: 'the two answers agree and the sum fits'},
    right: [
      [['or t5', 'xor t5']], [['or t5, t3, t4', 'xor t5, t4, t3']],
      [['or t5, t3, t4', 'sub t5, t3, t4\n    sltu t5, x0, t5']],
      [['or t5, t3, t4', 'li t5, 0\n    beq t3, t4, ok\n    li t5, 1\nok:']],
    ],
    wrong: [
      [[['or t5', 'and t5']], 'the two answers agree and the sum fits'], [[['or t5', 'sub t5']], 'right for the sum of 5'],
      [[['or t5, t3, t4', 'li t5, 0']], 'right for the sum of 5'], [[['or t5', 'sltu t5']], 'right for the sum of 5'],
      [[['or t5', 'add t5']], 'Which instruction gives 0'],
      [[['add t2, t0, t1', 'sub t2, t0, t1']], 'Leave `t2` as the `add` worked it out'],
    ],
  },
  'decisions/branch': {
    example: {regs: {t0: 7, t1: 5, t2: 5}, status: 0, lines: [4, 5, 6, 9, 10, 16, 17, 18]},
    tries: [{change: [['li t0, 7', 'li t0, 3']], regs: {t2: 3}, status: 0, lines: [4, 5, 6, 13, 16, 17, 18]}],
    fault: {regs: {t0: 50, t2: 4}, status: 0, hint: 'exactly 50'},
    right: [
      [['blt t1, t0', 'ble t1, t0']], [['blt t1, t0', 'bge t0, t1']], [['li t1, 50', 'li t1, 49']],
      [['    li t2, 0\n    blt t1, t0, done\n    li t2, 4\n', '    li t2, 4\n    blt t0, t1, done\n    li t2, 0\n']],
      [['    li t2, 0\n    blt t1, t0, done\n    li t2, 4\n', '    slt t2, t0, t1\n    slli t2, t2, 2\n']],
    ],
    wrong: [
      [[['    li t2, 0\n    blt t1, t0, done\n    li t2, 4\n', '    li t2, 0\n    li t2, 4\n    bge t0, t1, done\n']], 'Which line puts the 4 in `t2` last'],
      [[['blt t1, t0', 'beq t1, t0']], 'but 70 is not'], [[['blt t1, t0, done', 'j done']], 'every price is free'],
      [[['    li t2, 4\n', '']], 'every price is free'], [[['blt t1, t0', 'blt t0, t1']], 'did not jump'],
      [[['blt t1, t0', 'bge t1, t0']], 'some costs came out wrong'], [[['blt t1, t0', 'bne t1, t0']], 'did not jump'],
      [[['li t0, 50', 'li t0, 51']], 'should only read'], [[['blt t1, t0', 'blt t1, 50']], 'number where a register should be'],
      [[['blt t1, t0, done', 'blt t1, t0, dome']], 'nothing in the program has that name'],
      [[['li t2, 4', 'li t2, 5'], ['li t2, 0', 'li t2, 7']], 'The cost should be 0 or 4'],
    ],
  },
  'decisions/jump': {
    example: {regs: {t1: 15}, status: 0, lines: [4, 5, 11, 12, 6, 7, 16, 17, 18]},
    tries: [{change: [['    jal t0, twice\n', '    jal t0, twice\n    jal t0, twice\n']], regs: {t1: 29}, status: 0}],
    fault: {crash: true, help: 'jumped to address 0,', hint: 'that register holds no address yet'},
    right: [
      [['    j twice', '    jal t0, twice']],
      [['    j twice\n    jal t0, twice\n', '    jal t2, twice\n    jal t2, twice\n'], ['jr t0', 'jr t2']],
      [['    j twice\n    jal t0, twice\n', '    add t1, t1, t1\n    add t1, t1, t1\n']],
      [['    j twice\n    jal t0, twice\n', '    jal twice\n    jal twice\n'], ['jr t0', 'ret']],
    ],
    wrong: [
      [[['j twice', 'jal x0, twice']], 'keeps no way back'],
      [[['jr t0', 'ret']], 'The `jr` was right as it stood'], [[['jr t0', 'jr t1']], 'The `jr` was right as it stood'],
      [[['j twice', 'jal t2, twice']], 'in another register now'],
      [[['    j twice\n', '']], 'only once'], [[['    j twice\n    jal t0, twice\n', '']], 'Nothing was made twice'],
      [[['    j twice', '    jal t1, twice']], 'The way back is in `t1`'],
      [[['    j twice\n    jal t0, twice\n', '    jal t0, twice\n    j twice\n']], 'goes round and round'],
      [[['    j twice', '    jal twice']], 'in another register now'],
      [[['    j twice', '    jal t0, twice\n    jal t0, twice']], 'three times'],
      [[['    j twice', '    jal t0, twice'], ['    addi t1, t1, 1\n', '']], 'The 1 is missing'],
      [[['    j twice\n    jal t0, twice\n    addi t1, t1, 1\n', '    li t1, 13\n']], 'right for 3 only'],
      [[['jr t0', 'j done']], 'come back both times'],
    ],
  },
  'decisions/loop': {
    example: {regs: {t0: 3, t1: 4, t2: 6}, status: 0, lines: [4, 5, 6, 9, 10, 11, 12, 9, 10, 11, 12, 9, 10, 11, 12, 9, 16, 17, 18]},
    tries: [{change: [['li t0, 3', 'li t0, 0']], regs: {t2: 0}, status: 0, never: 10}],
    fault: {regs: {t2: 64}, status: 0, hint: 'once too often'},
    right: [
      [['bge t0, x0', 'bne t0, x0']], [['bge t0, x0', 'blt x0, t0']], [['bge t0, x0, loop', 'bnez t0, loop']],
      [['bge t0, x0, loop', 'li t1, 1\n    bge t0, t1, loop']],
      [['loop:\n    add t2, t2, t2\n    addi t0, t0, -1\n    bge t0, x0, loop\n', 'loop:\n    beq t0, x0, done\n    add t2, t2, t2\n    addi t0, t0, -1\n    j loop\ndone:\n']],
      [['loop:\n    add t2, t2, t2\n    addi t0, t0, -1\n    bge t0, x0, loop\n', '    sll t2, t2, t0\n']],
    ],
    wrong: [
      [[['li t2, 1', 'li t2, 0']], 'Twice 0 is still 0'],
      [[['bge t0, x0', 'beq t0, x0']], 'ran only once'], [[['bge t0, x0', 'blt t0, x0']], 'ran only once'],
      [[['    addi t0, t0, -1\n', '']], 'goes round for ever'], [[['bge t0, x0, loop', 'j loop']], 'goes round for ever'],
      [[['t0, t0, -1', 't0, t0, 1']], 'goes round for ever'],
      [[['li t0, 5', 'li t0, 4']], 'Leave the 5'], [[['bge t0, x0, loop\n', 'bge t0, x0, loop\n    li t2, 32\n']], 'right for 5 times only'],
      [[['bge t0, x0, loop', 'li t1, 1\n    blt t1, t0, loop']], 'one time too few'],
      [[['add t2, t2, t2', 'addi t2, t2, 2']], 'as many times as'],
    ],
  },
  'decisions/multiply': {
    example: {regs: {t0: -2, t1: 3, t2: -6, t3: -1}, status: 0, lines: [5, 6, 9, 10, 13, 14, 15]},
    tries: [{change: [['-2', '2']], regs: {t2: 6, t3: 0}, status: 0}],
    fault: {regs: {t2: -10, t3: -1}, status: 0, hint: 'reads the bits in `t0` as -1'},
    right: [[['mulh ', 'mulhu ']], [['mulh t3, t0, t1', 'mulhu t3, t1, t0']]],
    wrong: [
      [[['mulh ', 'mul ']], 'the lower half again'], [[['mulh t3, t0, t1', 'mulhsu t3, t1, t0']], 'first number as signed'],
      [[['mulh t3, t0, t1', 'li t3, 9']], 'these two numbers only'], [[['mulh t3, t0, t1', 'mulhsu t3, t0, t1']], 'reads the bits in `t0` as -1'],
      [[['mul t2', 'mulhu t2']], 'Only the upper half'], [[['mulh t3, t0, t1', 'mv t3, t1']], 'look at the instruction for the upper half'],
    ],
  },
  'decisions/divide': {
    example: {regs: {t0: -7, t1: 3, t2: -2, t3: -1}, status: 0, lines: [5, 6, 9, 10, 13, 14, 15]},
    tries: [{change: [['-7\n', '7\n']], regs: {t2: 2, t3: 1}, status: 0}, {change: [['-7\n', '7\n'], ['t1, 3', 't1, 0']], regs: {t2: -1, t3: 7}, status: 0}],
    fault: {regs: {t1: 135, t3: 2, t4: 1}, status: 0, hint: 'share 135 by 2'},
    right: [
      [['t4, t1, t3', 't4, t1, t2']], [['rem t4, t1, t3', 'remu t4, t1, t2']],
      [['rem t4, t1, t3', 'mul t4, t3, t2\n    sub t4, t1, t4']],
    ],
    wrong: [
      [[['rem t4, t1, t3', 'rem t4, t2, t1']], 'share 60 by 135'], [[['rem t4, t1, t3', 'li t4, 15']], 'right for 135 minutes only'],
      [[['div t3, t1, t2', 'div t1, t1, t2']], 'have changed'], [[['div t3', 'rem t3'], ['rem t4', 'div t4']], 'The 2 hours in `t3` were right'],
      [[['rem t4, t1, t3', 'mul t4, t3, t2']], 'the remainder when you share'], [[['rem t4, t1, t3', 'sub t4, t1, t2']], 'the remainder when you share'],
    ],
  },
  'lists/load': {
    example: {regs: {t0: 69888, t1: 250}, status: 0, lines: [8, 8, 9, 12, 13, 14]},
    tries: [{change: [['250', '7']], regs: {t0: 69888, t1: 7}, status: 0}],
    fault: {regs: {t1: 69888, t2: 69893}, status: 0, hint: 'added 5 to an address'},
    right: [
      [['addi t2', 'ld t1, 0(t1)\n    addi t2']], [['addi t2, t1', 'ld t3, 0(t1)\n    addi t2, t3']], [['addi t2, t1, 5', 'ld t2, 0(t1)\n    addi t2, t2, 5']],
      [['la t1, coins', 'ld t1, coins']], [['addi t2', 'ld t1, (t1)\n    addi t2']], [['addi t2, t1, 5', 'ld t1, 0(t1)\n    li t3, 5\n    add t2, t1, t3']],
    ],
    wrong: [
      [[['addi t2', 'ld t9, 0(t1)\n    addi t2']], 'does not know a register called `t9`'], [[['addi t2', 'ld T1, 0(t1)\n    addi t2']], 'in small letters'], [[['addi t2', 'ld t1, 0(T1)\n    addi t2']], 'in small letters'],
      [[['addi t2', 'ld coins, 0(t1)\n    addi t2']], 'The name `coins` marks a place'], [[['addi t2, t1, 5', 'ld t2, 0(t1), 5']], 'There is too much here'],
      [[['addi t2, t1, 5', 'ld t2, 5(t1)']], 'not a number of coins'], [[['addi t2, t1, 5', 'ld t1, 0(t1)\n    addi t1, t1, 5']], 'should be in `t2` instead'],
      [[['addi t2', 'ld t1, coins(t1)\n    addi t2']], 'There is a name where the number should be'], [[['addi t2', 'ld t1, 3000(t1)\n    addi t2']], 'from -2048 to 2047'],
      [[['addi t2, t1, 5', 'addi t2, coins, 5']], 'marks a place in the program'], [[['addi t2, t1, 5', 'addi t2, 0(t1), 5']], 'Load the number into a register first'],
      [[['addi t2', 'ld t1, 0(t0)\n    addi t2']], 'nothing puts an address in `t0`'], [[['la t1, coins\n', 'la t1, coins\n    ld t1, 0(t1)\n    ld t1, 0(t1)\n']], 'that number is not the address'],
      [[['la t1, coins', 'ld t1, coins\n    ld t1, 0(t1)']], 'that number is not the address'],
      [[['addi t2, t1, 5', 'ld t2, 0(t1)']], '5 new coins are missing'], [[['addi t2', 'ld t3, 0(t1)\n    addi t2']], 'which register does the `addi` read'],
      [[['t2, t1, 5', 't2, t2, 5']], 'a register that holds 0'], [[['la t1, coins', 'li t1, 40']], 'right for 40 coins only'], [[['addi t2, t1, 5', 'li t2, 45']], 'right for 40 coins only'],
      [[['coins:', 'money:'], ['t1, coins', 't1, money'], ['addi t2', 'ld t1, 0(t1)\n    addi t2']], 'that name is gone'],
      [[['.dword 40', '.dword 45'], ['addi t2, t1, 5', 'ld t2, 0(t1)']], 'right for 40 coins only'],
      [[['la t1, coins', 'li t1, 69892\n    ld t1, 0(t1)']], 'moved the program'],
      [[['addi t2', 'ld t1, t1\n    addi t2']], 'brackets'], [[['addi t2', 'ld t1, 0(coins)\n    addi t2']], 'brackets'], [[['la t1', 'li t1']], 'Use `la`'],
      [[['addi t2', 'ld t1, 0 t1\n    addi t2']], 'brackets'], [[['addi t2', 'ld t1\n    addi t2']], 'brackets'], [[['t1, coins', 't1, coin']], 'nothing in the program has that name'],
    ],
  },
  'lists/store': {
    example: {regs: {t0: 69896, t1: 100}, status: 0, lines: [8, 8, 9, 10, 11, 14, 15, 16]},
    tries: [{change: [['    sd t1, 0(t0)\n', '']], regs: {t1: 100}, status: 0}],
    fault: {crash: true, hint: 'used the 45 as an address', help: 'part of memory that the program may not use'},
    right: [
      [['sd t1, 0(t2)', 'sd t2, 0(t1)']], [['sd t1, 0(t2)', 'sd t2, (t1)']], [['sd t1, 0(t2)', 'sd t2, best, t3']],
      [['la t1', 'la t3'], ['sd t1, 0(t2)', 'sd t2, 0(t3)']], [['sd t1, 0(t2)', 'mv t3, t2\n    sd t3, 0(t1)']],
    ],
    wrong: [
      [[['sd t1, 0(t2)', 'sd best, 0(t1)']], 'The name `best` marks a place'], [[['sd t1, 0(t2)', 'sd 0(t1), t2']], 'comes after the comma'],
      [[['la t1, best', 'la t2, best'], ['li t2, 45', 'li t1, 45']], 'your program puts an address there'],
      [[['sd t1, 0(t2)', 'sd 45, 0(t1)']], 'a number where a register should be'], [[['sd t1, 0(t2)', 'sd t2 0(t1)']], 'Put a comma after the first register'],
      [[['sd t1, 0(t2)', 'sd t1, 0(t1)']], 'holds the address and not the score'], [[['sd t1, 0(t2)', 'sd t2, 0(t2)']], 'Look at the register in brackets'],
      [[['sd t1, 0(t2)', 'ld t2, 0(t1)']], 'copies the other way'], [[['sd t1, 0(t2)', 'ld t1, 0(t2)']], 'used the 45 as an address'],
      [[['sd t1, 0(t2)', 'sd t2, 8(t1)']], 'is a distance'], [[['    sd t1, 0(t2)\n', '']], 'Something has to store'],
      [[['sd t1, 0(t2)', 'mv t1, t2']], 'Something has to store'], [[['sd t1, 0(t2)', 'li t3, 45\n    sd t3, 0(t1)']], 'another score in `t2`'],
      [[['.dword 30', '.dword 45'], ['    sd t1, 0(t2)\n', '']], 'does not store a score'],
      [[['la t1, best', 'li t1, 69892'], ['sd t1, 0(t2)', 'sd t2, 0(t1)']], 'moved the program'], [[['best:', 'top:'], ['t1, best', 't1, top'], ['sd t1, 0(t2)', 'sd t2, 0(t1)']], 'The name `best` is gone'],
      [[['sd t1, 0(t2)', 'sd t2, t1']], 'brackets'], [[['sd t1, 0(t2)', 'sd 0(t1), t2']], 'After `sd`'], [[['sd t1, 0(t2)', 'ld t3, 0(t1)\n    sd t3, 0(t1)']], 'Does any line change'],
    ],
  },
  'lists/next-number': {
    example: {regs: {t0: 69892, t1: 98, t2: 125}, status: 0, lines: [8, 8, 9, 10, 13, 14, 15]},
    tries: [{change: [['16(t0)', '0(t0)']], regs: {t2: 110}, status: 0}],
    fault: {regs: {t1: 3, t2: '576460752303423488'}, status: 0, hint: 'neither the 3 nor the 8'},
    right: [
      [['1(t0)', '8(t0)']], [['ld t2, 1(t0)', 'addi t3, t0, 8\n    ld t2, 0(t3)']], [['ld t2, 1(t0)', 'ld t2, pair+8']],
      [['ld t1, 0(t0)\n    ld t2, 1(t0)', 'ld t2, 8(t0)\n    ld t1, 0(t0)']],
    ],
    wrong: [
      [[['1(t0)', '8(t0)'], ['    sd t1, 8(t0)\n', '']], 'Your program loaded the 3'], [[['1(t0)', '8(t0)'], ['sd t1, 8(t0)', 'sd t1, 16(t0)']], 'Your program loaded the 3'],
      [[['1(t0)', '9(t0)']], 'where no row of the Memory table begins'], [[['1(t0)', '12(t0)']], 'where no row of the Memory table begins'],
      [[['1(t0)', '0(t0)']], 'both numbers are 3'], [[['1(t0)', '16(t0)']], 'from a place after the list'], [[['1(t0)', '2(t0)']], 'where no row of the Memory table begins'], [[['1(t0)', '4(t0)']], 'where no row of the Memory table begins'],
      [[['1(t0)', '64(t0)']], 'from a place after the list'], [[['ld t2, 1(t0)\n    sd t2, 0(t0)\n    sd t1, 8(t0)', 'ld t2, 8(t0)\n    sd t1, 0(t0)\n    sd t2, 8(t0)']], 'as they did at the start'],
      [[['ld t1, 0(t0)\n    ld t2, 1(t0)\n    sd t2, 0(t0)\n    sd t1, 8(t0)', 'ld t2, 8(t0)\n    sd t2, 0(t0)\n    ld t1, 0(t0)\n    sd t1, 8(t0)']], 'both numbers are 8'],
      [[['3, 8', '8, 3'], ['    ld t1, 0(t0)\n    ld t2, 1(t0)\n    sd t2, 0(t0)\n    sd t1, 8(t0)\n', '']], 'right for 3 and 8 only'],
      [[['ld t1, 0(t0)\n    ld t2, 1(t0)', 'li t1, 3\n    li t2, 8']], 'right for 3 and 8 only'], [[['la t0, pair', 'li t0, 69900'], ['1(t0)', '8(t0)']], 'moved the program'],
      [[['ld t2, 1(t0)', 'addi t0, t0, 8\n    ld t2, 0(t0)']], 'counts from the new address'], [[['ld t2, 1(t0)', 'ld t2, t1(t0)']], 'a register where the number should be'], [[['sd t2, 0(t0)', 'sd t2, 1(t0)']], 'Load both numbers first'],
      [[['ld t2, 1(t0)', 'ld t2, 1(t1)']], 'no memory'], [[['pair:', 'two:'], ['t0, pair', 't0, two'], ['1(t0)', '8(t0)']], 'The name `pair` is gone'],
    ],
  },
  'lists/walk': {
    example: {regs: {t0: 69936, t1: 0, t2: 13, t3: 2}, status: 0, lines: [8, 8, 9, 10, 12, 13, 14, 15, 16, 12, 13, 14, 15, 16, 12, 13, 14, 15, 16, 18, 19, 20]},
    tries: [{change: [['4, 7, 2', '4, 7, 2, 10']], regs: {t2: 13}, status: 0}, {change: [['4, 7, 2', '4, 7, 2, 10'], ['t1, 3', 't1, 4']], regs: {t2: 23}, status: 0}],
    fault: {regs: {t2: 138, t3: 100}, status: 0, hint: 'the 12 is missing'},
    right: [
      [['    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n']], [['ld t3, 0(t0)', 'ld t3, -8(t0)']],
      [['la t0, sold', 'la t0, sold-8']], [['la t0, sold', 'la t0, sold\n    addi t0, t0, -8']], [['    addi t0, t0, 8\n    ld t3, 0(t0)\n', '    ld t3, 0(t0)\n    addi t0, t0, 8\n']],
    ],
    wrong: [
      [[['li t1, 3', 'li t1, 2'], ['li t2, 0', 'ld t2, 0(t0)']], 'has to start with 3'],
      [[['    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n', '    add t2, t2, t3\n    ld t3, 0(t0)\n    addi t0, t0, 8\n']], 'the `add` runs before the `ld`'],
      [[['    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n', '    ld t3, 8(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n']], 'Which distance reaches that number itself'],
      [[['t1, 3', 't1, 2']], 'the 12 is still missing'], [[['    addi t0, t0, 8\n', '']], 'adds the 12 three times'], [[['t1, 3', 't1, 2'], ['ld t3, 0(t0)', 'ld t3, -8(t0)']], 'last day is missing'],
      [[['t1, 3', 't1, 4'], ['ld t3, 0(t0)', 'ld t3, -8(t0)']], 'once too often'], [[['.dword 100', '.dword 12']], 'these three days only'], [[['li t2, 0', 'li t2, -88']], 'these three days only'],
      [[['add t2, t2, t3', 'mv t2, t3'], ['ld t3, 0(t0)', 'ld t3, -8(t0)']], 'only the last number'], [[['add t2, t2, t3', 'add t2, t2, x0']], 'Nothing was added'],
      [[['    addi t1, t1, -1\n', '']], 'has to go down by 1'], [[['    addi t1, t1, -1\n', ''], ['    addi t0, t0, 8\n', '']], 'never ends'], [[['la t0, sold', 'li t0, 69904']], 'moved the program'], [[['    bne t1, x0, loop\n', '    bne t1, x0, loop\n    li t2, 50\n']], 'these three days only'],
      [[['ld t3, 0(t0)', 'ld t3, 8(t0)']], 'Step through the first round'], [[['addi t0, t0, 8', 'addi t0, t0, 1']], 'Step through the first round'],
      [[['    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n'], ['    addi t1, t1, -1\n    bne t1, x0, loop\n', '    la t4, price\n    bltu t0, t4, loop\n']], 'a count of 2'],
    ],
  },
  'lists/place': {
    example: {regs: {t0: 69900, t1: 2, t2: 69916, t3: 4}, status: 0, lines: [8, 8, 9, 10, 11, 12, 15, 16, 17]},
    tries: [{change: [['li t1, 2', 'li t1, 0']], regs: {t3: 5}, status: 0}, {change: [['li t1, 2', 'li t1, 4']], regs: {t3: '8316303531241917249'}, status: 0}],
    fault: {regs: {t3: '5497558138880'}, status: 0, hint: 'adds only 3 to the address'},
    right: [
      [['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t2']], [['add t2, t0, t1', 'slli t1, t1, 3\n    add t2, t0, t1']], [['add t2, t0, t1', 'li t4, 8\n    mul t2, t1, t4\n    add t2, t0, t2']],
      [['add t2, t0, t1', 'add t2, t1, t1\n    add t2, t2, t2\n    add t2, t2, t2\n    add t2, t2, t0']],
    ],
    wrong: [
      [[['add t2, t0, t1', 'slli t2, t1, 2\n    add t2, t0, t1']], '`add` adds only 3'],
      [[['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t1']], 'still adds the 3'], [[['add t2, t0, t1', 'slli t4, t1, 3\n    add t2, t1, t0']], 'still adds the 3'],
      [[['ld t3, 0(t2)', 'ld t3, 24(t0)']], 'asked for places 0 and 1'], [[['li t1, 3', 'li t1, 24']], 'asked for places 0 and 1'], [[['li t1, 3', 'li t1, 4'], ['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t2']], 'away from the start of the list'],
      [[['li t1, 3', 'li t1, 2'], ['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t2']], 'price at place 2'], [[['add t2, t0, t1', 'slli t2, t1, 3']], 'address of the list still part'],
      [[['add t2, t0, t1', 'add t2, t0, t1\n    slli t2, t2, 3']], 'no memory'], [[['add t2, t0, t1', 'slli t2, t1, 2\n    add t2, t0, t2']], '8 times the place yet'], [[['add t2, t0, t1', 'slli t2, t1, 8\n    add t2, t0, t2']], '8 times the place yet'],
      [[['ld t3, 0(t2)', 'ld t3, 0(t0)']], 'price at place 0'], [[['ld t3, 0(t2)', 'ld t3, 8(t0)']], 'price at place 1'], [[['ld t3, 0(t2)', 'li t3, 9']], 'right for this list only'],
      [[['la t0, prices', 'li t0, 69900'], ['add t2, t0, t1', 'slli t2, t1, 3\n    add t2, t0, t2']], 'moved the program'], [[['ld t3, 0(t2)', 'ld t3, t1(t0)']], 'After `ld`'],
      [[['add t2, t0, t1', 'mul t2, t1, 8\n    add t2, t0, t2']], 'three registers'],
    ],
  },
  'lists/task': {
    fault: {regs: {t2: 0}, status: 0, hint: 'Nothing is in `t2` yet'},
    right: [
      [[YOURS, LARGEST]], [[YOURS, LARGEST.replace('ble t3, t2', 'bge t2, t3')]], [[YOURS, LARGEST.replace('ld t2, 0(t0)', 'li t2, -9223372036854775808')]],
      [[YOURS, 'slli t4, t1, 3\n    add t4, t0, t4\n    ld t2, 0(t0)\nloop:\n    addi t0, t0, 8\n    beq t0, t4, done\n    ld t3, 0(t0)\n    blt t3, t2, loop\n    mv t2, t3\n    j loop\ndone:']],
    ],
    wrong: [
      [[[YOURS, LARGEST.replace('mv t2, t3', 'mv t3, t2')]], '`t2` has to change'], [[[YOURS, LARGEST.replace('    mv t2, t3\n', '')]], '`t2` has to change'],
      [[[YOURS, LARGEST.replace('bne t1, x0, loop', 'bge t1, x0, loop')]], 'Which branch goes on only while'],
      [[[YOURS, 'li t2, 45']], 'right for this list only'], [[[YOURS, LARGEST.replace('ld t2, 0(t0)', 'li t2, 0')]], 'only numbers below 0'], [[[YOURS, LARGEST.replace('ble', 'bleu')]], 'reads both numbers as signed'],
      [[[YOURS, LARGEST.replace('ble', 'bge')]], 'smallest number'], [[[YOURS, LARGEST.replace('    ble t3, t2, next\n', '')]], 'last number of the list'], [[[YOURS, 'ld t2, 0(t0)']], 'first number of the list'],
      [[[YOURS, LARGEST.replace('    addi t0, t0, 8\n', '')]], 'first number of the list'], [[[YOURS, LARGEST.replace('    addi t1, t1, -1\n', '')]], 'end the loop in time'], [[[YOURS, LARGEST.replace('    addi t0, t0, 8\n    addi t1, t1, -1\n', '')]], 'never ends'], [[[YOURS, LARGEST.replace('ld t2, 0(t0)', 'li t2, 0').replace('ble t3, t2, next\n    mv t2, t3', 'add t2, t2, t3')]], 'sum of the whole list'],
      [[[YOURS, LARGEST.replace('loop:', '    addi t1, t1, -1\nloop:')]], 'at the end, and your program did not see'], [[[YOURS, LARGEST.replace('ld t2, 0(t0)\n', '')]], 'before you put anything there'],
      [[[YOURS, LARGEST.replace('    addi t1, t1, -1\n    bne t1, x0, loop', '    la t4, list+32\n    bne t0, t4, loop')]], 'a count of 1'], [[['la t0, list', 'li t0, 69916'], [YOURS, LARGEST]], 'moved the program'],
      [[[YOURS, 'ld t2, 0(t0)\nloop:\n    addi t0, t0, 8\n    ld t3, 0(t0)\n    ble t3, t2, next\n    mv t2, t3\nnext:\n    addi t1, t1, -1\n    bne t1, x0, loop']], 'before it loads'],
      [[[YOURS, LARGEST.replace('ld t2, 0(t0)', 'ld t2, 8(t0)\n    addi t0, t0, 8\n    addi t1, t1, -1')]], 'right for this list only'], [[[YOURS, LARGEST.replace('addi t0, t0, 8', 'addi t0, t0, 1')]], 'Load the first number'],
    ],
  },
  'lists/more-practice': {
    fault: {status: 0, hint: 'The list is as it was'},
    right: [
      [[YOURS, REVERSE]], [[YOURS, REVERSE.replace('slli t2, t1, 3', 'li t5, 8\n    mul t2, t1, t5')]],
      [[YOURS, 'addi t2, t1, -1\n    slli t2, t2, 3\n    add t2, t0, t2\n    j test\nloop:\n    ld t3, 0(t0)\n    ld t4, 0(t2)\n    sd t4, 0(t0)\n    sd t3, 0(t2)\n    addi t0, t0, 8\n    addi t2, t2, -8\ntest:\n    bltu t0, t2, loop']],
    ],
    wrong: [
      [[[YOURS, REVERSE.replace('sd t4, 0(t0)\n    sd t3, 0(t2)', 'sd t3, 0(t0)\n    sd t4, 0(t2)')]], 'back at the address where that number came from'],
      [[[YOURS, REVERSE.replace('    sd t3, 0(t2)\n', '')]], 'only one `sd`'], [[[YOURS, REVERSE.replace('    sd t4, 0(t0)\n', '')]], 'only one `sd`'],
      [[[YOURS, REVERSE.replace('bgeu t0, t2, done', 'beq t0, t2, done')]], 'did not stop in the middle'],
      [[['1, 2, 3, 4, 5', '5, 4, 3, 2, 1']], 'right for these five numbers only'], [[[YOURS, 'ld t3, 0(t0)\n    ld t4, 32(t0)\n    sd t4, 0(t0)\n    sd t3, 32(t0)']], 'The two ends have changed places'],
      [[[YOURS, 'ld t3, 0(t0)\n    ld t4, 32(t0)\n    sd t4, 0(t0)\n    sd t3, 32(t0)\n    ld t3, 8(t0)\n    ld t4, 24(t0)\n    sd t4, 8(t0)\n    sd t3, 24(t0)']], 'counts of 4 and 1'],
      [[[YOURS, REVERSE.replace('ld t4, 0(t2)\n    sd t4, 0(t0)\n    sd t3, 0(t2)', 'ld t4, 0(t2)\n    sd t4, 0(t0)\n    ld t3, 0(t0)\n    sd t3, 0(t2)')]], 'the 1 and the 2 are lost'],
      [[[YOURS, REVERSE.replace('bgeu t0, t2, done', 'beq t0, t2, done')]], 'pass each other'], [[[YOURS, REVERSE.replace('    addi t2, t2, -8\n', '').replace('    j loop', '    addi t2, t2, -8\n    j loop')]], 'at place 4'],
      [[['list:', 'row:'], ['t0, list', 't0, row'], [YOURS, REVERSE]], 'The name `list` is gone'], [[['la t0, list', 'li t0, 69928'], [YOURS, REVERSE]], 'moved the program'],
      [[[YOURS, REVERSE.replace('    addi t0, t0, 8\n', '')]], 'at place 4'], [[[YOURS, REVERSE.replace('    bgeu t0, t2, done\n', '')]], 'no memory'],
    ],
  },
  'text/load-byte': {
    example: {regs: {t0: 69892, t1: 90, t2: -56}, status: 0, lines: [8, 8, 9, 10, 13, 14, 15]},
    tries: [{change: [['200', '127']], regs: {t2: 127}, status: 0}, {change: [['200', '128']], regs: {t2: -128}, status: 0}],
    fault: {regs: {t3: -16}, status: 0, hint: 'copies that 1 to the rest'},
    right: [
      [['lb t3', 'lbu t3']], [['lb t3, 0(t1)', 'lbu t3, (t1)']], [['lb t3, 0(t1)', 'lb t3, 0(t1)\n    andi t3, t3, 255']], [['lb t3, 0(t1)', 'ld t3, 0(t1)\n    andi t3, t3, 0xff']],
      [['lb t3, 0(t1)', 'lb t3, 0(t1)\n    slli t3, t3, 56\n    srli t3, t3, 56']], [['lb t3, 0(t1)', 'lbu t3, dots']], [['lb t3, 0(t1)\n    addi t3, t3, 10', 'lbu t2, 0(t1)\n    addi t3, t2, 10']],
      [['addi t3, t3, 10', 'andi t3, t3, 255\n    addi t3, t3, 10']],
    ],
    wrong: [
      [[['addi t3, t3, 10', 'addi t3, t3, 256']], 'at `dots` holds a number from 0 to 255'], [[['lb t3', 'ld t3']], 'the second point came along'], [[['lb t3', 'lh t3']], 'the second point came along'], [[['lb t3', 'lwu t3']], 'the second point came along'],
      [[['lb t3', 'lbu t3'], ['    addi t3, t3, 10\n', '']], 'the 10 is missing'], [[['lb t3', 'lbu t2']], 'Which register gets the 230'], [[['lb t3, 0(t1)', 'lbu t3, 1(t1)']], 'made the second point brighter'],
      [[['lb t3, 0(t1)', 'li t3, 230']], 'right for this point only'], [[['addi t3, t3, 10', 'li t3, 240']], 'right for this point only'], [[['la t1, dots', 'li t1, 69892'], ['lb t3', 'lbu t3']], 'moved the program'],
      [[['lb t3, 0(t1)', 'lbu t3, 0(t2)']], 'Look at the register in brackets'], [[['dots:', 'spots:'], ['t1, dots', 't1, spots'], ['lb t3', 'lbu t3']], 'that name is gone'], [[['addi t3, t3, 10', 'addi t3, t3, 266']], 'as a number from 0 to 255'],
      [[['lb t3, 0(t1)', 'lbu t3, t1']], 'in round brackets'], [[['lb t3, 0(t1)', 'lbu t3 0(t1)']], 'Put a comma'],
    ],
  },
  'text/byte-order': {
    example: {regs: {t0: 69892, t1: 0x88, t2: 0x11}, status: 0, lines: [8, 8, 9, 10, 13, 14, 15]},
    tries: [{change: [['0x1122334455667788', '1']], regs: {t1: 1, t2: 0}, status: 0}],
    fault: {regs: {t2: 0}, status: 0, hint: 'loads the byte at the last address'},
    right: [
      [['7(t1)', '0(t1)']], [['7(t1)', '(t1)']], [['lbu t2, 7(t1)', 'ld t2, 0(t1)']], [['lbu t2, 7(t1)', 'lb t2, 0(t1)']], [['lbu t2, 7(t1)', 'lw t2, 0(t1)']], [['lbu t2, 7(t1)\n    andi t2, t2, 1', 'ld t2, 0(t1)\n    slli t2, t2, 63\n    srli t2, t2, 63']],
      [['andi t2, t2, 1', 'lbu t3, 0(t1)\n    andi t2, t3, 1']],
    ],
    wrong: [
      [[['7(t1)', '3(t1)']], 'from the middle'], [[['7(t1)', '1(t1)']], 'from the middle'], [[['7(t1)', '8(t1)']], 'from after the number'], [[['7(t1)', '0(t1)'], ['    andi t2, t2, 1\n', '']], 'all 8 bits of the byte'],
      [[['lbu t2, 7(t1)\n    andi t2, t2, 1', 'ld t2, 0(t1)']], 'the whole number'], [[['andi t2, t2, 1', 'li t2, 1']], 'not for every number'], [[['7(t1)', '2(t1)']], 'not for every number'],
      [[['la t1, visits', 'li t1, 69892'], ['7(t1)', '0(t1)']], 'moved the program'], [[['7(t1)', '0(t0)']], 'Look at the register in brackets'], [[['visits:', 'number:'], ['t1, visits', 't1, number'], ['7(t1)', '0(t1)']], 'that name is gone'],
    ],
  },
  'text/parts': {
    example: {regs: {t0: 69888, t1: 400}, status: 0, lines: [9, 9, 10, 13, 14, 15]},
    tries: [{change: [['12(t0)', '8(t0)']], regs: {t1: 30}, status: 0}],
    fault: {status: 0, hint: 'stands where the 8 was'},
    right: [
      [['sw t2, 0(t1)', 'sw t2, 4(t1)']], [['lw t2', 'lwu t2'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], [['lw t2', 'ld t2'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], [['lw t2', 'ld t2'], ['sw t2, 0(t1)', 'sd t2, 4(t1)']],
      [['la t1, stock', 'la t1, stock+4'], ['4(t1)', '0(t1)']], [['la t1, stock', 'la t1, stock\n    addi t1, t1, 4'], ['4(t1)', '0(t1)']],
    ],
    wrong: [
      [[['4(t1)', '0(t1)']], 'adds 10 to the count'], [[['4(t1)', '0(t1)'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'The number 18 is the count'], [[['sw t2, 0(t1)', 'sd t2, 4(t1)']], 'stores 8 bytes'], [[['sw t2, 0(t1)', 'sw t2, 8(t1)']], 'where the second product begins'],
      [[['sw t2, 0(t1)', 'sw t2, 12(t1)']], 'went to the second product'], [[['4(t1)', '12(t1)'], ['sw t2, 0(t1)', 'sw t2, 12(t1)']], 'raised the price of the second product'], [[['    sw t2, 0(t1)\n', '']], 'as they were'],
      [[['8, 120', '8, 130'], ['    sw t2, 0(t1)\n', '']], 'right for this shop only'], [[['addi t2, t2, 10', 'li t2, 130'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'right for this shop only'], [[['la t1, stock', 'li t1, 69896'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'moved the program'], [[['lw t2', 'lbu t2'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'move 4 bytes'], [[['lw t2', 'lh t2'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'move 4 bytes'], [[['sw t2, 0(t1)', 'sb t2, 4(t1)']], 'move 4 bytes'], [[['sw t2, 0(t1)', 'sh t2, 4(t1)']], 'move 4 bytes'], [[['lw t2', 'lhu t2'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'move 4 bytes'],
      [[['sw t2, 0(t1)', 'sw t1, 0(t2)']], 'Look at the register in brackets'], [[['stock:', 'shop:'], ['t1, stock', 't1, shop'], ['sw t2, 0(t1)', 'sw t2, 4(t1)']], 'The name `stock` is gone'], [[['sw t2, 0(t1)', 'sw t2, 1(t1)']], 'Load the price, add 10'],
    ],
  },
  'text/text-end': {
    example: {regs: {t0: 69900, t1: 0}, status: 0, lines: [8, 8, 10, 11, 12, 10, 11, 12, 10, 11, 12, 10, 11, 12, 15, 16, 17]},
    tries: [{change: [['Hi!', 'Hi there']], regs: {t1: 0}, status: 0}],
    fault: {regs: {t2: 5}, status: 0, hint: 'has the 0 at the end in it'},
    right: [
      [['li t2, 0', 'li t2, -1']], [['    addi t2, t2, 1\n    addi t0, t0, 1\n    bne t1, x0, loop\n', '    beq t1, x0, done\n    addi t2, t2, 1\n    addi t0, t0, 1\n    j loop\ndone:\n']],
      [['bne t1, x0, loop', 'bne t1, x0, loop\n    addi t2, t2, -1']], [['bne t1, x0, loop', 'bnez t1, loop\n    la t3, word\n    sub t2, t0, t3\n    addi t2, t2, -1']],
      [['    addi t2, t2, 1\n    addi t0, t0, 1\n    bne t1, x0, loop\n', '    addi t0, t0, 1\n    sltu t3, x0, t1\n    add t2, t2, t3\n    bne t1, x0, loop\n']],
    ],
    wrong: [
      [[['li t2, 0', 'li t2, -2']], 'one too low'], [[['bne', 'beq']], 'goes round again only when'], [[['    addi t2, t2, 1\n', ''], ['bne t1, x0, loop', 'bne t1, x0, loop\n    addi t2, t2, 1']], 'only 1 at the end'], [[['    li t2, 0\nloop:\n', 'loop:\n    li t2, 0\n']], 'only 1 at the end'], [[['    addi t2, t2, 1\n', '']], 'Nothing was counted'], [[['    li t2, 0\n', '    li t2, 0\n    li t3, 1\n']], 'has the 0 at the end in it'], [[['    addi t0, t0, 1\n', '']], 'never ends'], [[['bne t1, x0, loop', 'j loop']], 'Which line should end the loop'],
      [[['li t2, 0', 'la t2, word']], 'should have only the letters'], [[['bne t1, x0, loop', 'bne t1, x0, loop\n    li t2, 4']], 'right for this word only'], [[['Rain', 'Sun']], 'right for this word only'], [[['la t0, word', 'li t0, 69904'], ['li t2, 0', 'li t2, -1']], 'moved the program'],
      [[['    addi t2, t2, 1\n    addi t0, t0, 1\n', '    addi t0, t0, 1\n'], ['bne t1, x0, loop', 'beq t1, x0, done\n    addi t2, t2, 1\n    j loop\ndone:\n    addi t2, t2, 1\n    addi t2, t2, -1\n    bne t2, x0, over\n    li t2, 1\nover:']], 'a text with no letters'],
      [[['word:', 'name:'], ['t0, word', 't0, name'], ['li t2, 0', 'li t2, -1']], 'that name is gone'], [[['addi t0, t0, 1', 'addi t0, t0, 8']], 'should have only the letters'],
    ],
  },
  'text/change-letter': {
    example: {regs: {t0: 69892, t1: 83}, status: 0, lines: [8, 8, 9, 10, 13, 14, 15]},
    tries: [{change: [['0(t0)', '3(t0)']], regs: {t1: 83}, status: 0}],
    fault: {status: 0, hint: 'zeros over the letter after the a'},
    right: [
      [['sd t2', 'sb t2']], [["'a'", '97'], ['sd t2', 'sb t2']], [['la t1, word', 'la t1, word+2'], ['sd t2, 2(t1)', 'sb t2, 0(t1)']], [['la t1, word', 'la t1, word\n    addi t1, t1, 2'], ['sd t2, 2(t1)', 'sb t2, (t1)']],
      [['sd t2, 2(t1)', "lbu t3, 3(t1)\n    sb t2, 2(t1)\n    sb t3, 3(t1)"]],
    ],
    wrong: [
      [[['sd t2', 'sw t2']], 'zeros over the letter after the a'], [[['sd t2', 'sh t2']], 'zeros over the letter after the a'], [[['sd t2, 2(t1)', 'sb t2, 1(t1)']], 'in place of the o'], [[['sd t2, 2(t1)', 'sb t2, 3(t1)']], 'in place of the t'], [[['sd t2, 2(t1)', 'sb t2, 0(t1)']], 'in place of the c'],
      [[['    sd t2, 2(t1)\n', '']], 'still cost'], [[['"cost"', '"coat"'], ['    sd t2, 2(t1)\n', '']], 'the word best'], [[['la t1, word', 'li t1, 69892'], ['sd t2', 'sb t2']], 'moved the program'], [[['sd t2, 2(t1)', 'sb t1, 2(t2)']], 'Look at the register in brackets'],
      [[['word:', 'text:'], ['t1, word', 't1, text'], ['sd t2', 'sb t2']], 'The name `word` is gone'], [[["'a'", "'A'"], ['sd t2', 'sb t2']], 'Only the third letter should change'], [[["'a'", 'a'], ['sd t2', 'sb t2']], 'single quotation mark'], [[["'a'", '"a"'], ['sd t2', 'sb t2']], 'single quotation mark'],
    ],
  },
  'text/room': {
    example: {regs: {t0: 69918, t1: 69924, t2: 0}, status: 0},
    tries: [{change: [['.zero 4', '.zero 6']], regs: {t2: 0}, status: 0}],
    fault: {status: 0, hint: 'one byte further on'},
    right: [
      [['li t2, 6', 'li t2, 5']], [['    addi t2, t2, -1\n    bne t2, x0, loop\n', '    addi t2, t2, -1\n    li t4, 1\n    bne t2, t4, loop\n']], [['sb x0, 0(t1)', 'la t1, room\n    sb x0, 5(t1)'], ['li t2, 6', 'li t2, 5']],
      [['loop:\n', 'loop:\n    addi t2, t2, -1\n    beq t2, x0, done\n'], ['    addi t2, t2, -1\n    bne t2, x0, loop\n', '    j loop\n']], [['li t2, 6', 'li t2, 6\n    addi t2, t2, -1']],
      // What stands after the 0 of the copy does not count.
      [['li t2, 6', 'li t2, 5'], ['    beq t3, x0, done\n', '']],
    ],
    wrong: [
      [[['Barcelona', 'Barce']], 'the name Valencia'], [[['sb x0, 0(t1)', 'sb x0, -1(t1)']], 'Oslo and Paris'],
      [[['li t2, 6', 'li t2, 4']], 'one letter shorter'], [[['    sb x0, 0(t1)\n', '']], 'would not find its end'], [[['.zero 6', '.zero 7']], 'should stay as it was'], [[['li t2, 6', 'li t2, 7']], 'the 0 also fits'], [[['li t2, 6', 'li t2, 9']], 'the 0 also fits'],
      [[['la t1, room', 'li t1, 69938'], ['li t2, 6', 'li t2, 5']], 'moved the program'], [[['bne t2, x0, loop', 'j loop']], 'the 0 also fits'],
      [[['    addi t2, t2, -1\n', '']], 'the 0 also fits'], [[['li t2, 6', 'li t2, 5'], ['sb x0, 0(t1)', 'sb x0, 0(t1)\n    sb x0, 1(t1)']], 'Which line stores a byte after'], [[['.zero 6', '.asciz "Barce"'], ['    sb t3, 0(t1)\n', ''], ['li t2, 6', 'li t2, 5']], 'should stay as it was'],
    ],
  },
  'text/past-end': {
    example: {regs: {t0: 73728, t1: 3824}, crash: true, help: 'part of memory that the program may not use'},
    tries: [{change: [['addi t0, t0, 1', 'addi t0, t0, 8']], regs: {t0: 73728, t1: 478}, crash: true}],
    fault: {regs: {t2: 338}, status: 0, hint: 'There is no space in this text'},
    right: [
      [['    beq t1, t3, done\n', '    beq t1, t3, done\n    beq t1, x0, done\n']], [['    beq t1, t3, done\n', '    beqz t1, done\n    beq t1, t3, done\n']], [['    beq t1, t3, done\n', '    bleu t1, t3, done\n']],
      [['    addi t2, t2, 1\n    addi t0, t0, 1\n    j loop\n', '    beq x0, t1, done\n    addi t2, t2, 1\n    addi t0, t0, 1\n    j loop\n']],
    ],
    wrong: [
      [[["' '", '0']], 'a text of two words'], [[['beq t1, t3, done', 'beq t1, x0, done']], 'a text of two words'], [[['    beq t1, t3, done\n    addi t2, t2, 1\n', '    beq t1, t3, done\n    addi t2, t2, 1\n    beq t1, x0, done\n']], 'has the 0 at the end of the text in it'],
      [[['Monday', 'Monday ']], 'other texts without a space'], [[['    beq t1, t3, done\n', '    beq t1, t3, done\n    bne t1, x0, done\n']], 'The count is 0 at the end'], [[['    addi t2, t2, 1\n', ''], ['beq t1, t3, done', 'beq t1, x0, done']], 'The count is 0 at the end'], [[['beq t1, t3, done', "beq t1, ' ', done"]], 'a number where a register should be'], [[['done:\n', 'done:\n    li t2, 6\n']], 'other texts without a space'],
      [[['    addi t0, t0, 1\n', '']], 'never ends'], [[["' '", "'x'"]], 'There is no space in this text'], [[['la t0, text', 'li t0, 69916'], ['    beq t1, t3, done\n', '    beq t1, t3, done\n    beq t1, x0, done\n']], 'moved the program'],
    ],
  },
  'text/task': {
    fault: {status: 0, hint: 'The room is still empty'},
    right: [
      [[YOURS, COPY]], [[YOURS, 'addi t2, t2, -1\n    beq t2, x0, done\nloop:\n    lbu t3, 0(t0)\n    beq t3, x0, done\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    addi t2, t2, -1\n    bne t2, x0, loop\ndone:\n    sb x0, 0(t1)']],
      [[YOURS, 'add t4, t1, t2\n    addi t4, t4, -1\nloop:\n    bgeu t1, t4, done\n    lb t3, 0(t0)\n    beqz t3, done\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    j loop\ndone:\n    sb x0, 0(t1)']],
      [[YOURS, 'li t5, 1\nloop:\n    sb x0, 0(t1)\n    beq t2, t5, done\n    lbu t3, 0(t0)\n    beq t3, x0, done\n    sb t3, 0(t1)\n    sb x0, 1(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    addi t2, t2, -1\n    j loop\ndone:']],
      [[YOURS, COPY.replace('    j loop', '    sb x0, 0(t1)\n    j loop')]],
    ],
    wrong: [
      [[[YOURS, 'loop:\n    lbu t3, 0(t0)\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    bne t3, x0, loop']], 'went on after the end of the room'], [[[YOURS, COPY.replace('\n    sb x0, 0(t1)', '')]], 'Store the 0 after the copy yourself'],
      [[[YOURS, COPY.replace('    addi t2, t2, -1\n    beq t2, x0, done\n', '').replace('    j loop', '    addi t2, t2, -1\n    bne t2, x0, loop')]], 'went on after the end of the room'],
      [[[YOURS, COPY.replace('    addi t2, t2, -1\n    beq t2, x0, done\n', '').replace('    j loop', '    addi t2, t2, -1\n    bne t2, x0, loop').replace('\n    sb x0, 0(t1)', '')]], 'nothing is left for the 0'],
      [[[YOURS, 'li t2, 5\nloop:\n    lbu t3, 0(t0)\n    beq t3, x0, done\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    addi t2, t2, -1\n    bne t2, x0, loop\ndone:\n    sb x0, 0(t1)']], 'other sizes in `t2`'],
      [[[YOURS, 'addi t2, t2, -1\nloop:\n    lbu t3, 0(t0)\n    beq t3, x0, done\n    sb t3, 0(t1)\n    addi t0, t0, 1\n    addi t1, t1, 1\n    addi t2, t2, -1\n    bne t2, x0, loop\ndone:\n    sb x0, 0(t1)']], 'a room of 1 byte'],
      [[[YOURS, COPY.replace('loop:\n', 'addi t2, t2, -1\nloop:\n')]], 'one letter more'], [[[YOURS, COPY.replace('    addi t0, t0, 1\n', '')]], 'In each round, look at two things'],
      [[[YOURS, COPY.replace('    beq t3, x0, done\n', '')]], 'from after the end of the text'], [[[YOURS, COPY.replace('    beq t3, x0, done\n', '').replace('\n    sb x0, 0(t1)', '')]], 'one of these trials went wrong'],
      [[[YOURS, COPY.replace('loop:\n    addi t2, t2, -1\n    beq t2, x0, done\n', 'addi t2, t2, -1\nloop:\n').replace('    beq t3, x0, done\n', '').replace('    j loop', '    addi t2, t2, -1\n    bne t2, x0, loop')]], 'one of these trials went wrong'],
      [[['.zero 6', '.zero 9']], 'should stay as it was'], [[['.zero 6', '.asciz "Eleph"']], 'should stay as it was'], [[['la t1, room', 'li t1, 69941'], [YOURS, COPY]], 'moved the program'], [[[YOURS, COPY.replace('beq t2, x0, done', 'nop')]], 'went on after the end of the room'],
    ],
  },
  'text/more-practice': {
    fault: {status: 0, hint: 'as it was'},
    right: [
      [[YOURS, CAPITALS]], [[YOURS, 'li t3, 26\nloop:\n    lbu t1, 0(t0)\n    beq t1, x0, done\n    addi t2, t1, -97\n    bgeu t2, t3, next\n    addi t1, t1, -32\n    sb t1, 0(t0)\nnext:\n    addi t0, t0, 1\n    j loop\ndone:']],
      [[YOURS, CAPITALS.replace('addi t1, t1, -32', 'xori t1, t1, 32')]], [[YOURS, CAPITALS.replace('addi t1, t1, -32', 'andi t1, t1, 0xdf').replaceAll('bltu', 'blt').replace('lbu', 'lb')]],
    ],
    wrong: [
      [[[YOURS, 'loop:\n    lbu t1, 0(t0)\n    beq t1, x0, done\n    addi t1, t1, -32\n    sb t1, 0(t0)\n    addi t0, t0, 1\n    j loop\ndone:']], 'a capital already'], [[[YOURS, CAPITALS.replace('    bltu t3, t1, next\n', '')]], 'both ends count'], [[[YOURS, CAPITALS.replace("'z'", "'y'")]], 'both ends count'],
      [[[YOURS, CAPITALS.replace('bltu t1, t2, next', 'bgeu t2, t1, next')]], 'Leave all others as they are'], [[[YOURS, 'loop:\n    lbu t1, 0(t0)\n    beq t1, x0, done\n    andi t1, t1, 0xdf\n    sb t1, 0(t0)\n    addi t0, t0, 1\n    j loop\ndone:']], 'The space after the first word is gone'],
      [[[YOURS, CAPITALS.replace('    sb t1, 0(t0)\n', '')]], 'as it was'], [[[YOURS, CAPITALS.replace('next:\n    addi t0, t0, 1\n', 'next:\n')]], 'never ends'], [[['Rain at 7!', 'RAIN AT 7!']], 'right for this text only'], [[['la t0, text', 'li t0, 69924'], [YOURS, CAPITALS]], 'moved the program'],
      [[[YOURS, CAPITALS.replace('beq t1, x0, done', 'nop')]], 'Does the loop leave'], [[[YOURS, CAPITALS.replace('sb t1', 'sd t1')]], 'change only one byte'],
    ],
  },
  // Issue 80: the second practice pages of chapters 1 to 5.
  'first-programs/zero-register': {
    fault: {regs: {t1: 0, t2: 0}, status: 0, hint: 'its answer was lost there'},
    right: [
      [['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'add t2, t1, t1']],
      [['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'add t2, t1, x0\n    add t2, t2, t1']],
      [['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'slli t2, t1, 1']],
    ],
    wrong: [
      [[['addi x0, t0, 5', 'addi t1, t0, 5']], 'reads `x0` twice'],
      [[['add t2, x0, x0', 'add t2, t1, t1']], 'its answer was lost there'],
      [[['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'add t2, t1, x0']], 'add `t1` to itself'],
      [[['addi x0, t0, 5', 'li t1, 12'], ['add t2, x0, x0', 'add t2, t1, t1']], 'right for 7 only'],
      [[['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'add x0, t1, t1']], 'so the 24 was lost'],
      [[['addi x0, t0, 5', 'addi t1, x0, 5'], ['add t2, x0, x0', 'add t2, t1, t1']], 'Which register holds the 7'],
      [[['addi x0, t0, 5', 'addi t1, t0, 5'], ['add t2, x0, x0', 'add t2, t0, t0']], 'twice the 7'],
      [[['addi x0, t0, 5', 'li t1, 12'], ['add t2, x0, x0', 'li t2, 24']], 'right for 7 only'],
    ],
  },
  'numbers/shift-places': {
    fault: {regs: {t3: '2305843009213693940'}, status: 0, hint: 'copies the leftmost bit'},
    right: [
      [['    slli t2, t0, 3\n    srl t3, t0, t1', '    sll t2, t0, t1\n    sra t3, t0, t1']],
      [['    slli t2, t0, 3\n    srl t3, t0, t1', '    sra t3, t0, t1\n    sll t2, t0, t1']],
    ],
    wrong: [
      [[['srl t3', 'sra t3']], 'has the 3 in its line'],
      [[['slli t2, t0, 3', 'sll t2, t0, t1']], 'copies the leftmost bit'],
      [[['    slli t2, t0, 3\n    srl t3, t0, t1', '    sll t2, t0, t1\n    srai t3, t0, 3']], 'has the 3 in its line'],
      [[['    slli t2, t0, 3\n    srl t3, t0, t1', '    sll t2, t0, t1\n    li t3, -12']], 'right for these numbers only'],
      [[['    slli t2, t0, 3\n    srl t3, t0, t1', '    sra t3, t0, t1']], 'Nothing is in `t2` yet'],
      [[['    srl t3, t0, t1\n', '']], 'Nothing is in `t3` yet'],
      [[['srl t3, t0, t1', 'mv t3, t0']], 'the same number as `t0` holds'],
      [[['    slli t2, t0, 3\n    srl t3, t0, t1', '    sll t0, t0, t1\n    mv t2, t0\n    sra t3, t0, t1']], 'has changed'],
    ],
  },
  'decisions/signed-unsigned': {
    fault: {regs: {t2: 2, t3: -3}, status: 0, hint: 'reads both numbers as unsigned'},
    right: [[['mulhu t3', 'mulhsu t3']]],
    wrong: [
      [[['mulhu t3', 'mulh t3']], 'reads both numbers as signed'],
      [[['mulhu t3, t0, t1', 'mulhsu t3, t1, t0']], 'Which of the two registers holds the signed number'],
      [[['mulhu t3, t0, t1', 'li t3, -2']], 'these two numbers only'],
      [[['mulhu t3, t0, t1', 'mulhu t3, t0, t1\n    sub t3, t3, t1']], 'these two numbers only'],
      [[['li t0, -2', 'li t0, -3'], ['mulhu t3', 'mulhsu t3']], 'Only the number in `t0` can be negative'],
    ],
  },
  'lists/loop-in-loop': {
    fault: {status: 0, hint: 'What does `t1` hold there'},
    right: [
      [['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n']],
      [['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n'], ['blt x0, t1, next', 'bne t1, x0, next']],
      [['    addi t4, t4, -1\n', '    addi t4, t4, -1\n    li t1, 3\n']],
    ],
    wrong: [
      [[['    addi t4, t4, -1\n    bne t4, x0, rows\n', '']], 'Only the first sum'],
      [[['    li t1, 3\nrows:\n    li t2, 0\n', '    li t2, 0\nrows:\n    li t1, 3\n']], 'goes on from the one before'],
      [[['    sd t2, 0(t5)\n', '']], 'still holds 0, 0 and 0'],
      [[['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n'], ['add t2, t2, t3', 'add t2, t2, x0']], 'Each sum is 0'],
      [[['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n'], ['sd t2, 0(t5)', 'sw t2, 0(t5)']], 'right for these numbers only'],
      [[['blt x0, t1, next', 'bne t1, x0, next']], 'Does each loop stop'],
      [[['    li t4, 3\n    li t1, 3\n', '    li t4, 1\n    li t1, 9\n']], 'All 9 numbers went into one sum'],
      [[['    li t1, 3\nrows:\n', 'rows:\n    li t1, 3\n'], ['    addi t5, t5, 8\n', '']], 'Step through one row'],
    ],
  },
  'text/half-words': {
    fault: {regs: {t2: 65781}, status: 0, hint: 'counts as 65496'},
    right: [
      [['lhu t3', 'lh t3'], ['sd t2', 'sh t2']],
      [['lhu t3', 'lh t3'], ['    la t0, total\n    sd t2, 0(t0)', '    la t1, total\n    sh t2, 0(t1)']],
      [['lhu t3', 'lh t3'], ['    la t0, total\n    sd t2, 0(t0)', '    sh t2, 0(t0)']],
    ],
    wrong: [
      [[['lhu t3', 'lh t3']], 'also writes over the bytes after'],
      [[['sd t2', 'sh t2']], 'counts as 65496'],
      [[['lhu t3', 'lh t3'], ['    sd t2, 0(t0)\n', '']], 'still holds 0'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sw t2']], 'also writes over the bytes after'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sb t2']], 'stores only 1 byte'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sh t2'], ['bne t1, x0, loop', 'beq t1, x0, loop']], 'Only the first temperature'],
      [[['lhu t3', 'lh t3'], ['addi t0, t0, 2', 'addi t0, t0, 8']], 'Each number has 2 bytes'],
      [[['lhu t3', 'lh t3'], ['li t1, 3', 'li t1, 2']], 'stopped one number early'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sh t2'], ['li t1, 3', 'li t1, 4']], 'one number more than the list has'],
      [[['lhu t3', 'lb t3'], ['sd t2', 'sh t2']], 'loads only 1 byte'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sh t2'], ['add t2, t2, t3', 'li t2, 245']], 'right for these temperatures only'],
      [[['lhu t3', 'lh t3'], ['sd t2', 'sh t2'], ['    addi t0, t0, 2\n', '']], 'Does the address move on'],
    ],
  },
  'instructions/run-number': {
    example: {regs: {t0: 20, t1: 22, t2: 42}, status: 0, lines: [4, 5, 8, 11, 12, 13]},
    tries: [{change: [['.insn 0x006283b3', 'add t2, t0, t1']], regs: {t2: 42}, status: 0}],
    fault: {regs: {t2: 58}, status: 0, hint: 'makes the difference'},
    right: [
      [['0x006283b3', '0x406283b3']], [['.insn 0x006283b3', 'sub t2, t0, t1']], [['.insn 0x006283b3', '.insn 4, 0x406283b3']], [['.insn 0x006283b3', 'neg t1, t1\n    .insn 0x006283b3']],
      [['.insn 0x006283b3', '.word 0x406283b3']], [['0x006283b3', '1080198067']],
    ],
    wrong: [
      [[['.insn 0x006283b3', 'add t2, t0, t1']], 'still adds the two'], [[['0x006283b3', '0x405303b3']], 'the sign is wrong'], [[['0x006283b3', '0x416283b3']], 'All the other digits of your number stay'], [[['0x006283b3', '0x00000000']], 'may not know the number'],
      [[['0x006283b3', '0x006283b4']], 'cannot be an instruction of 4 bytes'], [[['    .insn 0x006283b3\n', '']], 'Nothing is in `t2`'], [[['.insn 0x006283b3', 'li t2, 42']], 'right for 50 and 8 only'], [[['0x006283b3', '0x40628eb3']], 'Nothing is in `t2`'], [[['0x006283b3', '0x40628e33']], 'the answer goes to `t3`'],
      [[['0x006283b3', '6283b3']], '0x and then eight digits'], [[['0x006283b3', '0x4006283b3']], 'cannot be an instruction of 4 bytes'],
    ],
  },
  'instructions/short-forms': {
    example: {regs: {t0: 5, t1: 5, t2: -5}, status: 0, lines: [4, 5, 6, 7, 11, 12, 13]},
    tries: [{change: [['neg', 'not']], regs: {t2: -6}, status: 0}],
    fault: {regs: {t2: 0}, status: 0, hint: 'a number that goes there is lost'},
    right: [
      [['add x0, t0, t1\n    mv t2, x0', 'add t2, t0, t1']], [['x0, t0', 't3, t0'], ['t2, x0', 't2, t3']], [['x0, t0', 't0, t0'], ['t2, x0', 't2, t0']], [['add x0, t0, t1\n    mv t2, x0', 'mv t2, t0\n    add t2, t2, t1']],
      [['add x0, t0, t1\n    mv t2, x0', 'neg t2, t1\n    sub t2, t0, t2']], [['mv t2, x0', 'add t2, t0, t1']],
    ],
    wrong: [
      [[['x0, t0', 't2, t0']], 'The `mv` still copies `x0`'], [[['    mv t2, x0\n', '']], 'a number that goes there is lost'], [[['t2, x0', 't2, t0']], 'only the first number'], [[['t2, x0', 't2, t1']], 'only the second number'],
      [[['x0, t0', 't3, t0']], 'The `mv` still copies `x0`'], [[['mv t2, x0', 'li t2, 42']], 'right for 30 and 12 only'], [[['x0, t0', 't3, t0'], ['    mv t2, x0\n', '']], 'In which register is the sum'], [[['t2, x0', 'x0, t2']], 'a number that goes there is lost'],
      [[['add x0, t0, t1\n    mv t2, x0', 'sub t2, t0, t1']], 'has to stay in a register'], [[['add x0, t0, t1', 'add xo, t0, t1']], 'letter O'],
    ],
  },
  'instructions/find-registers': {
    example: {regs: {t0: 69896, t1: 0x628e33, t2: 28}, status: 0, lines: [9, 9, 10, 11, 12, 15, 16, 17]},
    tries: [{change: [['0x00628e33', '0x00628fb3']], regs: {t2: 31}, status: 0}],
    fault: {regs: {t2: 5}, status: 0, hint: 'the first register'},
    right: [
      [['t2, 15', 't2, 20']], [['lwu', 'lw'], ['t2, 15', 't2, 20']], [['srli t2, t2, 15\n    andi t2, t2, 31', 'slli t2, t2, 39\n    srli t2, t2, 59']], [['srli t2, t2, 15', 'srai t2, t2, 20']], [['andi t2, t2, 31', 'srli t2, t2, 5\n    andi t2, t2, 31']],
      [['srli t2, t2, 15', 'srliw t2, t2, 20']], [['lwu t2, 0(t1)', 'ld t2, 0(t1)'], ['t2, 15', 't2, 20']],
    ],
    wrong: [
      [[['t2, 15', 't2, 7']], 'there the sum goes'], [[['t2, 15', 't2, 20'], ['    andi t2, t2, 31\n', '']], 'both numbers have a 1 further left'], [[['t2, 15', 't2, 20'], ['t2, 31', 't2, 63']], 'just to the left of the register'], [[['    andi t2, t2, 31\n', '']], 'did not cut off'], [[['srli t2, t2, 15\n    andi t2, t2, 31', 'li t2, 6']], 'not for every instruction'],
      [[['    srli t2, t2, 15\n    andi t2, t2, 31\n', '']], 'the whole number'], [[['la t1, code', 'li t1, 69896'], ['t2, 15', 't2, 20']], 'moved the program'], [[['0(t1)', '0(t2)']], 'Look at the register in brackets'], [[['t2, 15', 't2, 21']], 'Then keep 5 bits'],
      [[['code:', 'word:'], ['t1, code', 't1, word'], ['t2, 15', 't2, 20']], 'that name is gone'], [[['t2, 15', 't2, 20'], ['t2, 31', 't2, 15']], 'not for every instruction'], [[['0x00628e33', '0x00530e33']], 'not for every instruction'],
    ],
  },
  'instructions/number-inside': {
    example: {regs: {t0: 69892, t1: -5078253, t2: -5}, status: 0, lines: [9, 9, 10, 11, 14, 15, 16]},
    tries: [{change: [['0xffb28313', '0x7ff28313']], regs: {t2: 2047}, status: 0}],
    fault: {regs: {t3: 4084}, status: 0, hint: 'fills the rest of the register with zeros'},
    right: [
      [['lwu', 'lw']], [['srai t3, t2, 20', 'slli t3, t2, 32\n    srai t3, t3, 52']], [['srai t3, t2, 20', 'sraiw t3, t2, 20']], [['lwu t2, 0(t1)\n    srai t3, t2, 20', 'lh t2, 2(t1)\n    srai t3, t2, 4']],
    ],
    wrong: [
      [[['lwu', 'lw'], ['srai', 'srli']], 'the shift does not'], [[['srai', 'srli']], 'Which load of 4 bytes keeps the sign'], [[['srai t3, t2, 20', 'srai t3, t2, 20\n    addi t3, t3, -2048\n    addi t3, t3, -2048']], 'every number as a negative one'],
      [[['srai t3, t2, 20', 'li t3, -12']], 'not for every instruction'], [[['lwu', 'lw'], ['t2, 20', 't2, 15']], 'The shift has to keep the sign too'], [[['la t1, code', 'li t1, 69892'], ['lwu', 'lw']], 'moved the program'], [[['0(t1)', '0(t2)']], 'Look at the register in brackets'],
      [[['lwu', 'lw'], ['srai t3, t2, 20', 'srai t3, t2, 20\n    neg t3, t3']], 'The size is right'], [[['code:', 'word:'], ['t1, code', 't1, word'], ['lwu', 'lw']], 'that name is gone'], [[['lwu', 'lw'], ['srai t3, t2, 20', 'srliw t3, t2, 20']], 'puts zeros to the left'],
    ],
  },
  'instructions/next-instruction': {
    example: {regs: {t0: 16}, status: 0, lines: [4, 5, 6, 8, 11, 12, 13]},
    tries: [{change: [['li t0, 5', 'li t0, 0']], regs: {t0: 10}, status: 0}],
    fault: {crash: true, hint: 'the middle of an instruction'},
    right: [
      [['    add t0', '    slli t1, t1, 2\n    add t0']], [['add t0, t0, t1', 'slli t2, t1, 2\n    add t0, t0, t2\n    li t2, 0']], [['    add t0', '    li t3, 4\n    mul t1, t1, t3\n    add t0']],
      [['add t0, t0, t1', 'add t0, t0, t1\n    add t0, t0, t1\n    add t0, t0, t1\n    add t0, t0, t1']], [['    add t0', '    add t1, t1, t1\n    add t1, t1, t1\n    add t0']],
    ],
    wrong: [
      [[['add t0, t0, t1', 'addi t0, t0, 8']], 'also put 0 and 3'], [[['add t0, t0, t1', 'addi t0, t0, 4']], 'skips only one line'], [[['    add t0, t0, t1\n', '']], 'skips nothing now'], [[['    jr t0\n', '']], 'skips nothing now'], [[['add t0, t0, t1', 'addi t0, t0, 12']], 'none of the three lines'],
      [[['    add t0', '    slli t1, t1, 1\n    add t0']], 'skips only one line'], [[['add t0, t0, t1', 'slli t2, t1, 2\n    add t0, t0, t2']], 'before the `jr` runs'], [[['    add t0', '    slli t1, t1, 3\n    add t0']], 'none of the three lines'], [[['li t1, 2', 'li t1, 8']], 'also put 0 and 3'], [[['add t0, t0, t1', 'sub t0, t0, t1']], 'skips nothing now'],
      [[['add t0, t0, t1', 'addi t0, t0, -4']], 'The jump goes back'], [[['la t0, first', 'li t0, 65740'], ['    add t0', '    slli t1, t1, 2\n    add t0']], 'moved the program'], [[['jr t0', 'jr first']], 'marks a place in the program'],
      [[['    addi t2, t2, 1\n    addi t2, t2, 10\n', ''], ['    add t0, t0, t1\n', '']], 'also put 0 and 3'],
    ],
  },
  'instructions/branch-distance': {
    example: {regs: {t0: 0, t1: 0}, status: 0, lines: [4, 5, 10, 11, 12]},
    tries: [{change: [['    beq', '    li t2, 7\n    beq']], regs: {t2: 7}, status: 0}],
    fault: {regs: {t2: 105}, status: 0, hint: 'the line that adds 100 still runs'},
    right: [
      [['.+12', '.+16']], [['.+12', 'done'], ['100\n', '100\ndone:\n']], [['.+12', '. + 16']], [['beq t1, x0', 'beqz t1'], ['.+12', '.+0x10']],
    ],
    wrong: [
      [[['.+12', '.+8']], 'skips only one instruction'], [[['.+12', '.+4']], 'All three lines ran'], [[['.+12', '.+14']], 'the middle of an instruction'], [[['.+12', '.+13']], 'an odd number of bytes'], [[['.+12', '.+20']], 'The branch goes too far'], [[['.+12', '.-4']], 'never ends'], [[['.+12', '.+0']], 'never ends'],
      [[['.+12', '.+16'], ['beq t1, x0', 'beq x0, x0']], 'should not jump'], [[['beq t1, x0, .+12', 'j .+16']], 'should not jump'], [[['    addi t2, t2, 100\n', '']], 'All three lines should run then'], [[['.+12', '16']], 'takes that number as an address'], [[['.+12', '+16']], 'takes that number as an address'],
    ],
  },
  'instructions/task': {
    fault: {status: 0, hint: 'Nothing is in the three registers'},
    right: [
      // In every `addi` the bit left of the 5 is 0.
      [[YOURS, TAKE_APART]], [[YOURS, TAKE_APART.replace('t1, 31', 't1, 63')]], [[YOURS, 'lw t3, 0(t0)\n    slli t1, t3, 52\n    srli t1, t1, 59\n    slli t2, t3, 44\n    srli t2, t2, 59\n    srai t3, t3, 20']], [[YOURS, TAKE_APART.replaceAll('srli', 'srai')]], [[YOURS, TAKE_APART.replace('lw t0, 0(t0)', 'lwu t0, 0(t0)').replace('srai t3, t0, 20', 'sraiw t3, t0, 20')]],
    ],
    wrong: [
      [[[YOURS, TAKE_APART.replace('lw t0', 'lwu t0')]], 'The sign of the number'], [[[YOURS, TAKE_APART.replace('srai', 'srli')]], 'Which shift keeps the sign'], [[[YOURS, TAKE_APART.replace('t0, 7', 't0, 99').replace('t0, 15', 't0, 7').replace('t0, 99', 't0, 15')]], 'the wrong way round'],
      [[[YOURS, 'lw t1, 0(t0)\n    srai t3, t1, 20']], 'three numbers from the same 32 bits'], [[[YOURS, TAKE_APART.replace('    srai t3, t0, 20', '').trimEnd()]], 'The two registers are right'], [[[YOURS, TAKE_APART.replace('    andi t2, t2, 31\n', '')]], 'but not `t2` yet'], [[[YOURS, TAKE_APART.replace('    andi t1, t1, 31\n', '')]], 'but not `t1` yet'],
      [[[YOURS, 'li t1, 28\n    li t2, 6\n    li t3, -12']], 'not for every `addi`'], [[['la t0, code', 'li t0, 69908'], [YOURS, TAKE_APART]], 'moved the program'], [[[YOURS, TAKE_APART.replace('t1, 31', 't1, 30')]], 'not for every `addi`'],
      [[[YOURS, 'li t0, 0\n    ' + TAKE_APART]], 'Does another line change `t0`'], [[['code:', 'word:'], ['t0, code', 't0, word'], [YOURS, TAKE_APART]], 'that name is gone'],
    ],
  },
  'instructions/more-practice': {
    fault: {status: 0, hint: 'The count is 0 at the end'},
    right: [
      [[YOURS, COUNT_BRANCHES]], [[YOURS, COUNT_BRANCHES.replace('lwu', 'lw')]], [[YOURS, COUNT_BRANCHES.replace('lwu t1, 0(t0)\n    beq t1, x0, done\n    addi t0, t0, 4\n    andi t1, t1, 127', 'lbu t1, 0(t0)\n    beq t1, x0, done\n    addi t0, t0, 4\n    andi t1, t1, 127')]],
      [[YOURS, 'li t2, 0\nloop:\n    lw t1, 0(t0)\n    beqz t1, done\n    andi t1, t1, 127\n    addi t1, t1, -99\n    bnez t1, next\n    addi t2, t2, 1\nnext:\n    addi t0, t0, 4\n    j loop\ndone:']],
    ],
    wrong: [
      [[[YOURS, COUNT_BRANCHES.replace('    bne t1, t3, loop\n', '')]], 'counted all five'], [[[YOURS, COUNT_BRANCHES.replace('bne', 'beq')]], 'counted three'], [[[YOURS, COUNT_BRANCHES.replace('    j loop\n', '')]], 'only one branch'], [[[YOURS, COUNT_BRANCHES.replace('    andi t1, t1, 127\n', '')]], 'The count is 0 at the end'],
      [[[YOURS, COUNT_BRANCHES.replace('t1, 127', 't1, 99')]], 'counted three'], [[[YOURS, COUNT_BRANCHES.replace('    addi t0, t0, 4\n', '')]], 'never ends'], [[[YOURS, COUNT_BRANCHES.replace('    beq t1, x0, done\n', '')]], 'Does the loop leave'], [[[YOURS, 'li t2, 2']], 'not for every list'],
      [[[YOURS, COUNT_BRANCHES.replace('li t2, 0\n    ', '')]], 'has to begin at 0'], [[['la t0, code', 'li t0, 69920'], [YOURS, COUNT_BRANCHES]], 'moved the program'], [[[YOURS, COUNT_BRANCHES.replace('lwu', 'ld')]], 'counted all five'], [[[YOURS, COUNT_BRANCHES.replace('t0, t0, 4', 't0, t0, 8')]], 'go up by 4 in each round'],
      ...['1', '2'].map(by => [[[YOURS, COUNT_BRANCHES.replace('t0, t0, 4', 't0, t0, ' + by)]], 'go up by 4 in each round']),
      ...['103', '111', '123'].map(mask => [[[YOURS, COUNT_BRANCHES.replace('t1, 127', 't1, ' + mask)]], 'exactly 7 bits with 99']),
    ],
  },
  'instructions/branch-pieces': {
    fault: {status: 0, hint: 'move the instruction right by 7'},
    right: [
      [[YOURS, DISTANCE]], [[YOURS, DISTANCE.replaceAll('or t2', 'add t2')]], [[YOURS, 'lw t1, 0(t0)\n    srai t2, t1, 31\n    slli t2, t2, 12\n    slli t3, t1, 4\n    li t4, 2048\n    and t3, t3, t4\n    or t2, t2, t3\n    srli t3, t1, 20\n    andi t3, t3, 0x7e0\n    or t2, t2, t3\n    srli t3, t1, 7\n    andi t3, t3, 30\n    or t2, t2, t3']],
    ],
    wrong: [
      [[[YOURS, DISTANCE.slice(0, DISTANCE.indexOf('    # Bits 5')).trimEnd()]], 'The first piece is right'], [[[YOURS, DISTANCE.slice(0, DISTANCE.indexOf('    # Bit 11')).trimEnd()]], 'Bit 11 is still missing'], [[[YOURS, DISTANCE.slice(0, DISTANCE.indexOf('    # The sign')).trimEnd()]], 'Bits 1 to 11 are right'],
      [[[YOURS, DISTANCE.replace('srai', 'srliw')]], 'also to all bits above'], [[[YOURS, 'li t2, -8']], 'not for every branch'], [[[YOURS, DISTANCE.replace('t2, 30', 't2, 31')]], 'Make each of the four pieces'], [[['la t0, code', 'li t0, 69936'], [YOURS, DISTANCE]], 'moved the program'], [[[YOURS, DISTANCE + '\n    neg t2, t2']], 'This branch goes back'],
      [[[YOURS, DISTANCE.replace('0x7e0', '0x7ff')]], 'compares other registers'], [[[YOURS, DISTANCE.replace('t2, 30', 't2, 62')]], 'not for every branch'],
    ],
  },
  'large-numbers/upper-part': {
    example: {regs: {t0: 5, t1: 20480}, status: 0, lines: [4, 5, 8, 9, 10]},
    tries: [{change: [['lui t1, 5', 'lui t1, 0x12345']], regs: {t1: 0x12345000}, status: 0}],
    fault: {regs: {t2: 100663396}, status: 0, hint: 'Which number times 4096'},
    right: [
      [['lui t1, 24576', 'lui t1, 6']], [['lui t1, 24576', 'li t1, 24576']], [['lui t1, 24576', 'li t1, 6\n    slli t1, t1, 12']], [['lui t1, 24576', 'lui t1, 0x6']], [['lui t1, 24576', 'lui t1, 5'], ['    add t2, t0, t1', '    add t2, t0, t1\n    lui t1, 1\n    add t2, t2, t1']],
    ],
    wrong: [
      [[['lui t1, 24576', 'li t1, 6']], 'the program adds 6'], [[['lui t1, 24576', 'lui t1, 5']], '5 times 4096'], [[['t2, t0, t1', 't2, x0, t1'], ['lui t1, 24576', 'lui t1, 6']], 'the 100 is not added'], [[['lui t1, 24576', '']], 'Nothing was added'], [[['lui t1, 24576', 'lui t1, 7']], 'divide 24576 by 4096'],
      [[['lui t1, 24576\n    add t2, t0, t1', 'li t2, 24676']], 'right for 100 only'], [[['li t0, 100', 'li t0, 0'], ['lui t1, 24576', 'li t1, 24676']], 'right for 100 only'], [[['lui t1, 24576', 'lui t1, 0x6000000']], 'from 0 to 1048575'], [[['lui t1, 24576', 'lui t1, -6']], 'from 0 to 1048575'], [[['lui t1, 24576', 'lui 6']], 'a register and then a number'],
      [[['lui t1, 24576\n    add t2, t0, t1', 'addi t2, t0, 24576']], 'from -2048 to 2047'],
    ],
  },
  'large-numbers/lower-part': {
    example: {regs: {t0: 5000, t1: 5000}, status: 0, lines: [4, 5, 6, 6, 9, 10, 11]},
    tries: [{change: [['li t1, 5000', 'li t1, 8192']], regs: {t1: 8192}, status: 0, lines: [4, 5, 6, 9, 10, 11]}],
    fault: {regs: {t2: 1815}, status: 0, hint: 'What does the next line do'},
    right: [
      [['t1, x0', 't1, t1']], [['lui t1, 2\n    addi t1, x0, 1808', 'li t1, 10000']], [['addi t1, x0, 1808\n    add t2, t0, t1', 'add t2, t0, t1\n    addi t2, t2, 1808']], [['addi t1, x0', 'addiw t1, t1']], [['lui t1, 2\n    addi t1, x0, 1808', 'lui t2, 2\n    addi t1, t2, 1808']],
    ],
    wrong: [
      [[['addi t1, x0, 1808', 'li t1, 1808']], 'What does the next line do', 'so the 8192 is lost'], [[['    addi t1, x0, 1808\n', '']], '1808 is still missing'], [[['addi t1, x0', 'addi t2, t1']], '1808 is still missing'], [[['    lui t1, 2\n', '']], 'adds only 1808'], [[['t1, x0', 't1, t1'], ['t2, t0, t1', 't2, x0, t1']], 'the 7 is not added'],
      [[['t2, t0, t1', 't2, t1, t1']], '1808 two times'], [[['lui t1, 2', 'lui t1, 1'], ['t1, x0', 't1, t1']], 'should hold 8192 after'], [[['t1, x0', 't1, t0']], 'should hold 8192 after'], [[['add t2, t0, t1', 'li t2, 10007']], 'right for 7 only'], [[['t1, x0, 1808', 't1, t1, 5904'], ['lui t1, 2', 'lui t1, 1']], 'from -2048 to 2047'],
    ],
  },
  'large-numbers/take-away': {
    example: {regs: {t0: 7000}, status: 0, lines: [4, 4, 7, 8, 9]},
    tries: [{change: [['7000', '6143']], regs: {t0: 6143}, status: 0}, {change: [['7000', '6144']], regs: {t0: 6144}, status: 0}],
    fault: {regs: {t2: 10924}, status: 0, hint: 'From which multiple of 4096'},
    right: [
      [['lui t1, 3', 'lui t1, 4']], [['lui t1, 3\n    addi t1, t1, -1384', 'li t1, 15000']], [['-1384', '2047\n    addi t1, t1, 665']],
    ],
    wrong: [
      [[['-1384', '1384']], '15000 is 2712 more'], [[['-1384', '1384'], ['lui t1, 3', 'lui t1, 4']], 'and not add it'], [[['-1384', '2712']], 'from -2048 to 2047'], [[['lui t1, 3', 'lui t1, 4'], ['t2, t0, t1', 't2, x0, t1']], 'the 20 is not added'], [[['add t2, t0, t1', 'li t2, 15020']], 'right for 20 only'], [[['lui t1, 3', 'lui t1, 2']], 'the next multiple of 4096'],
      [[['lui t1, 3', 'lui t1, 15000']], 'the next multiple of 4096'],
    ],
  },
  'large-numbers/in-memory': {
    example: {regs: {t0: 1234567890123456, t1: 69912, t2: 1234567890123456}, status: 0, lines: [9, 9, 9, 9, 9, 9, 10, 10, 11, 14, 15, 16]},
    tries: [{change: [['li t0, 1234567890123456', 'li t0, 4294967296']], regs: {t0: 4294967296}, status: 0, lines: [9, 9, 10, 10, 11, 14, 15, 16]}],
    fault: {regs: {t2: 705119104}, status: 0, hint: 'how many does the load take'},
    right: [
      [['lw t1', 'ld t1']], [['lw t1, 0(t0)', 'lwu t1, 0(t0)\n    lw t3, 4(t0)\n    slli t3, t3, 32\n    add t1, t1, t3']],
    ],
    wrong: [
      [[['lw t1', 'lwu t1']], 'how many does the load take', 'load 4 bytes'], [[['lw t1', 'lh t1']], 'Load all 8 bytes'], [[['lw t1, 0(t0)', 'li t1, 5000000000']], 'right for this time only'], [[['la t0, time', 'li t0, 69900'], ['lw', 'ld']], 'moved the program'], [[['    lw t1, 0(t0)\n', '']], 'adds the day to 0'],
      [[['lw t1, 0(t0)', 'ld t1, 0(t1)']], 'Look at the register in brackets'], [[['lw t1', 'ld t1'], ['t2, 86400', 't2, 0']], 'the day is not added'], [[['time:', 'when:'], ['t0, time', 't0, when'], ['lw t1', 'ld t1']], 'that name is gone'], [[['lw t1', 'ld t1'], ['t2, 86400', 't2, 8640']], 'Load all 8 bytes'],
    ],
  },
  'large-numbers/near-program': {
    example: {regs: {t0: 69888, t1: 25}, status: 0, lines: [8, 8, 9, 12, 13, 14]},
    tries: [{change: [['    la t0', '    li t2, 7\n    la t0']], regs: {t0: 69892, t1: 25}, status: 0}],
    fault: {regs: {t2: 171798691955}, status: 0, hint: 'before the program got longer'},
    right: [
      [['li t1, 69892', 'la t1, price']], [['li t1, 69892\n    ld t2, 0(t1)', 'la t2, price\n    ld t2, 0(t2)']], [['li t1, 69892\n    ld t2, 0(t1)', 'ld t2, price']],
    ],
    wrong: [
      [[['69892', '69896']], 'is at another place'], [[['ld t2, 0(t1)', 'li t2, 40']], 'Let the program load the price'], [[['li t1, 69892\n    ld t2, 0(t1)', 'li t2, 40']], 'a price of 40 only'], [[['li t1, 69892', 'la t1, price'], ['t0, t2', 't0, t1']], 'multiplies the address'], [[['li t1, 69892', 'li t1, price']], 'cannot find out what that address is'], [[['li t1, 69892', 'la t1, coins']], 'nothing in the program has that name'],
      [[['    li t1, 69892\n', '']], 'Look at the register in brackets'], [[['li t1, 69892', 'lui t1, 17\n    addi t1, t1, 264']], 'moved the program'], [[['price:', 'cost:'], ['li t1, 69892', 'la t1, cost']], 'that name is gone'], [[['li t1, 69892', 'la t1, price'], ['li t0, 3', 'li t0, 4']], 'do not type a number'],
    ],
  },
  'large-numbers/task': {
    fault: {regs: {t0: 7000, t2: 0}, status: 0, hint: 'Begin with a division'},
    right: [
      [[YOURS, SPLIT]], [[YOURS, 'slli t2, t0, 52\n    srai t2, t2, 52\n    sub t1, t0, t2\n    srai t1, t1, 12']], [[YOURS, 'li t2, 2048\n    add t1, t0, t2\n    srli t1, t1, 12\n    slli t2, t1, 12\n    sub t2, t0, t2']],
      [[YOURS, 'li t3, 4096\n    li t1, 0\n    mv t2, t0\nagain:\n    li t4, 2048\n    blt t2, t4, done\n    sub t2, t2, t3\n    addi t1, t1, 1\n    j again\ndone:']],
    ],
    wrong: [
      [[[YOURS, SPLIT.slice(0, SPLIT.indexOf('    li t4')).trimEnd()]], 'The division is right'], [[[YOURS, SPLIT.replace('    addi t1, t1, 1\n', '')]], 'has to be 1 larger'], [[[YOURS, SPLIT.replace('    sub t2, t2, t3\n', '')]], '4096 smaller'], [[[YOURS, SPLIT.replace('sub t2, t2, t3', 'sub t2, t3, t2')]], 'the sign is wrong'],
      [[[YOURS, SPLIT.replace('    blt t2, t4, done\n', '')]], 'Only a lower part above 2047'], [[[YOURS, SPLIT.replace('2048', '2047')]], 'There the lower part is 2047'], [[[YOURS, SPLIT.replace('2048', '2049')]], 'There the lower part is 2048'], [[[YOURS, 'li t1, 2\n    li t2, -1192']], 'not for every number'], [[[YOURS, 'li t1, -1192\n    li t2, 2']], 'the wrong way round'],
      [[[YOURS, SPLIT.replace('blt t2, t4, done', 'back:\n    blt t2, t4, done').replace('done:', 'j back\ndone:').replace('sub t2, t2, t3', 'addi t2, t2, 1')]], 'never ends'], [[[YOURS, SPLIT.replace('li t4, 2048', 'li t4, 3000')]], 'The division is right'],
    ],
  },
  'large-numbers/more-practice': {
    fault: {regs: {t2: -2147483643}, status: 0, hint: 'Which two shifts'},
    right: [
      [['0x80000\n', '0x80000\n    slli t1, t1, 32\n    srli t1, t1, 32\n']], [['lui t1, 0x80000', 'li t1, 0x80000000']], [['0x80000\n', '0x40000\n    add t1, t1, t1\n']], [['lui t1, 0x80000', 'lui t1, 0x8\n    slli t1, t1, 16']], [['0x80000\n', '0x80000\n    neg t1, t1\n']], [['lui t1, 0x80000', 'li t1, 1\n    slli t1, t1, 31']],
    ],
    wrong: [
      [[['t2, t0, t1\n', 't2, t0, t1\n    slli t2, t2, 32\n    srli t2, t2, 32\n']], 'and not of the answer'], [[['0x80000\n', '0x80000\n    slli t1, t1, 32\n    srai t1, t1, 32\n']], 'Which two shifts'], [[['    lui t1, 0x80000\n', '']], 'Nothing was added'], [[['add t2, t0, t1', 'li t2, 2147483653']], 'right for 5 only'], [[['add t2', 'addw t2']], 'Which two shifts'],
      [[['lui t1, 0x80000', 'lui t1, 0x80000000']], 'from 0 to 1048575'], [[['t2, t0, t1\n', 't2, x0, t1\n    neg t2, t2\n']], 'the 5 is not added'],
    ],
  },
  'decisions/task': {
    fault: {regs: {t0: 4096, t2: 0}, status: 0, hint: 'Nothing is in `t2` yet'},
    right: [
      [[YOURS, COUNT]],
      [[YOURS, 'mv t1, t0\n    li t2, 1\n    li t3, 10\nloop:\n    bltu t1, t3, done\n    divu t1, t1, t3\n    addi t2, t2, 1\n    j loop\ndone:']],
      [[YOURS, 'li t2, 1\n    li t1, 10\n    divu t3, t0, t1\nloop:\n    beq t3, x0, done\n    addi t2, t2, 1\n    divu t3, t3, t1\n    j loop\ndone:']],
    ],
    wrong: [
      [[[YOURS, COUNT.replace('divu', 'div').replace('bne t1, x0', 'bnez t1')]], 'for unsigned numbers'],
      [[[YOURS, COUNT.replace('    li t2, 0\n', '').replace('loop:', 'loop:\n    li t2, 0')]], 'does the count start again'],
      [[[YOURS, 'li t2, 4']], 'right for 4096 only'],
      [[[YOURS, COUNT.replace('divu', 'div')]], 'may read that number as -1'],
      [[[YOURS, 'mv t1, t0\n    li t2, 0\n    li t3, 10\nloop:\n    beq t1, x0, done\n    divu t1, t1, t3\n    addi t2, t2, 1\n    j loop\ndone:']], 'said that 0 has no digits'],
      [[[YOURS, 'mv t1, t0\n    li t2, 0\n    li t3, 10\nloop:\n    beq t1, x0, done\n    div t1, t1, t3\n    addi t2, t2, 1\n    j loop\ndone:']], 'The page also tried 0, which has one digit'],
      [[[YOURS, COUNT.replace('mv t1, t0\n    ', '').replaceAll('t1', 't0')]], 'is gone'],
      [[[YOURS, COUNT.replace('    li t2, 0\n', '').replace('li t2, 0\n    ', '')]], 'Give the count its first number'],
      [[[YOURS, COUNT.replace('li t2, 0', 'li t2, 1')]], 'one too many'],
      [[[YOURS, 'mv t1, t0\n    li t2, 0\n    li t3, 10\nloop:\n    divu t1, t1, t3\n    addi t2, t2, 1\n    bgeu t1, t3, loop']], 'one too few'],
      [[[YOURS, COUNT.replace('bne', 'beq')]], 'Did the loop run only once'],
      [[[YOURS, COUNT.replace('bne t1, x0, loop', 'j loop')]], 'never ends'],
      [[[YOURS, COUNT.replace(/    divu.*\n/, '')]], 'never ends'],
    ],
  },
  'numbers/task': {
    fault: {regs: {t0: 0xb4, t1: 5, t2: 0}, status: 0, hint: 'Move bit 5 to the right end first'},
    right: [
      [[YOURS, 'srl t2, t0, t1\n    andi t2, t2, 1']],
      [[YOURS, 'li t2, 1\n    sll t2, t2, t1\n    and t2, t2, t0\n    sltu t2, x0, t2']],
      [[YOURS, 'li t3, 63\n    sub t3, t3, t1\n    sll t2, t0, t3\n    srli t2, t2, 63']],
    ],
    wrong: [
      [[[YOURS, 'srli t2, t0, t1\n    andi t2, t2, 1']], 'without the last letter of its name'],
      [[[YOURS, 'andi t2, t0, 0x20']], 'still in its own place'], [[[YOURS, 'srl t2, t0, t1']], 'came along'],
      [[[YOURS, 'li t2, 1']], 'bit 5 of 0xb4 only'], [[[YOURS, 'srli t2, t0, 5\n    andi t2, t2, 1']], 'bit 5 of 0xb4 only'],
      [[[YOURS, 'andi t2, t0, 1']], 'Move bit 5 to the right end first'], [[[YOURS, 'srl t0, t0, t1\n    andi t2, t0, 1']], 'should only read'],
      [[[YOURS, 'sll t2, t0, t1']], 'Two steps are enough'],
    ],
  },
  'numbers/more-practice': {
    fault: {regs: {t0: 17, t2: 0}, status: 0, hint: 'because 17 is a possible day'},
    right: [
      [[YOURS, 'addi t1, t0, -1\n    sltiu t2, t1, 31']],
      [[YOURS, 'slti t1, t0, 1\n    slti t2, t0, 32\n    xor t2, t2, t1']],
      [[YOURS, 'slti t1, t0, 1\n    slti t2, t0, 32\n    sub t2, t2, t1']],
      [[YOURS, 'slt t1, x0, t0\n    slti t2, t0, 32\n    and t2, t2, t1']],
      [[YOURS, 'addi t2, t0, -1\n    li t1, 31\n    sltu t2, t2, t1']],
    ],
    wrong: [
      [[[YOURS, 'slti t2, t0, 32']], 'made one answer from two'],
      [[[YOURS, 'addi t1, t0, -1\n    slti t2, t1, 31']], 'Does your program look at the lower end'],
      [[[YOURS, 'sltiu t2, t0, 32']], 'so that the first one is 0'],
      [[[YOURS, 'slt t2, x0, t0']], 'Does your program look at the upper end'],
      [[[YOURS, 'addi t1, t0, -1\n    sltiu t2, t1, 32']], 'one too high'],
      [[[YOURS, 'addi t1, t0, -1\n    sltiu t2, t1, 30']], 'asks for less than 31'],
      [[[YOURS, 'addi t1, t0, -2\n    sltiu t2, t1, 30']], 'The first day counts too'],
      [[[YOURS, 'li t2, 1']], 'not for every number'], [[[YOURS, 'sltiu t2, t0, 31']], 'not for every number'],
      [[[YOURS, 'addi t0, t0, -1\n    sltiu t2, t0, 31']], 'should only read'],
      [[[YOURS, 'slti t2, t0, 1']], 'because 17 is a possible day'],
      [[[YOURS, 'mv t2, t0']], 'should be 1 or 0'],
    ],
  },
  // The project of Part 1. Each step begins with the answer of the step before.
  'projects/small-processor/one-instruction': {
    fault: {regs: {t2: 3145875, t3: 3, t4: 0, t5: 1}, status: 0, hint: 'All four registers of your small processor still hold 0'},
    right: [
      [[YOURS, READ1 + 'add t4, t4, t3\n' + KEEP1.replace('sd t3', 'sd t4')]],
      // The result's address first, and other registers.
      [[YOURS, 'slli a1, t5, 3\nadd a1, a1, t1\nslli a2, t4, 3\nadd a2, a2, t1\nld a3, 0(a2)\nadd a3, a3, t3\nsd a3, 0(a1)\n']],
    ],
    wrong: [
      [[[YOURS, KEEP1]], 'has to load the number from the list'],
      [[[YOURS, READ1 + 'add t3, t4, t3\nsd t3, 0(t1)\n']], 'The 3 went into register 0'],
      [[[YOURS, READ1 + 'add t3, t4, t3\nadd t5, t1, t5\nsd t3, 0(t5)\n']], 'should hold 0, 3, 0 and 0'],
      [[[YOURS, READ1 + KEEP1]], 'Which of the three goes wrong'],
      [[[YOURS, READ1.replace('ld ', 'lw ') + 'add t3, t4, t3\n' + KEEP1]], 'take all 8'],
      [[[YOURS, READ1 + 'add t3, t4, t3\nsd t3, 8(t1)\n']], 'Which of the three goes wrong'],
      [[[YOURS, 'li t3, 3\nsd t3, 8(t1)\n']], 'has to load the number from the list'],
      [[[YOURS, READ1 + 'li t3, 3\n' + KEEP1]], 'Which of the three goes wrong'],
      [[[YOURS, READ1.replace('    slli t4, t4, 3\n', '') + 'add t3, t4, t3\n' + KEEP1]], 'Which of the three goes wrong'],
      [[[YOURS, 'slli t5, t5, 3\nsd t3, 0(t5)\n']], 'The place of a register counts from 0'],
      [[['code:', 'codes:'], ['la t0, code', 'la t0, codes'], [YOURS, READ1 + 'add t3, t4, t3\n' + KEEP1]], 'have to stay in front'],
    ],
  },
  'projects/small-processor/one-after-another': {
    fault: {regs: {t3: 3}, status: 0, hint: 'the list has no second one yet'},
    right: [
      // The question stands at the end. The number 0 then adds 0 to register 0, and that changes nothing.
      [LIST2, ['    lw t2, 0(t0)\n', 'next:\n    lw t2, 0(t0)\n'], [STORED, STORED + '    addi t0, t0, 4\n    bne t2, x0, next\n']],
      // The short form of the question, and a branch at the end that goes back.
      [LIST2, ['    lw t2', 'next:\n    lw t2'], ['    # The number inside', '    beqz t2, done\n    # The number inside'], [STORED, STORED + '    addi t0, t0, 4\n    beq x0, x0, next\ndone:\n']],
      [LIST2, ['    lw t2, 0(t0)\n', '    addi t0, t0, -4\nnext:\n    addi t0, t0, 4\n    lw t2, 0(t0)\n    beq t2, x0, done\n'], [STORED, STORED + '    j next\ndone:\n']],
    ],
    wrong: [
      [[LIST2], 'add 4 to `t0` and go back'],
      [[LIST2, ['    lw t2, 0(t0)\n', 'next:\n    lw t2, 0(t0)\n    beq t2, x0, done\n'], [STORED, STORED + '    addi t0, t0, 8\n    j next\ndone:\n']], 'the program should add 4 to `t0` and go back'],
      [[LIST2, ['    lw t2, 0(t0)\n', 'next:\n    lw t2, 0(t0)\n    beq t2, x0, done\n'], [STORED, STORED + '    j next\ndone:\n']], 'does `t0` go up by 4 in every round'],
      [[LIST2, ['    la t0', 'next:\n    la t0'], ['    lw t2, 0(t0)\n', '    lw t2, 0(t0)\n    beq t2, x0, done\n'], [STORED, STORED + '    addi t0, t0, 4\n    j next\ndone:\n']], 'does `t0` go up by 4 in every round'],
      [[['    addi x1, x0, 3\n', '    addi x1, x0, 3\n    addi x2, x1, 4\n'], ['    lw t2, 0(t0)\n', 'next:\n    lw t2, 0(t0)\n    beq t2, x0, done\n'], [STORED, STORED + '    addi t0, t0, 4\n    j next\ndone:\n']], 'The list has no 0 at its end'],
    ],
  },
  'projects/small-processor/add-registers': {
    fault: {regs: {t2: 0}, status: 0, hint: 'Register 3 still holds 0'},
    right: [
      // Asks about the add, and works with bit 5 alone.
      [LIST3, [SUM, '    andi t6, t2, 127\n    li a0, 51\n    bne t6, a0, sum\n' + SECOND3 + 'sum:\n' + SUM]],
      [LIST3, [SUM, '    andi t6, t2, 32\n    beq t6, x0, sum\n' + SECOND3 + 'sum:\n' + SUM]],
    ],
    wrong: [
      [[LIST3], 'the place of the second register'],
      [[LIST3, [SUM, '    andi t6, t2, 127\n    li a0, 19\n    beq t6, a0, sum\n    ld t3, 16(t1)\nsum:\n' + SUM]], 'right for this list only'],
      [[LIST3, [SUM, SECOND3 + SUM]], 'the round for each instruction'],
      [[LIST3, [SUM, '    andi t6, t2, 127\n    li a0, 19\n    beq t6, a0, sum\n    srli t3, t2, 20\n    andi t3, t3, 31\nsum:\n' + SUM]], 'the place of the second register'],
      [[LIST3, [SUM, '    andi t6, t2, 127\n    li a0, 19\n    beq t6, a0, sum\n    srli t3, t2, 20\n    andi t3, t3, 31\n    slli t3, t3, 3\nsum:\n' + SUM]], 'Now add the address of the list'],
      [[LIST3, [SUM, '    andi t6, t2, 127\n    li a0, 19\n    bne t6, a0, sum\n' + SECOND3 + 'sum:\n' + SUM]], 'the round for each instruction'],
    ],
  },
  'projects/small-processor/register-zero': {
    fault: {regs: {t2: 0}, status: 0, hint: 'no instruction that writes to register 0 yet'},
    right: [
      [LIST4, [ON, '    sd zero, 0(t1)\n' + ON]],
      // Nothing is stored at all when the place is 0.
      [LIST4, ['    slli t5, t5, 3\n', '    beq t5, x0, on\n    slli t5, t5, 3\n'], [ON, 'on:\n' + ON]],
    ],
    wrong: [
      [[LIST4], 'Register 0 holds 9'],
      [[[ON, '    sd x0, 0(t1)\n' + ON]], 'no instruction that writes to register 0 yet'],
      [[LIST4, ['done:\n', 'done:\n    sd x0, 0(t1)\n']], 'still read 9 there'],
      [[LIST4, ['    lw t2, 0(t0)\n    beq t2, x0, done\n', '    lw t2, 0(t0)\n    beq t2, x0, done\n    sd x0, 0(t1)\n']], 'whose last instruction writes to register 0'],
      [[LIST4, [ON, '    sd x0, 0(t5)\n' + ON]], 'may only change register 0'],
    ],
  },
  'projects/small-processor/go-back': {
    fault: {regs: {t2: 0}, status: 0, hint: 'as they were in the last step'},
    right: [
      [['    addi x0, x0, 9\n', ''], LIST5, ...LAST5],
      // A branch of its own for the same numbers, and one part from the shifts to the left first.
      [LIST5, GO99, [STOP5, '    j next\n\nbranch:\n    bne t4, t3, far\n    addi t0, t0, 4\n    j next\nfar:\n    srai a1, t2, 31\n    slli a1, a1, 11\n    srli a2, t2, 25\n    andi a2, a2, 63\n    slli a2, a2, 5\n    add a1, a1, a2\n    srli a2, t2, 7\n    andi a2, a2, 30\n    add a1, a1, a2\n    add t0, t0, a1\n    j next\ndone:\n']],
    ],
    wrong: [
      // The loop with a label, as the course writes it.
      [[['    add x3, x3, x2\n', 'loop:\n    add x3, x3, x2\n'], ['    .word 0', '    addi x1, x1, -1\n    bne x1, x0, loop\n    .word 0'], ...LAST5], 'has a label of its own'],
      // Only the first part of the distance.
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n    beq t4, t3, onward\n    srai t3, t2, 25\n    slli t3, t3, 5\n    add t0, t0, t3\n    j next\ndone:\n'], LAST5[2]], 'both parts of the distance together'],
      [[LIST5], 'There `t0` should go down by 8'],
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n    j onward\ndone:\n'], ['    addi t0, t0, 4\n', 'onward:\n    addi t0, t0, 4\n']], 'There `t0` should go down by 8'],
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n    beq t4, t3, onward\n    addi t0, t0, -8\n    j next\ndone:\n'], ['    addi t0, t0, 4\n', 'onward:\n    addi t0, t0, 4\n']], 'that goes 8 bytes further on'],
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n    beq t4, x0, onward\n' + PARTS5 + '    j next\ndone:\n'], ['    addi t0, t0, 4\n', 'onward:\n    addi t0, t0, 4\n']], 'and not one of them with 0'],
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n    beq t4, t3, onward\n' + PARTS5.replace('srai', 'srli') + '    j next\ndone:\n'], ['    addi t0, t0, 4\n', 'onward:\n    addi t0, t0, 4\n']], 'should go down by 8'],
      [[LIST5, GO99, [STOP5, '    j next\nbranch:\n' + PARTS5 + '    j next\ndone:\n']], 'Use the Next round button and watch register 1'],
    ],
  },
  'projects/multiply-without-mul/one-bit': {
    fault: {regs: {t0: 13, t1: 11, t2: 0}, status: 0, hint: 'At the end `t2` holds 0'},
    right: [
      [[YOURS, 'andi t3, t1, 1\n    beq t3, x0, skip\n    add t2, t2, t0\nskip:']],
      // Without a branch: the bit becomes a mask of all ones or all zeros.
      [[YOURS, 'andi t3, t1, 1\n    sub t3, x0, t3\n    and t2, t0, t3']],
      [[YOURS, 'slli t3, t1, 63\n    bge t3, x0, skip\n    mv t2, t0\nskip:']],
    ],
    wrong: [
      [[[YOURS, 'mul t2, t0, t1']], 'an instruction that multiplies'],
      [[[YOURS, 'again: mulw t2, t0, t1']], 'an instruction that multiplies'],
      [[[YOURS, 'andi t3, t1, 1\n    bne t3, x0, skip\n    add t2, t2, t0\nskip:']], 'At the end `t2` holds 0'],
      [[[YOURS, 'andi t1, t1, 1\n    beq t1, x0, skip\n    add t2, t2, t0\nskip:']], 'Leave both numbers as they are'],
      [[[YOURS, 'beq t1, x0, skip\n    add t2, t2, t0\nskip:']], 'the last bit of 10 is off'],
      [[[YOURS, 'add t2, t2, t0']], 'the last bit of 10 is off'],
      [[[YOURS, 'andi t3, t1, 1\n    beq t3, x0, skip\n    li t2, 13\nskip:']], 'and not a number that you typed'],
      [[[YOURS, 'li t2, 13']], 'right for these two numbers only'],
      [[[YOURS, 'add t2, t2, t1']], 'The program should put 13 in `t2`'],
      [[['    li t2, 0\n', ''], [YOURS, 'andi t3, t1, 1\n    beq t3, x0, skip\n    add t2, t2, t0\nskip:']], 'works only if a register holds 0'],
    ],
  },
  'projects/multiply-without-mul/next-bit': {
    fault: {regs: {t0: 13, t1: 11, t2: 13}, status: 0, hint: 'Both numbers are as they were'},
    right: [[[STOP, 'skip:\n    slli t0, t0, 1\n    srli t1, t1, 1\n']], [[STOP, 'skip:\n    srli t1, t1, 1\n    add t0, t0, t0\n']]],
    wrong: [
      [[[STOP, 'skip:\n    srli t1, t1, 1\n']], 'Now double `t0` too'],
      [[[STOP, 'skip:\n    slli t0, t0, 1\n']], 'Now shift `t1` too'],
      [[[STOP, 'skip:\n    srli t0, t0, 1\n    slli t1, t1, 1\n']], 'It should be the other way round'],
      [[[STOP, 'skip:\n    slli t0, t0, 1\n    slli t1, t1, 1\n']], 'Its bits have to go to the right'],
      [[[STOP, 'skip:\n    slli t0, t0, 1\n    srai t1, t1, 1\n']], 'puts a 0 there'],
      [[[STOP, '    slli t0, t0, 1\n    srli t1, t1, 1\nskip:\n']], 'They belong after the label'],
      [[['    andi t3', '    slli t0, t0, 1\n    andi t3'], [STOP, 'skip:\n    srli t1, t1, 1\n']], 'First add `t0` and only then'],
      [[[STOP, 'skip:\n    li t0, 26\n    li t1, 5\n']], 'right for these two numbers only'],
    ],
  },
  'projects/multiply-without-mul/every-bit': {
    fault: {regs: {t0: 26, t1: 5, t2: 13}, status: 0, hint: 'as if only the first bit counted'},
    right: [
      [[LOOK, 'loop:\n' + LOOK], [BACK, BACK + '    bne t1, x0, loop\n']],
      // The test stands at the top.
      [[LOOK, 'loop:\n    beq t1, x0, done\n' + LOOK], [BACK, BACK + '    j loop\ndone:\n']],
    ],
    wrong: [
      [[[LOOK, 'loop:\n' + LOOK], [BACK, '    slli t0, t0, 1\n    bne t1, x0, loop\n']], 'does that register change in each round'],
      [[['    li t2, 0', 'loop:\n    li t2, 0'], [BACK, BACK + '    bne t1, x0, loop\n']], 'which is only the last part'],
      [[['    add t2, t2, t0', '    mv t2, t0'], [LOOK, 'loop:\n' + LOOK], [BACK, BACK + '    bne t1, x0, loop\n']], 'which is only the last part'],
      [[[LOOK, 'loop:\n' + LOOK], [BACK, BACK + '    bge t1, x0, loop\n']], 'look at what your branch asks'],
      [[[LOOK, 'loop:\n    bge x0, t1, done\n' + LOOK], [BACK, BACK + '    j loop\ndone:\n']], 'exactly 0'],
      // Four rounds, whatever the number.
      [[[LOOK, '    li t4, 4\nloop:\n' + LOOK], [BACK, BACK + '    addi t4, t4, -1\n    bne t4, x0, loop\n']], 'right for these two numbers only'],
      [[['    li t0, 13', 'loop:\n    li t0, 13'], [BACK, BACK + '    bne t1, x0, loop\n']], 'does a line fill it again'],
      [[['    beq t3', 'loop:\n    beq t3'], [BACK, BACK + '    bne t1, x0, loop\n']], 'added in all four rounds'],
      [[[LOOK, 'loop:\n' + LOOK], [BACK, BACK + '    bne t3, x0, loop\n']], 'there should be 4 rounds'],
      [[[LOOK, 'loop:\n' + LOOK], [BACK, '    slli t0, t0, 1\n    srai t1, t1, 1\n    bne t1, x0, loop\n']], 'a 0 has to come in on the left'],
      [[['li t2, 0', 'li t2, 143'], ['add t2, t2, t0', 'li t2, 143']], 'right for these two numbers only'],
    ],
  },
  'projects/multiply-without-mul/fewer-rounds': {
    fault: {regs: {t2: 143}, status: 0, hint: 'First put the new numbers 5 and 1000'},
    right: [
      [...NEW, [LOOP, SWAP + LOOP + TALLY]],
      [...NEW, [LOOP, SWAP.replace('bgeu t0, t1, small', 'bltu t1, t0, small') + LOOP + TALLY]],
    ],
    wrong: [
      [[...NEW], '`t4` holds 0 at the end'],
      [[...NEW, [LOOP, '    li t4, 0\n' + LOOP + TALLY]], 'the loop took 10 rounds'],
      [[...NEW, [LOOP, SWAP + LOOP + '    li t4, 0\n' + TALLY]], 'the count is 1 at the end'],
      [[...NEW, [LOOP, '    li t4, 0\n    mv t0, t1\n    mv t1, t0\n' + LOOP + TALLY]], 'The number 5 was lost'],
      [[...NEW, [LOOP, '    li t4, 0\n    mv t1, t0\n    mv t0, t1\n' + LOOP + TALLY]], 'The number 1000 was lost'],
      [[...NEW, [LOOP, SWAP.replace('    li t4, 0\n', '') + LOOP + TALLY]], 'Put 0 in `t2` and in `t4` yourself'],
      [[...NEW, [LOOP, SWAP.replace('    bgeu t0, t1, small\n', '') + LOOP + TALLY]], 'so then the swap should be skipped'],
      [[...NEW, [LOOP, SWAP.replace('bgeu', 'bge') + LOOP + TALLY]], 'Use the branch for unsigned numbers'],
      [[...NEW, [LOOP, SWAP + LOOP.replace('loop:\n', '    li t1, 7\nloop:\n') + TALLY]], 'The product in `t2` should be 5000'],
      [[...NEW, [LOOP, SWAP + LOOP + '    li t1, 7\n' + TALLY]], 'does a line fill it again'],
      [[['li t0, 13', 'li t0, 1000'], ['li t1, 11', 'li t1, 5'], [LOOP, SWAP + LOOP + TALLY]], 'in this order'],
      [[...NEW, ['    add t2', TALLY + '    add t2'], [LOOP, SWAP + LOOP]], 'the count is not 3'],
    ],
  },
  'projects/multiply-without-mul/two-negative': {
    fault: {regs: {t2: 5000, t4: 3}, status: 0, hint: 'First put the new numbers -5 and -1000'},
    right: [
      [...BELOW, [ZERO, ZERO + SIGNS]],
      // Two times: the first question about t1.
      [...BELOW, [ZERO, ZERO + SIGNS.replace('t0, x0, signs', 'tX, x0, signs').replace('t1, x0, signs', 't0, x0, signs').replace('tX', 't1')]],
    ],
    wrong: [
      [[...BELOW], 'the loop took 64 rounds'],
      [[...BELOW, [LOOP_FOUR, SIGNS + LOOP_FOUR]], 'the signs have to change before the swap'],
      [[...BELOW, [ZERO, ZERO + '    sub t0, x0, t0\n']], 'one number was negative and the other was not'],
      [[...BELOW, [ZERO, ZERO + '    sub t0, x0, t0\n    sub t1, x0, t1\n']], 'only when both numbers are below 0'],
      [[BELOW[0], [ZERO, ZERO + SIGNS]], 'Are both -5 and -1000 at the top'],
      [[['li t0, 5', 'li t0, -1000'], ['li t1, 1000', 'li t1, -5'], [ZERO, ZERO + SIGNS]], 'in this order'],
      // Each sign by itself.
      [[...BELOW, [ZERO, ZERO + '    bge t0, x0, one\n    sub t0, x0, t0\none:\n    bge t1, x0, two\n    sub t1, x0, t1\ntwo:\n']], 'only when both numbers are below 0'],
      [[...BELOW, [ZERO, ZERO + SIGNS.replace('    bge t0, x0, signs\n', '')]], 'ask about the first number too'],
      [[...BELOW, [ZERO, ZERO + SIGNS.replace('    bge t1, x0, signs\n', '')]], 'ask about both numbers before it changes a sign'],
    ],
  },
  'decisions/more-practice': {
    fault: {regs: {t0: 26, t3: 0}, status: 0, hint: 'Begin with the product'},
    right: [
      [[YOURS, DRAW]], [[YOURS, DRAW.replace('mulw', 'mul')]],
      [[YOURS, 'mul t0, t0, t1\n    add t0, t0, t2\n    slli t0, t0, 32\n    srli t0, t0, 32\n    li t3, 52\n    remu t3, t0, t3\n    addi t3, t3, 1']],
      [[YOURS, 'mulw t0, t0, t1\n    addw t0, t0, t2\n    li t3, 52\n    divuw t4, t0, t3\n    mulw t4, t4, t3\n    subw t3, t0, t4\n    addi t3, t3, 1']],
    ],
    wrong: [
      [[[YOURS, DRAW.replace('remuw', 'remw')]], 'A card below 0'],
      [[[YOURS, DRAW.replace('remuw', 'remu')]], 'the upper half is full of ones'],
      [[[YOURS, DRAW.replace('mulw', 'mul').replace('addw', 'add').replace('remuw', 'remu')]], 'more than 32 bits'],
      [[[YOURS, DRAW.replace('    addw t0, t0, t2\n', '')]], 'comes only from the product'],
      [[[YOURS, DRAW.replace('\n    addi t3, t3, 1', '')]], 'The first card should be 1'],
      [[[YOURS, 'li t3, 20']], 'right for 26 only'],
      [[[YOURS, DRAW.replace('remuw', 'divuw')]], 'how many times 52 fits'],
    ],
  },
  'play.lines': {
    fault: {out: 'Red Green Blue\n', status: 0, hint: 'all three words on one line'},
    right: [
      [[COLOURS, S`Red\nGreen\nBlue\n`]],
      [[COLOURS, S`Red\nGreen\nBlue`]],
    ],
    wrong: [
      [[[COLOURS, S`RedGreenBlue\n`]], 'all three words on one line', 'Do the same right after `Green`'],
      [[[COLOURS, S`Red Green Blue\n\n\n`]], 'all three words on one line', 'Do the same right after `Green`'],
      [[[COLOURS, S`Red\n Green\n Blue\n`]], 'an extra space'],
      [[[COLOURS, S`Red \nGreen \nBlue\n`]], 'an extra space'],
      [[[COLOURS, S`Red\n\nGreen\n\nBlue\n`]], 'There is an empty line'],
      [[[COLOURS, S`Red\nGreen\nBlue\n\n`]], 'There is an empty line'],
      [[[COLOURS, S`Red\nGreen Blue\n`]], 'belongs right after `Green`'],
      [[[COLOURS, S`Red Green\nBlue\n`]], 'belongs right after `Red`'],
      [[[COLOURS, S`Red\nGreen\n`]], 'Output shows two lines'],
      [[[COLOURS, S`red\ngreen\nblue\n`]], 'should show exactly this'],
      [[[COLOURS, 'Red/nGreen/nBlue/n']], 'leans the wrong way'],
      [[[COLOURS, S`RednGreennBlue\n`]], 'Put a backslash right before the letter'],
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
      [[[YOURS, 'add t0, t1, x0\n    add t1, t0, x0']], 'both registers hold 8'],
      [[[YOURS, 'add t1, t0, x0\n    add t0, t1, x0']], 'both registers hold 3'],
      [[[YOURS, 'li t0, 8\n    li t1, 3']], 'right for 3 and 8 only'],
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
  'functions/call-function': {
    example: {regs: {t1: 27}, status: 0, lines: [4, 5, 5, 17, 18, 19, 6, 6, 17, 18, 19, 7, 10, 11, 12]},
    tries: [{change: [['    call triple\n    call triple\n', '    call triple\n    call triple\n    call triple\n']], regs: {t1: 81}, status: 0}],
    fault: {regs: {t1: 6, t0: 36}, status: 0, hint: 'the register where it leaves the 36'},
    right: [[['mul t0', 'mul a0']], [['a0, a0\n    ret', 'a0, a0\n    mv a0, t0\n    ret']], OTHER_REGISTER],
    passes: [[OTHER_REGISTER, 'an answer is in `a0`']],
    wrong: [[[['mul t0', 'add a0']], 'added to itself'], [[['mv t1, a0', 'li t1, 36']], 'right for 6 only'], [[['mul t0', 'mul a0'], ['    call square\n', '    call square\n    call square\n']], 'One call is enough'], [[['a0, a0\n    ret', 'a0, a0']], 'has no `ret` now'], [[['mv t1, a0', 'mv t1, t2']], 'an empty register'], [[['mul t0, a0, a0', 'mul a0, a0, a0\n    call square']], 'call the same function again']],
  },
  'functions/keep-number': {
    example: {regs: {t0: 10, t1: 25, t2: 115}, status: 0, lines: [4, 5, 6, 7, 7, 17, 18, 19, 8, 9, 12, 13, 14]},
    tries: [{change: [['    add t0, a0, a0\n    add a0, a0, t0', '    add t3, a0, a0\n    add a0, a0, t3']], regs: {t1: 115, t2: 115}, status: 0}],
    fault: {regs: {t2: 20}, status: 0, hint: 'Is `t1` a safe place then'},
    right: [[['mv t1, a0\n    li', 'mv s1, a0\n    li'], ['t2, t1, a0', 't2, s1, a0']], [['mv t1, a0\n    li', 'mv s5, a0\n    li'], ['t2, t1, a0', 't2, a0, s5']], T3, IN_FUNCTION],
    passes: [[T3, 'an s register is the safe place'], [IN_FUNCTION, 'an s register is the safe place']],
    wrong: [[[['t2, t1, a0', 't2, a0, a0']], 'the 9 is lost'], [[['mv t1, a0\n    li', 'mv s1, a0\n    li']], 'Is `t1` a safe place then'], [[['t2, t1, a0', 't2, s1, a0']], 'must name the same register'], [[['t2, t1, a0', 't2, x0, x0\n    li t2, 25']], 'right for 3 and 4 only']],
  },
  'functions/use-stack': {
    example: {regs: {t1: 110, s1: 100}, status: 0, lines: [4, 5, 6, 6, 15, 16, 17, 18, 19, 20, 21, 7, 10, 11, 12]},
    tries: [{change: [['    ld s1', '    # ld s1']], regs: {t1: 15, s1: 5}, status: 0}],
    fault: {regs: {t1: 80, s2: 16}, status: 0, hint: 'Which line should bring the 1000 back'},
    right: [[['a0, s2, a0\n', 'a0, s2, a0\n    ld s2, 8(sp)\n']], [['8(sp)', '0(sp)'], ['a0, s2, a0\n', 'a0, s2, a0\n    ld s2, 0(sp)\n']], NO_S, TYPED, CUBE_FULL, CUBE_LW, CUBE_COPY],
    passes: [[NO_S, 'nothing has to be stored'], [TYPED, 'because you typed it'], [CUBE_FULL, 'does not give them back'], [CUBE_LW, 'only 4 of the 8 bytes'], [CUBE_COPY, 'calls no other function']],
    wrong: [[[['a0, s2, a0\n', 'a0, s2, a0\n    ld s2, 0(sp)\n']], 'another place than the one'], [[['sp, 16\n    ret', 'sp, 16\n    ld s2, 8(sp)\n    ret']], 'before the line that adds 16'], [[['mul a0, s2, a0', 'ld s2, 8(sp)\n    mul a0, s2, a0']], 'comes too early'], [[['a0, s2, a0\n', 'a0, s2, a0\n    ld s2, 8(s2)\n']], 'broke off'], [[['add t1, a0, s2', 'li t1, 1064']], 'for the numbers in this program only']],
  },
  'functions/nested-call': {
    example: {regs: {t1: 20}, status: 0, lines: [4, 5, 5, 14, 15, 16, 16, 23, 24, 17, 17, 23, 24, 18, 19, 20, 6, 9, 10, 11]},
    tries: [{change: [['    call double\n    call double\n', '    call double\n    call double\n    call double\n']], regs: {t1: 40}, status: 0}],
    fault: {crash: true, hint: 'back to the wrong place again and again'},
    right: [[['    call double\n    sd ra, 0(sp)\n', '    sd ra, 0(sp)\n    call double\n']], [['    call double\n    sd ra, 0(sp)\n', '    sd ra, 8(sp)\n    call double\n'], ['ld ra, 0', 'ld ra, 8']], EVEN_FULL, EVEN_ROOM, EVEN_T, EVEN_S],
    passes: [[EVEN_FULL, 'does not give them back'], [EVEN_ROOM, 'without taking room'], [EVEN_T, 'only happens to leave this one alone'], [EVEN_S, 'does not put the old number back']],
    wrong: [[[['    call double\n    sd ra, 0(sp)\n', '    sd ra, 0(sp)\n    call double\n'], ['    ld ra, 0(sp)\n', '']], 'has to come from the stack'], [[['    call double\n    sd ra, 0(sp)\n    addi a0, a0, 2\n    ld ra, 0(sp)\n', '    sd ra, 0(sp)\n    ld ra, 0(sp)\n    call double\n    addi a0, a0, 2\n']], 'loaded too early'], [[['    call double\n    sd ra, 0(sp)\n', '    sd ra, 8(sp)\n    call double\n']], 'read the same place'], [[['    call double\n    sd', '    sd']], 'not doubled'], [[['    call double\n    sd ra, 0(sp)\n    addi a0, a0, 2\n', '    sd ra, 0(sp)\n    call double\n']], 'should also add 2'], [[['    call double\n    sd ra, 0(sp)\n    addi a0, a0, 2\n', '    sd ra, 0(sp)\n    addi a0, a0, 2\n    call double\n']], 'before the number was doubled'], [[['    call double\n    sd', '    li a0, 12\n    sd']], 'right for 6 only']],
  },
  'functions/self-call': {
    example: {regs: {t1: 6}, status: 0, lines: [4, 5, 5, ...[1, 2, 3].flatMap(() => [14, 15, 16, 17, 18, 19, 19]), 14, 25, ...[1, 2, 3].flatMap(() => [20, 21, 22, 23, 25]), 6, 9, 10, 11]},
    tries: [{change: [['li a0, 3', 'li a0, 5']], regs: {t1: 15}, status: 0}],
    fault: {regs: {t1: 1}, status: 0, hint: 'in the same register `t2`'},
    right: [[STORE, ['    mul a0', '    ld t2, 8(sp)\n    mul a0']], [['    mv t2, a0\n', '    sd s1, 8(sp)\n    mv s1, a0\n'], ['a0, a0, t2\n', 'a0, a0, s1\n    ld s1, 8(sp)\n']]],
    wrong: [[[STORE], 'nothing brings the number back'], [[['    mv t2, a0\n', '    sd a0, 0(sp)\n'], ['    mul a0', '    ld t2, 0(sp)\n    mul a0']], 'the number needs the other 8'], [[['    mv t2, a0\n    addi a0, a0, -1\n', '    addi a0, a0, -1\n    sd a0, 8(sp)\n'], ['    mul a0', '    ld t2, 8(sp)\n    mul a0']], 'multiplied by 0'], [[['mv t1, a0', 'li t1, 120']], 'right for 5 only']],
  },
  'functions/task': {
    fault: {hint: 'still empty', status: 0},
    right: [[[YOURS, AVERAGE]], [[YOURS, AVERAGE.replace('    ld a1, 0(sp)\n', '    ld t3, 0(sp)\n').replace('beq a1', 'beq t3').replace('a0, a0, a1', 'a0, a0, t3')]], [[YOURS, '    beq a1, x0, none\n    addi sp, sp, -16\n    sd ra, 0(sp)\n    sd s1, 8(sp)\n    mv s1, a1\n    call total\n    div a0, a0, s1\n    ld ra, 0(sp)\n    ld s1, 8(sp)\n    addi sp, sp, 16\n    ret\nnone:\n    li a0, 0'.trim()]], KEEPS_S, LIST_FULL, LIST_ROOM, LIST_T],
    passes: [[KEEPS_S, 'does not put the old number back'], [LIST_FULL, 'does not give them back'], [LIST_ROOM, 'without taking room'], [LIST_T, 'only happens to leave this one alone']],
    wrong: [
      [[[YOURS, 'call total']], 'never gets back to the main program'], [[[YOURS, AVERAGE.replace('    beq a1, x0, empty\n    div a0, a0, a1\nempty:', '')]], 'These are the two sums'], [[[YOURS, AVERAGE.replace('    ld a1, 0(sp)\n', '').replace('    beq a1, x0, empty\n', '')]], 'counted `a1` down to 0'],
      [[[YOURS, AVERAGE.replace('    beq a1, x0, empty\n', '')]], 'a list with no numbers'], [[[YOURS, AVERAGE.replace('    ld ra, 8(sp)\n', '')]], 'it has to load again before its `ret`'], [[[YOURS, 'addi sp, sp, -16\n    sd ra, 8(sp)\n    mv s1, a1\n    call total\n    div a0, a0, s1\n    ld ra, 8(sp)\n    addi sp, sp, 16']], 'the first one is lost'],
      [[[YOURS, AVERAGE.replace('call total', 'call sum')]], 'has the name `total`'], [[[YOURS, AVERAGE.replace('ld ra, 8(sp)', 'ld ra, 0(sp)')]], 'read the place that its store wrote to'], [[['mv s2, a0', 'li s1, 6\n    li s2, -2']], 'for these two lists only'],
    ],
  },
  'functions/more-practice': {
    fault: {crash: true, hint: 'only 1 byte further on'},
    right: [[['add t2, t2, t0', 'slli t1, t0, 3\n    add t2, t2, t1']], [['add t2, t2, t0', 'li t3, 8\n    mul t3, t0, t3\n    add t2, t2, t3']], [['add t2, t2, t0', 'slli t0, t0, 3\n    add t2, t2, t0']]],
    wrong: [[[['add t2, t2, t0', 'slli t1, t0, 2\n    add t2, t2, t1']], 'does not make 8 bytes'], [[['    add t2, t2, t0\n', '']], 'called `double` and not'], [[['ld t2, 0', 'ld t2, 16'], ['    add t2, t2, t0\n', '']], 'one place too far'], [[['ld t2, 0', 'ld t2, 8'], ['    add t2, t2, t0\n', '']], 'the same function as before'], [[['mv t1, a0', 'li t1, 49'], ['    add t2, t2, t0\n', '']], 'right for these numbers only']],
  },
  'functions/ninth-value': {
    fault: {regs: {t1: 160}, status: 0, hint: 'adds the 80 two times'},
    right: [[['mv t0, a7', 'ld t0, 0(sp)']], [['mv t0, a7\n    add a0, a7, t0', 'ld a0, 0(sp)\n    add a0, a0, a7']]],
    wrong: [[[['mv t0, a7\n    ', '']], 'Only the 80 is in the sum'], [[['mv t0, a7', 'ld t0, 8(sp)']], 'reads another place'], [[['mv t0, a7', 'li t0, 90']], 'right for 80 and 90 only'], [[['mv t0, a7', 'ld t0, 0(t0)']], 'broke off'], [[['mv t0, a7', 'ld t0, sp']], 'round brackets']],
  },
  'working-with-c/compiler-output': {
    example: {regs: {t1: -2147483648}, status: 0},
    tries: [{change: [['li a0, 2147483647', 'li a0, 5']], regs: {t1: 6}, status: 0}],
    fault: {regs: {t1: 705032704}, status: 0, hint: 'lost its upper bits'},
    right: [[['addw a0', 'add a0']], [['addw a0, a0, a1', 'add a0, a1, a0']], [['addw a0, a0, a1', 'add t0, a0, a1\n    mv a0, t0']]],
    wrong: [[[['mv t1, a0', 'li t1, 5000000000']], 'right for these two numbers only'], [[['addw a0, a0, a1', 'addw a0, a1, a0']], 'lost its upper bits', 'adds all 64 bits']],
  },
  'working-with-c/struct-layout': {
    example: {regs: {t1: 0}, status: 0},
    tries: [{change: [['    .byte 3\n', '    .byte 3\n    .zero 7\n']], regs: {t1: 500}, status: 0}],
    fault: {regs: {t1: 0}, status: 0, hint: 'At which distance does the main program store'},
    right: [[['sd t0, 4(a0)', 'sd t0, 8(a0)']], [['li t0, 1250\n    sd t0, 4(a0)', 'li t0, 1250\n    addi t3, a0, 8\n    sd t0, 0(t3)']], STRUCT_EDIT],
    passes: [[STRUCT_EDIT, 'leave `get_value` as it was']],
    wrong: [[[['mv t1, a0', 'li t1, 1250']], 'the answer did not follow'], [[['sd t0, 4(a0)', 'sd t0, 0(a0)']], 'At which distance', 'An `int` has 4 bytes'], [[['sd t0, 4(a0)', 'sw t0, 8(a0)']], 'the answer did not follow']],
  },
  'working-with-c/called-from-c': {
    example: {regs: {t1: 20}, status: 0},
    tries: [{change: [['    slli s0, a0, 1\n    mv a0, s0', '    slli t0, a0, 1\n    mv a0, t0']], regs: {t1: 15}, status: 0}],
    fault: {regs: {t1: 18}, status: 0, hint: 'Which line of `square` changes `s0`'},
    right: [[['    mv s0, a0\n    mul a0, s0, s0', '    mv t0, a0\n    mul a0, t0, t0']], [['    mv s0, a0\n    mul a0, s0, s0', '    mul a0, a0, a0']], SQUARE_KEEPS, SQUARES_EDIT],
    passes: [[SQUARE_KEEPS, 'A t register would do the same work'], [SQUARES_EDIT, 'mend `square` instead']],
    wrong: [[[['mv t1, a0', 'li t1, 25']], 'right for 3 and 4 only'], [[['    mv s0, a0\n    mul a0, s0, s0', '    mv s1, a0\n    mul a0, s1, s1']], 'changes an s register']],
  },
  'working-with-c/task': {
    fault: {hint: 'still empty', status: 0},
    right: [[[YOURS, COUNT_ABOVE]], [[YOURS, COUNT_ABOVE.replace('bge a2, t1, skip', 'blt a2, t1, more\n    j skip\nmore:')]], [[YOURS, COUNT_ABOVE.replace('    li t0, 0', '    li t0, 0\n    mv t2, a0').replace('ld t1, 0(a0)', 'ld t1, 0(t2)').replace('addi a0, a0, 8', 'addi t2, t2, 8')]]],
    wrong: [
      [[[YOURS, COUNT_ABOVE.replace('bge a2, t1, skip', 'blt t1, a2, skip')]], 'equal to the limit'],
      [[[YOURS, COUNT_ABOVE.replace(/t0/g, 's1')]], 'changes an s register'],
      [[[YOURS, COUNT_ABOVE.replace('    li t0, 0\n', '')]], 'Go through the list with a loop'],
      [[[YOURS, COUNT_ABOVE.replace('    addi a1, a1, -1\n', '')]], 'broke off'],
      [[[YOURS, COUNT_ABOVE.replace('bge a2, t1, skip', 'bge t1, a2, skip')]], 'smaller than the limit'],
      [[['mv t1, a0', 'li t1, 21']], 'for these two lists only'],
    ],
  },
  'working-with-c/more-practice': {
    fault: {regs: {t1: 0}, status: 0, hint: 'names the number `x` first'},
    right: [[['    li a0, 10\n    li a1, 20\n    li a2, 15', '    li a0, 15\n    li a1, 10\n    li a2, 20']], [['li a0, 10', 'li a0, 15'], ['li a2, 15', 'li a2, 10'], ['    li a1, 20\n    li a2, 10', '    li a2, 20\n    li a1, 10']]],
    wrong: [[[['li a2, 15', 'li a2, 20'], ['li a1, 20', 'li a1, 15']], 'names the number `x` first'], [[['mv t1, a0', 'li t1, 1']], 'for these numbers only']],
  },
  // Chapter 10: programs of several files (src/files.mjs).
  'whole-programs/program-parts': {
    example: {regs: {t2: 8}, status: 0},
    tries: [{change: [['#file numbers.s\n.data\n', '#file numbers.s\n']], status: 0}],
    fault: {status: 0, hint: 'which part the label `extra` belongs to'},
    right: [[['#file more.s\n', '#file more.s\n.data\n']], [['.globl extra\nextra:', '.data\n.globl extra\nextra:']]],
    passes: [[PARTS_MAIN, 'should still load the second number']],
    wrong: [
      [[['.dword 30', '.dword 31']], 'which part the label `extra` belongs to', 'Put a line `.data` at the top'],
      [[['#file more.s\n', '#file more.s\n.data\n'], ['ld t2, 8(t1)', 'ld t2, 0(t1)']], 'has to be in a data part'],
      [[['#file more.s\n', '#file more.s\n.data\n'], ['ld t2, 8(t1)', 'li t2, 30']], 'has to be in a data part'],
    ],
  },
  'whole-programs/missing-name': {
    example: {build: 'link'},
    tries: [{change: [['.text\ntriple:', '.text\n.globl triple\ntriple:']], regs: {t1: 18}, status: 0}],
    fault: {build: true, hint: 'read its name letter by letter'},
    right: [[['.globl hlaf', '.globl half']], [['.globl hlaf\nhalf:', '.globl hlaf\n.globl half\nhalf:']]],
    wrong: [
      [[['li a0, 40', 'li a0, 41']], 'read its name letter by letter'],
      [[['.globl hlaf\n', '']], 'needs a line `.globl` with the name of its label'],
      [[['.globl hlaf', '.globl halff']], 'needs a line `.globl` with the name of its label'],
      [[['.globl hlaf', '.globl half'], ['call half', 'call halff']], 'calls `halff`'],
      [[['.globl hlaf', '.globl half'], ['srai a0, a0, 1', 'li a0, 20']], 'right for 40 only'],
    ],
  },
  'whole-programs/fill-call': {
    example: {regs: {t1: 49}, status: 0},
    tries: [{change: [['    mv t1, a0\n', '    mv t1, a0\n    li t5, 0\n']], regs: {t1: 49}, status: 0}],
    fault: {regs: {t2: 81}, status: 0, hint: 'Step into the call'},
    right: [[['\n# An old try\ncube:\n    mul a0, a0, a0\n    ret\n', '\n']], [['# An old try\ncube:', '# An old try\nold_cube:']], ],
    passes: [[CALL_INLINE, 'should still call the function']],
    wrong: [
      [[['.globl cube\ncube:\n    mul t0', '.globl cube\n    mul t0']], 'Step into the call', 'Delete that old try'],
      [[['# An old try\ncube:', '# An old try'], ['.globl cube\ncube:\n    mul t0', '.globl cube\n    mul t0']], 'Now no file gives the name'],
      [[['mv t2, a0', 'li t2, 729']], 'Step into the call and see where it goes'],
    ],
  },
  'whole-programs/fill-address': {
    example: {regs: {t0: 69896, t1: 42, t2: 69896}, status: 0},
    tries: [{change: [['_start:\n    la t0', '_start:\n    li t5, 0\n    la t0']], regs: {t1: 42}, status: 0}],
    fault: {regs: {t1: 250}, status: 0, hint: 'typed address'},
    right: [[['    li t0, 69888', '    la t0, limit']], [['    # The address of limit\n    li t0, 69888', '    la t0, limit']]],
    wrong: [
      [[['    li t0, 69888', '    la t0, limit'], ['ld t1, 0(t0)', 'li t1, 250']], 'right for this limit only'],
      [[['li t0, 69888', 'li t0, 69896']], 'should hold the address of `limit` wherever the program is'],
    ],
  },
  'whole-programs/finished-file': {
    example: {regs: {t1: 9}, crash: true},
    tries: [{change: [['#file total.s\n', '#file total.s\n.data\n']], regs: {t2: 9}, status: 0}],
    fault: {crash: true, hint: 'Look at the part that the label `uses` is in'},
    right: [[['    ret\n.text\n', '    ret\n.data\n']], [['.text\n.globl uses', '.data\n.globl uses']]],
    wrong: [
      [[['addi t1, t1, 1', 'addi t1, t1, 2']], 'Look at the part that the label `uses` is in', 'Name the part `.data` there'],
      [[['    ret\n.text\n', '    ret\n']], 'still breaks a rule'],
      [[['    ret\n.text\n', '    ret\n.data\n'], ['    ld t2, 0(t0)', '    li t2, 2']], 'starts at 0 only'],
    ],
  },
  'whole-programs/linker-script': {
    example: {regs: {t0: 196608, t1: 3}, status: 0},
    tries: [{change: [['. = 0x30000;', '. = 0x24000;']], regs: {t0: 147456, t1: 3}, status: 0}],
    fault: {build: true, hint: 'two parts overlap'},
    right: [[['  . = 0x20000;\n  .data', '  . = 0x28000;\n  .data']], [['  . = 0x20000;\n  .data', '  . = 0x20000 + 0x8000;\n  .data']]],
    wrong: [
      [[['.dword 12', '.dword 13']], 'two parts overlap'],
      [[['  . = 0x20000;\n  .data', '  . = 0x30000;\n  .data']], 'is at another address'],
      [[['  . = 0x20000;\n  .data', '  . = 0x28000\n  .data']], 'cannot be read now'],
    ],
  },
  'whole-programs/task': {
    fault: {build: true, hint: 'no file gives the name `spread`'},
    right: [[[SPREAD_GIVEN, SPREAD]], [[SPREAD_GIVEN, SPREAD.replace('    sub a0, t0, t1', '    sub t0, t0, t1\n    mv a0, t0')]]],
    wrong: [
      [[[SPREAD_GIVEN, SPREAD.replace('.globl spread\n', '')]], 'no file gives the name `spread`'],
      [[[SPREAD_GIVEN, SPREAD.replace('sub a0, t0, t1', 'sub a0, t1, t0')]], 'not the other way round'],
      [[[SPREAD_GIVEN, SPREAD.replace('    ld t0, 0(a0)\n    mv t1, t0', '    li t0, 0\n    li t1, 0')]], 'took 0 away'],
      [[[SPREAD_GIVEN, SPREAD.replace('    addi a1, a1, -1\n', '')]], 'broke off'],
      [[[SPREAD_GIVEN, SPREAD.replace('    mv t1, t0\n', '    mv t1, t0\n    li t0, 0\n')]], 'all below 0'],
      [[[SPREAD_GIVEN, SPREAD.replace('next:\n', '    addi a1, a1, -1\nnext:\n')]], 'all `a1` numbers'],
      [[[SPREAD_GIVEN, SPREAD.replace('beq a1, x0, done', 'beq a1, x0, dne')]], 'jumps to `dne`'],
    ],
  },
  'whole-programs/more-practice': {
    fault: {build: true, hint: 'needs the name `limit`'},
    right: [[['.data\nlimit:', '.data\n.globl limit\nlimit:'], ['.text\nclip:', '.text\n.globl clip\nclip:']]],
    wrong: [
      [[['.data\nlimit:', '.data\n.globl limit\nlimit:']], 'needs the name `clip`'],
      [[['.data\nlimit:', '.data\n.globl limit\nlimit:'], ['.text\nclip:', '.text\n.globl clip\nclip:'], ['    blt a0, a1, keep\n    mv a0, a1\nkeep:\n', '    li a0, 60\n']], 'for these numbers only'],
    ],
  },
  'projects/statistics-in-files/sum': {
    fault: {build: true, hint: 'no file gives the name `sum`'},
    right: [[[STATS_YOURS, STATS_SUM]], [[STATS_YOURS, STATS_SUM.replace('    li t0, 0\n', '    mv t2, a0\n    li t0, 0\n').replace('ld t1, 0(a0)', 'ld t1, 0(t2)').replace('addi a0, a0, 8', 'addi t2, t2, 8')]]],
    wrong: [
      [[[STATS_YOURS, STATS_SUM.replace('.globl sum\n', '')]], 'no file gives the name `sum`'],
      [[[STATS_YOURS, STATS_SUM.replace('    addi a1, a1, -1\n', '')]], 'broke off'],
      [[[STATS_YOURS, STATS_SUM.replace('    beq a1, x0, sum_done\n', '    beq a1, x0, sum_done\n    li a1, 4\n')]], 'does its loop stop after'],
    ],
  },
  'pipelines/five-stages': {
    example: {regs: {t0: 1, t2: 3, t4: 5}, status: 0, model: {instructions: 5, cycles: 9, waits: 0, lost: 0}},
    tries: [{change: [['    li t4, 5\n', '    li t4, 5\n    li t5, 6\n']], regs: {t4: 5}, status: 0, model: {cycles: 10}}],
    fault: {regs: {t0: 10}, status: 0, hint: 'Each instruction adds a cycle'},
    right: [
      [['    addi t0, t0, 0\n', ''], ['    mv t0, t0\n', '']],
      [['    addi t0, t0, 3\n    addi t0, t0, 0\n    addi t0, t0, 2\n    mv t0, t0\n    addi t0, t0, 2\n    addi t0, t0, 1\n', '    addi t0, t0, 8\n']],
      [['    addi t0, t0, 0\n', ''], ['    mv t0, t0\n    addi t0, t0, 2\n', '    addi t0, t0, 2\n'], ['    addi t0, t0, 2\n    addi t0, t0, 2\n    addi t0, t0, 1\n', '    addi t0, t0, 5\n']],
    ],
    wrong: [
      [[['    addi t0, t0, 0\n', '']], 'Which one copies'],
      [[['    mv t0, t0\n', '']], 'Which one adds 0'],
      [[['    addi t0, t0, 0\n', ''], ['    addi t0, t0, 1\n', '']], 'does not end with 10'],
      [[['    li t0, 2\n    addi t0, t0, 3\n    addi t0, t0, 0\n    addi t0, t0, 2\n    mv t0, t0\n    addi t0, t0, 2\n    addi t0, t0, 1\n', '    li t0, 10\n']], 'when `t0` starts with 2 only'],
    ],
  },
  'pipelines/pass-on': {
    example: {regs: {t0: 7, t1: 14, t2: 21}, status: 0, model: {instructions: 3, cycles: 7, waits: 0}},
    tries: [{change: [['    add t2, t1, t0\n', '    add t2, t1, t0\n    add t3, t2, t2\n']], regs: {t2: 21, t3: 42}, status: 0, model: {cycles: 8, waits: 0}}],
    fault: {regs: {t1: 10, t2: 15}, status: 0, hint: 'Each `nop` takes a cycle'},
    right: [
      [['    nop\n    nop\n    add t1', '    add t1'], ['    nop\n    nop\n    add t2', '    add t2']],
      [['    li t0, 5\n    nop\n    nop\n    add t1, t0, t0\n    nop\n    nop\n', '    li t0, 5\n    add t1, t0, t0\n']],
    ],
    wrong: [
      [[['    nop\n    nop\n    add t1', '    nop\n    add t1'], ['    nop\n    nop\n    add t2', '    add t2']], 'One `nop` is still there'],
      [[['    nop\n    nop\n    add t1', '    add t1']], 'Each `nop` takes a cycle'],
      [[['    nop\n    nop\n    add t1, t0, t0\n    nop\n    nop\n    add t2, t1, t0\n', '    add t2, t1, t0\n']], 'The sums have changed'],
      [[['    nop\n    nop\n    add t1, t0, t0\n    nop\n    nop\n    add t2, t1, t0\n', '    li t1, 10\n    li t2, 15\n']], 'when `t0` holds 5 only'],
    ],
  },
  'pipelines/wait-load': {
    example: {regs: {t0: 40, t1: 80}, status: 0, model: {instructions: 4, cycles: 9, waits: 1}},
    tries: [{change: [['    ld t0, 0(t2)\n', '    ld t0, 0(t2)\n    li t3, 1\n']], regs: {t1: 80, t3: 1}, status: 0, model: {cycles: 9, waits: 0}}],
    fault: {regs: {t3: 70}, status: 0, hint: 'Can the second load come before the first'},
    right: [
      [['    add t3, t3, t0\n    ld t1, 8(t2)\n', '    ld t1, 8(t2)\n    add t3, t3, t0\n']],
      [['    li t3, 0\n    ld t0, 0(t2)\n    add t3, t3, t0\n    ld t1, 8(t2)\n', '    ld t0, 0(t2)\n    ld t1, 8(t2)\n    li t3, 0\n    add t3, t3, t0\n']],
      [['    li t3, 0\n    ld t0, 0(t2)\n    add t3, t3, t0\n    ld t1, 8(t2)\n    add t3, t3, t1\n', '    ld t0, 0(t2)\n    ld t1, 8(t2)\n    add t3, t0, t1\n']],
    ],
    wrong: [
      [[['    li t3, 0\n    ld t0, 0(t2)\n', '    ld t0, 0(t2)\n    li t3, 0\n']], 'One `add` still waits'],
      [[['    add t3, t3, t0\n    ld t1, 8(t2)\n', '    ld t1, 8(t2)\n']], 'The sum in `t3` is not right'],
      [[['    ld t1, 8(t2)\n    add t3, t3, t1\n', '    li t1, 30\n    add t3, t3, t1\n']], 'did not follow'],
    ],
  },
  'pipelines/jump-cost': {
    example: {regs: {t0: 0, t1: 8}, status: 0, model: {instructions: 14, cycles: 24, jumps: 3, lost: 6}},
    tries: [{change: [['li t0, 4', 'li t0, 8']], regs: {t1: 16}, status: 0, model: {lost: 14}}],
    fault: {regs: {t1: 40}, status: 0, hint: 'Each jump back loses 2 cycles'},
    right: [
      [['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n', '    add t1, t1, t2\n    add t1, t1, t2\n']],
      [['li t0, 8', 'li t0, 8'], ['    add t1, t1, t2\n    addi t0, t0, -1\n', '    add t1, t1, t2\n    add t1, t1, t2\n    addi t0, t0, -2\n']],
      [['    add t1, t1, t2\n', '    slli t3, t2, 1\n    add t1, t1, t3\n'], ['li t0, 8', 'li t0, 4']],
    ],
    wrong: [
      [[['li t0, 8', 'li t0, 4']], 'adds `t2` only once'],
      [[['    add t1, t1, t2\n', '    add t1, t1, t2\n    add t1, t1, t2\n']], 'still runs 8 rounds'],
      [[['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n', '    addi t1, t1, 10\n']], 'did not follow'],
      [[['li t0, 8', 'li t0, 7']], 'How many rounds does the loop make'],
    ],
  },
  'pipelines/task': {
    fault: {regs: {t2: 22}, status: 0, hint: 'still waits in every round'},
    right: [
      [['    add t2, t2, t3\n    addi t0, t0, 8\n', '    addi t0, t0, 8\n    add t2, t2, t3\n']],
      [['    add t2, t2, t3\n    addi t0, t0, 8\n    addi t1, t1, -1\n', '    addi t0, t0, 8\n    addi t1, t1, -1\n    add t2, t2, t3\n']],
      [['    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n', '    ld t3, 0(t0)\n    addi t1, t1, -1\n    add t2, t2, t3\n    addi t0, t0, 8\n'], ['    addi t1, t1, -1\n    bne', '    bne']],
    ],
    wrong: [
      [[['    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n', '    addi t0, t0, 8\n    ld t3, 0(t0)\n    add t2, t2, t3\n']], 'misses the first number'],
      [[['    li t2, 0\n', '    li t2, 0\n    nop\n']], 'still waits in every round'],
      [[['    la t0, list\n    li t1, 4\n    li t2, 0\nloop:\n    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n    addi t1, t1, -1\n    bne t1, x0, loop\n', '    li t2, 22\n']], 'right for this list only'],
    ],
  },
  'guessing/guess-back': {
    example: {regs: {t0: 0, t1: 20}, status: 0, model: {instructions: 32, cycles: 38, wrongGuesses: 1, lost: 2}},
    tries: [{change: [['li t0, 10', 'li t0, 3']], regs: {t1: 6}, status: 0, model: {wrongGuesses: 1}}],
    fault: {regs: {t1: 60}, status: 0, hint: 'The inner branch is guessed wrong each time'},
    right: [
      [['li t0, 6', 'li t0, 2'], ['li t3, 2', 'li t3, 6']],
      [['li t0, 6', 'li t0, 1'], ['li t3, 2', 'li t3, 12']],
      [['outer:\n    li t3, 2\n', '    li t3, 12\n'], ['    addi t0, t0, -1\n    bne t0, x0, outer\n', '']],
    ],
    wrong: [
      [[['li t0, 6', 'li t0, 3'], ['li t3, 2', 'li t3, 4']], 'The inner branch is guessed wrong each time', 'Let the inner loop run more rounds'],
      [[['li t3, 2', 'li t3, 6']], 'Multiply the rounds'],
      [[['li t0, 6', 'li t0, 2']], 'Multiply the rounds'],
      [[['li t0, 6', 'li t0, 2'], ['li t3, 2', 'li t3, 6'], ['    add t1, t1, t2\n', '    addi t1, t1, 5\n']], 'did not follow'],
    ],
  },
  'guessing/remember': {
    example: {regs: {t0: 0, t1: 12, t2: 0}, status: 0, model: {instructions: 47, cycles: 59, wrongGuesses: 4, lost: 8}},
    tries: [{change: [['li t2, 4', 'li t2, 1']], regs: {t1: 3}, status: 0, model: {wrongGuesses: 2}}],
    fault: {regs: {t1: 44}, status: 0, hint: 'is guessed wrong again and again. What if one round'},
    right: [
      [['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n    andi t3, t0, 1\n    beq t3, x0, skip\n    add t1, t1, t4\nskip:\n', '    add t1, t1, t2\n    add t1, t1, t2\n    add t1, t1, t4\n']],
      [['    beq t3, x0, skip\n    add t1, t1, t4\nskip:\n', '    mul t3, t3, t4\n    add t1, t1, t3\n']],
      [['li t0, 8', 'li t0, 4'], ['    add t1, t1, t2\n    andi t3, t0, 1\n    beq t3, x0, skip\n', '    add t1, t1, t2\n    add t1, t1, t2\n    beq t4, x0, skip\n']],
    ],
    wrong: [
      [[['andi t3, t0, 1', 'andi t3, t0, 2']], 'is guessed wrong again and again. What if one round', 'Let each round do exactly that'],
      [[['li t0, 8', 'li t0, 4']], 'Count how often your loop adds'],
      [[['    beq t3, x0, skip\n', '']], 'Count how often your loop adds'],
      [[['    add t1, t1, t2\n', '    addi t1, t1, 5\n']], 'did not follow'],
    ],
  },
  'guessing/data-branch': {
    example: {regs: {t0: 0, t1: 0, t2: 4}, status: 0, model: {wrongGuesses: 7, lost: 14}},
    tries: [{change: [['0xa5', '0x0f']], regs: {t2: 4}, status: 0, model: {wrongGuesses: 4}}],
    fault: {regs: {t4: 3}, status: 0, hint: 'is guessed wrong again and again'},
    right: [
      [['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t0\n']],
      [['    andi t0, t0, 1\n    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    andi t0, t0, 1\n    add t4, t0, t4\n']],
    ],
    wrong: [
      [[['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t0\n'], ['    ecall\n', '']], 'Its last three lines end the program'],
      [[['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t0\n'], ['    li t6, 6\n', '    li t6, 9\n']], 'Does `t6` still start at 6'],
      [[['    li t6, 6\n', '    li t6, 5\n'], ['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t0\n']], 'Does the loop look at all 6 numbers?'],
      [[['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    bne t0, x0, odd\n    j skip\nodd:\n    addi t4, t4, 1\nskip:\n']], 'is guessed wrong again and again', 'Add `t0` to the count'],
      [[['    beq t0, x0, skip\n', '']], 'every number was counted'],
      [[['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '    add t4, t4, t6\n']], 'What does the count need'],
      [[['    li t4, 0\n', '    li t4, 3\n'], ['    beq t0, x0, skip\n    addi t4, t4, 1\nskip:\n', '']], 'right for this list only'],
    ],
  },
  'guessing/task': {
    fault: {regs: {t2: 4}, status: 0, hint: 'a branch inside the loop is still guessed wrong'},
    right: [
      [['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n']],
      [['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t5, t4, t3\n    add t2, t2, t5\n']],
    ],
    wrong: [
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n'], ['    addi t0, t0, 8\n', '']], 'Which register should come second', 'the limit in `t4` comes second'],
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n'], ['    ecall\n', '']], 'Its last three lines end the program'],
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n'], ['    li t1, 8\n', '    li t1, 4000\n']], 'does the loop stop after the last number?'],
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    blt t4, t3, big\n    j small\nbig:\n    addi t2, t2, 1\nsmall:\n']], 'a branch inside the loop is still guessed wrong', 'Let an `slt` put 1 or 0'],
      [[['    bge t4, t3, small\n', '']], 'every number was counted'],
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t3, t4\n    add t2, t2, t3\n']], 'Which register should come second', 'So the limit in `t4` comes second'],
      [[['    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n', '    slt t3, t4, t3\n    add t2, t2, t3\n'], ['    ld t3, 0(t0)\n', '    ld t3, 0(t0)\n    li t4, 5\n']], 'Compare each number with `t4` itself'],
      [[['    li t2, 0\nloop:\n    ld t3, 0(t0)\n    bge t4, t3, small\n    addi t2, t2, 1\nsmall:\n    addi t0, t0, 8\n    addi t1, t1, -1\n    bne t1, x0, loop\n', '    li t2, 4\n']], 'right for this list only'],
    ],
  },
  'guessing/not-zero': {
    fault: {regs: {t2: 4}, status: 0, hint: 'still guessed wrong'},
    right: [
      [['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n']],
    ],
    wrong: [
      [[['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n'], ['    ld t3, 0(t0)\n', '    ld t3, -8(t0)\n']], 'right for this list only'],
      [[['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n'], ['    ecall\n', '']], 'Its last three lines end the program'],
      [[['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n'], ['    li t1, 8\n', '    li t1, 4000\n']], 'does the loop stop after the last number?'],
      [[['    la t0, list\n', '    la t1, list\n'], ['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n']], 'still start at `list`'],
      [[['    addi t0, t0, 8\n', '    addi t0, t0, 7\n'], ['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, x0, t3\n    add t2, t2, t3\n']], 'Does each round load a whole number'],
      [[['    beq t3, x0, skip\n', '']], 'every number was counted'],
      [[['    beq t3, x0, skip\n    addi t2, t2, 1\nskip:\n', '    sltu t3, t3, x0\n    add t2, t2, t3\n']], 'Which register can stand second', 'So `x0` stands second'],
    ],
  },
  'caches/neighbours': {
    example: {regs: {t1: 0, t2: 40}, status: 0, model: {loads: 8, misses: 2}},
    tries: [{change: [['li t1, 8', 'li t1, 5']], regs: {t2: 27}, status: 0, model: {misses: 2}}],
    fault: {regs: {t4: 90}, status: 0, hint: 'more than 2 loads miss'},
    right: [
      [['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 20\n'], ['addi t5, t5, 32', 'addi t5, t5, 8']],
      [['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', ''], ['addi t5, t5, 32', 'addi t5, t5, 8']],
      [['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30\n    .dword 8, 15, 20\n'], ['addi t5, t5, 32', 'addi t5, t5, 8']],
    ],
    wrong: [
      [[['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 20\n'], ['addi t5, t5, 32', 'addi t5, t5, 8'], ['.balign 128\n', '']], 'The line with `.balign` and 128 is gone'],
      [[['addi t5, t5, 32', 'addi t5, t5, 8']], 'some of the `.zero` lines are still between'],
      [[['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 21\n'], ['addi t5, t5, 32', 'addi t5, t5, 8']], 'stand side by side as given'],
      [[['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', '']], 'should end with 90'],
      [[['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 20\n']], 'still moves it on by 32 bytes'],
      [[['    .zero 24\n', ''], ['    .zero 24\n', ''], ['    .zero 24\n', ''], ['addi t5, t5, 32', 'addi t5, t5, 8']], 'some of the `.zero` lines are still between'],
      [[['    .dword 12\n    .zero 24\n    .dword 5\n    .zero 24\n    .dword 30\n    .zero 24\n    .dword 8\n    .zero 24\n    .dword 15\n    .zero 24\n    .dword 20\n    .zero 24\n', '    .dword 12, 5, 30, 8, 15, 20\n'], ['addi t5, t5, 32', 'addi t5, t5, 16']], 'should end with 90'],
      [[['    la t5, prices\n    li t6, 6\n    li t4, 0\nloop:\n    ld t0, 0(t5)\n    add t4, t4, t0\n    addi t5, t5, 32\n    addi t6, t6, -1\n    bne t6, x0, loop\n', '    li t4, 90\n']], 'right for 6 prices only'],
      [[['    addi t6, t6, -1\n', '']], 'broke off at a load'],
    ],
  },
  'caches/rows-columns': {
    example: {regs: {t1: 0, t2: 10}, status: 0, model: {loads: 4, misses: 4}},
    tries: [{change: [['addi t5, t5, 64', 'addi t5, t5, 8']], regs: {t2: 10}, status: 0, model: {misses: 1}}],
    fault: {regs: {t6: 175}, status: 0, hint: 'does the inner loop still jump'},
    right: [
      [['li t1, 8', 'li t1, 4'], ['li t2, 4', 'li t2, 8'], ['addi t4, t4, 64', 'addi t4, t4, 8'], ['addi t3, t3, 8', 'addi t3, t3, 64']],
      [['outer:\n    addi t4, t3, 0\n    li t2, 4\ninner:\n    ld t0, 0(t4)\n    add t6, t6, t0\n    addi t4, t4, 64\n    addi t2, t2, -1\n    bne t2, x0, inner\n    addi t3, t3, 8\n    addi t1, t1, -1\n    bne t1, x0, outer\n', 'loop:\n    ld t0, 0(t3)\n    add t6, t6, t0\n    addi t3, t3, 8\n    addi t1, t1, -1\n    bne t1, x0, loop\n'], ['li t1, 8', 'li t1, 32']],
    ],
    wrong: [
      [[['li t1, 8', 'li t1, 4'], ['li t2, 4', 'li t2, 8'], ['addi t4, t4, 64', 'addi t4, t4, 8'], ['addi t3, t3, 8', 'addi t3, t3, 64'], ['.balign 128\n', '']], 'The line with `.balign` and 128 is gone'],
      [[['addi t4, t4, 64', 'addi t4, t4, 8']], 'should end with 175'],
      [[['li t1, 8', 'li t1, 4'], ['li t2, 4', 'li t2, 8'], ['addi t4, t4, 64', 'addi t4, t4, 8'], ['addi t3, t3, 8', 'addi t3, t3, 64'], ['li t2, 8', 'li t2, -8']], 'Does each row start at an address'],
      [[['addi t4, t4, 64', 'addi t4, t4, 8'], ['addi t3, t3, 8', 'addi t3, t3, 64']], 'should end with 175'],
      [[['li t1, 8', 'li t1, 4'], ['li t2, 4', 'li t2, 8']], 'should end with 175'],
      [[['    li t6, 0\n', '    li t6, 175\n    li t1, 0\n'], ['outer:\n    addi t4, t3, 0\n    li t2, 4\ninner:\n    ld t0, 0(t4)\n    add t6, t6, t0\n    addi t4, t4, 64\n    addi t2, t2, -1\n    bne t2, x0, inner\n    addi t3, t3, 8\n    addi t1, t1, -1\n    bne t1, x0, outer\n', '']], 'right for these scores only'],
    ],
  },
  'caches/same-lines': {
    example: {regs: {t2: 154}, status: 0, model: {loads: 32, misses: 32}},
    tries: [{change: [['128(t5)', '64(t5)']], regs: {t2: 166}, status: 0, model: {misses: 6}}],
    fault: {regs: {t4: 244}, status: 0, hint: 'use the same lines?'},
    right: [
      [['evening:', '    .zero 32\nevening:']],
      [['evening:', '    .zero 64\nevening:']],
      [['evening:', '    .zero 96\nevening:']],
    ],
    wrong: [
      [[['evening:', '    .zero 32\nevening:'], ['.balign 128\n', '']], 'The line with `.balign` and 128 is gone'],
      [[['evening:', '    .zero 32\nevening:'], ['li t6, 16', 'li t6, 4000']], 'does the loop stop at the end of the lists?'],
      [[['evening:', '    .zero 128\nevening:']], 'With that much room'],
      [[['morning:', '    .zero 32\nmorning:']], 'use the same lines?', 'Add a `.zero` line of 32 bytes'],
      [[['    .dword 4, 6, 8, 9, 7, 5, 6, 7\n', '    .zero 32\n    .dword 4, 6, 8, 9, 7, 5, 6, 7\n']], 'should end with 244'],
      [[['evening:', '    .zero 32\nevening:'], ['la t3, evening', 'la t0, evening']], 'Does each `la` still put'],
      [[['    la t0, morning\n    la t3, evening\n    li t6, 16\n    li t4, 0\nloop:\n    ld t1, 0(t0)\n    ld t2, 0(t3)\n    add t4, t4, t1\n    add t4, t4, t2\n    addi t0, t0, 8\n    addi t3, t3, 8\n    addi t6, t6, -1\n    bne t6, x0, loop\n', '    li t4, 244\n']], 'right for these numbers only'],
    ],
  },
  'caches/two-places': {
    example: {regs: {t2: 154}, status: 0, model: {loads: 32, misses: 8}},
    tries: [{change: [['128(t5)', '64(t5)']], regs: {t2: 166}, status: 0, model: {misses: 6}}],
    fault: {regs: {t5: 256}, status: 0, hint: 'how many lists use each set?'},
    right: [
      [['blue:', '    .zero 32\nblue:']],
      [['blue:', '    .zero 96\nblue:']],
    ],
    wrong: [
      [[['blue:', '    .zero 64\nblue:']], 'how many lists use each set?', 'Add a `.zero` line of 32 bytes'],
      [[['    .dword 8, 7, 6, 5, 4, 3, 2, 1\n', '    .zero 32\n    .dword 8, 7, 6, 5, 4, 3, 2, 1\n']], 'should end with 256'],
      [[['blue:', '    .zero 32\nblue:'], ['la t2, blue', 'la t3, blue']], 'Does each `la` still put'],
      [[['    la t0, red\n', '    li t5, 256\n    j done\n    la t0, red\n'], ['    bne t6, x0, loop\n', '    bne t6, x0, loop\ndone:\n']], 'right for these numbers only'],
    ],
  },
  'short-instructions/two-bytes': {
    example: {regs: {t0: 6, t1: 12}, status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['.option rvc\n', '']], regs: {t0: 6, t1: 12}, status: 0}],
    fault: {regs: {t2: 0}, status: 0, hint: 'None of the three `addi` lines'},
    right: [
      [['slli t1, t1, 2', 'slli t1, t1, 1']], [['slli t1, t1, 2', 'add t1, t1, t1']], [['.option rvc', '.option arch, +c'], ['slli t1, t1, 2', 'slli t1, t1, 1']],
      [['    slli t1, t1, 2\n    add t0, t0, t1', '    add t0, t0, t1\n    add t0, t0, t1']],
    ],
    wrong: [
      [[['slli t1, t1, 2', 'slli t1, t1, 1'], ['.option rvc\n', '']], 'skips only one line'],
      [[['.option rvc\n', '']], 'No line at the top lets the assembler make instructions of 2 bytes'],
      [[['    slli t1, t1, 2\n', '']], 'skips only one line'],
      [[['slli t1, t1, 2', 'slli t1, t1, 3']], 'look at the address in `t0`'],
      [[['li t1, 2', 'li t1, 1'], ['slli t1, t1, 2', 'slli t1, t1, 1']], 'skips only one line'],
      [[['    slli t1, t1, 2\n    add t0, t0, t1', '    addi t0, t0, 4']], 'Do the three lines still add 1, 4 and 16'],
      [[['add t0, t0, t1', 'sub t0, t0, t1']], 'look at the address in `t0`'],
      [[['    jr t0\n', '']], 'skips nothing now'],
      [[['slli t1, t1, 2', 'slli t1, t1, 1'], ['addi t2, t2, 4', 'addi t2, t2, 5']], 'Do the three lines still add 1, 4 and 16'],
      [[['li a7, 93', 'li a7, 0']], 'Put those three lines back'],
    ],
  },
  'short-instructions/fit-short': {
    example: {regs: {t0: 6, t1: 7}, status: 0, lines: [5, 6, 7, 10, 11, 12]},
    tries: [{change: [['addi t0, t0, 1', 'addi t0, t0, 50']], regs: {t0: 55, t1: 56}, status: 0}],
    fault: {regs: {t2: 30}, status: 0, hint: 'the branch still takes 4 bytes'},
    right: [
      [['li t3, 5', 'li a1, 5'], ['addi t3, t3, -1', 'addi a1, a1, -1'], ['bne t3, x0, more', 'bne a1, x0, more']],
      [['li t3, 5', 'li s0, 5'], ['addi t3, t3, -1', 'addi s0, s0, -1'], ['bne t3, x0, more', 'bne s0, x0, more']],
      [['li t3, 5', 'li a5, 5'], ['addi t3, t3, -1', 'addi a5, a5, -1'], ['bne t3, x0, more', 'bnez a5, more']],
      [['li t3, 5', 'li a1, -5'], ['addi t3, t3, -1', 'addi a1, a1, 1'], ['bne t3, x0, more', 'bne a1, x0, more']],
    ],
    wrong: [
      [[['.option rvc\n', '']], 'No line at the top lets the assembler make instructions of 2 bytes'],
      [[['bne t3, x0, more', 'bnez t3, more']], 'the branch still takes 4 bytes', 'Count down in `a1`'],
      [[['bne t3, x0, more', 'bne a1, x0, more']], 'should still end with 30'],
      [[['li t3, 5', 'li a1, 5'], ['bne t3, x0, more', 'bne a1, x0, more']], 'count down by 1 in each round, and start at 5'],
      [[['li t3, 5', 'li t3, 4']], 'should still end with 30'],
      [[['li t2, 0', 'li t2, 30'], ['    add t2, t2, t0\n', '']], 'The 30 is right for 6 only'],
      [[['li t3, 5', 'li a1, 5'], ['addi t3, t3, -1', 'addi a1, a1, -2'], ['bne t3, x0, more', 'bne a1, x0, more']], 'count down by 1 in each round'],
      [[['li t3, 5', 'li t4, 5'], ['addi t3, t3, -1', 'addi t4, t4, -1'], ['bne t3, x0, more', 'bne t4, x0, more']], 'the branch still takes 4 bytes', 'Count down in `a1`'],
    ],
  },
  'short-instructions/count-bits': {
    example: {regs: {t0: -1, t1: 64}, status: 0, lines: [5, 6, 9, 10, 11]},
    tries: [{change: [['.option arch, +zbb\n', '']], build: 'assemble'}, {change: [['li t0, -1', 'li t0, 182']], regs: {t0: 182, t1: 5}, status: 0}],
    fault: {regs: {t1: 62}, status: 0, hint: 'The count has 56 too many'},
    right: [
      [['lb a1, 0(a0)', 'lbu a1, 0(a0)']], [['    cpop t1, a1', '    andi a1, a1, 255\n    cpop t1, a1']], [['    cpop t1, a1', '    zext.b a1, a1\n    cpop t1, a1']],
      [['    cpop t1, a1', '    slli a1, a1, 56\n    cpop t1, a1']],
    ],
    wrong: [
      [[['.option arch, +zbb\n', '']], 'lets the assembler use the group Zbb'],
      [[['    cpop t1, a1', '    li t1, 6']], 'right for 235 only'],
      [[['    cpop t1, a1', '    srli a1, a1, 1\n    cpop t1, a1']], 'should end with 6'],
      [[['cpop t1, a1', 'cpop t1, a0']], 'should end with 6'],
      [[['lb a1, 0(a0)', 'lb a1, 0(a1)']], 'Does the load still read'],
      [[['cpop t1', 'clz t1']], 'should end with 6'],
    ],
  },
  'short-instructions/task': {
    fault: {regs: {t1: 5}, status: 0, hint: 'Every instruction still takes 4 bytes'},
    right: [
      [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']],
      [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['count:\n    andi t2, t0, 1', 'cpop:\n    andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, cpop']],
      [['.data\n', '.option rvc\n.data\nspare: .word 7\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']],
      [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a0, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a0, 1'], ['srli t0, t0, 1', 'srli a0, a0, 1'], ['bne t0, x0, count', 'bne a0, x0, count']],
      [['.data\n', '.option arch, +c\n.data\n'], ['ld t0, 0(a0)', 'ld s1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, s1, 1'], ['srli t0, t0, 1', 'srli s1, s1, 1'], ['bne t0, x0, count', 'bne s1, x0, count']],
      [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', 'count:\n    beq a1, x0, done\n    andi t2, a1, 1\n    add t1, t1, t2\n    srli a1, a1, 1\n    j count\ndone:']],
      [['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi a2, a1, 1'], ['add t1, t1, t2', 'add t1, t1, a2'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']],
    ],
    wrong: [
      [[['.data\n', '.option rvc\n.data\n']], 'lines of the loop that still take 4 bytes', 'Keep the number in one of the registers'],
      [[['.data\n', '.option rvc\n.data\n'], ['    li t1, 0\n', '    mv a1, t0\n    li t1, 0\n'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']], 'lines of the loop that still take 4 bytes', 'Keep the number in one of the registers'],
      [[['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']], 'Every instruction still takes 4 bytes', 'Put a line with `.option`'],
      [[['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1']], 'should still end with 5'],
      [[['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']], 'The loop never ends'],
      [[['.data\n', '.option rvc\n.data\n'], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']], 'should still end with 5'],
      [[['.data\n', '.option rvc\n.data\n'], ['    li t1, 0\n', ''], ['ld t0, 0(a0)', 'ld a1, 0(a0)'], ['andi t2, t0, 1', 'andi t2, a1, 1'], ['srli t0, t0, 1', 'srli a1, a1, 1'], ['bne t0, x0, count', 'bne a1, x0, count']], 'has to start at 0'],
      [[['.data\n', '.option rvc\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    li t1, 5']], 'right for 182 only'],
      [[['.data\n', '.option arch, +zbb\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    cpop t1, t0']], 'The small processor has no Zbb'],
      [[['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    cpop t1, t0']], 'The small processor has no Zbb'],
      [[['.data\n', '.option rvc\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    .insn 0x60229313']], 'Nor can it hide one in a number'],
      [[['.data\n', '.option rvc\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    .word 0x60229313']], 'Nor can it hide one in a number'],
      [[['.data\n', '.option rvc\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    .half 0x9313, 0x6022']], 'Nor can it hide one in a number'],
      [[['.data\n', '.option rvc\n.data\n'], ['count:\n    andi t2, t0, 1\n    add t1, t1, t2\n    srli t0, t0, 1\n    bne t0, x0, count', '    .dword 0x0000001360229313']], 'Nor can it hide one in a number'],
      [[['ld t0, 0(a0)', 'ld t0, 0(t1)']], 'Does the `ld` still load'],
    ],
  },
  'short-instructions/mixed-jump': {
    fault: {regs: {t1: 7}, status: 0, hint: 'The branch went too far'},
    right: [[['.+16', '.+12']], [['.+16', '. + 12']], [['.+16', 'skip'], ['    slli', 'skip:\n    slli']], [['.+16', '.+0xc']]],
    wrong: [
      [[['.+16', '.+14']], 'The branch went too far'], [[['.+16', '.+10']], 'The line that adds 3 still runs'], [[['.+16', '.+8']], 'The lines that add 1 and 3 still run'],
      [[['.+16', '.+4']], 'All three lines ran'], [[['.+16', '.+13']], 'an odd number of bytes'], [[['.+16', '.+20']], 'went past the end of the program'],
      [[['.+16', '.-4']], 'never ends'], [[['.+16', '16']], 'takes the number as an address'], [[['beq t0, x0, .+16', 'j .+12']], 'The branch went too far'],
      [[['beq', 'bne']], 'Count from the branch itself'],
      [[['.option rvc\n', '']], 'the distance of 16 fits'],
    ],
  },
  'caches/task': {
    fault: {regs: {t2: 158}, status: 0, hint: 'rows 4 to 7 push out rows 0 to 3'},
    right: [
      [['li t4, 4', 'li t4, 8'], ['li t1, 8', 'li t1, 4'], ['addi t5, t5, 32', 'addi t5, t5, 8'], ['addi t0, t0, 8', 'addi t0, t0, 32']],
      [['column:\n    addi t5, t0, 0\n    li t1, 8\ndown:\n    ld t3, 0(t5)\n    add t2, t2, t3\n    addi t5, t5, 32\n    addi t1, t1, -1\n    bne t1, x0, down\n    addi t0, t0, 8\n    addi t4, t4, -1\n    bne t4, x0, column\n', 'loop:\n    ld t3, 0(t0)\n    add t2, t2, t3\n    addi t0, t0, 8\n    addi t4, t4, -1\n    bne t4, x0, loop\n'], ['li t4, 4', 'li t4, 32']],
    ],
    wrong: [
      [[['li t4, 4', 'li t4, 8'], ['li t1, 8', 'li t1, 4'], ['addi t5, t5, 32', 'addi t5, t5, 8'], ['addi t0, t0, 8', 'addi t0, t0, 32'], ['.balign 128\n', '']], 'The line with `.balign` and 128 is gone'],
      [[['addi t5, t5, 32', 'addi t5, t5, 8']], 'should end with 158'],
      [[['la t0, table', 'la t3, table']], 'Does each row start at an address'],
      [[['li t4, 4', 'li t4, 8'], ['li t1, 8', 'li t1, 4']], 'should end with 158'],
      [[['addi t5, t5, 32', 'addi t5, t5, 8'], ['addi t0, t0, 8', 'addi t0, t0, 32']], 'should end with 158'],
      [[['    li t2, 0\n', '    li t2, 158\n    li t4, 1\n'], ['    li t1, 8\n', '    li t1, 0\n    j skip\n'], ['    bne t4, x0, column\n', '    bne t4, x0, column\nskip:\n']], 'right for these numbers only'],
    ],
  },
  'caches/room-between': {
    fault: {regs: {t2: 63}, status: 0, hint: 'where does `count` start'},
    right: [
      [['    .zero 64\n', ''], ['.balign 128', '.balign 256']],
      [['    .zero 64\n', '']],
      [['    .zero 64\n', '    .zero 32\n']],
      [['    .zero 64\n', '    .zero 96\n']],
    ],
    wrong: [
      [[['    .zero 64\n', '    .zero 48\n']], 'where does `count` start', 'starts 64 bytes after'],
      [[['    .zero 64\n', ''], ['.balign 128\n', '']], 'The line with `.balign` and 128 is gone'],
      [[['    .zero 64\n', '    .zero 192\n']], 'where does `count` start', 'Take out the `.zero` line'],
      [[['    .zero 64\n', ''], ['la t6, count', 'la t0, count']], 'Does each `la` still put'],
      [[['    .dword 3, 5, 2, 8, 4, 6, 1, 7\n    .zero 64\n', '    .zero 64\n    .dword 3, 5, 2, 8, 4, 6, 1, 7\n']], 'should end with 63'],
      [[['    la t5, price\n', '    li t2, 63\n    j done\n    la t5, price\n'], ['    bne t1, x0, loop\n', '    bne t1, x0, loop\ndone:\n']], 'right for these numbers only'],
    ],
  },
  'pipelines/more-practice': {
    fault: {regs: {t2: 31}, status: 0, hint: 'the branch jumps back twice'},
    right: [
      [['    ld t3, 0(t0)\n    addi t0, t0, 8\n    add t2, t2, t3\n    addi t1, t1, -1\n', '    ld t3, 0(t0)\n    ld t4, 8(t0)\n    addi t0, t0, 16\n    add t2, t2, t3\n    add t2, t2, t4\n    addi t1, t1, -2\n']],
      [['    ld t3, 0(t0)\n    addi t0, t0, 8\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    add t2, t2, t3\n    ld t3, 8(t0)\n    add t2, t2, t3\n    addi t0, t0, 16\n'], ['addi t1, t1, -1', 'addi t1, t1, -2']],
    ],
    wrong: [
      [[['    ld t3, 0(t0)\n    addi t0, t0, 8\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    ld t4, 8(t0)\n    addi t0, t0, 16\n    add t2, t2, t3\n    add t2, t2, t4\n']], 'still goes down by 1'],
      [[['    ld t3, 0(t0)\n    addi t0, t0, 8\n    add t2, t2, t3\n', '    ld t3, 0(t0)\n    addi t0, t0, 16\n    add t2, t2, t3\n'], ['addi t1, t1, -1', 'addi t1, t1, -2']], 'The sum is not right'],
    ],
  },
  'projects/statistics-in-files/largest': {
    fault: {regs: {s1: 22}, status: 0, hint: 'Labels in one program need names that differ'},
    right: [[[CALLED_SUM, CALLED_SUM + CALL_OF('largest', 's2')], [STATS_END, LARGEST_FN + STATS_END]]],
    wrong: [
      [[[CALLED_SUM, CALLED_SUM + CALL_OF('largest', 's2')], [STATS_END, LARGEST_FN.replace('.globl largest\n', '') + STATS_END]], 'needs a line `.globl` with that name too'],
      [[[CALLED_SUM, CALLED_SUM + CALL_OF('largest', 's2')], [STATS_END, LARGEST_FN.replaceAll('largest_next', 'sum_next') + STATS_END]], 'have the same name'],
      [[[CALLED_SUM, CALLED_SUM + CALL_OF('largest', 's2')], [STATS_END, LARGEST_FN.replace('    ld t0, 0(a0)\n', '    li t0, 0\n') + STATS_END]], 'numbers below 0'],
    ],
  },
  'projects/statistics-in-files/numbers-file': {
    fault: {regs: {s1: 22, s2: 12}, status: 0, hint: 'went through 4 numbers'},
    right: [[['.globl list\nlist:', '.globl list\nlist:'], ['count:\n', '.globl count\ncount:\n'], ...COUNTING]],
    wrong: [
      [[...COUNTING], 'needs a line `.globl` too'],
      [[['count:\n', '.globl count\ncount:\n'], COUNTING[0]], 'went through 4 numbers'],
      [[['count:\n', '.globl count\ncount:\n'], [CALL_OF('sum', 's1'), '    la a1, count\n    la a0, list\n    call sum\n    mv s1, a0\n'], COUNTING[1]], 'load the count into `a1`'],
    ],
  },
  'projects/statistics-in-files/mean': {
    fault: {regs: {s1: 22, s2: 12}, status: 0, hint: 'store both on the stack'},
    right: [[[COUNTED_LARGEST, COUNTED_LARGEST + COUNTED_OF('mean', 's3')], [STATS_END, MEAN_FN + STATS_END]]],
    wrong: [
      [[[COUNTED_LARGEST, COUNTED_LARGEST + COUNTED_OF('mean', 's3')], [STATS_END, MEAN_FN.replace('.globl mean\n', '') + STATS_END]], 'needs a line `.globl` with that name too'],
      [[[COUNTED_LARGEST, COUNTED_LARGEST + COUNTED_OF('mean', 's3')], [STATS_END, MEAN_FN.replace('    div a0, a0, a1\n', '') + STATS_END]], 'holds the sum'],
      [[[COUNTED_LARGEST, COUNTED_LARGEST + COUNTED_OF('mean', 's3')], [STATS_END, MEAN_FN.replace('    div a0, a0, a1\n', '    li a1, 4\n    div a0, a0, a1\n') + STATS_END]], 'not by a typed number'],
    ],
  },
  'projects/bike-computer/first-days': {
    fault: {status: 0, hint: 'because no line stores a vector register yet'},
    right: [
      [[YOURS, BIKE_FIRST.trimStart()]],
      // The number that comes back goes to the register that asked.
      [[YOURS, BIKE_FIRST.trimStart().replace('vsetvli t0, a0', 'vsetvli a0, a0')]],
      [[YOURS, 'la a1, days\n    ld a2, 0(a1)\n    vsetvli a3, a2, e32\n    la a1, morning\n    vle32.v v4, (a1)\n    la a1, evening\n    vle32.v v5, (a1)\n    vadd.vv v6, v5, v4\n    la a1, turns\n    vse32.v v6, (a1)']],
    ],
    wrong: [
      [[[YOURS, BIKE_FIRST.trimStart().replace('e32', 'e64')]], 'The numbers of the lists take 4 bytes each'],
      [[[YOURS, BIKE_FIRST.trimStart().replaceAll('32.v', '64.v')]], 'The numbers of the lists take 4 bytes each'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('ld a0, 0(t0)', 'li a0, 7')]], 'the sums stayed as they were'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('v1, v2', 'v1, v1')]], 'holds each morning ride twice'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('    vle32.v v2, (t2)\n', '')]], 'holds the morning rides alone'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('    vsetvli t0, a0, e32\n', '')]], 'A vector instruction ran before `vsetvli`'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('vse32.v v3, (t3)', 'vse32.v v3, (t1)')]], 'Step to the store'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('vsetvli t0, a0', 'vsetvli t0, a1')]], 'Does `vl` say that places are in use'],
      [[[YOURS, BIKE_FIRST.trimStart().replace('la t2, evening', 'la t2, morning')]], 'holds each morning ride twice'],
      [[[YOURS, 'la t3, turns\n    li t4, 4900\n    sw t4, 0(t3)\n    li t4, 4840\n    sw t4, 4(t3)\n    li t4, 4800\n    sw t4, 12(t3)']], 'Which line is right for these numbers only'],
    ],
  },
  'projects/bike-computer/every-day': {
    fault: {status: 0, hint: 'because nothing makes the vector lines run again'},
    right: [
      BIKE_LOOP,
      // The test stands at the top.
      [['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n    beq a0, x0, all\n' + BIKE_ROUND + BIKE_ONWARD.replace('    bne a0, x0, add_days\n', '    j add_days\nall:\n')]],
      // The bytes of a round as an addition, and the count taken first.
      [['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + '    sub a0, a0, t0\n    add t4, t0, t0\n    add t4, t4, t4\n    add t1, t1, t4\n    add t2, t2, t4\n    add t3, t3, t4\n    bne a0, x0, add_days\n']],
    ],
    wrong: [
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('    slli t4, t0, 2\n', '')]], 'Does the loop run a second round'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('slli t4, t0, 2', 'slli t4, t0, 3')]], 'Does the loop run a second round'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('    sub a0, a0, t0\n', '')]], 'did not come to exactly 0'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('sub a0, a0, t0', 'addi a0, a0, -4')]], 'did not come to exactly 0'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('sub a0, a0, t0', 'addi a0, a0, -1')]], 'Which line is right for these numbers only'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, 'add_days:\n' + BIKE_ROUND + BIKE_ONWARD.replace('bne a0, x0', 'bne t0, x0')]], 'Two rounds of vector instructions are enough'],
      [[['    # The turns of the first days\n' + BIKE_ROUND, '    beq a0, x0, all\nadd_days:\n    lw t4, 0(t1)\n    lw t5, 0(t2)\n    add t4, t4, t5\n    sw t4, 0(t3)\n    addi t1, t1, 4\n    addi t2, t2, 4\n    addi t3, t3, 4\n    addi a0, a0, -1\n    bne a0, x0, add_days\nall:\n']], 'Two rounds of vector instructions are enough'],
    ],
  },
  'projects/bike-computer/kilometres': {
    fault: {status: 0, hint: 'because no line stores a number with a fraction yet'},
    right: [
      BIKE_KM_IN(),
      // A copy of the number of days, from before the first loop.
      [['    ld a0, 0(t0)\n    la t1, morning', '    ld a0, 0(t0)\n    mv s1, a0\n    la t1, morning'], ...BIKE_KM_IN(BIKE_KM.replace('    la t0, days\n    ld a0, 0(t0)\n', '').replaceAll('a0', 's1'))],
    ],
    wrong: [
      [BIKE_KM_IN(BIKE_KM.replace('    la t0, days\n    ld a0, 0(t0)\n', '')), 'After the first loop `a0` holds 0'],
      [BIKE_KM_IN(BIKE_KM.replace('    fmul.d ft0, ft0, ft1\n', '')), 'holds the turns, as numbers with a fraction'],
      [BIKE_KM_IN(BIKE_KM.replace('fld ft1', 'flw ft1')), 'The number at `wheel` takes 8 bytes'],
      [BIKE_KM_IN(BIKE_KM.replace('fsd ft0', 'fsw ft0')), 'The number at `wheel` takes 8 bytes'],
      [BIKE_KM_IN(BIKE_KM.replace('fld ft1, 0(t3)', 'fld ft1, 0(t4)')), 'look at the address in its register'],
      [BIKE_KM_IN(BIKE_KM.replace('lw t4', 'ld t4')), 'reads two sums as one number'],
      [BIKE_KM_IN(BIKE_KM.replace('    beq a0, x0, done\n', '')), 'The page also tried 0 days'],
      [BIKE_KM_IN(BIKE_KM.replace('    la t3, wheel\n', '')), 'not keep one from the first loop'],
      [BIKE_KM_IN(BIKE_KM.replace('    addi a0, a0, -1\n', '')), '`a0` did not come down to exactly 0'],
      [BIKE_KM_IN(BIKE_KM.replace('    fsd ft0, 0(t2)\n', '    fsd ft0, 0(t3)\n')), 'Does a store put each result at the address of `km`'],
    ],
  },
  'projects/bike-computer/week': {
    fault: {status: 0, hint: 'Nothing is stored at `week` yet'},
    right: [
      [...BIKE_SUM, ...BIKE_STORE(BIKE_WEEK)],
      // The turns of the week as a whole number, and one multiplication at the end.
      [['    fld ft1, 0(t3)\n', '    fld ft1, 0(t3)\n    li t5, 0\n'], ['    fsd ft0, 0(t2)\n', '    fsd ft0, 0(t2)\n    add t5, t5, t4\n'],
        ...BIKE_STORE('    fcvt.d.l ft3, t5\n    fmul.d ft3, ft3, ft1\n' + BIKE_WEEK)],
    ],
    wrong: [
      [[...BIKE_SUM, ...BIKE_STORE(BIKE_WEEK.replace('ft3', 'ft3, rtz'))], 'so the fraction was cut off'],
      [[['    fld ft1, 0(t3)\n', '    fld ft1, 0(t3)\n    li t5, 0\n'], ['    fsd ft0, 0(t2)\n', '    fsd ft0, 0(t2)\n    fcvt.l.d t6, ft0\n    add t5, t5, t6\n'], ...BIKE_STORE('    la t0, week\n    sd t5, 0(t0)\n')], 'Were the kilometres of each day rounded first'],
      [[...BIKE_SUM, ...BIKE_STORE('    la t0, week\n    fsd ft3, 0(t0)\n')], 'holds the bits of a number with a fraction'],
      [[...BIKE_SUM.map(([from, to]) => [from, to.replace('ft3, ft3, ft0', 'ft3, ft3, ft1')]), ...BIKE_STORE(BIKE_WEEK)], 'watch the sum in its register for fractions'],
      [[...BIKE_SUM, ...BIKE_STORE(BIKE_WEEK.replace('0(t0)', '0(t4)'))], 'The page marks the line where it stopped'],
    ],
  },
  'projects/bike-computer/fit': {
    fault: {status: 0, hint: 'every instruction takes 4 bytes'},
    right: [
      BIKE_FITS,
      // The second loop counts with a copy of the number of days, so it needs no second load.
      [BIKE_SHORT, ['    ld a0, 0(t0)\n    la t1, morning', '    ld a0, 0(t0)\n    mv s1, a0\n    la t1, morning'], ['    la t0, days\n    ld a0, 0(t0)\n    la t1, turns', '    la t1, turns'],
        ['    beq a0, x0, done', '    beq s1, x0, done'], ['    addi a0, a0, -1\n    bne a0, x0, each_day', '    addi s1, s1, -1\n    bne s1, x0, each_day']],
    ],
    wrong: [
      [[BIKE_SHORT], 'takes 172 bytes', 'only when all their registers are among'],
      [[BIKE_SHORT, BIKE_FITS[1], BIKE_FITS[2], BIKE_FITS[3]], 'it takes more than 164 bytes', 'A load or a store of a fraction can be short too'],
      [[...BIKE_FITS, ['    fsd ft0, 0(t2)\n', '']], 'The program should store the same numbers as before'],
      [[...BIKE_FITS, ['vsetvli a5, a0', 'vsetvli a5, t0']], 'watch the register that each loop counts down'],
    ],
  },
  'projects/election-night/count': {
    fault: {status: 0, hint: 'Nothing is in `yes` or `no` at the end'},
    right: [
      [[YOURS, VOTE_COUNT]],
      // Each Y and each N goes to memory at once, with an amoadd.d in the loop.
      [[YOURS, 'la t0, votes\n    add t0, t0, s1\n    la t4, yes\n    la t5, no\n    li t1, 1\nloop:\n    lbu t3, 0(t0)\n    addi t2, t3, -89\n    bne t2, x0, other\n    amoadd.d x0, t1, (t4)\nother:\n    addi t2, t3, -78\n    bne t2, x0, next\n    amoadd.d x0, t1, (t5)\nnext:\n    addi t0, t0, 1\n    addi s2, s2, -1\n    bne s2, x0, loop']],
      // lr.d and sc.d, and trying again.
      VOTE_WITH(VOTE_ADDS, '    la t4, yes\nagain_yes:\n    lr.d t3, (t4)\n    add t3, t3, t1\n    sc.d t5, t3, (t4)\n    bne t5, x0, again_yes\n    la t4, no\nagain_no:\n    lr.d t3, (t4)\n    add t3, t3, t2\n    sc.d t5, t3, (t4)\n    bne t5, x0, again_no\n'),
    ],
    wrong: [
      [VOTE_WITH(VOTE_ADDS, '    la t4, yes\n    ld t3, 0(t4)\n    add t3, t3, t1\n    sd t3, 0(t4)\n    la t4, no\n    ld t3, 0(t4)\n    add t3, t3, t2\n    sd t3, 0(t4)\n'), 'Some votes got lost', 'Let one `amoadd.d` line add a count'],
      [VOTE_WITH(VOTE_ADDS, ''), 'Nothing is in `yes` or `no` at the end'],
      [VOTE_WITH('    la t4, no\n', ''), 'Nothing is in `no` at the end'],
      [VOTE_WITH("li t5, 'Y'", "li t5, 'y'").map(([from, to]) => [from, to.replace("li t6, 'N'", "li t6, 'n'")]), 'so the counts stayed at 0'],
      [VOTE_WITH('    bne t3, t5, not_yes\n    addi t1, t1, 1\nnot_yes:\n    bne t3, t6, next\n    addi t2, t2, 1\n', '    bne t3, t6, not_no\n    addi t2, t2, 1\n    j next\nnot_no:\n    addi t1, t1, 1\n'), 'but only 8 ballots are a Y'],
      [VOTE_WITH('    li t1, 0  # Yes\n', '    li t1, 1  # Yes\n'), 'watch its Yes count from its first value'],
      [VOTE_WITH('amoadd.d x0, t1, (t4)\n    la t4, no\n    amoadd.d x0, t2', 'amoadd.d x0, t2, (t4)\n    la t4, no\n    amoadd.d x0, t1'), 'The two counts are the wrong way round'],
      [VOTE_WITH('    addi s2, s2, -1\n', ''), 'leave its loop after its own ballots'],
      [VOTE_WITH('    add t0, t0, s1\n', ''), 'The counts are not right'],
      [VOTE_WITH('    li t1, 0  # Yes\n    li t2, 0  # No\n', ''), 'works only if a register holds 0'],
      [[[YOURS, 'li t1, 4\n    li t2, 3\n' + VOTE_ADDS]], 'Which line is right for these ballots only'],
      // Chapter 17's mistake: a plain load, add and store for each ballot.
      [[[YOURS, VOTE_COUNT.replace(VOTE_ADDS, '').replace('    addi t1, t1, 1\n', '    la t4, yes\n    ld t1, 0(t4)\n    addi t1, t1, 1\n    sd t1, 0(t4)\n').replace('    addi t2, t2, 1\n', '    la t4, no\n    ld t2, 0(t4)\n    addi t2, t2, 1\n    sd t2, 0(t4)\n')]], 'some votes got lost', 'Let one `amoadd.d` line add a count'],
    ],
  },
  'projects/election-night/announce': {
    fault: {status: 0, out: '', hint: 'Output is empty, so no write reached it'},
    right: [
      VOTE_LAST(),
      // The old number minus 1 is 0 for the last thread, and the swap of 1 gives 0 to the first one.
      VOTE_LAST('    la t4, done\n    li t3, 1\n    amoadd.d t3, t3, (t4)\n    addi t3, t3, -1\n    bne t3, x0, finish\n'),
      VOTE_LAST('    la t4, done\n    li t3, 1\n    amoswap.d.aq t3, t3, (t4)\n    beq t3, x0, finish\n'),
      VOTE_LAST('    la t4, done\nagain_done:\n    lr.d t3, (t4)\n    addi t5, t3, 1\n    sc.d t6, t5, (t4)\n    bne t6, x0, again_done\n    beq t3, x0, finish\n'),
      // The text is chosen with bge, and a jump.
      VOTE_LAST(VOTE_DONE, VOTE_LOADS, `    bge t2, t1, not_yes_wins\n    la a1, yes_wins\n    li a2, 9\n    j say\nnot_yes_wins:\n    beq t1, t2, even\n    la a1, no_wins\n    li a2, 8\n    j say\neven:\n    la a1, tie\n    li a2, 6\nsay:\n    li a0, 1\n    li a7, ${WRITE}\n    ecall\nfinish:\n`),
    ],
    wrong: [
      [VOTE_LAST(VOTE_DONE.replace('    beq t3, x0, finish\n', '')), 'both threads wrote'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('    li a0, 1\n', '')), 'There `a0` should hold 1'],
      // The first thread jumps past the lines that end it, and runs past the program.
      [[...VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('finish:\n', '')), [`    li a7, ${EXIT}\n    ecall\n`, `    li a7, ${EXIT}\n    ecall\nfinish:\n`]], 'runs past the last line breaks off too'],
      [VOTE_LAST(VOTE_DONE.replace('beq t3', 'bne t3')), 'Output shows A tie'],
      [VOTE_LAST('    la t4, done\n    ld t3, 0(t4)\n    addi t5, t3, 1\n    sd t5, 0(t4)\n    beq t3, x0, finish\n'), 'Two threads can load the same number', 'Let one `amoadd.d` line add 1 to `done`'],
      [VOTE_LAST(VOTE_DONE, ''), 'the last thread should load both counts from memory'],
      // Thread A has more ballots, so it may seem to finish last always.
      [VOTE_LAST('    bne s1, x0, finish\n'), 'cannot see in its own registers that it finishes last', 'Let one `amoadd.d` line add 1 to `done`'],
      // The counts loaded before the add to `done`, and the add to `done` before the adds of the counts.
      [[[VOTE_ADDS, VOTE_ADDS + VOTE_LOADS + VOTE_DONE + VOTE_WINNER]], 'load both counts only after its add'],
      [[[VOTE_ADDS, '    la t4, done\n    li t3, 1\n    amoadd.d t3, t3, (t4)\n' + VOTE_ADDS + '    beq t3, x0, finish\n' + VOTE_LOADS + VOTE_WINNER]], 'add both counts to memory before its add to `done`'],
      [[[VOTE_ADDS, '    la t4, done\n    li t3, 1\n    amoadd.d t3, t3, (t4)\n' + VOTE_ADDS.replaceAll('amoadd.d x0', 'amoadd.d t5') + '    beq t3, x0, finish\n' + VOTE_LOADS + VOTE_WINNER]], 'add both counts to memory before its add to `done`'],
      [[...VOTE_LAST('    la t4, done\n    ld t3, 0(t4)\n    addi t5, t3, 1\n    sd t5, 0(t4)\n    beq t3, x0, finish\n'), ['amoadd.d x0, t1', 'amoadd.d t6, t1']], 'Two threads can load the same number', 'Let one `amoadd.d` line add 1 to `done`'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('blt t2, t1', 'blt t1, t2')), 'Output shows A tie, but the counts are 8 and 6'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('blt t1, t2', 'blt t2, t1')), 'Do the branches compare both counts'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS.replace('ld t1', 'ld t5').replace('ld t2', 'ld t1').replace('ld t5', 'ld t2')), 'Output shows No wins, but `yes` holds more'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('    la a1, no_wins\n    li a2, 8\n    blt t1, t2, say\n', '')), 'The page also tried ballots where No wins, and a tie'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('li a2, 9', 'li a2, 5')), 'and `a2` its number of bytes'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace('li a2, 8', 'li a2, 9').replace('li a2, 6', 'li a2, 9')), 'does `a2` fit each text'],
      [VOTE_LAST(VOTE_DONE, VOTE_LOADS, VOTE_WINNER.replace(`li a7, ${WRITE}`, `li a7, ${WRITE - 1}`)), 'which asks for a write'],
      [[...VOTE_LAST(), ["    li t5, 'Y'", "    li t5, 'N'"]], 'The lines that count the votes should stay as they were'],
    ],
  },
  'projects/election-night/real-order': {
    fault: {status: 0, out: 'Yes wins\n', phase: 'needs', hint: 'a fence with w, w between the adds'},
    right: [
      VOTE_FENCES,
      [['amoadd.d x0, t1', 'amoadd.d t5, t1'], ['amoadd.d x0, t2', 'amoadd.d t5, t2'], ...VOTE_FENCES],
      [[VOTE_DONE, VOTE_DONE.replace('amoadd.d t3', 'amoadd.d.aqrl t3')]],
      [[VOTE_DONE, '    fence rw, rw\n' + VOTE_DONE + '    fence\n']],
      // Another add to `done` that passed step 2, with its fences.
      [[VOTE_DONE, '    fence w, w\n' + VOTE_DONE.replace('amoadd.d t3', 'amoswap.d.aq t3') + '    fence r, r\n']],
      [[VOTE_DONE, '    fence w, w\n    la t4, done\nagain_done:\n    lr.d t3, (t4)\n    addi t5, t3, 1\n    sc.d t6, t5, (t4)\n    bne t6, x0, again_done\n    beq t3, x0, finish\n    fence r, r\n']],
    ],
    wrong: [
      [[[VOTE_DONE, VOTE_DONE + '    fence r, r\n']], 'a fence with w, w between the adds'],
      [[[VOTE_DONE, '    fence w, w\n' + VOTE_DONE]], 'only after its add to `done` here'],
      // Count adds that keep their old number, as in lesson 17.3, with fences in the wrong place.
      [[['amoadd.d x0, t1', 'amoadd.d t5, t1'], ['amoadd.d x0, t2', 'amoadd.d t5, t2'], [VOTE_DONE, '    fence rw, rw\n' + VOTE_DONE]], 'only after its add to `done` here'],
      [[['amoadd.d x0, t1', 'amoadd.d t5, t1'], ['amoadd.d x0, t2', 'amoadd.d t5, t2'], [VOTE_DONE, '    fence w, w\n    fence r, r\n' + VOTE_DONE]], 'only after its add to `done` here'],
      [[['amoadd.d x0, t1', 'amoadd.d t5, t1'], ['amoadd.d x0, t2', 'amoadd.d.aq t5, t2'], [VOTE_DONE, '    fence w, w\n' + VOTE_DONE]], 'only after its add to `done` here'],
      [[[VOTE_DONE, '    fence w, w\n' + VOTE_DONE], [VOTE_LOADS, VOTE_LOADS + '    fence r, r\n']], 'only after its add to `done` here'],
      [[[VOTE_DONE, '    fence r, r\n' + VOTE_DONE + '    fence w, w\n']], 'a fence with w, w between the adds'],
      // A fence before the adds of the counts keeps nothing that the last thread needs.
      [[['    la t4, yes\n    amoadd.d', '    fence w, w\n    la t4, yes\n    amoadd.d'], [VOTE_DONE, VOTE_DONE + '    fence r, r\n']], 'a fence with w, w between the adds'],
      [[['    la t4, no\n    amoadd.d', '    fence w, w\n    la t4, no\n    amoadd.d'], [VOTE_DONE, VOTE_DONE + '    fence r, r\n']], 'a fence with w, w between the adds'],
      [[...VOTE_FENCES, ['    li a2, 9\n', '    li a2, 3\n']], 'Undo your last change'],
    ],
  },
  'projects/election-night/board': {
    fault: {status: 0, out: 'Yes wins\n', hint: 'Output shows the winner, but not the board'},
    right: [
      VOTE_SHOW(),
      // The board stands with the other data, and the ones are what is left after the tens.
      VOTE_SHOW(VOTE_DIGITS().replace('    remu t6, t1, t5\n', '    divu t6, t1, t5\n    mul t6, t6, t5\n    sub t6, t1, t6\n').replace('    remu t6, t2, t5\n', '    divu t6, t2, t5\n    mul t6, t6, t5\n    sub t6, t2, t6\n'),
        [[VOTE_BOARD, ''], ['done: .dword 0\n', 'done: .dword 0\n' + VOTE_BOARD]]),
    ],
    wrong: [
      [VOTE_SHOW(VOTE_DIGITS(), []), 'The board stands in `.rodata` here', 'Put a line with `.data` above the line of the board'],
      [VOTE_SHOW('    la a3, board\n'), 'no line stores a digit yet'],
      [[VOTE_MOVE, ['finish:\n', VOTE_DIGITS() + VOTE_WRITE.replace('mv a1, a3', 'la a1, board') + 'finish:\n']], 'The two lines are the wrong way round'],
      [VOTE_SHOW(VOTE_DIGITS().replaceAll('    addi t6, t6, 48\n', '')), 'The board does not show 08 and 06'],
      [VOTE_SHOW(VOTE_DIGITS([5, 4], [12, 11])), 'The board does not show 08 and 06'],
      [VOTE_SHOW(VOTE_DIGITS().replaceAll('li t5, 10', 'li t5, 11')), 'but not for counts of 10 or more'],
      [[VOTE_MOVE, ['finish:\n', 'finish:\n' + VOTE_DIGITS() + VOTE_WRITE.replace('mv a1, a3', 'la a1, board')]], 'Output shows the board twice'],
      [VOTE_SHOW("    la a3, board\n    li t6, '8'\n    sb t6, 5(a3)\n    li t6, '6'\n    sb t6, 12(a3)\n"), 'The page also tried counts of 10 and more'],
      [[...VOTE_SHOW(), ['    fence r, r\n', '']], 'only after its add to `done` here'],
      [[[VOTE_BOARD, ''], ['  # a multiple of 8\nyes:', '  # a multiple of 8\n' + VOTE_BOARD + 'yes:'], VOTE_SHOW()[1]], 'Keep the `.balign` line straight above the counts'],
      [[...VOTE_SHOW(), ['li a2, 14', 'li a2, 15']], 'more bytes than the board come after it'],
      [[...VOTE_SHOW(), [`    li a7, ${WRITE}\n    ecall\nfinish:`, 'finish:']], 'the line after it does not show the winner'],
    ],
  },
  // The project of Part 4. Each step begins with the answer of the step before.
  'projects/fast-greenhouse/sum-inside': {
    fault: {regs: {s1: 0}, status: 0, hint: 'At the end `s1` holds 0'},
    right: [
      [[YOURS, HOT_ROUND.trim()]],
      [[YOURS, HOT_ROUND.replace('bne t1, x0, loop', 'bnez t1, loop').trim()]],
      [[YOURS, 'loop:\n    ld t2, 0(t0)\n    addi t1, t1, -1\n    add s1, s1, t2\n    addi t0, t0, 8\n    bne t1, x0, loop']],
      [[YOURS, 'addi t6, t0, 64\nloop:\n    ld t2, 0(t0)\n    addi t0, t0, 8\n    add s1, s1, t2\n    bne t0, t6, loop']],
      [[YOURS, 'loop:\n    beq t1, x0, done\n    ld t2, 0(t0)\n    addi t0, t0, 8\n    add s1, s1, t2\n    addi t1, t1, -1\n    j loop\ndone:']],
    ],
    wrong: [
      [[[YOURS, 'loop:\n    ld t2, 0(t0)\n    add s1, s1, t2\n    addi t0, t0, 8\n    addi t1, t1, -1\n    bne t1, x0, loop']], 'the model waits', 'Move a line that does not need'],
      [[[YOURS, 'loop:\n    ld t2, 0(t0)\n    addi t1, t1, -1\n    add s1, s1, t2\n    bne t1, x0, loop']], 'the first reading 8 times'],
      [[[YOURS, 'ld t2, 0(t0)\n    addi t0, t0, 8\n    add s1, s1, t2']], 'the first reading only'],
      [[['li t1, 8', 'li t1, 7'], [YOURS, HOT_ROUND.trim()]], 'one reading is missing'],
      [[[YOURS, HOT_ROUND.replace('    addi t1, t1, -1\n', '').trim()]], 'broke off at a load'],
      [[[YOURS, HOT_ROUND.replace('    addi t1, t1, -1\n', '').replace('    addi t0, t0, 8\n', '').trim()]], 'The loop never ends'],
      [[[YOURS, HOT_ROUND.replace('addi t0, t0, 8', 'addi t0, t0, 4').trim()]], 'should hold 188'],
      [[[YOURS, HOT_ROUND.replace('addi t0, t0, 8', 'li t0, 8').trim()]], 'broke off at a load'],
      [[[YOURS, 'li s1, 188']], 'right for this log'],
      [[['li t1, 8', 'li t1, 16'], [YOURS, HOT_ROUND.trim()]], 'Does the loop run 8 rounds'],
      [[[YOURS, HOT_ROUND.replace('bne t1, x0, loop', 'bge t1, x0, loop').trim()]], 'each of the 8 readings once'],
      [[[YOURS, '    ld t2, 0(t0)\nloop:\n    addi t0, t0, 8\n    add s1, s1, t2\n    addi t1, t1, -1\n    bne t1, x0, loop']], 'load from an address 8 bytes further on'],
      [[['    .dword 28, 26, 23, 20\n.balign 128\n', '    .dword 28, 26, 23, 20\n'], [YOURS, HOT_ROUND.trim()]], 'The data is no longer as given'],
      [[['    li s1, 0\n', ''], [YOURS, HOT_ROUND.trim()]], 'Put 0 in `s1` yourself'],
    ],
  },
  'projects/fast-greenhouse/warm-hours': {
    fault: {regs: {s1: 188, s2: 0}, status: 0, hint: 'but `s2` holds 0'},
    right: [
      [...HOT_WARM, ...HOT_SLT],
      [...HOT_WARM, ['    ld t2, 0(t0)\n', '    ld t2, 0(t0)\n    slt t3, t5, t2\n    add s2, s2, t3\n']],
      [['    li s1, 0\nloop:', '    li s2, 0\n    li s1, 0\n    li t5, 24\nloop:'], [HOT_ADD, HOT_ADD + '    slt t6, t5, t2\n    add s2, s2, t6\n']],
    ],
    wrong: [
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    bge t5, t2, cool\n    addi s2, s2, 1\ncool:\n']], 'guessed wrong too often', 'An `slt` puts 1'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    slt t3, t2, t5\n' + HOT_COUNT]], 'the hours below 24'],
      [[['    li s1, 0\nloop:', '    li s1, 0\n    li t5, 23\n    li s2, 0\nloop:'], ...HOT_SLT], 'Only the readings above 24 count'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    slti t3, t2, 25\n' + HOT_COUNT]], 'the hours of 24 and below'],
      [[['    li s1, 0\nloop:', '    li s1, 0\n    li s2, 0\nloop:'], ...HOT_SLT], 'every hour was counted'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    slt t3, t5, t2\n']], 'but `s2` holds 0'],
      [[...HOT_WARM, ['    ld t2, 0(t0)\n', '    ld t2, 0(t0)\n    slt t2, t5, t2\n    add s2, s2, t2\n']], 'is no longer 188'],
      [[['    li s1, 0\nloop:', '    li s1, 0\n    li t5, 24\nloop:'], ...HOT_SLT], 'Put 0 in `s2` yourself'],
      [[['    li s1, 0\nloop:', '    li s1, 0\n    li t6, 24\n    li s2, 0\nloop:'], [HOT_ADD, HOT_ADD + '    slt t3, t6, t2\n' + HOT_COUNT]], 'not with a typed 24'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    li s2, 3\n']], 'right for this log'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    slti t3, t2, 24\n' + HOT_COUNT]], 'Only the readings above 24 count'],
      [[...HOT_WARM, [HOT_ADD, HOT_ADD + '    blt t5, t2, warm\n    j on\nwarm:\n    addi s2, s2, 1\non:\n']], 'guessed wrong too often', 'An `slt` puts 1'],
      [[['    li s1, 0\nloop:', '    li s1, 0\n    li t5, 25\n    li s2, 0\nloop:'], ...HOT_SLT], 'Is the limit in `t5` still 24'],
    ],
  },
  'projects/fast-greenhouse/outside': {
    fault: {regs: {s1: 188, s2: 3, s3: 0}, status: 0, hint: 'At the end `s3` holds 0'},
    right: [
      HOT_OUT(128),
      HOT_THEN('    ld t4, 120(t0)\n    slt t3, t4, t2\n'),
      [...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    slt t2, t4, t2\n    add s3, s3, t2\n']],
      [...HOT_ZERO, ['loop:\n', '    la t6, outside\nloop:\n    ld t4, 0(t6)\n    addi t6, t6, 8\n'], [HOT_COUNT, HOT_COUNT + '    slt t3, t4, t2\n    add s3, s3, t3\n']],
    ],
    wrong: [
      [HOT_THEN('    slt t3, t4, t2\n'), 'every hour counted'],
      [HOT_THEN('    ld t4, 120(t0)\n    slt t3, t2, t4\n'), 'the hours warmer outside'],
      [HOT_THEN('    ld t4, 120(t0)\n    addi t4, t4, -1\n    slt t3, t4, t2\n'), 'should hold 5'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    slt t3, t2, t4\n    add s3, s3, t3\n']], 'the hours warmer outside'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    addi t4, t4, -1\n    slt t3, t4, t2\n    add s3, s3, t3\n']], 'In the third hour'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    slt t3, t4, t2\n    xori t3, t3, 1\n    add s3, s3, t3\n']], 'compare the two readings'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    bge t4, t2, colder\n    addi s3, s3, 1\ncolder:\n']], 'guessed wrong too often', 'An `slt` puts 1'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    slt t3, t4, t2\n']], 'At the end `s3` holds 0'],
      [[HOT_OUT(128)[1], [HOT_COUNT, HOT_COUNT + '    slt t3, t4, t2\n    add s3, s3, t3\n']], 'Put 0 in `s3` yourself'],
      [[...HOT_ZERO, [HOT_COUNT, HOT_COUNT + '    li s3, 5\n']], 'right for this log'],
      [[...HOT_OUT(128).slice(0, 2), [HOT_COUNT, '    slt t3, t4, t2\n    add s3, s3, t3\n' + HOT_COUNT]], 'put the new lines after the addition'],
      [[['.dword 14, 18, 24, 30', '.dword 14, 18, 25, 30'], ...HOT_OUT(128).slice(0, 2), [HOT_COUNT, HOT_COUNT + '    slt t3, t2, t4\n    add s3, s3, t3\n']], 'The data is no longer as given'],
    ],
  },
  'projects/fast-greenhouse/share-cache': {
    fault: {regs: {s1: 188, s2: 3, s3: 5}, status: 0, hint: 'all 16 loads still miss'},
    right: [
      [HOT_NEAR, ['ld t4, 128(t0)', 'ld t4, 64(t0)']],
      [['.balign 128\noutside:', '.balign 64\noutside:'], ['ld t4, 128(t0)', 'ld t4, 64(t0)']],
      [['.balign 128\noutside:', '.balign 128\n.zero 32\noutside:'], ['ld t4, 128(t0)', 'ld t4, 160(t0)']],
      [HOT_NEAR, ['    la t0, inside\n', '    la t0, inside\n    la t6, outside\n'], ['ld t4, 128(t0)', 'ld t4, 0(t6)'], ['    addi t0, t0, 8\n', '    addi t0, t0, 8\n    addi t6, t6, 8\n']],
    ],
    wrong: [
      [[HOT_NEAR], 'still reaches 128 bytes on'],
      [[['.data\n.balign 128\n', '.data\n'], HOT_NEAR, ['ld t4, 128(t0)', 'ld t4, 64(t0)']], 'no longer stands straight above'],
      [[HOT_NEAR, ['ld t4, 128(t0)', 'ld t4, 64(t0)'], ['    ld t4, 64(t0)\n', ''], [HOT_COUNT, HOT_COUNT + '    ld t4, 56(t0)\n']], 'the model waits', 'Move a line that does not need'],
      [[HOT_NEAR, ['ld t4, 128(t0)', 'ld t4, 64(t0)'], ['    slt t3, t4, t2\n    add s3, s3, t3\n', '    bge t4, t2, colder\n    addi s3, s3, 1\ncolder:\n']], 'guessed wrong too often', 'An `slt` puts 1'],
      [[HOT_NEAR, ['ld t4, 128(t0)', 'ld t4, 72(t0)']], 'still reach the reading of the same hour'],
      [[['.balign 128\noutside:', '.zero 32\n.balign 128\noutside:']], 'all 16 loads still miss', 'Let the 64 bytes'],
    ],
  },
  'fractions/fraction-register': {
    example: {regs: {t1: '4612811918334230528'}, floats: {ft0: '2.5'}, status: 0},
    tries: [{change: [['.double 2.5', '.double -2.5']], regs: {t1: '-4610560118520545280'}, floats: {ft0: '-2.5'}, status: 0}],
    fault: {status: 0, hint: 'still loads the price into'},
    right: [
      [['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld ft1, 0(t0)\n    fadd.d ft1, ft1, ft1\n    fsd ft1, 8(t0)']],
      [['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld fa1, 0(t0)\n    fadd.d fa2, fa1, fa1\n    la t1, twice\n    fsd fa2, 0(t1)']],
    ],
    wrong: [
      [[['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld ft0, 0(t0)\n    fadd.d ft1, ft0, ft0\n    fsd ft0, 8(t0)']], 'does the `fsd` store the register with the sum'],
      [[['ld t1, 0(t0)', 'fld ft1, 0(t0)']], 'An `sd` stores a register for whole numbers', 'Load the price with `fld`'],
      [[['ld t1, 0(t0)', 'fld ft1, 0(t0)'], ['add t1, t1, t1', 'fadd ft1, ft1, ft1']], 'needs the size of its numbers'],
      [[['ld t1, 0(t0)', 'fld t1, 0(t0)']], 'loads or stores a register for fractions'],
      [[['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld ft1, 0(t0)\n    fsd ft1, 8(t0)']], 'holds the price, and not twice'],
      [[['    ld t1, 0(t0)\n    add t1, t1, t1\n    sd t1, 8(t0)', '    fld ft1, 0(t0)\n    fadd.d ft1, ft1, ft1\n    fsd ft1, 0(t0)']], 'still holds 0'],
      [[['    .double 0\n', '    .double 14.5\n'], ['    sd t1, 8(t0)\n', '']], 'right for 7.25 only'],
    ],
  },
  'fractions/nearest-fraction': {
    example: {floats: {ft0: '0.100000001', ft1: '0.10000000000000001'}, status: 0},
    tries: [{change: [['.float 0.1', '.float 0.75'], ['.double 0.1', '.double 0.75']], floats: {ft0: '0.75', ft1: '0.75'}, status: 0}],
    fault: {status: 0, hint: 'already hold 123456.78125'},
    right: [
      [['    .float 123456.78', '    .double 123456.78'], ['    flw ft0, 0(t0)\n    fcvt.d.s ft1, ft0   # 8 bytes', '    fld ft1, 0(t0)']],
      [['    .float 123456.78', '    .double 123456.78'], ['    flw ft0, 0(t0)\n    fcvt.d.s ft1, ft0   # 8 bytes\n    la t1, kept\n    fsd ft1, 0(t1)', '    fld ft0, 0(t0)\n    la t1, kept\n    fsd ft0, 0(t1)']],
    ],
    wrong: [
      [[['    .float 123456.78', '    .double 123456.78'], ['flw ft0, 0(t0)', 'fld ft1, 0(t0)']], 'store the register that the `fld` loaded'],
      [[['    .float 123456.78', '    .double 123456.78']], 'the `flw` loads only 4'],
      [[['    .float 123456.78', '    .double 123456.78'], ['flw ft0, 0(t0)', 'fld ft0, 0(t0)']], 'reads a number of 4 bytes'],
      [[['flw ft0, 0(t0)', 'fld ft0, 0(t0)']], 'should hold 123456.78'],
      [[['    .double 0\n', '    .double 123456.78\n'], ['    fsd ft1, 0(t1)\n', '']], 'right for this price only'],
    ],
  },
  'fractions/rounded-sum': {
    example: {regs: {t1: 0}, floats: {ft2: '0.29999999999999999', ft3: '0.30000000000000004'}, status: 0},
    tries: [{change: [['0.1, 0.2, 0.3', '0.1, 0.5, 0.6']], regs: {t1: 1}, status: 0}],
    fault: {hint: 'never finds them equal'},
    right: [
      [['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop']],
      [['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    blt t2, t3, loop']],
      [['    feq.d t1, ft0, ft2\n', '    li t1, 10\n'], ['beq t1, x0, loop', 'bne t2, t1, loop']],
    ],
    wrong: [
      [[['    .double 1.0', '    .double 0.9999999999999999']], 'it still waits for a sum that equals'],
      [[['beq t1, x0, loop', 'bne t2, t3, loop']], 'Does the branch at the end of the loop stop'],
      [[['feq.d t1, ft0, ft2', 'flt.d t1, ft0, ft2'], ['beq t1, x0, loop', 'bne t1, x0, loop']], 'The loop ran 11 times'],
      [[['    li t2, 0\n', '    li t2, 0\n    li t3, 11\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop']], 'should end with 10'],
      [[['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop'], ['    fsd ft0, 16(t0)\n', '']], 'still holds 0'],
      [[['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop'], ['fadd.d ft0, ft0, ft1', 'fadd.d ft0, ft0, ft2']], 'sum of ten steps'],
      [[['    li t2, 0\n', '    li t2, 0\n    li t3, 10\n'], ['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop'], ['    fsd ft0, 16(t0)\n', '    li t4, 0x3fefffffffffffff\n    sd t4, 16(t0)\n']], 'the page put 0.25'],
      [[['    feq.d t1, ft0, ft2\n    beq t1, x0, loop', '    bne t2, t3, loop']], 'Does the branch at the end of the loop stop'],
    ],
  },
  'fractions/whole-numbers': {
    example: {regs: {t1: 2, t2: 4}, floats: {ft2: '2'}, status: 0},
    tries: [{change: [['.double 2.5, 3.5', '.double 2.7, 3.5'], ['fcvt.l.d t1, ft0', 'fcvt.l.d t1, ft0, rtz']], regs: {t1: 2}, status: 0}],
    fault: {regs: {a1: 8}, status: 0, hint: 'holds 8, because'},
    right: [
      [['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0, rtz']],
      [['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0, rdn']],
      [['fcvt.l.d a1, fa0', 'fcvt.w.d a1, fa0, rtz']],
    ],
    wrong: [
      [[['fcvt.l.d a1, fa0', 'fcvt.d.l a1, fa0']], 'To go the other way, use `fcvt.l.d` instead'],
      [[['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0 rtz']], 'needs a comma before it'],
      [[['fld fa0, 0(t0)', 'fld fa0, 0(t0), rtz']], 'A load takes no word for rounding'],
      [[['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0, rup']], 'holds 8, because', 'Add a comma and `rtz`'],
      [[['fcvt.l.d a1, fa0', 'fcvt.l.d a1, fa0, rz']], 'The word after the last comma'],
      [[['fcvt.l.d a1, fa0', 'li a1, 7']], 'right for 7.8 only'],
      [[['fcvt.l.d a1, fa0', 'fcvt.l.d a2, fa0, rtz']], 'should hold 7'],
    ],
  },
  'fractions/fraction-call': {
    example: {regs: {a0: 0}, floats: {fa0: '10', fa1: '4'}, status: 0},
    tries: [{change: [['.double 2.5, 4.0', '.double 2.5, 0.5']], floats: {fa0: '1.25'}, status: 0}],
    fault: {status: 0, hint: 'holds 12.5, the pay for one hour'},
    right: [
      [['fmul.d ft1, ft0, fa0', 'fmul.d fa0, ft0, fa0']],
      [['    fcvt.d.l ft0, a0\n    fmul.d ft1, ft0, fa0', '    fcvt.d.l fa1, a0\n    fmul.d fa0, fa0, fa1']],
    ],
    wrong: [
      [[['fsd fa0, 0(t0)', 'fsd ft1, 0(t0)']], 'Change only the function `pay` itself'],
      [[['fmul.d ft1, ft0, fa0', 'fmul.d fa1, ft0, fa0'], ['fsd fa0, 0(t0)', 'fsd fa1, 0(t0)']], 'Change only the function `pay` itself'],
      [[['fmul.d ft1, ft0, fa0', 'fmul.d fa0, fa0, fa1']], 'should hold 100'],
      [[['fmul.d ft1, ft0, fa0', 'fcvt.d.l fa0, a0']], 'holds 8, the hours'],
      [[['fcvt.d.l ft0, a0', 'li t1, 8\n    fcvt.d.l ft0, t1'], ['fmul.d ft1, ft0, fa0', 'fmul.d fa0, ft0, fa0']], 'right for 8 hours only'],
      [[['    ret\n', '']], 'Does `pay` still end'],
    ],
  },
  'fractions/task': {
    fault: {status: 0, hint: 'still holds only zeros'},
    right: [
      [['    # Your code here\n', '    fcvt.d.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fld ft2, 8(t0)\n    fmul.d ft0, ft0, ft1\n    fadd.d fa0, ft0, ft2\n']],
      [['    # Your code here\n', '    fcvt.d.l fa0, a0\n    la t1, factor\n    fld fa1, 0(t1)\n    fmul.d fa0, fa0, fa1\n    la t1, base\n    fld fa1, 0(t1)\n    fadd.d fa0, fa0, fa1\n']],
    ],
    wrong: [
      [[['    # Your code here\n', '    fcvt.d.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fld ft2, 8(t0)\n    fmul.d ft0, ft0, ft1\n    fadd.d ft0, ft0, ft2\n'], ['fsd fa0, 0(s1)', 'fsd ft0, 0(s1)']], 'Write only the function `fahrenheit` itself'],
      [[['    # Your code here\n', '    fcvt.d.l ft0, a0\n    la s1, factor\n    fld ft1, 0(s1)\n    fld ft2, 8(s1)\n    fmul.d ft0, ft0, ft1\n    fadd.d fa0, ft0, ft2\n']], 'The function writes to an s register'],
      [[['    # Your code here\n', '    fcvt.s.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fcvt.s.d ft1, ft1\n    fmul.s ft0, ft0, ft1\n    fcvt.d.s ft0, ft0\n    fld ft2, 8(t0)\n    fadd.d fa0, ft0, ft2\n']], 'Somewhere the calculation uses 4 bytes'],
      [[['    # Your code here\n', '    fcvt.d.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fmul.d fa0, ft0, ft1\n']], 'lacks the 32'],
      [[['    # Your code here\n', '    la t0, factor\n    fld ft1, 0(t0)\n    fld ft2, 8(t0)\n    fmul.d ft0, ft0, ft1\n    fadd.d fa0, ft0, ft2\n']], 'Every answer is 32'],
      [[['    # Your code here\n', '    fcvt.d.l fa0, a0\n']], 'holds the degrees Celsius'],
      [[['    # Your code here\n', '    fcvt.d.l ft0, a0\n    li t1, 9\n    fcvt.d.l ft1, t1\n    fmul.d ft0, ft0, ft1\n    li t1, 5\n    fcvt.d.l ft1, t1\n    fdiv.d ft0, ft0, ft1\n    li t1, 32\n    fcvt.d.l ft1, t1\n    fadd.d fa0, ft0, ft1\n']], 'Load both from memory'],
      [[['    # Your code here\n', '    li a0, 37\n    fcvt.d.l ft0, a0\n    la t0, factor\n    fld ft1, 0(t0)\n    fld ft2, 8(t0)\n    fmul.d ft0, ft0, ft1\n    fadd.d fa0, ft0, ft2\n']], 'should be Celsius times 1.8'],
    ],
  },
  'fractions/fraction-bits': {
    fault: {status: 0, hint: 'should hold 6.0'},
    right: [
      [['.word 0x40400000', '.word 0x40c00000']],
      [['.word 0x40400000', '.word 0x40C00000']],
      FLOAT_SIX,
    ],
    passes: [[FLOAT_SIX, 'worked out the bits for you']],
    wrong: [
      [[['.word 0x40400000', '.word 0xc0400000']], 'turned negative'],
      [[['.word 0x40400000', '.word 0x80800000']], 'Twice the bits is not twice the number', 'Adding 1 there'],
      [[['.word 0x40400000', '.word 0x40900000']], 'became 4.5', 'Adding 1 there'],
      [[['.word 0x40400000', '.word 0x41400000']], 'make the exponent 1 larger', 'Adding 1 there'],
    ],
  },
  'fractions/rounded-flag': {
    fault: {regs: {a1: 1}, status: 0, hint: 'still says 1'},
    right: [
      [['    fdiv.d fa0, ft3, ft4', '    fsflags x0\n    fdiv.d fa0, ft3, ft4']],
      [['    fld ft3, 16(t0)', '    fsflags x0\n    fld ft3, 16(t0)']],
      NO_SUM,
    ],
    passes: [[NO_SUM, 'nothing before the division sets the flag']],
    wrong: [
      [[['    frflags a1', '    fsflags x0\n    frflags a1']], 'holds 0, but 1 divided by 3'],
      [[['    la t0, nums', '    fsflags x0\n    la t0, nums']], 'still says 1', 'Put a line with'],
      [[['    andi a1, a1, 1\n', '    li a1, 1\n']], 'still says 1', 'Put a line with'],
    ],
  },
  // Chapter 16. The task's loop, and its inside written with vectors.
  'vectors/how-many': {
    example: {regs: {t0: 2}, status: 0},
    tries: [{change: [['li a0, 5', 'li a0, 1']], regs: {t0: 1}, status: 0}],
    fault: {regs: {t0: 2}, status: 0, hint: 'still asks for numbers of 8 bytes'},
    right: [
      [['e64', 'e16']],
      [['    vsetvli t0, a0, e64', '    vsetvli t1, a0, e16\n    mv t0, t1']],
    ],
    wrong: [
      [[['e64', 'e32']], 'so each number has 4 bytes now', 'Each number needs 2 bytes'],
      [[['e64', 'e8']], 'all that `a0` asks for'],
      [[['e64', 'e16'], ['li a0, 12', 'li a0, 8']], 'Put the 12 back'],
      [[['    vsetvli t0, a0, e64', '    li t0, 8']], 'with 3 in `a0` it should hold 3'],
      [[['li a0, 12', 'li a0, 13']], 'still asks for numbers of 8 bytes', 'Each number needs 2 bytes'],
      [[['li a0, 12', 'li a0, 13'], ['e64', 'e16']], 'Put the 12 back'],
      [[['e64', 'e32'], ['li a0, 12', 'li a0, 3']], 'Put the 12 back'],
      [[['vsetvli t0, a0, e64', 'vsetvli t0, a0, 32']], 'did not take the size'],
      [[['vsetvli t0, a0, e64', 'vsetvli t0, a0 e16']], 'Put a comma between them'],
      [[['vsetvli t0, a0, e64', 'vsetvli t0, a0']], 'Put a comma between them'],
      [[['vsetvli t0, a0, e64', 'vsetvli t0, a0, e64, m4']], 'leaves groups out'],
      [[['.option arch, +v  # use vectors\n', ''], ['e64', 'e16']], 'Put the line `.option arch, +v` back'],
      [[['e64', 'e16'], ['vsetvli t0, a0', 'vsetvli t1, a0']], 'still put its answer in `t0`'],
      [[['li a0, 12', 'li t1, 12']], 'does `a0` hold 12 by then'],
    ],
  },
  'vectors/vector-load': {
    example: {regs: {t0: 2}, status: 0},
    tries: [{change: [['li a0, 3', 'li a0, 1']], regs: {t0: 1}, status: 0}],
    fault: {status: 0, hint: 'holds the first two numbers'},
    right: [
      [['    vle64.v v1, (t1)', '    addi t1, t1, 16\n    vle64.v v1, (t1)']],
      [['la t1, nums', 'la t1, nums+16']],
      [['    la t1, nums', '    la t1, nums\n    addi t1, t1, 16']],
    ],
    wrong: [
      [[['    vle64.v v1, (t1)', '    addi t1, t1, 8\n    vle64.v v1, (t1)']], 'moved on by one number only', 'Add their bytes to `t1`'],
      [[['    vle64.v v1, (t1)', '    addi t1, t1, 2\n    vle64.v v1, (t1)']], 'Each number has 8 bytes'],
      [[['    vle64.v v1, (t1)', '    addi t1, t1, 24\n    vle64.v v1, (t1)']], 'one too many'],
      [[['li a0, 2', 'li a0, 1'], ['    vle64.v v1, (t1)', '    addi t1, t1, 16\n    vle64.v v1, (t1)']], 'Only the 6 reached'],
      [[['    la t2, two', '    addi t1, t1, 16\n    la t2, two']], 'holds the first two numbers', 'Add their bytes to `t1`'],
      [[['vle64.v v1, (t1)', 'vle64.v v1, 16(t1)']], 'with no number before them'],
      [[['vle64.v v1, (t1)', 'vle64.v v1, t1']], 'a register in round brackets'],
      [[['la t1, nums', 'la t1, two']], 'Does the load start inside the list'],
      [[['vse64.v v1, (t2)', 'vse64.v v1, (t1)']], 'at the address of `two` here'],
      [[['    vle64.v v1, (t1)', '    addi t1, t1, 16\n    vle64.v v2, (t1)']], 'Does the store write the register that was loaded'],
      [[['vle64.v v1, (t1)', 'vle64.v v1, (t0)']], 'broke off at a vector load or store'],
      [[['    .dword 0, 0\n', '    .dword 6, 5\n'], ['    vse64.v v1, (t2)\n', '']], 'right for these numbers only'],
    ],
  },
  'vectors/vector-add': {
    example: {regs: {t0: 2}, status: 0},
    tries: [{change: [['    .dword 10, 20', '    .dword 10, -20']], regs: {t0: 2}, status: 0}],
    fault: {status: 0, hint: 'Each total is twice a price'},
    right: [
      [['vadd.vv v6, v4, v4', 'vadd.vv v6, v4, v5']],
      [['vadd.vv v6, v4, v4', 'vadd.vv v6, v5, v4']],
      [['vadd.vv v6, v4, v4', 'vadd.vv v4, v4, v5'], ['vse64.v v6, (t1)', 'vse64.v v4, (t1)']],
    ],
    wrong: [
      [[['vadd.vv v6, v4, v4', 'vadd.vv v6, v4, v6']], 'The totals are the prices alone'],
      [[['vadd.vv v6, v4, v4', 'vadd.vv v6, v5, v5']], 'Each total is twice a tax'],
      [[['vadd.vv v6, v4, v4', 'vadd.vv v4, v4, v5']], 'still holds 0'],
      [[['vadd.vv v6, v4, v4', 'vadd.vv v6, v4, t1']], 'takes three vector registers'],
      [[['vadd.vv v6, v4, v4', 'add v6, v4, v5']], 'is a vector register'],
      [[['vadd.vv v6, v4, v4', 'vadd v6, v4, v5']], 'does not know `vadd`'],
      [[['vse64.v v6, (t1)', 'vse64.v v4, (t1)']], 'The totals are the prices alone'],
      [[['    vadd.vv v6, v4, v4\n', ''], ['vse64.v v6, (t1)', 'vse64.v v5, (t1)']], 'The totals are the taxes alone'],
      [[['vadd.vv v6, v4, v4', 'vadd.vv v6, v4, v5'], ['li a0, 2', 'li a0, 1']], 'Only the first total is right'],
      [[['    .dword 0, 0\n', '    .dword 48, 30\n'], ['    vse64.v v6, (t1)\n', '']], 'right for these numbers only'],
      [[['vse64.v v6, (t1)', 'vse64.v v6, (t1)']], 'Each total is twice a price', 'make the last register the one'],
    ],
  },
  'vectors/any-length': {
    example: {regs: {t0: 1}, status: 0},
    tries: [{change: [['.dword 1, 2, 3, 4, 5', '.dword 1, 2, 3, 4, 5, 6'], ['li a0, 5', 'li a0, 6']], regs: {t0: 2}, status: 0}],
    fault: {phase: 'without', crash: true, hint: 'takes a typed number from the count'},
    right: [
      [['addi a1, a1, -2', 'sub a1, a1, t0']],
      [['    addi a1, a1, -2\n    bne a1, x0, loop', '    sub a1, a1, t0\n    bgt a1, x0, loop']],
      [['    vsetvli t0, a1, e64', '    vsetvli t0, a1, e64\n    sub a1, a1, t0'], ['    addi a1, a1, -2\n', '']],
    ],
    wrong: [
      [[['addi a1, a1, -2', 'addi a1, a1, -1']], 'takes a typed number from the count'],
      [[['    addi a1, a1, -2\n    bne a1, x0, loop', '    addi a1, a1, -2\n    bgt a1, x0, loop']], 'takes a typed number from the count'],
      [[['addi a1, a1, -2', 'sub a1, a1, t3']], 'Does the count in `a1` reach exactly 0', 'Take `t0` away from `a1`'],
      [[['addi a1, a1, -2', 'sub a1, t0, a1']], 'Does the count in `a1` reach exactly 0', 'Take `t0` away from `a1`'],
      [[['    addi a1, a1, -2\n', '']], 'Does the count in `a1` reach exactly 0', 'Take `t0` away from `a1`'],
      [[['    addi a1, a1, -2\n    bne a1, x0, loop', '    sub a1, a1, t0']], 'Only the first two numbers reached'],
      [[['slli t3, t0, 3', 'slli t3, t0, 2'], ['addi a1, a1, -2', 'sub a1, a1, t0']], 'is not a copy of the list'],
      [[['    add t2, t2, t3\n', ''], ['addi a1, a1, -2', 'sub a1, a1, t0']], 'is not a copy of the list'],
      [[['vsetvli t0, a1, e64', 'vsetvli t0, a1, e32'], ['addi a1, a1, -2', 'sub a1, a1, t0']], 'asks for numbers of fewer than 8 bytes'],
      [[['    .dword 0, 0, 0, 0, 0\n', '    .dword 3, 1, 4, 1, 5\n'], ['    vse64.v v1, (t2)\n', ''], ['addi a1, a1, -2', 'sub a1, a1, t0']], 'right for these numbers only'],
    ],
  },
  'vectors/use-vl': {
    example: {regs: {t0: 1}, status: 0},
    tries: [{change: [['li a0, 5', 'li a0, 3']], regs: {t0: 3}, status: 0}],
    fault: {status: 0, hint: 'moves `t1` on by a typed number of bytes'},
    right: [
      [['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4']],
      [['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t4, t1']],
      [['    addi t1, t1, 8  # 2 numbers', '    add t4, t3, t3\n    add t4, t4, t4\n    add t1, t1, t4']],
      USE_VL_LONG,
    ],
    passes: [[USE_VL_LONG, 'read and wrote past the list']],
    wrong: [
      [[['    addi t1, t1, 8  # 2 numbers', '    addi t1, t1, 16']], 'moves `t1` on by a typed number of bytes'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 3\n    add t1, t1, t4']], 'The first four numbers are doubled', 'A shift left by 2 places'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 1\n    add t1, t1, t4']], 'doubled twice, or not at all', 'A shift left by 2 places'],
      [[['    addi t1, t1, 8  # 2 numbers', '    add t1, t1, t3']], 'doubled twice, or not at all', 'A shift left by 2 places'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, a2, 2\n    add t1, t1, t4']], 'doubled twice, or not at all', 'A shift left by 2 places'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t3, t3, 2\n    add t1, t1, t3']], 'changed `t3` itself'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4'], ['e32', 'e64']], 'spilled into the next number'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4'], ['li a2, 7', 'li a2, 8']], 'right for a list of 7 only'],
      [[['    addi t1, t1, 8  # 2 numbers', '    slli t4, t3, 2\n    add t1, t1, t4'], ['    sub a2, a2, t3\n', '    addi a2, a2, -4\n']], 'start at the list, and stay inside it'],
    ],
  },
  'vectors/task': {
    fault: {status: 0, hint: 'ran more than 45 instructions'},
    right: [
      [[OLD, VEC]],
      [[OLD, VEC], ['    beq a0, x0, done\n', '']],
      [[OLD, VEC.replace('v3', 'v4').replace('v3', 'v4')]],
    ],
    wrong: [
      [[[OLD, vec({e: 'e64', load: 'vle64.v', store: 'vse64.v', shift: 3})]], 'the vector instructions work on numbers of 8'],
      [[[OLD, vec({e: 'e64'})]], 'the vector instructions work on numbers of 8'],
      [[[OLD, vec({shift: 3})]], 'The first four sums are right'],
      [[[OLD, vec({sub: '    addi a0, a0, -4\n'})]], 'takes a typed number from the count'],
      [[[OLD, VEC.replace('    add t3, t3, t4\n', '')]], 'the sum of the two numbers at the same place'],
      [[[OLD, '    li t6, 1\n' + VEC.replace('vsetvli t6, a0', 'vsetvli t6, t6')]], 'ran more than 45 instructions'],
      [[[OLD, VEC.replace('vadd.vv v3, v1, v2', 'vadd.vv v3, v1, v1')]], 'Each sum is twice a number of `first`'],
      [[[OLD, VEC.replace('vse32.v v3', 'vse32.v v1')]], 'holds the numbers of `first`'],
      [[[OLD, vec({load: 'vle64.v', store: 'vse64.v', shift: 3})]], 'but the loads and stores are for 8 bytes'],
      [[['    la t0, count\n    ld a0, 0(t0)', '    li a0, 7'], [OLD, VEC]], 'put 3 and 0 in `count`'],
      [[[OLD, VEC], ['    .word 0, 0, 0, 0, 0, 0, 0\n.text', '    .word 9, 7, 11, 10, 9, 12, 12\n.text'], ['    vse32.v v3, (t3)\n', '']], 'right for these numbers only'],
    ],
  },
  'vectors/price-rise': {
    fault: {status: 0, hint: 'The prices did not change'},
    right: [
      [['    # Add the rise here\n', '    vadd.vx v1, v1, t2\n']],
      [['    # Add the rise here\n', '    vadd.vx v2, v1, t2\n'], ['vse64.v v1, (t1)', 'vse64.v v2, (t1)']],
    ],
    wrong: [
      [[['    # Add the rise here\n', '    vadd.vv v1, v1, t2\n']], 'use `vadd.vx` instead'],
      [[['    # Add the rise here\n', '    vadd.vx v1, t2, v1\n']], 'and last a register for whole numbers'],
      [[['    # Add the rise here\n', '    vadd.vx v2, v1, t2\n']], 'The prices did not change'],
      [[['    vle64.v v1, (t1)\n    # Add the rise here\n', '    vadd.vx v1, v1, t2\n    vle64.v v1, (t1)\n']], 'between the load and the store'],
      [[['    # Add the rise here\n', '    vadd.vi v1, v1, 3\n']], 'right for a rise of 3 only'],
      [[['    # Add the rise here\n', '    vadd.vx v1, v1, t3\n']], 'add the rise in `t2`'],
      [[['    # Add the rise here\n', '    add v1, v1, t2\n']], 'is a vector register'],
      [[['    # Add the rise here\n', '    vadd.vx v1, v1, t2\n'], ['sub a0, a0, t3', 'addi a0, a0, -2']], 'Does the count in `a0` reach exactly 0'],
      [[['    # Add the rise here\n', '    vadd.vx v1, v1, t2\n'], ['li t2, 3', 'li t2, 4']], 'The rise is 3'],
    ],
  },
  // Chapter 19. ENDING is the last four lines of every program.
  'system-calls/system-call': {
    example: {regs: {a0: 0}, out: 'Hi\n', status: 0},
    tries: [{change: [['li a2, 3', 'li a2, 2']], out: 'Hi', status: 0}],
    fault: {regs: {s1: 1}, status: 0, hint: 'copied `a0` before Linux had answered'},
    right: [
      [[SC_BEFORE, SC_AFTER]],
      [[SC_BEFORE, '    ecall\n    add s1, a0, x0\n']],
      [[SC_BEFORE, '    ecall\n    mv t3, a0\n    mv s1, t3\n']],
      [[SC_BEFORE, '    ecall\n    addi s1, a0, 0\n']],
    ],
    wrong: [
      [[[SC_BEFORE, '    ecall\n']], 'nothing copied the answer'],
      [[[SC_BEFORE, '    ecall\n    mv s1, a7\n']], 'the number of the service write'],
      [[[SC_BEFORE, '    mv s1, a2\n    ecall\n']], 'This copies the number of bytes'],
      [[[SC_BEFORE, '    ecall\n    add s1, x0, a2\n']], 'This copies the number of bytes'],
      [[[SC_BEFORE, '    ecall\n    li s1, 6\n']], 'Do not type the answer'],
      [[[SC_BEFORE, '    ecall\n'], ['    li a7, 93\n    ecall\n', '    li a7, 93\n    ecall\n    mv s1, a0\n']], 'Does the `mv` run before the last lines'],
      [[[SC_BEFORE, '    ecall\n'], ['    li a0, 0\n', '    li a0, 0\n    mv s1, a0\n']], 'Does the `mv` run before the last lines'],
      [[['mv s1, a0', 'mv s1, a1']], 'does not hold the answer of write'],
      [[[SC_BEFORE, '    mv s1, a0  # keep the answer\n']], 'copied `a0` before Linux had answered', 'Put the `mv` line just after'],
    ],
  },
  'system-calls/refused': {
    example: {regs: {a0: 0}, out: '', status: 0},
    tries: [{change: [['li a0, 7', 'li a0, 1']], out: 'Hi\n', status: 0}],
    fault: {regs: {s1: 1}, status: 0, hint: 'Which numbers in `a0` mean that Linux said no'},
    right: [
      [[REF_CHECK, '    bge a0, x0, done']],
      [[REF_CHECK, '    blt a0, x0, no\n    j done\nno:']],
      [[REF_CHECK, '    bgez a0, done']],
      [[REF_CHECK, '    beq a0, a2, done']],
      [[REF_CHECK + '\n    li s1, 1  # Linux said no', '    slt s1, a0, x0']],
      [[REF_CHECK, '    blt x0, a0, done\n    beq x0, a0, done']],
    ],
    wrong: [
      [[[REF_CHECK, '    bne a0, x0, done']], 'Your branch looks for 0', 'Use a `bge`'],
      [[[REF_CHECK, '    blt a0, x0, done']], 'If Output shows Hi'],
      [[[REF_CHECK, '    bge a0, x0, done'], ['li a0, 1  # the output', 'li a0, 7  # the output']], 'Put the 1 back'],
      [[['li a0, 1  # the output', 'li a0, 2  # the output']], 'Put the 1 back'],
      [[[REF_CHECK, '    j done']], 'did not become 1'],
      [[['    li a0, 1  # the output\n', '    li t0, 1\n    mv a0, t0\n'], [REF_CHECK, '    li t2, 7\n    bne t0, t2, done']], 'did not become 1'],
      [[['    li a0, 1  # the output\n', '    li t0, 1\n    mv a0, t0\n'], [REF_CHECK, '    li t2, 3\n    blt t0, t2, done']], 'did not become 1'],
      [[['    li s1, 1  # Linux said no\n', '']], 'No line puts 1 in `s1` here any more'],
      [[[REF_CHECK, '    li t2, -9\n    bne a0, t2, done']], 'Any negative answer means no'],
      [[[REF_CHECK, '    addi t2, a0, 9\n    bne t2, x0, done']], 'Any negative answer means no'],
      [[[REF_CHECK, '    li t0, 3\n    beq a0, t0, done']], 'Only a negative answer means no'],
      [[[REF_CHECK, '    bgtz a0, done']], 'Only a negative answer means no'],
      [[[REF_CHECK, '    bgt a0, x0, done']], 'Only a negative answer means no'],
      [[[REF_CHECK, '    bgeu a0, x0, done']], 'compares without a sign'],
      [[[REF_CHECK, '    bnez a0, done']], 'Your branch looks for 0', 'Use a `bge`'],
      [[[REF_CHECK, '    bne x0, a0, done']], 'Your branch looks for 0', 'Use a `bge`'],
      [[[REF_CHECK, '    bge a0, x0, done'], ['li a2, 3', 'li a2, 2']], 'only when it holds 3 first'],
      [[[REF_CHECK, '    bge a0, x0, done'], ['    li s1, 0\n', '']], 'Your program works only if a register holds 0'],
    ],
  },
  'system-calls/linux-only': {
    example: {crash: true, help: 'a control register that a program may not use in user mode'},
    tries: [{change: [['    csrr t1, sstatus', '#    csrr t1, sstatus']], regs: {t0: 6, t1: 0}, status: 0}],
    fault: {crash: true, hint: 'In user mode no instruction may touch it', help: 'a control register that a program may not use in user mode'},
    right: [
      [[LO_KEEP, '    mv t3, t0  # keep t0'], [LO_BACK, '    mv t1, t3']],
      [[LO_KEEP, '    mv s1, t0'], [LO_BACK, '    mv t1, s1']],
      [[LO_KEEP, '    mv t1, t0'], [LO_BACK + '\n', '']],
      [[LO_KEEP, '    addi t4, t0, 0'], [LO_BACK, '    add t1, t4, x0']],
    ],
    wrong: [
      [[[LO_KEEP, '    mv t3, t0']], 'In user mode no instruction may touch it', 'Copy `t0` into `t3` here with a move'],
      [[[LO_BACK, '    mv t1, t3']], 'In user mode no instruction may touch it', 'Copy `t0` into `t3` here with a move'],
      [[[LO_KEEP, '    mv t3, t0'], [LO_BACK, '    mv t1, t0']], 'which is 3 and 3'],
      [[[LO_KEEP, '    mv t3, t0'], [LO_BACK + '\n', '']], 'so `t1` holds 0'],
      [[[LO_KEEP, '    mv t3, t0'], [LO_BACK, '    li t1, 300']], 'Do not type the 300'],
      [[[LO_KEEP, '    csrw fcsr, t0'], [LO_BACK, '    csrr t1, fcsr']], 'should end with 303'],
      [[[LO_KEEP, '    csrw sepc, t0'], [LO_BACK, '    csrr t1, sepc']], 'Which instruction did it stop at'],
      [[[LO_KEEP, '    mv t3, t0'], [LO_BACK, '    mv t1, t3'], ['    add t2, t0, t1', '    add t2, t0, t0']], 'which is 3 and 3'],
    ],
  },
  'system-calls/fresh-page': {
    example: {regs: {t2: 7, t3: 7}, status: 0},
    tries: [{change: [['    sd t2, 0(t0)', '    nop']], regs: {t2: 7, t3: 0}, status: 0}],
    fault: {crash: true, hint: 'How many bytes do 1000 numbers of 8 bytes need'},
    right: [
      [[FP_ROOM, 'table: .zero 8000']],
      [[FP_ROOM, 'table: .zero 8200']],
      [[FP_ROOM, 'table: .zero 16000']],
      [[FP_ROOM, 'table: .zero 8000 # 1000 numbers']],
    ],
    wrong: [
      [[[FP_ROOM, 'table: .zero 4800']], 'How many bytes do 1000 numbers', 'at least 8000'],
      [[[FP_ROOM, 'table: .zero 1000']], 'How many bytes do 1000 numbers', 'at least 8000'],
      [[[FP_ROOM, 'table: .zero 4200']], 'How many bytes do 1000 numbers', 'at least 8000'],
      [[['li t1, 1000', 'li t1, 2']], 'Put the 1000 back'],
      [[['li t1, 1000', 'li t1, 2'], [FP_ROOM, 'table: .zero 8000']], 'Put the 1000 back'],
      [[['    ld s1, -8(t0)\n', '    li s1, 1\n']], 'How many bytes do 1000 numbers', 'at least 8000'],
      [[[FP_ROOM, 'table: .zero 8000'], ['    ld s1, -8(t0)\n', '    ld s1, 0(t0)\n']], 'should end with 1'],
    ],
  },
  'system-calls/read-only': {
    example: {crash: true, out: ''},
    tries: [{change: [['    sb t1, 0(t0)', '#    sb t1, 0(t0)']], out: 'hi\n', status: 0}],
    fault: {crash: true, hint: 'which may only be read'},
    right: [
      [[RO_PART, '.data\nword']],
      [[RO_PART, '.section .data\nword']],
      [[RO_PART, '.data\n.byte 0\nword']],
    ],
    wrong: [
      [[['.section .rodata', '.dat']], 'A part of a program starts with a line'],
      [[[RO_PART, '.data\nword'], ['    sb t1, 0(t0)\n', '']], 'Output shows the word as it was'],
      [[['.section .rodata\n', '']], 'Look at the table Traps: which instruction gave the trap'],
      [[['.section .rodata', '.data'], ['    lbu t1, 0(t0)\n    addi t1, t1, -32\n', "    li t1, 'R'\n"]], 'Output did not follow'],
    ],
  },
  'system-calls/task': {
    fault: {status: 0, hint: 'no system call asks for write yet'},
    right: [
      [WH_DATA, [YOURS, WHISPER]],
      [WH_DATA, [YOURS, WHISPER.replace('    mv a1, t4\n    sub a2, t0, t4', '    sub a2, t0, t4\n    mv a1, t4')]],
      [WH_DATA, [YOURS, "li t5, 0\nloop:\n    add t6, t0, t5\n    lbu t1, 0(t6)\n    beq t1, x0, done\n    li t2, 65\n    blt t1, t2, next\n    li t2, 90\n    blt t2, t1, next\n    addi t1, t1, 32\n    sb t1, 0(t6)\nnext:\n    addi t5, t5, 1\n    j loop\ndone:\n    li a0, 1\n    mv a1, t0\n    mv a2, t5\n    li a7, " + WRITE + "\n    ecall\n    mv s1, a0"]],
      [WH_DATA, [YOURS, WHISPER.replace('addi t1, t1, 32', 'ori t1, t1, 32')]],
      [[TASK_PART, '.section .data\ntext'], [YOURS, WHISPER]],
    ],
    wrong: [
      [[[YOURS, WHISPER]], 'which the program may only read', 'Change the line above the text to `.data`'],
      [[WH_DATA, [YOURS, WHISPER.replace('    sub a2, t0, t4\n', '')]], 'Check the address in `a1` and the count'],
      [[WH_DATA, [YOURS, WHISPER.replace('    sub a2, t0, t4', '    sub a2, t0, t4\n    addi a2, a2, 1')]], 'a character too many'],
      [[WH_DATA, [YOURS, WHISPER.replace('    mv a1, t4', '    mv a1, t0')]], 'Output starts with the 0 at the end of the text'],
      [[WH_DATA, [YOURS, WHISPER.replace('    sub a2, t0, t4', '    li a2, 17')]], 'Count the characters, and do not type the number'],
      [[WH_DATA, [YOURS, WHISPER.replace('    bltu t1, t2, next\n', '')]], 'The space after the first word became @'],
      [[WH_DATA, [YOURS, WHISPER.replace('    bltu t3, t1, next\n', '')]], 'Output is not the text in small letters'],
      [[WH_DATA, [YOURS, WHISPER.replace("li t3, 'Z'", "li t3, 'Y'")]], 'tried the letters A and Z'],
      [[WH_DATA, [YOURS, "li a0, 1\n    mv a1, t0\n    li a2, 17\n    li a7, " + WRITE + "\n    ecall\n    mv s1, a0\n    " + WHISPER]], 'so no capital changed before the write'],
      [[WH_DATA, [YOURS, WHISPER.replace('    addi t0, t0, 1\n    j loop', '    j loop')]], 'The loop never ends'],
      [[WH_DATA, [YOURS, WHISPER.replace('    beq t1, x0, done\n', '')]], 'Look at the table Traps'],
      [[WH_DATA, [YOURS, WHISPER.replace('    li a7, ' + WRITE + '\n', '')]], 'Output is empty'],
      [[WH_DATA, [YOURS, WHISPER.replace('    li a0, 1\n', '')]], 'Does an `ecall` follow the lines that set up write'],
      [[WH_DATA, [YOURS, WHISPER.replace('\n    mv s1, a0', '')]], 'does not hold the answer of write'],
      [[WH_DATA, [YOURS, WHISPER.replace('    ecall\n    mv s1, a0', '    mv s1, a0\n    ecall')]], 'the number of the output'],
      [[WH_DATA, [YOURS, WHISPER.replace('mv s1, a0', 'mv s1, a2')]], 'This copies the number of bytes'],
      [[WH_DATA, [YOURS, WHISPER.replace('mv s1, a0', 'sub s1, t0, t4')]], 'Linux refused the write and answered -9'],
      [[WH_DATA, [YOURS, WHISPER.replace('mv s1, a0', 'li s1, 17')]], 'Output or `s1` is right for this text only'],
      [[WH_DATA, [YOURS, WHISPER.replace('    li a0, 1\n    mv a1, t4\n    sub a2, t0, t4\n    li a7, ' + WRITE + '\n    ecall\n    mv s1, a0', '    beq t4, t0, end\n    li a0, 1\n    mv a1, t4\n    li a2, 1\n    li a7, ' + WRITE + '\n    ecall\n    mv s1, a0\n    addi t4, t4, 1\n    j done\nend:')]], 'so the last write wrote 1 byte'],
      [[WH_DATA, [YOURS, WHISPER.replace('    li a0, 1\n', '    li a0, 2\n')]], 'only when it holds 1 first'],
    ],
  },
  'system-calls/more-practice': {
    fault: {status: 0, hint: 'Output is empty'},
    right: [
      [[YOURS, BACKWARDS]],
      [[YOURS, BACKWARDS.replace('    li a0, 1\n    mv a1, t1', '    mv a1, t1\n    li a0, 1')]],
      [[YOURS, "li t1, 0\nfind:\n    add t2, t0, t1\n    lbu t3, 0(t2)\n    beq t3, x0, back\n    addi t1, t1, 1\n    j find\nback:\n    blez t1, done\n    addi t1, t1, -1\n    li a0, 1\n    add a1, t0, t1\n    li a2, 1\n    li a7, " + WRITE + "\n    ecall\n    j back\ndone:"]],
    ],
    wrong: [
      [[[YOURS, 'mv t1, t0\nfind:\n    lbu t2, 0(t1)\n    beq t2, x0, turn\n    addi t1, t1, 1\n    j find\nturn:\n    sub a2, t1, t0\n    addi t1, t1, -1\n    mv t3, t0\nswap:\n    bgeu t3, t1, write\n    lbu t4, 0(t3)\n    lbu t5, 0(t1)\n    sb t5, 0(t3)\n    sb t4, 0(t1)\n    addi t3, t3, 1\n    addi t1, t1, -1\n    j swap\nwrite:\n    li a0, 1\n    mv a1, t0\n    li a7, ' + WRITE + '\n    ecall']], 'the text in memory changed'],
      [[[YOURS, BACKWARDS.replace('    beq t1, t0, done\n    addi t1, t1, -1\n', '    addi t1, t1, -1\n')]], 'go back by 1 in each round'],
      [[[YOURS, BACKWARDS.replace('back:\n    beq t1, t0, done\n    addi t1, t1, -1\n', 'back:\n    addi t1, t1, -1\n    beq t1, t0, done\n')]], 'does not end well'],
      [[[YOURS, BACKWARDS.replace('    li a2, 1\n', '')]], '1, in `a2` here', 'Set both before each system call'],
      [[[YOURS, BACKWARDS.replace('    li a0, 1\n', '')]], 'Output is empty', 'Set both before each system call'],
      [[[YOURS, BACKWARDS.replace('    li a2, 1\n', '    li a2, 2\n')]], 'more than one character for each write'],
      [[[YOURS, BACKWARDS.replace('    beq t1, t0, done\n    addi t1, t1, -1\n', '    beq t1, t0, done\n')]], 'go back by 1 in each round'],
      [[[YOURS, BACKWARDS.replace('back:\n    beq t1, t0, done\n    addi t1, t1, -1\n', 'back:\n').replace('    ecall\n    j back', '    ecall\n    beq t1, t0, done\n    addi t1, t1, -1\n    j back')]], 'the 0 at the end of the text too'],
    ],
  },

  'vectors/vector-total': {
    fault: {regs: {a1: 16}, status: 0, hint: 'starts the total again'},
    right: [
      [['loop:\n    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\n', '    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\nloop:\n    vsetvli t3, a0, e64\n']],
      [['loop:\n    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\n', '    li t5, 1\n    vsetvli t5, t5, e64\n    vmv.s.x v2, x0\nloop:\n    vsetvli t3, a0, e64\n']],
      TOTAL_EARLY,
      TOTAL_NONE,
    ],
    passes: [[TOTAL_EARLY, 'runs before any `vsetvli`'], [TOTAL_NONE, 'happened to hold 0 at the start']],
    wrong: [
      [[['vredsum.vs v2, v1, v2', 'vredsum.vs v2, v1, v1']], 'should hold the total of the whole list'],
      [[['vmv.x.s a1, v2', 'vmv.x.s a1, v1']], 'reads place 0 of `v1`'],
      [[['    vmv.x.s a1, v2\n', '']], 'still after the loop'],
      [[['vredsum.vs v2, v1, v2', 'vredsum.vs v2, v2, v1']], 'starts the total again', 'Put 0 in `v2` once'],
      [[['    vmv.s.x v2, x0\n', ''], ['    vmv.x.s a1, v2\n', '    vmv.x.s a1, v2\n    li a1, 70\n']], 'right for this list only'],
      [[['loop:\n    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\n', '    vsetvli t3, a0, e64\n    vmv.s.x v2, x0\nloop:\n    vsetvli t3, a0, e64\n'], ['sub a0, a0, t3', 'addi a0, a0, -2']], 'Does the count in `a0` reach exactly 0'],
    ],
  },

  'bare-metal/no-linux': {
    example: {out: 'H', status: 0},
    tries: [{change: [['li t1, 72', 'li t1, 105']], out: 'i', status: 0}],
    fault: {out: 'O', status: 0, phase: 'output', hint: 'one byte after the port'},
    right: [[['sb t1, 1(t0)', 'sb t1, 0(t0)']], [['    sb t1, 1(t0)', '    addi t0, t0, 0\n    sb t1, 0(t0)']]],
    wrong: [
      [[['sb t1, 1(t0)', 'sb t1, 2(t0)']], 'Compare the two stores'],
      [[['li t1, 75\n    sb t1, 1(t0)', 'li t1, 75\n    sb t0, 0(t0)']], 'Compare the two stores'],
      [[['    li t1, 75\n', '']], 'one byte after the port', 'Store the K at'],
    ],
  },
  'bare-metal/placement': {
    example: {regs: {t0: 0x80000000}, out: 'A', status: 0},
    tries: [{change: [['. = 0x80000000;', '. = 0x80001000;']], regs: {t0: 0x80001000}, out: 'A', status: 0}],
    fault: {build: true, hint: 'is at 0x10000'},
    right: [[['  . = 0x10000;', '  . = 0x80001000;']], [['  . = 0x10000;', '  . = 0x80000000 + 0x1000;']]],
    wrong: [
      [[['  . = 0x10000;', '  . = 0x80000000;']], 'two parts overlap'],
      [[['  . = 0x10000;', '  . = 0x90000000;']], 'still outside the memory'],
      [[['  . = 0x10000;', '  . = 0x80002000;']], 'not at 0x80001000'],
      [[['  . = 0x10000;\n', '']], 'not at 0x80001000'],
      [[['  . = 0x10000;', '  . = 0x80001000']], 'cannot be read now'],
    ],
  },
  'bare-metal/own-stack': {
    example: {crash: true},
    tries: [{change: [['_start:\n', '_start:\n    la sp, stack_top\n']], out: 'S', status: 0}],
    fault: {crash: true, hint: 'first store to the stack'},
    right: [[['_start:\n    li a0, 85', '_start:\n    la sp, stack_top\n    li a0, 85']], [['    li a0, 85\n    call say', '    li a0, 85\n    la sp, stack_top\n    call say']]],
    wrong: [
      [[['_start:\n    li a0, 85', '    la sp, stack_top\n_start:\n    li a0, 85']], 'comes before `_start`'],
      [[['_start:\n    li a0, 85', '_start:\n    li sp, 0x100\n    li a0, 85']], 'inside the memory'],
      [[['_start:\n    li a0, 85', '_start:\n    li a0, 85\n    li t0, 0x4000\n']], 'first store to the stack', 'let an `la` line'],
    ],
  },
  'bare-metal/wait-port': {
    example: {out: 'Hy', status: 0},
    tries: [{change: [['    li t1, 121\n    sb', '    li t1, 121\n' + WAIT4 + '    sb']], out: 'Hey', status: 0}],
    fault: {phase: 'output', status: 0, hint: 'Before the store'},
    // Waiting after each store waits before the next one. Bit 6 (all sent) is a stricter wait.
    right: [[['    sb t1, 0(t0)\n    addi a0', WAIT4 + '    sb t1, 0(t0)\n    addi a0']], [['next:\n', 'next:\n' + WAIT4]],
      [['    sb t1, 0(t0)\n    addi a0', '    sb t1, 0(t0)\n' + WAIT4 + '    addi a0']], [['    sb t1, 0(t0)\n    addi a0', WAIT4.replace('0x20', '0x40') + '    sb t1, 0(t0)\n    addi a0']]],
    wrong: [
      [[['    sb t1, 0(t0)\n    addi a0', WAIT4.replace('beq t2, x0, wait', 'bne t2, x0, wait') + '    sb t1, 0(t0)\n    addi a0']], 'only while bit 5 is 0'],
    ],
  },
  'bare-metal/clear-bss': {
    example: {status: 0},
    tries: [{change: [['    ld t1, 0(t0)\n', '    sd x0, 0(t0)\n    ld t1, 0(t0)\n']], regs: {t1: 1}, status: 0}],
    fault: {phase: 'memory', status: 0, hint: 'a fixed number of bytes'},
    right: [[['    addi t1, t0, 8\n', '    la t1, bss_end\n']], BSS16],
    passes: [[BSS16, 'stays right when']],
    wrong: [
      [[['    addi t1, t0, 8\n', '    addi t1, t0, 4\n']], 'a fixed number of bytes', 'put the address of `bss_end`'],
      [[['    addi t1, t0, 8\n', '    la t1, bss_end\n'], ['    addi t0, t0, 8\n    j clear', '    j clear']], 'does not end now'],
      [[['    addi t1, t0, 8\n', '    la t1, bss_end\n'], ['sd x0, 0(t0)', 'sd x0, 8(t0)']], 'Does the loop clear every byte'],
    ],
  },
  'bare-metal/task': {
    fault: {crash: true, hint: 'Nothing has set up a stack'},
    right: [[BARE_START, BARE_WAIT, BARE_COUNT]],
    wrong: [
      [[BARE_WAIT, BARE_COUNT], 'Nothing has set up a stack', 'With `la` the start code'],
      [[['    # Start code here\n', '    la sp, stack_top\n'], BARE_WAIT, BARE_COUNT], 'a number that nobody chose'],
      [[BARE_START, BARE_COUNT], 'Bytes of the text are lost', 'Put the four lines of the wait'],
      [[BARE_START, BARE_WAIT], 'does not count it'],
    ],
  },
  'bare-metal/more-practice': {
    fault: {phase: 'output', status: 0, hint: 'Output is not right yet'},
    right: [[DIGITS]],
    wrong: [
      [[[DIGITS[0], DIGITS[1].replace('    li s1, 100\n    blt s0, s1, tens\n', '    li s1, 100\n')]], 'zeros in front'],
      [[[DIGITS[0], DIGITS[1].replace('    sd ra, 0(sp)\n', '')]], 'fault'],
    ],
  },
  'threads/lost-update': {
    example: {memory: {count: [1]}, threads: [{t1: 1}, {t1: 1}]},
    tries: [],
    fault: {status: 0, hint: 'Both threads count in the first number'},
    right: [
      [['    la t0, counts\n', '    la t0, counts\n    add t0, t0, a0\n']],
      [['    la t0, counts\n', '    la t1, counts\n    add t0, t1, a0\n']],
      [['    la t0, counts\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    la t0, counts\n    add t0, t0, a0\n    li t1, 1\n    amoadd.d x0, t1, (t0)\n']],
    ],
    wrong: [
      [[['    ld t1, 0(t0)\n', '    ld t1, 0(t0)\n    add t0, t0, a0\n']], 'Each thread loads the first number'],
      [[['    sd t1, 0(t0)\n', '    add t0, t0, a0\n    sd t1, 0(t0)\n']], 'Each thread loads the first number'],
      [[['    la t0, counts\n', '    la t0, counts\n    addi t0, t0, 8\n']], 'Both threads count in the second number'],
      [[['    la t0, counts\n', '    la t0, counts\n    add t0, t0, a0\n    add t0, t0, a0\n']], 'Thread B did not count in the second number'],
      [[['    addi t1, t1, 1\n', '    addi t1, t1, 2\n']], 'are not 1 and 1'],
      [[['    addi t1, t1, 1\n', '']], 'without adding 1'],
    ],
  },
  'threads/retry': {
    example: {memory: {count: [2]}, threads: [{t2: 0}, {t2: 0}]},
    tries: [{change: [['    bne t2, x0, again', '#    bne t2, x0, again']], memory: {count: [1]}, threads: [{t2: 0}, {t2: 1}]}],
    fault: {phase: 'endless', hint: 'A thread tries again for ever'},
    right: [
      [['    lr.d t1, (t0)\nagain:\n', 'again:\n    lr.d t1, (t0)\n']],
      [['    la t0, total\n    lr.d t1, (t0)\nagain:\n', 'again:\n    la t0, total\n    lr.d t1, (t0)\n']],
      [['    lr.d t1, (t0)\nagain:\n    addi t1, t1, 5\n    sc.d t3, t1, (t0)\n    bne t3, x0, again\n', '    li t1, 5\n    amoadd.d x0, t1, (t0)\n']],
    ],
    wrong: [
      [[['    bne t3, x0, again\n', '']], 'Only one add of 5 counts'],
      [[['    lr.d t1, (t0)\nagain:\n', 'again:\n    ld t1, 0(t0)\n'], ['    sc.d t3, t1, (t0)\n    bne t3, x0, again\n', '    sd t1, 0(t0)\n']], 'Only one add of 5 counts'],
      [[['    lr.d t1, (t0)\nagain:\n', 'again:\n    ld t1, 0(t0)\n']], 'A thread tries again for ever', 'Put the label `again`'],
      [[['    addi t1, t1, 5\n', '    addi t1, t1, 10\n']], 'tries again for ever', 'Put the label'],
    ],
  },
  'threads/amo-add': {
    example: {memory: {count: [2]}, threads: [{t2: 0}, {t2: 1}]},
    tries: [{change: [['    li t1, 1\n', '    li t1, 10\n']], memory: {count: [20]}, threads: [{t2: 0}, {t2: 10}]}],
    fault: {status: 0, hint: 'One update was lost'},
    right: [
      [['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    amoadd.d t1, a0, (t0)\n']],
      [['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    amoadd.d x0, a0, (t0)\n']],
      [['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    amoadd.d t1, a0, 0(t0)\n']],
      [['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', 'again:\n    lr.d t1, (t0)\n    add t1, t1, a0\n    sc.d t2, t1, (t0)\n    bne t2, x0, again\n']],
    ],
    wrong: [
      [[['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d t2, t1, (t0)\n']], 'Each thread added 1'],
      [[['    add t1, t1, a0\n', '    amoadd.d t1, a0, (t0)\n']], 'One update was lost'],
      [[['    add t1, t1, a0\n', '    addi t1, t1, 42\n']], 'can still be split by the other thread'],
      [[['    ld t1, 0(t0)\n    add t1, t1, a0\n    sd t1, 0(t0)\n', '    amoadd.d t1, a0, 8(t0)\n']], 'takes three registers'],
      [[['    ld t1, 0(t0)\n', '    amoadd.d t1, a0, (t0)\n']], 'Is any load or store'],
    ],
  },
  'threads/lock': {
    example: {memory: {lock: [1], count: [0]}, threads: [{t2: 0, t4: 0}, {t2: 1, t4: 0}]},
    tries: [{change: [['    amoswap.d.rl x0, x0, (t0)\n', '#    amoswap.d.rl x0, x0, (t0)\n']], memory: {lock: [1], count: [0]}, threads: [{t2: 0, t4: 0}, {t2: 1, t4: 0}]}],
    fault: {status: 0, hint: 'One update was lost'},
    right: [
      [['    ld t4, 0(t3)\n    li t1, 1\n', '    li t1, 1\n'], ['    bne t2, x0, wait\n', '    bne t2, x0, wait\n    ld t4, 0(t3)\n']],
      [['    add t4, t4, a0\n', '    ld t4, 0(t3)\n    add t4, t4, a0\n']],
      [['    la t3, total\n    ld t4, 0(t3)\n    li t1, 1\n', '    li t1, 1\n'], ['    bne t2, x0, wait\n', '    bne t2, x0, wait\n    la t3, total\n    ld t4, 0(t3)\n']],
    ],
    wrong: [
      [[['    amoswap.d.rl x0, x0, (t0)\n', '']], 'waits at the lock for ever'],
      [[['    ld t4, 0(t3)\n    li t1, 1\n', '    li t1, 1\n'], ['    add t4, t4, a0\n', '    ld t4, 0(t3)\n    add t4, t4, a0\n'], ['    amoswap.d.rl x0, x0, (t0)\n', '']], 'waits at the lock for ever'],
    ],
  },
  'threads/task': {
    fault: {status: 0, hint: 'Updates were lost'},
    right: [
      [['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d x0, t1, (t0)\n']],
      [['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d t2, t1, (t0)\n']],
      [['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', 'try:\n    lr.d t1, (t0)\n    addi t1, t1, 1\n    sc.d t2, t1, (t0)\n    bne t2, x0, try\n']],
      [['next:\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', 'next:\n    lr.d t1, (t0)\n    addi t1, t1, 1\n    sc.d t2, t1, (t0)\n    bne t2, x0, next\n']],
      [['    la t0, visitors\n', '    la t0, visitors\n    amoadd.d x0, a0, (t0)\n    j done\n'], ['    bne a0, x0, next\n', '    bne a0, x0, next\ndone:\n']],
    ],
    wrong: [
      [[['next:\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', 'next:\n    lr.d t1, (t0)\n    addi t1, t1, 1\n    sc.d t2, t1, (t0)\n']], 'Some visitors got lost'],
      [[['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d x0, t1, 8(t0)\n']], 'takes three registers'],
      [[['next:\n    ld t1, 0(t0)\n', 'next:\n    lr.d t1, 8(t0)\n']], 'takes two registers'],
      [[['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    amoadd.d x0, 1, (t0)\n']], 'adds a register, not a number'],
      [[['    addi t1, t1, 1\n', '    addi t1, t1, 0\n']], 'still holds 0'],
      [[['    addi a0, a0, -1\n', '']], 'did not end'],
      [[['    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n', '    li t1, 1\n    amoadd.d x0, t1, (t0)\n'], ['    la t0, visitors\n', '    la t0, visitors\n    sd x0, 0(t0)\n']], 'right only when `visitors` starts at 0'],
    ],
  },
  'threads/best-score': {
    fault: {phase: 'turns', hint: 'right in one order of turns'},
    right: [
      [['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    amomax.d x0, a0, (t0)\n']],
      [['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    amomax.d t1, a0, (t0)\n']],
      [['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', 'again:\n    lr.d t1, (t0)\n    bge t1, a0, done\n    sc.d t2, a0, (t0)\n    bne t2, x0, again\n']],
    ],
    wrong: [
      [[['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    amomax.d x0, a0, 8(t0)\n']], 'takes three registers'],
      [[['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    amoswap.d.aq x0, a0, (t0)\n']], 'right for these numbers only'],
      [[['    ld t1, 0(t0)\n    bge t1, a0, done\n    sd a0, 0(t0)\n', '    li t1, 85\n    sd t1, 0(t0)\n']], 'right for these numbers only'],
    ],
  },
  'threads/give-back': {
    fault: {phase: 'endless', hint: 'it never gave the lock back'},
    passes: [[PLAIN_FREE, 'use `amoswap.d.rl` on a real processor']],
    right: [
      PLAIN_FREE,
      [['    sd t4, 0(t3)\n', '    sd t4, 0(t3)\n    amoswap.d.rl x0, x0, (t0)\n']],
      [['    sd t4, 0(t3)\n', '    sd t4, 0(t3)\n    amoswap.d.rl t2, x0, (t0)\n']],
    ],
    wrong: [
      [[['    ld t4, 0(t3)\n', '    amoswap.d.rl x0, x0, (t0)\n    ld t4, 0(t3)\n']], 'right in one order of turns'],
      [[['    sd t4, 0(t3)\n', '    sd t4, 0(t3)\n    amoswap.d.rl x0, t1, (t0)\n']], 'puts the 1 from `t1`'],
      [[['    add t4, t4, a0\n', '    add t4, t4, a0\n    amoswap.d.rl x0, x0, (t0)\n']], 'given back before the store'],
    ],
  },
  'memory-order/store-buffer': {
    example: {memory: {data: [42]}, threads: [{t3: 42}, {t3: 0}]},
    tries: [],
    fault: {status: 0, hint: 'Thread B copied 0'},
    right: [
      [['    la t2, price\n    ld t3, 0(t2)\n', '    la t2, price\nwait:\n    ld t3, 0(t2)\n    beq t3, x0, wait\n']],
      [['reader:\n    la t2, price\n    ld t3, 0(t2)\n', 'reader:\n    la t2, price\n    ld t3, 0(t2)\n    beq t3, x0, reader\n']],
    ],
    wrong: [
      [[['    ld t3, 0(t2)\n', 'wait:\n    ld t3, 0(t2)\n    bne t3, x0, wait\n']], 'Thread B copied 0', 'Put a label'],
      [[['    ld t3, 0(t2)\n', '    ld t3, 0(t2)\nwait:\n    beq t3, x0, wait\n']], 'waits for ever'],
      [[['    ld t3, 0(t2)\n', '    li t3, 25\n']], 'right for this price only'],
    ],
  },
  'memory-order/flag': {
    example: {memory: {data: [42], flag: [1]}, threads: [{}, {t3: 1, t4: 0}]},
    tries: [],
    fault: {phase: 'turns', hint: 'There the store to `ready` reached memory before the temperature'},
    right: [
      [['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence w, w\n    li t1, 1\n']],
      [['    li t1, 1\n    sd t1, 8(t0)  # ready\n', '    li t1, 1\n    fence w, w\n    sd t1, 8(t0)  # ready\n']],
      [['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence rw, rw\n    li t1, 1\n']],
      [['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence\n    li t1, 1\n']],
      [['    sd t1, 0(t0)\n', '    amoswap.d.aqrl x0, t1, (t0)\n']],
      [['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence w, w\n    li t1, 1\n'], ['    fence r, r\n', '    fence\n']],
    ],
    wrong: [
      [[['    sd t1, 0(t0)\n', '    fence w, w\n    sd t1, 0(t0)\n']], 'Does the fence stand between'],
      [[['    ld t4, 0(t0)\n', '    li t4, 21\n']], 'right for this temperature only'],
      [[['    sd t1, 0(t0)\n', '    amoswap.d.rl x0, t1, (t0)\n']], 'only because this page'],
      [[['    sd t1, 0(t0)\n', '    amoswap.d.rl x0, t1, (t0)\n'], ['    sd t1, 8(t0)  # ready\n', '    addi t2, t0, 8\n    amoswap.d x0, t1, (t2)\n']], 'only because this page'],
      [[['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence w, w\n    li t1, 1\n'], ['    fence r, r\n    ld t4, 0(t0)\n', '    ld t4, 0(t0)\n    fence r, r\n']], 'right after its wait'],
      [[['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence r, r\n    li t1, 1\n']], 'only because this page'],
      [[['    li t1, 1\n    sd t1, 8(t0)  # ready\n', '    li t1, 1\n    addi t2, t0, 8\n    amoswap.d.aq x0, t1, (t2)\n']], 'only because this page'],
      [[['    sd t1, 0(t0)\n    li t1, 1\n', '    sd t1, 0(t0)\n    fence w, w\n    li t1, 1\n'], ['    fence r, r\n', '    fence w, w\n']], 'keep its fence with r, r'],
      [[['    sd t1, 8(t0)  # ready\n', '']], 'waits for ever'],
    ],
  },
  'memory-order/one-place': {
    example: {memory: {x: [2]}, threads: [{}, {t3: 2, t4: 2}]},
    tries: [{change: [['    sd a2, 0(t0)\n', '    sd a2, 8(t0)\n']], memory: {x: [1]}, threads: [{}, {t3: 0, t4: 0}]}],
    fault: {phase: 'endless', hint: 'It loads `stage` once, before its loop'},
    right: [
      [['    ld t3, 0(t0)\nwait:\n', 'wait:\n    ld t3, 0(t0)\n']],
      [['    ld t3, 0(t0)\nwait:\n    bne t3, t5, wait\n', 'wait:\n    ld t3, 0(t0)\n    bne t3, t5, wait\n    fence r, r\n']],
    ],
    wrong: [
      [[['    ld t3, 0(t0)\nwait:\n    bne t3, t5, wait\n', '    ld t3, 0(t0)\n']], 'not 2'],
      [[['    ld t3, 0(t0)\nwait:\n', '    li t3, 2\nwait:\n']], 'right for this number only'],
      [[['    ld t3, 0(t0)\nwait:\n    bne t3, t5, wait\n', 'wait:\n    ld t3, 0(t0)\n    beq t3, x0, wait\n']], 'right in one order'],
    ],
  },
  'memory-order/task': {
    fault: {phase: 'turns', hint: 'There the store to `ready` reached memory before the width or the height'},
    right: [
      [['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence w, w\n']],
      [['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence\n']],
      [['    sd t2, 8(t0)\n', '    addi t3, t0, 8\n    amoswap.d.aqrl x0, t2, (t3)\n']],
      [['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence w, w\n'], ['    beq t3, x0, wait\n', '    beqz t3, wait\n']],
      [['    sd t2, 8(t0)\n    li t1, 1\n', '    sd t2, 8(t0)\n    li t1, 1\n    fence w, w\n']],
      [['    sd t2, 8(t0)\n    li t1, 1\n    sd t1, 16(t0)  # ready\n', '    sd t2, 8(t0)\n    li t1, 1\n    addi t3, t0, 16\n    amoswap.d.rl x0, t1, (t3)\n']],
    ],
    wrong: [
      [[['    sd t1, 0(t0)\n', '    sd t1, 0(t0)\n    fence w, w\n']], 'can still pass the store of the width'],
      [[['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence r, w\n']], 'only because this page'],
      [[['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence w, w\n'], ['    fence r, r\n', '']], 'keep its fence with r, r'],
      [[['    mul t1, t1, t2\n', '    li t1, 24\n']], 'right for this box only'],
      [[['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence r, r\n']], 'only because this page'],
      [[['    sd t1, 16(t0)  # ready\n', '    addi t3, t0, 16\n    amoswap.d.aq x0, t1, (t3)\n']], 'only because this page'],
      [[['    sd t2, 8(t0)\n', '    addi t3, t0, 8\n    amoswap.d.rl x0, t2, (t3)\n']], 'only because this page'],
      [[['    sd t2, 8(t0)\n', '    addi t3, t0, 8\n    amoswap.d.rl x0, t2, (t3)\n'], ['    sd t1, 16(t0)  # ready\n', '    addi t3, t0, 16\n    amoor.d x0, t1, (t3)\n']], 'only because this page'],
      [[['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    fence w, w\n'], ['    fence r, r\n    ld t1, 0(t0)\n', '    ld t1, 0(t0)\n    fence r, r\n']], 'right after its wait'],
      [[['    sd t2, 8(t0)\n', '    sd t2, 8(t0)\n    amoadd.d x0, x0, (t0)\n']], 'only because this page'],
      [[['    sd t1, 16(t0)  # ready\n', '']], 'waits for ever'],
    ],
  },
  'memory-order/release-flag': {
    fault: {phase: 'turns', hint: 'There the store to `done` reached memory before the score'},
    right: [
      [['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d.rl x0, t1, (t2)\n']],
      [['    li t1, 1\n    sd t1, 8(t0)  # done\n', '    li t1, 1\n    la t2, done\n    amoswap.d.rl t3, t1, (t2)\n']],
    ],
    wrong: [
      [[['    sd t1, 8(t0)  # done\n', '    fence w, w\n    sd t1, 8(t0)  # done\n']], 'Take the fence out'],
      [[['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d x0, t1, (t2)\n']], 'only when the flag itself'],
      [[['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d.aq x0, t1, (t2)\n']], 'only when the flag itself'],
      [[['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    sd x0, 0(t2)\n    amoadd.d x0, t1, (t2)\n']], 'only when the flag itself'],
      [[['    sd t1, 8(t0)  # done\n', '    fence.tso\n    sd t1, 8(t0)\n']], 'Take the fence out'],
      [[['    sd t1, 0(t0)\n', '    amoswap.d.rl x0, t1, (t0)\n']], 'only when the flag itself'],
      [[['    sd t1, 0(t0)\n', '    amoswap.d.rl x0, t1, (t0)\n'], ['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d x0, t1, (t2)\n']], 'only when the flag itself'],
      [[['    sd t1, 8(t0)  # done\n', '    addi t2, t0, 8\n    amoswap.d.rl x0, t1, (t2)\n'], ['    beq t3, x0, wait\n', '']], 'Does thread B still wait'],
      [[['    sd t1, 8(t0)  # done\n', '    amoswap.d.rl x0, t1, 8(t0)\n']], 'takes three registers'],
    ],
  },
  'memory-order/plain-release': {
    fault: {phase: 'turns', hint: 'the free lock reached memory before the store of `total`'},
    passes: [[FENCE_FREE, 'A fence before the plain'], [FENCE_WW, 'A fence before the plain'], [FENCE_PLAIN, 'A fence before the plain']],
    right: [
      FENCE_FREE,
      FENCE_WW,
      FENCE_LEFT,
      [['    sd x0, 0(t0)  # free the lock\n', '    amoswap.d.rl x0, x0, (t0)\n']],
      FENCE_PLAIN,
    ],
    wrong: [
      [[['    sd x0, 0(t0)  # free the lock\n', '']], 'waits at the lock for ever'],
      [[['    sd x0, 0(t0)  # free the lock\n', '    amoswap.d.rl x0, t1, (t0)\n']], 'waits at the lock for ever'],
      [[['    sd x0, 0(t0)  # free the lock\n', '    amoswap.d.aq x0, x0, (t0)\n']], 'must stay before the free lock'],
      [[['    sd x0, 0(t0)  # free the lock\n', '    fence r, r\n    sd x0, 0(t0)\n']], 'must stay before the free lock'],
      [[['    sd x0, 0(t0)  # free the lock\n', '    amoswap.d x0, x0, (t0)\n']], 'must stay before the free lock'],
      [[['    sd x0, 0(t0)  # free the lock\n', '    fence r, w\n    sd x0, 0(t0)\n']], 'must stay before the free lock'],
      [[['    sd t4, 0(t3)\n', '    amoswap.d.rl x0, t4, (t3)\n']], 'must stay before the free lock'],
    ],
  },
  'interrupts/read-clock': {
    example: {regs: {t1: 0, t2: 12}, status: 0},
    tries: [{change: [['li t3, 100', 'li t3, 400']], regs: {t1: 0, t2: 50}, status: 0}],
    fault: {phase: 'endless', hint: 'Put the label on the load'},
    right: [[['    ld a4, 0(a2)\ncheck:\n', 'check:\n    ld a4, 0(a2)\n']], [['check:\n    bge a4, a3, done\n', 'check:\n    ld a4, 0(a2)\n    bgeu a4, a3, done\n']],
      [['    ld a4, 0(a2)\ncheck:\n', 'check:\n    lw a4, 0(a2)\n']]],
    wrong: [
      [[['    ld a4, 0(a2)\ncheck:\n', 'check:\n    ld a4, 0(a2)\n'], ['bge a4, a3, done', 'blt a4, a3, done']], 'is not 50'],
      [[['    ld a4, 0(a2)\ncheck:\n', 'check:\n    ld a4, 0(a2)\n'], ['li a2, 0x0200bff8', 'li a2, 0x0200bff0']], 'load `mtime` again in each round'],
      [[['    ld a4, 0(a2)\ncheck:\n', 'check:\n    lb a4, 0(a2)\n']], 'only 1 or 2 of its bytes'],
      [[['bge a4, a3, done', 'beq a4, a3, done']], 'Put the label on the load', 'Move the label'],
      // The block of step 3, copied as it is: it waits with other registers.
      [[['    ld a4, 0(a2)\ncheck:\n    bge a4, a3, done\n    j check\n', 'wait:\n    ld t1, 0(t0)\n    blt t1, t2, wait\n']], 'nothing handles a fault here'],
    ],
  },
  'interrupts/trap-handler': {
    example: {endless: true},
    tries: [{change: [['    mret\n', MEPC4 + '    mret\n']], regs: {a0: 2}, status: 0}],
    fault: {phase: 'endless', hint: 'jumps to the handler again'},
    right: [[['    mret\n', MEPC4T1 + '    mret\n']], [['handler:\n', 'handler:\n' + MEPC4.replace(/t0/g, 't2')]]],
    wrong: [
      // The three lines of step 3, as they are: they change `t0`, which the main program needs.
      [[['    mret\n', MEPC4 + '    mret\n']], 'into `t0` as well'],
      [[['    mret\n', MEPC4T1.replace('4', '8') + '    mret\n']], 'exactly 4'],
      [[['    mret\n', MEPC4T1.replace('4', '2') + '    mret\n']], 'exactly 4'],
      [[['    mret\n', '    csrr t1, mepc\n    addi t1, t1, 4\n    mret\n']], 'jumps to the handler again', 'Write it back'],
    ],
  },
  'interrupts/timer-interrupt': {
    example: {regs: {a1: '-9223372036854775801'}, status: 0},
    tries: [{change: [['    li t0, 8\n    csrs mstatus, t0\n', '']], endless: true}],
    fault: {phase: 'endless', hint: 'but not the one that lets any interrupt come'},
    right: [[['    csrs mie, t0\n    csrs mstatus, t0\n', '    csrs mie, t0\n    li t0, 8\n    csrs mstatus, t0\n']], [['    la t0, handler\n', '    li t1, 8\n    csrs mstatus, t1\n    la t0, handler\n']]],
    wrong: [
      [[['    csrs mie, t0\n    csrs mstatus, t0\n', '    csrs mie, t0\n    li t0, 3\n    csrs mstatus, t0\n']], 'but not the one that lets any interrupt come', 'Bit 3 has the number 8'],
      [[['    csrs mie, t0\n    csrs mstatus, t0\n', '    csrs mie, t0\n']], 'Which register holds it', 'set bit 3 of'],
      // Bit 3 of both registers: interrupts may come, but the timer's may not.
      [[['    li t0, 0x80\n    csrs mie, t0\n', '    li t0, 8\n    csrs mie, t0\n']], 'with 0x80 and 8'],
      [[['    csrs mie, t0\n    csrs mstatus, t0\n', '    csrs mstatus, t0\n']], 'but not the one that lets any interrupt come', 'Bit 3 has the number 8'],
    ],
  },
  'interrupts/next-tick': {
    example: {endless: true},
    tries: [{change: [['    mret\n', NEXT4 + '    mret\n']], regs: {a0: 3}, status: 0}],
    fault: {phase: 'endless', hint: 'stays where it was'},
    right: [[['    mret\n', NEXT4.replace('addi t1, t1, 10', 'add t1, t1, s0') + '    mret\n']],
      [['    mret\n', '    li t0, 0x0200bff8\n    ld t1, 0(t0)\n    add t1, t1, s0\n    li t0, 0x02004000\n    sd t1, 0(t0)\n    mret\n']]],
    wrong: [
      [[['    mret\n', NEXT4 + '    mret\n']], 'add `s0` to `mtimecmp`'],
      [[['    mret\n', NEXT4.replace('addi t1, t1, 10', 'add t1, t1, t2') + '    mret\n']], 'not 3 times the period'],
      [[['    mret\n', NEXT4.replace('    sd t1, 0(t0)\n', '') + '    mret\n']], 'stays where it was', 'add `s0` to it'],
    ],
  },
  'interrupts/save-registers': {
    example: {regs: {t0: 0x2004000}, status: 0},
    tries: [{change: [['li t2, 200', 'li t2, 50']], regs: {t0: 50}, status: 0}],
    fault: {phase: 'endless', hint: 'leaves its own number in `t3`'},
    right: [[SAVE, LOAD], [SAVE, LOAD, ['    la sp, stack_top\n', '    li sp, 0x80100000\n']], [SAVE, ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t2, 0(sp)\n    ld t3, 8(sp)\n    addi sp, sp, 16\n    mret\n']],
      [['handler:\n    addi a2', 'handler:\n    addi sp, sp, -16\n    sd t3, 0(sp)\n    sd t2, 8(sp)\n    addi a2'], ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t3, 0(sp)\n    ld t2, 8(sp)\n    addi sp, sp, 16\n    mret\n']]],
    wrong: [
      [[['handler:\n    addi a2', 'handler:\n    addi sp, sp, -16\n    sd t3, 0(sp)\n    addi a2'], ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t3, 0(sp)\n    addi sp, sp, 16\n    mret\n']], 'its own number in `t2`'],
      [[['handler:\n    addi a2', 'handler:\n    addi sp, sp, -16\n    sd t2, 8(sp)\n    addi a2'], ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t2, 8(sp)\n    addi sp, sp, 16\n    mret\n']], 'leaves its own number in `t3`'],
      [[SAVE], 'load `t3` back'],
      [[SAVE, ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t3, 8(sp)\n    addi sp, sp, 16\n    mret\n']], 'does not load it back'],
      [[SAVE, LOAD, ['    la sp, stack_top\n', '']], 'no line points `sp` at the stack'],
      // Without the stack line, but nothing stores on the stack: the hint about `sp` would be untrue.
      [[['    la sp, stack_top\n', '']], 'leaves its own number in `t3`'],
      [[['    la sp, stack_top\n', '    li sp, 0x80100000\n']], 'leaves its own number in `t3`'],
      // The stack shrinks at each interrupt.
      [[SAVE, [LOAD[0], LOAD[1].replace('    addi sp, sp, 16\n', '')]], 'not where it was at the start'],
      // It saves before it makes room: the first line stores past the top of memory.
      [[[SAVE[0], SAVE[1].replace('    addi sp, sp, -16\n', '')], [LOAD[0], LOAD[1].replace('    addi sp, sp, 16\n', '')]], 'move `sp` down before it stores'],
      // The block of step 3, as it is: it saves `t0` and `t1`, which the handler does not change.
      [[['handler:\n    addi a2', 'handler:\n    addi sp, sp, -16\n    sd t0, 0(sp)\n    sd t1, 8(sp)\n    addi a2'], ['    sd t2, 0(t3)\n    mret\n', '    sd t2, 0(t3)\n    ld t1, 8(sp)\n    ld t0, 0(sp)\n    addi sp, sp, 16\n    mret\n']], 'leaves its own number in `t3`'],
    ],
  },
  'interrupts/task': {
    fault: {phase: 'endless', hint: 'No interrupt comes'},
    right: [[ON_TIMER, TICKS()], [ON_TIMER.map(text => text.replace(/csrs/g, 'csrw')), TICKS()], [ON_TIMER, TICKS('    la t0, period\n    ld t2, 0(t0)\n    li t0, 0x0200bff8\n    ld t1, 0(t0)\n    add t1, t1, t2\n    li t0, 0x02004000\n    sd t1, 0(t0)\n')]],
    wrong: [
      [[ON_TIMER.map(text => text.replace('    li t0, 8\n    csrs mstatus, t0\n', '')), TICKS()], 'No interrupt comes', 'Then set bit 3'],
      [[ON_TIMER, TICKS('')], 'move the time on'],
      // The handler takes room on the stack and never gives it back: Output is right, `sp` is not.
      [[ON_TIMER, TICKS().map((text, i) => i ? text.replace('    addi sp, sp, 24\n', '') : text)], 'not where it was at the start'],
      // The bits turned on with `csrw`: the interrupt comes, and comes again at once.
      [[ON_TIMER.map(text => text.replace(/csrs/g, 'csrw')), TICKS('')], 'move the time on'],
      [[ON_TIMER, TICKS('    li t0, 0x02004000\n    ld t1, 0(t0)\n    addi t1, t1, 100\n    sd t1, 0(t0)\n')], 'load the number at `period`'],
    ],
  },
  'interrupts/results-on-a-beat': {
    fault: {phase: 'endless', hint: 'never moves `mtimecmp` on'},
    right: [[BEAT()], [BEAT(['ra', 'a0', 't0', 't1', 't2', 's0'])]],
    wrong: [
      [[BEAT(['a0', 't0', 't1', 't2'])], 'also needs `ra`'],
      [[BEAT().map((text, i) => i ? text.replace('    addi sp, sp, 48\n', '') : text)], 'not where it was at the start'],
      [[BEAT(undefined, BEAT()[1].split('    sd t2, 32(sp)\n')[1].split('    ld t2, 32(sp)')[0].replace('    slli t1, t1, 3\n', '    li t1, 0\n'))], 'the sum three times'],
      [[BEAT(undefined, '    la t0, sent\n    ld t1, 0(t0)\n    addi t1, t1, 1\n    sd t1, 0(t0)\n    call digits\n')], 'never moves `mtimecmp` on', 'In the handler load `period`'],
      [[BEAT(undefined, BEAT()[1].split('    sd t2, 32(sp)\n')[1].split('    ld t2, 32(sp)')[0].replace('    la t0, period\n    ld t1, 0(t0)\n', '    li t1, 60\n'))], 'another period'],
      [[BEAT(undefined, BEAT()[1].split('    sd t2, 32(sp)\n')[1].split('    ld t2, 32(sp)')[0].replace('    call digits\n', ''))], 'Output is empty'],
      [[['    # Your handler here\n', '    sd ra, 0(sp)\n']], 'move `sp` down before it stores'],
    ],
  },
  'pico-start/program-lives': {
    example: {regs: {t0: 0x10000000, t1: 0x10001014, t2: 7, t3: 0x20082000}, status: 0, board: {led: false}},
    tries: [{change: [['    lw t2, 0(t1)\n', '    lw t2, 0(t1)\n    addi t2, t2, 1\n    sw t2, 0(t1)\n']], crash: true}],
    fault: {phase: 'crash', crash: true, hint: 'in flash with the program'},
    right: [[['    la t0, total\n', '    li t0, 0x20000000 # SRAM\n    sw x0, 0(t0)\n']],
      // Another word of SRAM, and the stack.
      [['    la t0, total\n', '    li t0, 0x20001000\n    sw x0, 0(t0)\n']],
      [['    la t0, total\n', '    addi sp, sp, -4\n    mv t0, sp\n    sw x0, 0(t0)\n']]],
    wrong: [
      [[['    la t0, total\n', '    li t0, 0x20000000 # SRAM\n']], 'left-over bytes'],
      [[['    la t0, total\n', '    li t0, 0x10000000\n    sw x0, 0(t0)\n']], 'A load or a store stops the program'],
      [[['    la t0, total\n    li t1, 3 # rounds\nmore:\n    lw t2, 0(t0)\n    addi t2, t2, 5\n    sw t2, 0(t0)\n    addi t1, t1, -1\n    bne t1, x0, more\n    lw a0, 0(t0)\n', '    li a0, 15\n']], 'only for 3 rounds'],
      [[['    lw a0, 0(t0)\n', '    li t0, 0x20000000\n    lw a0, 0(t0)\n'], ['    la t0, total\n', '    li t0, 0x20000100\n    sw x0, 0(t0)\n']], 'should hold the total'],
    ],
  },
  'pico-start/chip-parts': {
    example: {regs: {t1: 0, t2: 0x0d5df93f}, status: 0},
    tries: [{change: [['    lw t2, 0(t0) # RESET\n', '    lw t2, 0(t0) # RESET\n    lw t1, 8(t0)\n']], regs: {t2: 0x0d5df93f}, status: 0}],
    fault: {phase: 'registers', hint: 'keeps bits 0 and 3'},
    right: [[['    andi a0, a2, 9\n', '    srli a0, a2, 9\n    andi a0, a0, 1\n']],
      [['    andi a0, a2, 9\n', '    bexti a0, a2, 9\n']],
      [['    andi a0, a2, 9\n', '    andi a0, a2, 0x200\n    srli a0, a0, 9\n']]],
    wrong: [
      [[['    andi a0, a2, 9\n', '    andi a0, a2, 0x200\n']], 'holds 0x200 when the bit is 1'],
      [[['    andi a0, a2, 9\n', '    li a0, 0\n']], 'right only for the number'],
      [[['    andi a0, a2, 9\n', '    srli a0, a2, 9\n']], 'bit 9 of `a2` and nothing else'],
      [[['    andi a0, a2, 9\n', '    srli a0, a2, 6\n    andi a0, a0, 1\n']], 'right only for the number'],
    ],
  },
  'pico-start/task': {
    fault: {phase: 'registers', hint: 'wrong at the end'},
    right: [[['    # Your code here\n', '    sw x0, 0(t2)\n    mv t3, t1\nnext:\n    beq t3, x0, done\n    andi t4, t3, 1\n    srli t3, t3, 1\n    beq t4, x0, next\n    lw t5, 0(t2)\n    addi t5, t5, 1\n    sw t5, 0(t2)\n    j next\ndone:\n']],
      // A count in a register first, stored once at the end.
      [['    # Your code here\n', '    mv t3, t1\n    li t4, 0\nnext:\n    beq t3, x0, done\n    andi t5, t3, 1\n    add t4, t4, t5\n    srli t3, t3, 1\n    j next\ndone:\n    sw t4, 0(t2)\n']],
      [['    # Your code here\n', '    cpop t3, t1\n    sw t3, 0(t2)\n']]],
    wrong: [
      [[['    # Your code here\n', '    li t3, 20\n    sw t3, 0(t2)\n']], 'not for other numbers'],
      [[['    # Your code here\n', '    mv t3, t1\n    li t4, 0\nnext:\n    beq t3, x0, done\n    andi t5, t3, 1\n    add t4, t4, t5\n    srai t3, t3, 1\n    j next\ndone:\n    sw t4, 0(t2)\n']], 'with bit 31 on'],
      [[['    # Your code here\n', '    li t4, 0\nnext:\n    beq t1, x0, done\n    andi t5, t1, 1\n    add t4, t4, t5\n    srli t1, t1, 1\n    j next\ndone:\n    sw t4, 0(t2)\n']], 'has changed'],
      [[['    # Your code here\n', '    mv t3, t1\nnext:\n    beq t3, x0, done\n    andi t4, t3, 1\n    srli t3, t3, 1\n    beq t4, x0, next\n    lw t5, 0(t2)\n    addi t5, t5, 1\n    sw t5, 0(t2)\n    j next\ndone:\n']], 'store 0 where'],
    ],
  },
  'pico-start/practice': {
    fault: {phase: 'crash', crash: true, hint: 'Copy the list to SRAM first'},
    right: [[['    la t0, prices\n    li t1, 4\nraise:\n', '    la t0, prices\n    li t3, 0x20000000 # SRAM\n    li t1, 4\ncopy:\n    lw t2, 0(t0)\n    sw t2, 0(t3)\n    addi t0, t0, 4\n    addi t3, t3, 4\n    addi t1, t1, -1\n    bne t1, x0, copy\n    li t0, 0x20000000\n    li t1, 4\nraise:\n'], ['    la t0, prices\n    li t1, 4\n    li a0, 0\n', '    li t0, 0x20000000\n    li t1, 4\n    li a0, 0\n']]],
    wrong: [
      [[['    li a0, 0\nsum:\n    lw t2, 0(t0)\n    add a0, a0, t2\n    addi t0, t0, 4\n    addi t1, t1, -1\n    bne t1, x0, sum\n', '    li a0, 946\n'], ['    sw t2, 0(t0)\n', '']], 'right only for these prices'],
    ],
  },
  'pico-led/out-of-reset': {
    example: {regs: {a0: 0x1f, t1: 0x240}, status: 0, board: {led: false}},
    tries: [{change: [['wait:\n    lw t2, 8(t0) # RESET_DONE\n    and t2, t2, t1\n    bne t2, t1, wait\n', '']], regs: {a0: 0x1f}, status: 0}],
    fault: {phase: 'crash', crash: true, hint: 'before the part is ready'},
    right: [[['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a3, 8(a1) # RESET_DONE\n    and a3, a3, a2\n    bne a3, a2, ready\n']],
      [['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a5, 8(a1)\n    andi a5, a5, 0x240\n    bne a5, a2, ready\n']]],
    wrong: [
      [[['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a3, 0(a1) # RESET\n    and a3, a3, a2\n    bne a3, x0, ready\n']], 'cleared at once'],
      [[['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a3, 8(a1)\n    and a3, a3, a2\n    bne a3, x0, ready\n']], 'ends before both parts are ready'],
      [[['    sw a3, 0(a1) # let go\n', '    sw a3, 0(a1) # let go\nready:\n    lw a3, 8(a1)\n    bne a3, a2, ready\n']], 'The loop never ends'],
    ],
  },
  'pico-led/pin-function': {
    example: {regs: {a0: 5}, status: 0, board: {led: false}},
    tries: [{change: [['    li t1, 5 # SIO\n', '    li t1, 4 # SIO\n']], regs: {a0: 4}, status: 0, board: {led: false}}],
    fault: {phase: 'board', hint: 'which only reads'},
    right: [[['    sw a2, 0(a1)\n', '    sw a2, 4(a1)\n']], [['0x400280c8 # pin 25', '0x400280cc']]],
    wrong: [
      [[['    sw a2, 0(a1)\n', '    sw a2, 8(a1)\n']], 'still has function 31'],
      [[['    li a2, 5 # SIO\n', '    li a2, 6\n'], ['    sw a2, 0(a1)\n', '    sw a2, 4(a1)\n']], 'another function than 5'],
    ],
  },
  'pico-led/pad-iso': {
    example: {regs: {a0: 0x16}, status: 0, board: {led: false}},
    tries: [{change: [['    not t2, t2\n', '']], regs: {a0: 0x100}, status: 0, board: {led: false}}],
    fault: {phase: 'board', hint: 'sets bit 8'},
    right: [[['    or a3, a3, a2\n', '    not a2, a2\n    and a3, a3, a2\n']], [['    or a3, a3, a2\n', '    xor a3, a3, a2\n']], [['    or a3, a3, a2\n', '    andi a3, a3, -257\n']]],
    wrong: [
      [[['    or a3, a3, a2\n', '    and a3, a3, a2\n']], 'still cut off'],
      [[['    or a3, a3, a2\n', '    li a3, 0\n']], 'changed other bits'],
    ],
  },
  'pico-led/output-on': {
    example: {status: 0, board: {led: true, changes: 1}},
    tries: [{change: [['    sw t1, 0x10(t0) # GPIO_OUT\n    sw t1, 0x30(t0) # GPIO_OE\n', '    sw t1, 0x30(t0) # GPIO_OE\n    sw t1, 0x10(t0) # GPIO_OUT\n']], status: 0, board: {led: true, changes: 1}}],
    fault: {phase: 'board', hint: 'bits 0, 3 and 4'},
    right: [[['    li a2, 25 # pin 25\n', '    li a2, 1 << 25 # pin 25\n']], [['    li a2, 25 # pin 25\n', '    li a2, 0x2000000\n']]],
    wrong: [
      [[['    li a2, 25 # pin 25\n', '    li a2, 1 << 24\n']], 'not an output'],
      [[['    li a2, 25 # pin 25\n', '    li a2, 1 << 25\n'], ['    li a3, 1 << 25\n', '    li a3, 1 << 24\n']], 'it drives 0'],
    ],
  },
  'pico-led/set-clear-flip': {
    example: {status: 0, board: {led: false, changes: 2}},
    tries: [{change: [['    sw t2, 0x10(t0) # GPIO_OUT\n', '    sw t2, 0x10(t0) # GPIO_OUT\n    sw t1, 0x20(t0)\n']], status: 0, board: {led: false, changes: 2}}],
    fault: {phase: 'board', hint: 'cleared bit 25'},
    right: [[['    sw a3, 0x10(a1) # GPIO_OUT\n', '    sw a3, 0x18(a1) # sets\n']], [['    sw a3, 0x10(a1) # GPIO_OUT\n', '    sw a3, 0x28(a1)\n']]],
    wrong: [
      [[['    sw a3, 0x10(a1) # GPIO_OUT\n', '    sw a3, 0x20(a1)\n']], 'bit 16 of GPIO_OUT is 0'],
      [[['    sw a3, 0x10(a1) # GPIO_OUT\n', '    sw a2, 0x10(a1)\n']], 'bit 16 of GPIO_OUT is 0'],
    ],
  },
  'pico-led/task': {
    fault: {phase: 'board', hint: 'still has function 31'},
    right: [[['    # Your code here\n', SETUP_OWN]],
      // With loads and stores, as in the lessons.
      [['    # Your code here\n', LESSON_STEPS]]],
    wrong: [
      // No release: the board as the boot ROM leaves it passes, but not the one held in reset.
      [[['    # Your code here\n', '    li t0, 0x40028000' + SETUP_OWN.split('    li t0, 0x40028000')[1]]], 'held in reset'],
      [[['    # Your code here\n', SETUP_OWN.replace('    sw t1, 0xcc(t0) # GPIO25_CTRL\n', '')]], 'still has function 31'],
      [[['    # Your code here\n', SETUP_OWN.replace('0x4003b000 # PADS clr', '0x40038000 # PADS')]], 'still cut off'],
      [[['    # Your code here\n', SETUP_OWN.replace('    li t0, 0x4003b000 # PADS clr\n    li t1, 0x100 # ISO\n    sw t1, 0x68(t0) # GPIO25\n', '    li t0, 0x40038000\n    sw x0, 0x68(t0)\n')]], 'changed the pad'],
      [[['    # Your code here\n', SETUP_OWN.replace('0x4003b000 # PADS clr', '0x4003a000')]], 'still cut off'],
      [[['    # Your code here\n', SETUP_OWN.replace('0x38(t0) # GPIO_OE_SET', '0x18(t0)')]], 'not an output'],
    ],
  },
  'pico-led/practice': {
    fault: {phase: 'board', hint: 'writes bit 25 as 1'},
    right: [[['    sw a2, 0x30(a1) # GPIO_OE\n', '    sw a2, 0x40(a1) # OE_CLR\n']], [['    sw a2, 0x30(a1) # GPIO_OE\n', '    sw a2, 0x48(a1)\n']]],
    wrong: [
      [[['    sw a2, 0x30(a1) # GPIO_OE\n', '    sw a2, 0x20(a1)\n']], 'output bit is 0'],
      [[['    sw a2, 0x30(a1) # GPIO_OE\n', '    sw a2, 0x38(a1)\n']], 'still an output'],
    ],
  },
  'pico/blinking': {
    example: {endless: true},
    tries: [{change: [['    li t2, 3', '    li t2, 4']], endless: true}],
    fault: {phase: 'board', hint: 'only sets bits'},
    right: [[['0xd0000018 # sets', '0xd0000028 # flips']], [['0xd0000018 # sets', '0xd0000028'], ['li a2, 3000000', 'li a2, 2600000']],
      // On, a wait, off, a wait: two stores in place of one that flips.
      [['again:\n    sw a1, 0(a0)\n    li a2, 3000000\npause:\n    addi a2, a2, -1\n    bne a2, x0, pause\n    j again\n', 'again:\n    sw a1, 0(a0)\n    li a2, 3000000\non:\n    addi a2, a2, -1\n    bne a2, x0, on\n    sw a1, 8(a0)\n    li a2, 3000000\noff:\n    addi a2, a2, -1\n    bne a2, x0, off\n    j again\n']]],
    wrong: [
      [[['0xd0000018 # sets', '0xd0000028'], ['li a2, 3000000', 'li a2, 4000000']], 'changes only twice'],
      // A store through `t0`, which `setup` left at 0xd0000000.
      [[['    sw a1, 0(a0)', '    sw a1, 0(t0)']], 'without setting it'],
      [[['0xd0000018 # sets', '0xd0000020']], 'does not go on and off'],
      // The given set-up, changed: the LED's pin is no output.
      [[['0xd0000018 # sets', '0xd0000028 # flips'], ['    sw t1, 0x38(t0) # OE_SET\n', '']], 'no longer makes its pin an output'],
      // The given set-up, changed: pin 25 given to another function, or its pad left isolated.
      [[['0xd0000018 # sets', '0xd0000028 # flips'], ['    li t1, 5\n    sw t1, 0xcc(t0)', '    li t1, 6\n    sw t1, 0xcc(t0)']], 'no longer gets the LED ready'],
      [[['0xd0000018 # sets', '0xd0000028 # flips'], ['    li t1, 0x100 # ISO\n', '    li t1, 0 # ISO\n']], 'no longer gets the LED ready'],
      // A wait too long for the page: one flip while it watches.
      [[['0xd0000018 # sets', '0xd0000028'], ['li a2, 3000000', 'li a2, 7000000']], 'The LED changes once, and then not again'],
      [[['0xd0000018 # sets', '0xd0000028'], ['li a2, 3000000', 'li a2, 500']], 'so close together'],
      [[['0xd0000018 # sets', '0xd0000028'], ['    j again\n', 'end:\n    j end\n']], 'jump back to `again`'],
      [[['    j again\n', '    j pause\n']], 'only sets bits', 'Put 0xd0000028'],
    ],
  },
  'pico/follow-button': {
    example: {endless: true},
    tries: [],
    fault: {phase: 'board', hint: 'never goes off again'},
    right: [[[FOLLOW, FOLLOW_FIXED]],
      // Held first: the branch goes to the store that sets.
      [[FOLLOW, '    beq a2, x0, held\n    sw a1, 0(a4)\n    j loop\nheld:\n    sw a1, 0(a3)\n    j loop\n']],
      // A short wait between two reads, as a board may want.
      [[FOLLOW, FOLLOW_FIXED.replace('free:\n    sw a1, 0(a4)\n    j loop\n', 'free:\n    sw a1, 0(a4)\n    li a5, 2000\nrest:\n    addi a5, a5, -1\n    bne a5, x0, rest\n    j loop\n')]]],
    wrong: [
      // A fault only while the button is held: Run with the button free does not reach it.
      [[[FOLLOW, FOLLOW_FIXED.replace('sw a1, 0(a3)', 'sw a1, 0(a2)')]], 'perhaps only while the page held the button'],
      // A wait longer than the page holds the button.
      [[[FOLLOW, FOLLOW_FIXED.replace('free:\n    sw a1, 0(a4)\n    j loop\n', 'free:\n    sw a1, 0(a4)\n    li a5, 500000\nrest:\n    addi a5, a5, -1\n    bne a5, x0, rest\n    j loop\n')]], 'make the wait shorter'],
      // The LED flips while the button is held: it changes far more often than the button.
      [[[FOLLOW, FOLLOW_FIXED], ['0xd0000018 # sets', '0xd0000028']], 'more often than the button'],
      [[[FOLLOW, FOLLOW_FIXED.replace('bne a2, x0, free', 'beq a2, x0, free')]], 'Is the branch the right way round'],
      // Each way stops in a loop that does nothing.
      [[[FOLLOW, '    bne a2, x0, free\n    sw a1, 0(a3)\nstop:\n    j stop\nfree:\n    sw a1, 0(a4)\n    j stop\n']], 'stops reading the button'],
      [[[FOLLOW, FOLLOW_FIXED], ['0xd0000004 # inputs', '0xd0000014']], 'stopped at a fault'],
      [[['sw a1, 0(a3)', 'sw a1, 0(a4)']], 'never comes on'],
      // The given set-up, changed: the button's pin pulled down, or no input at all.
      [[[FOLLOW, FOLLOW_FIXED], ['li t1, 0x48 # IE, PUE', 'li t1, 0x44']], 'its pin is pulled down'],
      [[[FOLLOW, FOLLOW_FIXED], ['li t1, 0x48 # IE, PUE', 'li t1, 0x08']], 'always reads 0'],
      [[[FOLLOW, FOLLOW_FIXED], ['li t1, 0x48 # IE, PUE', 'li t1, 0x40']], 'could read 0 or 1'],
    ],
  },
  'address-translation/real-address': {
    example: {regs: {t0: 0x11104, t1: 6}, status: 0},
    tries: [{change: [['.data\n', '.data\n    .dword 5\n']], regs: {t1: 6}, status: 0}],
    fault: {regs: {a1: 0x80430000}, status: 0, hint: 'holds the real page plus 4096'},
    right: [
      [['li t2, 4096', 'li t2, 4095']],
      [['li t2, 4096', 'li t2, 0xfff']],
      [['    li t2, 4096\n    and t2, t0, t2\n', '    slli t2, t0, 52\n    srli t2, t2, 52\n']],
      [['    li t2, 4096\n    and t2, t0, t2\n', '    srli t3, t0, 12\n    slli t3, t3, 12\n    sub t2, t0, t3\n']],
    ],
    wrong: [
      [[['li t2, 4096', 'li t2, 4094']], 'right for these numbers only'],
      [[['li t2, 4096', 'li t2, 2047']], 'right for these numbers only'],
      [[['    li t2, 4096\n    and t2, t0, t2\n', '    andi t2, t0, 4095\n']], 'is too large'],
      [[['li t2, 4096', 'li t2, 0']], 'holds only the real page', 'That is 4095, not 4096'],
      [[['add a1, t1, t2', 'add a1, t1, t0']], 'plus the whole address'],
      [[['li t2, 4096', 'li t2, 255']], 'should hold the real page plus the place in the page'],
      [[['li t2, 4096', 'li t2, 8191']], 'should hold the real page plus the place in the page'],
      [[['    add a1, t1, t2\n', '    li a1, 0x8042f5c8\n']], 'right for these numbers only'],
    ],
  },
  'address-translation/three-tables': {
    example: {regs: {t1: 7, t2: 7}, status: 0},
    tries: [{change: [['la t0, count', 'mv t0, sp']], regs: {t1: 7, t2: 7}, status: 0}],
    fault: {regs: {a1: 95}, status: 0, hint: 'holds 95, the index at level 0'},
    right: [
      [['srli a1, t0, 12', 'srli a1, t0, 21']],
      [['    srli a1, t0, 12\n    andi a1, a1, 511\n', '    slli a1, t0, 34\n    srli a1, a1, 55\n']],
      [['    srli a1, t0, 12\n    andi a1, a1, 511\n', '    srli a1, t0, 12\n    srli a1, a1, 9\n    andi a1, a1, 511\n']],
    ],
    wrong: [
      [[['srli a1, t0, 12', 'srli a1, t0, 20']], 'one bit too few'],
      [[['srli a1, t0, 12', 'srli a1, t0, 22']], 'one bit too many'],
      [[['srli a1, t0, 12', 'srli a1, t0, 30']], 'shifts too far'],
      [[['srli a1, t0, 12', 'srli a1, t0, 21'], ['andi a1, a1, 511', 'andi a1, a1, 255']], 'right for one address only'],
      [[['srli a1, t0, 12', 'srli a1, t0, 21'], ['    andi a1, a1, 511\n', '']], 'right for one address only'],
      [[['    andi a1, a1, 511\n', '    li a1, 37\n']], 'right for one address only'],
      [[['srli a1, t0, 12', 'srli a1, t0, 9']], 'should hold the 9 bits for level 1'],
    ],
  },
  'address-translation/page-rights': {
    example: {crash: true},
    tries: [{change: [['la t0, total', 'li t0, -2147483648']], crash: true}],
    fault: {crash: true, hint: 'stands among the instructions'},
    right: [
      [['visits:', '.data\nvisits:']],
      [['visits:', '.section .data\nvisits:']],
      [['    ecall\nvisits:\n    .dword 41\n', '    ecall\n'], ['.text\n.globl', '.data\nvisits:\n    .dword 41\n.text\n.globl']],
    ],
    wrong: [
      [[['    # End the program\n', '.data\n    # End the program\n']], 'Put that line after the last `ecall`'],
      [[['_start:\n', '_start:\n.data\n']], 'Put that line after the last `ecall`'],
      [[['.text\n.globl', '.data\n.text\n.globl']], 'stands among the instructions', 'A line `.data` before the label'],
      [[['.text\n.globl', '.data\n.globl']], 'cannot run instructions there'],
      [[['_start:', '.data\n_start:']], 'cannot run instructions there'],
      [[['visits:', '.section .rodata\nvisits:']], 'may be read but not written'],
      [[['visits:', '.bss\nvisits:']], 'holds only zeros'],
      [[['visits:', '.data\nvisits:'], ['    sd t1, 0(t0)\n', '']], 'still holds 41'],
      [[['visits:', '.data\nvisits:'], ['addi t1, t1, 1', 'addi t1, t1, 2']], 'should hold 1 more than at the start'],
      [[['visits:', '.data\nvisits:'], ['    ld t1, 0(t0)\n', '    li t1, 41\n']], 'right for 41 only'],
      [[['la t0, visits', 'la t0, _start']], 'stands among the instructions', 'A line `.data` before the label'],
    ],
  },
  'address-translation/own-copy': {
    example: {regs: {t1: 7}, status: 0},
    tries: [{change: [['    ecall\n\n', '    ecall\n    sd t1, 0(t0)\n\n']], regs: {t1: 7}, status: 0}],
    fault: {out: 'bat\nbat\n', status: 0, hint: 'runs before the `clone` call'},
    right: [
      [['    sb t1, 0(t0)\n    li a0', '    li a0'], ['    # only the copy comes here\n', '    sb t1, 0(t0)\n']],
      [['    sb t1, 0(t0)\n    li a0', '    li a0'], ["    li t1, 'b'", "    li t3, 'b'"], ['    # only the copy comes here\n', '    sb t3, 0(t0)\n']],
      [["    li t1, 'b'\n    sb t1, 0(t0)\n", ''], ['    # only the copy comes here\n', "    li t1, 'b'\n    sb t1, 0(t0)\n"]],
      [["    la t0, mark\n    li t1, 'b'\n    sb t1, 0(t0)\n", ''], ['    # only the copy comes here\n', "    la t0, mark\n    li t1, 'b'\n    sb t1, 0(t0)\n"]],
      [['    sb t1, 0(t0)\n    li a0', '    li a0'], ['    bne a0, x0, wait\n    # only the copy comes here\n', '    beq a0, x0, copy\n    j wait\ncopy:\n    sb t1, 0(t0)\n']],
    ],
    wrong: [
      [[['    sb t1, 0(t0)\n', '']], 'show the word as it was'],
      [[['    sb t1, 0(t0)\n    li a0', '    li a0'], ['    li a7, 64  # write\n    ecall\n', '    li a7, 64  # write\n    ecall\n    sb t1, 0(t0)\n']], 'before its `write` call'],
      [[['    sb t1, 0(t0)\n', ''], ['    li a0, 1\n', '    sb t1, 0(t0)\n    li a0, 1\n']], 'so both ran the `sb` line'],
      [[['    sb t1, 0(t0)\n    li a0', '    li a0'], ['    bne a0, x0, wait\n    # only the copy comes here\n', '    beq a0, x0, wait\n    sb t1, 0(t0)\n']], 'The first program shows the changed word'],
      [[['    sb t1, 0(t0)\n    li a0', '    li a0'], ['    # only the copy comes here\n', '    sb t1, 1(t0)\n']], 'Output should show the word of the copy'],
    ],
  },
  'address-translation/task': {
    fault: {regs: {a2: 0}, status: 0, hint: 'still holds 0'},
    right: [
      [['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 1\n    beq t0, x0, done\n    srli a2, a1, 10\n    slli a2, a2, 12\n    slli t2, a0, 52\n    srli t2, t2, 52\n    add a2, a2, t2\ndone:\n']],
      [['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    slli t0, a1, 63\n    li a2, 0\n    beq t0, x0, done\n    srli t1, a1, 10\n    slli t1, t1, 12\n    li t2, 4095\n    and t2, a0, t2\n    or a2, t1, t2\ndone:\n']],
    ],
    wrong: [
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 1\n    beq t0, x0, done\n    srli t1, a1, 9\n    slli t1, t1, 11\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\ndone:\n']], 'Bits 8 and 9 are for Linux'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 1\n    beq t0, x0, done\n    andi t1, a1, -256\n    slli t1, t1, 2\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\ndone:\n']], 'Bits 8 and 9 are for Linux'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 1\n    beq t0, x0, done\n    srli t1, a1, 8\n    slli t1, t1, 10\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\ndone:\n']], 'Bits 8 and 9 are for Linux'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    srli t1, a1, 10\n    slli t1, t1, 12\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\n']], 'For an entry without V'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 2\n    beq t0, x0, done\n    srli t1, a1, 10\n    slli t1, t1, 12\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\ndone:\n']], 'For an entry without V'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    srli t1, a1, 10\n    slli a2, t1, 12\n']], 'without the place in the page'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    srli t1, a1, 12\n    slli t1, t1, 12\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\n']], 'starts at bit 10 of the entry, not bit 12'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    srli t1, a1, 10\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\n']], 'and not its address'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    srli t1, a1, 10\n    slli t1, t1, 12\n    add a2, t1, a0\n']], 'plus the whole address'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    slli t1, a1, 2\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\n']], 'with its bits V to D'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0\n    andi t0, a1, 1\n    bne t0, x0, done\n    srli t1, a1, 10\n    slli t1, t1, 12\n    li t2, 4095\n    and t2, a0, t2\n    add a2, t1, t2\ndone:\n']], 'but this entry is valid'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    andi t2, a0, 4095\n']], 'is larger'],
      [[['    # Put the real address in a2,\n    # or 0 if the entry has no V.\n', '    li a2, 0x81516108\n']], 'right for these numbers only'],
    ],
  },
  'address-translation/cut-address': {
    fault: {regs: {a1: 0}, status: 0, hint: 'should hold bits 30 to 38'},
    right: [
      [['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    andi a1, a1, 511\n    srli a2, a0, 21\n    andi a2, a2, 511\n    srli a3, a0, 12\n    andi a3, a3, 511\n']],
      [['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a3, a0, 12\n    andi a3, a3, 511\n    srli a2, a0, 21\n    andi a2, a2, 511\n    srli a1, a0, 30\n']],
    ],
    wrong: [
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    srli a2, a0, 21\n    srli a3, a0, 12\n    andi a3, a3, 511\n']], 'holds 130565'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    srli a2, a0, 21\n    andi a2, a2, 255\n    srli a3, a0, 12\n    andi a3, a3, 511\n']], 'not right for every address'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    srli a2, a0, 21\n    andi a2, a2, 511\n    srli a3, a0, 12\n']], 'The register `a3` is too large'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 29\n    srli a2, a0, 21\n    andi a2, a2, 511\n    srli a3, a0, 12\n    andi a3, a3, 511\n']], 'should hold bits 30 to 38'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    srli a2, a0, 20\n    andi a2, a2, 511\n    srli a3, a0, 12\n    andi a3, a3, 511\n']], 'should hold bits 21 to 29'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    srli a1, a0, 30\n    srli a2, a0, 21\n    andi a2, a2, 511\n    srli a3, a0, 13\n    andi a3, a3, 511\n']], 'should hold bits 12 to 20'],
      [[['    # Put the index of level 2\n    # in a1, of level 1 in a2,\n    # and of level 0 in a3.\n', '    li a1, 255\n    li a2, 5\n    li a3, 27\n']], 'not right for every address'],
    ],
  },
  'address-translation/may-write': {
    fault: {regs: {a1: 0}, status: 0, hint: 'should hold 1 for this entry'},
    right: [
      [['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    srli t0, a0, 2\n    andi t0, t0, 1\n    andi t1, a0, 1\n    and a1, t0, t1\n    srli t2, a0, 4\n    andi t2, t2, 1\n    and a1, a1, t2\n']],
      [['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    andi t0, a0, 1\n    beq t0, x0, done\n    andi t0, a0, 4\n    beq t0, x0, done\n    andi t0, a0, 16\n    beq t0, x0, done\n    li a1, 1\ndone:\n']],
    ],
    wrong: [
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    andi t0, a0, 215\n    li t1, 215\n    bne t0, t1, done\n    li a1, 1\ndone:\n']], 'Test only V, W and U'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    andi t0, a0, 149\n    li t1, 149\n    bne t0, t1, done\n    li a1, 1\ndone:\n']], 'Test only V, W and U'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    li t1, 0x205458d7\n    bne a0, t1, done\n    li a1, 1\ndone:\n']], 'Test only V, W and U'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    andi t0, a0, 5\n    li t1, 5\n    bne t0, t1, done\n    li a1, 1\ndone:\n']], 'belongs to Linux'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    srli a1, a0, 2\n    andi a1, a1, 1\n']], 'Test bits 0 and 4 too'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    andi a1, a0, 4\n']], 'the value of bit 2'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    andi a1, a0, 5\n']], 'bits 0 and 2 in their places'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    andi a1, a0, 21\n']], 'bits 0, 2 and 4'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 1\n']], 'right for this entry only'],
      [[['    # Put 1 in a1 if the entry\n    # has V, W and U, else 0.\n', '    li a1, 0\n    andi t0, a0, 20\n    li t1, 20\n    bne t0, t1, done\n    li a1, 1\ndone:\n']], 'allows nothing'],
    ],
  },
  'pico/board-timer': {
    example: {endless: true},
    tries: [],
    fault: {phase: 'board', hint: 'MTIMECMP stays where it is'},
    right: [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n']],
      [['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b0(a0) # MTIME\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0)\n    mret\n']]],
    wrong: [
      // The given set-up, changed: the tick of twice as many cycles.
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n'], ['    li t1, 12\n', '    li t1, 24\n']], 'MTIME counts slower than it should'],
      // The tick of half as many cycles, or never turned on.
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n'], ['    li t1, 12\n', '    li t1, 6\n']], 'MTIME counts faster than it should'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n'], ['    li t1, 1\n    sw t1, 0x3c(t0) # CTRL', '    li t1, 0\n    sw t1, 0x3c(t0) # CTRL']], 'MTIME does not count'],
      // A non-zero high half of MTIMECMP.
      [[['    sw x0, 0x1bc(a0) # high half\n', '    sw a0, 0x1bc(a0) # high half\n']], 'The high half of MTIMECMP is not 0'],
      // Without the store of 0 in the high half: the page's own words, before the shared hint.
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0) # MTIMECMP\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0) # MTIMECMP\n    mret\n'], ['    sw x0, 0x1bc(a0) # high half\n', '']], 'Keep the store of `x0` at 0x1bc'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0)\n    li a2, 250000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0)\n    mret\n']], 'flips too often'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0)\n    li a2, 1000000\n    add a1, a1, a2\n    sw a1, 0x1b8(a0)\n    mret\n']], 'flips too seldom'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    li a1, 500000\n    sw a1, 0x1b8(a0)\n    mret\n']], 'MTIMECMP stays where it is', 'Before `mret` load MTIMECMP'],
      [[['    sw x0, 0x1bc(a0) # high half\n', '']], 'high half of MTIMECMP'],
      // A store through the sum, not through `a0`: it faults, and its trap comes back to the handler.
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0)\n    li a2, 500000\n    add a1, a1, a2\n    sw a1, 0x1b8(a1)\n    mret\n']], 'Does each one go through `a0` there'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b8(a0)\n    addi a1, a1, 500\n    sw a1, 0x1b8(a0)\n    mret\n']], 'flips too often'],
      // The handler waits half a second in a loop of its own.
      // A word of the program in mtvec, not the handler's address.
      [[['    la a0, flip\n', '    lw a0, flip\n']], 'The register `mtvec` should hold the address of the handler'],
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    lw a1, 0x1b0(a0)\n    li a2, 500000\n    add a1, a1, a2\nwait:\n    lw a3, 0x1b0(a0)\n    bltu a3, a1, wait\n    mret\n']], 'The handler still runs when the page stops'],
      // The example's handler pasted under the store at OUT_XOR: two flips in each interrupt.
      [[['    sw a1, 0x28(a0) # flips\n    mret\n', '    sw a1, 0x28(a0) # flips\n    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x28(t0) # flips\n    lw t1, 0x1b8(t0) # MTIMECMP\n    li t2, 500000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n']], 'changes the LED twice in one interrupt'],
    ],
  },
  'pico/second-core': {
    fault: {phase: 'board', hint: 'A 0 there makes core 1 start the sequence again'},
    right: [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, blinker\n']],
      [['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, 0x10000000\n']]],
    wrong: [
      [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 2, blinker\n']], 'Core 1 still waits in the boot ROM. Core 0 should send'],
      [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 0, 1\n']], 'still waits in the boot ROM for the rest'],
      // No h3.unblock after the store: core 1 sleeps in the boot ROM and never reads the FIFO.
      [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, blinker\n'], ['    slt x0, x0, x1 # h3.unblock\n', '']], 'run an `slt` with x0, x0 and x1 to wake it', 'The core takes that `slt` as `h3.unblock`'],
      // A fault of core 0 in fifo.s, before core 1 leaves the boot ROM.
      [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, blinker\n'], ['    sw a0, 0x54(t0) # FIFO_WR\n', '    sw a0, 0x5c(t0)\n']], 'Core 0 stopped at a fault'],
      // The stack and the address to start at in the wrong order: core 1 faults in SRAM, and its trap goes to `blinker`.
      [[['    .word 0, 0, 1, 0\n', '    .word 0, 0, 1, blinker\n'], ['    .word 0x20081000, blinker\n', '    .word blinker, 0x20081000\n']], 'Core 1 faulted at an address with no program'],
    ],
  },
  'pico/pause': {
    fault: {phase: 'board', hint: 'The handler is still empty'},
    right: [
      T24('', ''),
      // The button's part tests the cause first.
      T24('    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '    li t1, 0x8000000b # the button\n    bne t0, t1, timer\n'),
      [[T24_YOURS, T24_HANDLER.replace(...MASKED)]],
      [[T24_YOURS, timerFirst(T24_HANDLER)]],
      [[T24_YOURS, timerFirst(T24_HANDLER, BUTTON_TEST)]],
      // s0 flipped with a branch in place of xori.
      T24('    xori s0, s0, 1 # flip s0\n', '    beq s0, x0, set\n    li s0, 0\n    j cleared\nset:\n    li s0, 1\ncleared:\n'),
      // A part that calls a function of its own, whose `ret` goes back into the handler.
      [[T24_YOURS, T24_HANDLER.replace('    sw t1, 0x28(t0) # flips\n', '    call flip\n') + 'flip:\n    sw t1, 0x28(t0) # flips\n    ret\n']],
      [[T24_YOURS, T24_HANDLER.replace('    sw t1, 0(t0)\n    mret\ntimer:', '    call clear\n    mret\ntimer:') + 'clear:\n    sw t1, 0(t0)\n    ret\n']],
      // INTR1 as an offset from IO_BANK0, as `setup.s` writes its addresses.
      T24('    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n', '    li t0, 0x40028000 # IO_BANK0\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0x234(t0) # INTR1\n'),
    ],
    wrong: [
      // The given set-up, changed: no bit for the press, so the store turns on another pin's level.
      [[...T24('', ''), ['    li t1, 1 << 30 # pin 15 falls\n', '']], 'no longer lets a press interrupt as it should'],
      // A level of pin 15 in place of its fall, or IRQ 21 left off in `meiea`.
      [[...T24('', ''), ['    li t1, 1 << 30 # pin 15 falls\n', '    li t1, 1 << 28 # pin 15 falls\n']], 'for as long as the button is held'],
      [[...T24('', ''), ['    csrs 0xbe0, t1 # meiea\n', '']], 'because the given `setup` no longer lets it'],
      // The button's part also turns the LED off, or flips it: a change at the first press, none while paused.
      [T24('    xori s0, s0, 1 # flip s0\n', '    xori s0, s0, 1 # flip s0\n    li t2, 0xd0000000\n    li t3, 1 << 25\n    sw t3, 0x20(t2)\n'), 'The LED changes at the first press'],
      [T24('    xori s0, s0, 1 # flip s0\n', '    xori s0, s0, 1 # flip s0\n    li t2, 0xd0000000\n    li t3, 1 << 25\n    sw t3, 0x28(t2)\n'), 'The LED changes at the first press'],
      [T24('    bne s0, x0, later\n', '    bne s0, x0, out\n').map(([a, b]) => [a, b.replace('    mret\n', '    mret\nout:\n    mret\n').replace('later:\n', '')]), 'The timer\u2019s interrupt comes again and again'],
      [T24('    sw t1, 0(t0)\n    mret\ntimer:', '    mret\ntimer:'), 'its bit in INTR1 stays on'],
      [T24('li t1, 1 << 30 # pin 15 fell', 'li t1, 1 << 31'), 'which clears the fall of pin 15'],
      [T24('    bne s0, x0, later\n', ''), 'The LED still blinks after the first press'],
      [T24('    xori s0, s0, 1 # flip s0\n', '    li s0, 1\n'), 'does not blink again after the second press'],
      [T24('li t1, 0x80000007', 'li t1, 7'), 'also has its top bit on'],
      [T24('    li t2, 250000\n', '    li t2, 50000\n'), 'too close together'],
      [T24('    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '    li t1, 11 # the button\n    bne t0, t1, timer\n'), 'takes one cause for the other'],
      // A part that goes back to the sleep without mret.
      [T24('    sw t1, 0(t0)\n    mret\ntimer:', '    sw t1, 0(t0)\n    j sleep\ntimer:'), 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
      [[[T24_YOURS, lastMret(T24_HANDLER, '    j sleep\n')]], 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
      [T24('    sw t1, 0(t0)\n    mret\ntimer:', '    sw t1, 0(t0)\ntimer:'), 'The LED changes in the button\u2019s interrupt'],
      // With the cause masked first, the other mistakes keep their own hints.
      [[[T24_YOURS, T24_HANDLER.replace(...MASKED).replace('    sw t1, 0(t0)\n    mret\ntimer:', '    mret\ntimer:')]], 'its bit in INTR1 stays on'],
      [[[T24_YOURS, T24_HANDLER.replace(...MASKED).replace('    li t2, 250000\n', '    li t2, 50000\n')]], 'too close together'],
      [T24('    beq t0, t1, timer\n', '    beq t1, t0, timer\n').map(([a, b]) => [a, b.replace('0x80000007', '7')]), 'takes one cause for the other'],
      [T24('    sw t1, 0x28(t0) # flips\n', '    sw t1, 0x18(t0) # sets\n'), 'The LED changes only once'],
      [T24('    sw t1, 0x28(t0) # flips\n', '    sw t1, 0x28(t0) # flips\n    sw t1, 0x28(t0)\n'), 'changes the LED twice in one interrupt'],
      // No test of the cause: each interrupt runs the button's part, then the timer's.
      [T24('    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '').map(([a, b]) => [a, b.replace('    mret\ntimer:\n', '')]), 'The timer\u2019s interrupt also runs the button\u2019s part'],
      // Every interrupt to the timer's part, with INTR1 as an offset from IO_BANK0.
      [[[T24_YOURS, T24_HANDLER.replace('    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '    bltz t0, timer\n').replace('    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n', '    li t0, 0x40028000 # IO_BANK0\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0x234(t0) # INTR1\n')]], 'Does the branch after the test of `mcause` send it'],
      // A blink time with one more 0: the LED changes 2 times, not once.
      [T24('    li t2, 250000\n', '    li t2, 2500000\n'), 'flips too seldom before the first press'],
      [T24('    li t2, 250000\n', '    li t2, 300000\n'), 'The LED flips too seldom. Each time'],
      // The button's part flips the LED, or puts it off, when it resumes the blink.
      [T24('    xori s0, s0, 1 # flip s0\n', '    xori s0, s0, 1 # flip s0\n    bne s0, x0, clr\n    li t2, 0xd0000000\n    li t3, 1 << 25\n    sw t3, 0x28(t2)\nclr:\n'), 'The LED changes in the button\u2019s interrupt'],
      [T24('    xori s0, s0, 1 # flip s0\n', '    xori s0, s0, 1 # flip s0\n    bne s0, x0, clr\n    li t2, 0xd0000000\n    li t3, 1 << 25\n    sw t3, 0x20(t2)\nclr:\n'), 'The LED changes in the button\u2019s interrupt'],
      // The li before the csrr, and with a line between.
      [T24('    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n', '    li t1, 7 # the timer\n    csrr t0, mcause\n'), 'takes one cause for the other'],
      [T24('    li t1, 0x80000007 # the timer\n', '    li t1, 7 # the timer\n    nop\n'), 'takes one cause for the other'],
      // A branch that sends each interrupt to the other part.
      [T24('    beq t0, t1, timer\n', '    bne t0, t1, timer\n'), 'The timer\u2019s interrupt runs the button\u2019s part'],
      [T24('li t1, 0x80000007 # the timer', 'li t1, 0x8000000b'), 'The timer\u2019s interrupt runs the button\u2019s part'],
      // The same with another name for the timer's part, and with the button tested first and the timer's part inline.
      [T24('    beq t0, t1, timer\n', '    bne t0, t1, tick\n').map(([a, b]) => [a, b.replace('timer:\n', 'tick:\n')]), 'The timer\u2019s interrupt runs the button\u2019s part'],
      [T24('    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n    xori s0, s0, 1 # flip s0\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    mret\ntimer:\n',
        '    li t1, 0x8000000b # the button\n    bne t0, t1, button\n').map(([a, b]) => [a, b + 'button:\n    xori s0, s0, 1 # flip s0\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    mret\n']), 'The timer\u2019s interrupt runs the button\u2019s part'],
      // Without its last mret, the handler runs on into setup.s.
      [[[T24_YOURS, lastMret(T24_HANDLER, '')]], 'runs on into `setup.s`'],
      // The timer's part first, without its mret: it runs on into the button's part.
      [[[T24_YOURS, noMiddle(timerFirst(T24_HANDLER))]], 'runs on into the button\u2019s part'],
      [[[T24_YOURS, noMiddle(timerFirst(T24_HANDLER, BUTTON_TEST))]], 'runs on into the button\u2019s part'],
      // The timer's part stores through t0, which still holds mcause.
      [T24('timer:\n    li t0, 0xd0000000 # SIO\n', 'timer:\n'), 'A load or store faults'],
      // A branch on the sign between the csrr and the compare writes no register.
      [T24('    li t1, 0x80000007 # the timer\n', '    bltz t0, irq\nirq:\n    li t1, 7\n'), 'takes one cause for the other'],
    ],
  },
  'pico/practice': {
    fault: {phase: 'board', hint: 'The handler is still empty'},
    right: [
      P24('', ''),
      P24('    sw t1, 0x18(t0) # sets\n', '    sw t1, 0x28(t0) # flips\n'),
      [[T24_YOURS, P24_HANDLER.replace(...MASKED)]],
      [[T24_YOURS, timerFirst(P24_HANDLER)]],
      [[T24_YOURS, P24_HANDLER.replace('    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n', '    call arm\n') + 'arm:\n    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    ret\n']],
    ],
    wrong: [
      // The LED stays on 1.5 or 2 seconds: the time off between presses does not count.
      [P24('    li t2, 1000000\n', '    li t2, 1500000\n'), 'stays on too long'],
      [P24('    li t2, 1000000\n', '    li t2, 10000000\n'), 'the timer is not due yet when the page stops'],
      [[[T24_YOURS, P24_HANDLER.replace('    beq t0, t1, timer\n', '    bge t0, t1, timer\n').replace('    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n', '    li t0, 0x40028000 # IO_BANK0\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0x234(t0) # INTR1\n')]], 'Does the branch after the test of `mcause` send it'],
      // The button's part waits for the second in a loop of its own, then puts the LED out.
      [P24('    sw t1, 0x1b8(t0) # MTIMECMP\n    li t0, 0x40028234', '    sw t1, 0x1b8(t0) # MTIMECMP\nwait:\n    lw t2, 0x1b0(t0)\n    bltu t2, t1, wait\n    li t1, 1 << 25\n    sw t1, 0x20(t0)\n    li t0, 0x40028234'), 'The handler still runs when the page stops'],
      [P24('    li t2, 1000000\n', '    li t2, 2000000\n'), 'stays on too long'],
      [P24('    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n', ''), 'its part should put 0xffffffff in MTIMECMP'],
      [P24('    sw t1, 0(t0)\n    mret\ntimer:', '    mret\ntimer:'), 'its bit in INTR1 stays on'],
      [P24('    li t2, 1000000\n', '    li t2, 100000\n'), 'goes off too soon'],
      [P24('    sw t1, 0x20(t0) # clears\n', ''), 'never goes off'],
      [P24('    sw t1, 0x18(t0) # sets\n', ''), 'does not come on at the press'],
      [P24('li t1, 0x80000007', 'li t1, 7'), 'takes one cause for the other'],
      [P24('    beq t0, t1, timer\n', '    bne t0, t1, timer\n'), 'A press never clears its bit in INTR1'],
      [P24('li t1, 0x80000007 # the timer', 'li t1, 0x8000000b'), 'A press never clears its bit in INTR1'],
      [P24('    beq t0, t1, timer\n', '    bne t0, t1, off\n').map(([a, b]) => [a, b.replace('timer:\n', 'off:\n')]), 'A press never clears its bit in INTR1'],
      [[[T24_YOURS, lastMret(P24_HANDLER, '')]], 'runs on into `setup.s`'],
      [[[T24_YOURS, noMiddle(timerFirst(P24_HANDLER))]], 'runs on into the button\u2019s part'],
      [P24('    beq t0, t1, timer\n    li t0, 0xd0000000 # SIO\n', '    beq t0, t1, timer\n'), 'A load or store faults'],
      [P24('timer:\n    li t0, 0xd0000000 # SIO\n', 'timer:\n'), 'A load or store faults'],
      // The clear first, and OUT_SET through `t0`, which still holds INTR1's address: the store turns PROC0_INTE1 off
      // after the first press. Then with MTIME after it, through the same register, which faults.
      [P24('    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0) # sets\n    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n', '    li t0, 0xd0000000 # SIO\n    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0)\n'), 'The LED does not come on at the press'],
      [P24('    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0) # sets\n    lw t1, 0x1b0(t0) # MTIME\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0) # MTIMECMP\n    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n', '    li t0, 0x40028234 # INTR1\n    li t1, 1 << 30 # pin 15 fell\n    sw t1, 0(t0)\n    li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0)\n    lw t1, 0x1b0(t0)\n    li t2, 1000000\n    add t1, t1, t2\n    sw t1, 0x1b8(t0)\n'), 'A load or store faults'],
      [P24('    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n', '    li t1, 7 # the timer\n    csrr t0, mcause\n'), 'takes one cause for the other'],
      [[[T24_YOURS, P24_HANDLER.replace(...MASKED).replace('    sw t1, 0x20(t0) # clears\n', '')]], 'never goes off'],
      [P24('    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n', '    sw t1, 0x1bc(t0)\n    mret\n'), 'It should hold 0'],
      // The timer's part stores 1 << 25 in MTIMECMP, without its li of -1.
      [P24('    li t1, -1\n', ''), 'does not end at 0xffffffff'],
      [P24('    li t1, 0x80000007 # the timer\n    beq t0, t1, timer\n', '    li t1, 11 # the button\n    bne t0, t1, timer\n'), 'takes one cause for the other'],
      [P24('    sw t1, 0(t0)\n    mret\ntimer:', '    sw t1, 0(t0)\ntimer:'), 'in the same interrupt as the press'],
      [P24('    li t2, 1000000\n', ''), 'the timer comes just after the press'],
      [P24('    sw t1, 0(t0)\n    mret\ntimer:', '    sw t1, 0(t0)\n    j sleep\ntimer:'), 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
      [[[T24_YOURS, lastMret(P24_HANDLER, '    j sleep\n')]], 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
    ],
  },
  'projects/reaction-game/light': {
    fault: {phase: 'registers', hint: 'The main program sets up nothing yet'},
    right: [
      RG_ONE,
      RG_ONE_WITH('li t1, 1 << 25 # pin 25\n    sw t1, 0x18(t0)', 'li t1, 1 << 25 # pin 25\n    sw t1, 0x28(t0)'),
      RG_ONE_WITH('    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n', '    li t1, -1\n    sw t1, 0x1bc(t0)\n    sw t1, 0x1b8(t0) # MTIMECMP\n'),
      RG_ONE_WITH('    csrs mie, t1\n', '    csrw mie, t1\n'),
      RG_ONE_WITH('    lw s0, 0x1b0(t0) # MTIME\n', '    li t2, 0xd00001b0\n    lw s0, 0(t2)\n'),
      // -1 in other forms, and a store through the whole address.
      RG_ONE_WITH('    li t1, -1\n', '    li t1, 0xFFFFFFFF\n'),
      RG_ONE_WITH('    lw s0, 0x1b0(t0) # MTIME\n', '    lw t2, 0x1b0(t0)\n    addi s0, t2, 0\n'),
      RG_ONE_WITH('    li t1, -1\n', '    addi t1, x0, -1\n'),
      RG_ONE_WITH('    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n', '    li t1, -1\n    li t2, 0xd00001b8\n    sw t1, 0(t2)\n'),
    ],
    wrong: [
      [RG_ONE_WITH('    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n', ''), 'comes again and again'],
      [RG_ONE_WITH('    lw s0, 0x1b0(t0) # MTIME\n', ''), 'load it from MTIME'],
      [RG_ONE_WITH('    sw x0, 0x1bc(t0) # high half\n', ''), 'The high half of MTIMECMP holds 0xffffffff'],
      [RG_ONE_WITH('    csrs mie, t1\n', ''), 'No bit of `mie` is on'],
      [RG_ONE_WITH('    csrsi mstatus, 8 # MIE, bit 3\n', ''), 'Bit 3 of `mstatus` is off'],
      [RG_ONE_WITH('0x18(t0) # sets', '0x20(t0)'), 'The LED never comes on'],
      [RG_ONE_WITH('    la t0, handler\n    csrw mtvec, t0\n', ''), 'The register `mtvec` holds 0'],
      [RG_ONE_WITH('    mret\n', ''), 'The handler has no `mret`'],
      // A jump back to `sleep` in place of `mret`: bit 3 of `mstatus` stays off.
      [RG_ONE_WITH('    mret\n', '    j sleep\n'), 'The handler has no `mret`'],
      [RG_ONE_WITH('li t1, 500000', 'li t1, 50000'), 'about 500000'],
      [[RG_ONE[0]], 'The handler is still empty'],
      // A load from an address that is not a multiple of 4 faults, and its trap comes back to the handler.
      [RG_ONE_WITH('    lw s0, 0x1b0(t0) # MTIME\n', '    lw s0, 0x1b2(t0)\n'), 'holds an address, such as SIO'],
      // A store of the set-up through `t1`, which holds 1 from `setup`: it faults before `csrsi`, again and again.
      [RG_ONE_WITH('    sw x0, 0x1bc(t0) # high half\n', '    sw x0, 0x1bc(t1)\n'), 'faults before `csrsi` turns on interrupts'],
      // No SIO in `t0` after the handler's address. The store at MTIMECMPH faults once, and the handler puts SIO in `t0` for the return.
      [RG_ONE_WITH('    li t0, 0xd0000000 # SIO\n    sw x0', '    sw x0'), 'faults once, and its trap runs the handler'],
      // `t0` in place of `t1` for 500000. The store at MTIMECMP then faults once in the same way.
      [RG_ONE_WITH('    li t1, 500000\n', '    li t0, 500000\n'), 'faults once, and its trap runs the handler'],
      // A number written in passes the model's check, but is not the time of the light.
      [RG_ONE_WITH('    lw s0, 0x1b0(t0) # MTIME\n', '    li s0, 500000\n'), 'not a number written in'],
      // 8 in place of 0x80: bit 3 of `mie` is on, but not the timer's bit 7.
      [RG_ONE_WITH('0x80 # timer, bit 7', '8'), 'the timer\u2019s interrupt never came'],
      // Without -1, MTIMECMP gets 1 << 25: beyond the check's time, but not for ever.
      [RG_ONE_WITH('    li t1, -1\n', ''), 'should store -1 at MTIMECMP'],
      // -1 put in `t1` first, and `t1` then used for bit 25: MTIMECMP gets 1 << 25.
      [RG_ONE_WITH('    li t1, -1\n', '').map(([a, b]) => [a, b.startsWith('    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25') ? '    li t1, -1\n' + b : b]), 'should store -1 at MTIMECMP'],
      // 3 in place of 8 for bit 3 of `mstatus`.
      [RG_ONE_WITH('csrsi mstatus, 8 # MIE, bit 3', 'csrsi mstatus, 3'), 'needs 8 and not 3'],
      // The store of -1 below `mret`: it never runs, and the timer comes again and again.
      [RG_ONE_WITH('    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n', '    mret\n    sw t1, 0x1b8(t0) # MTIMECMP\n'), 'so it never runs'],
    ],
  },
  'projects/reaction-game/measure': {
    fault: {phase: 'registers', hint: 'Bit 11 of `mie` is off'},
    right: [
      RG_TWO(),
      RG_TWO(RG_CLEAR + RG_MEASURE.replace('sw t2, 0x20(t0) # clears', 'sw t2, 0x28(t0)')),
      RG_TWO(RG_MEASURE + RG_CLEAR),
    ],
    wrong: [
      [RG_TWO(RG_CLEAR + RG_MEASURE.replace('sub s1, t1, s0', 'sub s1, s0, t1')), 'the wrong way round'],
      [RG_TWO(RG_CLEAR + RG_MEASURE.replace('    sub s1, t1, s0\n', '')), 'subtract `s0` from it'],
      [RG_TWO(RG_CLEAR + RG_MEASURE.replace('    sw t2, 0x20(t0) # clears\n', '')), 'store bit 25 at 0x20 past SIO'],
      [RG_TWO(RG_MEASURE), 'its bit in INTR1 stays on'],
      // Without the address of INTR1, the clear stores through `t0`, which still holds `mcause`, and faults.
      [RG_TWO(RG_CLEAR.replace('    li t0, 0x40028234 # INTR1\n', '') + RG_MEASURE), 'put the right address in its register'],
      [RG_TWO(undefined, RG_PINS.replace('    csrs 0xbe0, t1 # meiea\n', '')), 'IRQ 21, the interrupt of IO_BANK0'],
      [RG_TWO(undefined, RG_PINS.replace('    sw t1, 0(t0)\n', '')), 'No bit of pin 15 is on in PROC0_INTE1'],
      [RG_TWO().map(([a, b]) => [a, b.replace('beq t0, t1, light', 'bne t0, t1, light')]), 'went to the press\u2019s part'],
      // The press's part goes back to `sleep`, not with `mret`: no later interrupt would come.
      [RG_TWO().map(([a, b]) => [a, b.replace('    mret\nlight:', '    j sleep\nlight:')]), 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
      [RG_TWO(RG_CLEAR + RG_MEASURE.replace('    li s0, 0\n', '    li s0, 0\n    li s1, 300000\n')), 'pressed at 1.2 seconds'],
      // MTIMECMP gets the 1 that `setup` left in `t1`, so the LED comes on at once.
      [[...RG_TWO(), ['    li t1, 500000\n', '']], 'came on long before half a second'],
      // The rise of pin 15, bit 31, in PROC0_INTE1: alone, or in INTR1 as well.
      [RG_TWO(undefined, RG_PINS.replace('1 << 30 # pin 15 falls', '1 << 31')), 'Bit 31 of PROC0_INTE1 is for a rise'],
      [RG_TWO(RG_CLEAR.replace('1 << 30', '1 << 31') + RG_MEASURE, RG_PINS.replace('1 << 30 # pin 15 falls', '1 << 31')), 'Bit 31 of PROC0_INTE1 is for a rise'],
      // 30 in place of 1 << 30 in PROC0_INTE1: other pins' bits, and a level that no store to INTR1 clears.
      [RG_TWO(undefined, RG_PINS.replace('1 << 30 # pin 15 falls', '30')), 'Another pin\u2019s interrupt comes again and again'],
      [RG_TWO(undefined, RG_PINS.replace('    li t1, 1 << 30 # pin 15 falls\n', '')), 'Another pin\u2019s interrupt comes again and again'],
      // The set-up stores at MTIMECMP through `t0`, which holds the handler's address: one fault, whose trap runs the press's part.
      [[...RG_TWO(), ['    li t0, 0xd0000000 # SIO\n    sw x0, 0x1bc(t0)', '    sw x0, 0x1bc(t0)']], 'faults once'],
      // The timer's part without SIO in `t0`, as step 1 allows: `t0` holds the cause, and the store faults once.
      [[...RG_TWO(), ['light:\n    li t0, 0xd0000000 # SIO\n', 'light:\n']], 'while `t0` still holds the cause'],
      // The same with the timer's part first, under `bne t0, t1, press`.
      [[RG_TWO()[0], ['handler:\n', 'handler:\n    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    bne t0, t1, press\n' + RG_LIGHT.replace('    li t0, 0xd0000000 # SIO\n', '') + 'press:\n' + RG_CLEAR + RG_MEASURE + '    mret\nlight:\n']], 'while `t0` still holds the cause'],
      // A slip in the timer's part, `t0` for `t1`: its store faults once, and the press's part puts SIO in `t0` again.
      [[...RG_TWO(), ['light:\n    li t0, 0xd0000000 # SIO\n    li t1, 1 << 25', 'light:\n    li t0, 0xd0000000 # SIO\n    li t0, 1 << 25']], 'of the set-up and of the timer\u2019s part'],
      // 0x88 in place of 0x880: bit 3 of `mie` on, and bit 11 off.
      [RG_TWO().map(([from, to]) => [from, to.replace('0x880 # timer and pins', '0x88')]), 'Bit 11 of `mie` is off'],
      // The timer's part, last in the handler, with no `mret`: it runs on into `setup`.
      [[...RG_TWO(), ['    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n#file', '    sw t1, 0x1b8(t0) # MTIMECMP\n#file']], 'runs on into `setup`'],
      // The same with the new lines at the left edge.
      [[...RG_TWO(), ['    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n#file', '    sw t1, 0x1b8(t0) # MTIMECMP\n#file']].map(RG_FLAT), 'runs on into `setup`'],
      // The timer's part first, with no `mret`: each light runs on into the press's part.
      [[RG_TWO()[0], ['handler:\n', 'handler:\n    csrr t0, mcause\n    li t1, 0x80000007 # the timer\n    bne t0, t1, press\n' + RG_LIGHT.replace('    mret\n', '') + 'press:\n' + RG_CLEAR + RG_MEASURE + '    mret\nlight:\n']], 'The LED goes off as soon as it lights'],
      // The last two lines of the timer's part swapped: the store of -1 comes after `mret` and never runs.
      [[...RG_TWO(), ['    sw t1, 0x1b8(t0) # MTIMECMP\n    mret\n#file', '    mret\n    sw t1, 0x1b8(t0) # MTIMECMP\n#file']], 'so it never runs'],
      // The label `light` indented as the lines are, and the subtraction turned round: a label is no line that never runs.
      [RG_TWO(RG_CLEAR + RG_MEASURE.replace('sub s1, t1, s0', 'sub s1, s0, t1')).map(([a, b]) => [a, b.replace('    mret\nlight:', '    mret\n    light:')]), 'the wrong way round'],
    ],
  },
  'projects/reaction-game/too-early': {
    fault: {phase: 'registers', hint: 'should count the early press'},
    right: [
      RG_EARLY('    beq s0, x0, early\n'),
      RG_EARLY('    beqz s0, early\n'),
      RG_EARLY('    beq s0, x0, early\n').map(RG_TOO),
      RG_TIMER(RG_EARLY('    beq s0, x0, early\n')),
      // The early part first, under a branch over it.
      [RG_S3, [RG_CLEAR + RG_MEASURE + '    mret\n', RG_CLEAR + '    bnez s0, fair\nearly:\n    addi s3, s3, 1\n    mret\nfair:\n' + RG_MEASURE + '    mret\n']],
    ],
    wrong: [
      [RG_EARLY('    bne s0, x0, early\n'), 'hold about 300000'],
      [RG_EARLY(''), 'Test `s0` after the clear'],
      [[[RG_CLEAR + RG_MEASURE + '    mret\n', RG_CLEAR + '    beq s0, x0, early\n' + RG_MEASURE + '    mret\nearly:\n    addi s3, s3, 1\n    mret\n']], 'works only if a register holds 0'],
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n', '')]), 'should count the early press'],
      // The same with the label `early` indented.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n', '').replace('    mret\nearly:', '    mret\n    early:')]), 'should count the early press'],
      [[...RG_EARLY('    beq s0, x0, early\n'), ['    li t1, 500000\n', '']], 'the press at 0.2 seconds counted as fair'],
      // The test before the clear: the early press is never cleared, and comes again and again.
      [[RG_S3, [RG_CLEAR + RG_MEASURE + '    mret\n', '    beq s0, x0, early\n' + RG_CLEAR + RG_MEASURE + '    mret\nearly:\n    addi s3, s3, 1\n    mret\n']], 'Test `s0` after the clear'],
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n    mret\n', '    addi s3, s3, 1\n')]), 'runs on into the timer\u2019s part'],
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li s0, 0\n    mret\nearly:', '    li s0, 0\nearly:')]), 'runs on into the early part'],
      // The same with the new lines at the left edge.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li s0, 0\n    mret\nearly:', '    li s0, 0\nearly:')]).map(RG_FLAT), 'runs on into the early part'],
      // The same two, with `too_early` as the label.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li s0, 0\n    mret\nearly:', '    li s0, 0\nearly:')]).map(RG_TOO), 'runs on into the early part'],
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n    mret\n', '    addi s3, s3, 1\n')]).map(RG_TOO), 'runs on into the timer\u2019s part'],
      // The same program as step 2's with `j sleep`: the fair press's part has no `mret`.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li s0, 0\n    mret\nearly:', '    li s0, 0\n    j sleep\nearly:')]), 'bit 3 of `mstatus` stays off', 'Only `mret` turns the bit on again'],
      // The branch over the early part is no part without `mret`: a mistake elsewhere gets its own hint.
      [[RG_S3, [RG_CLEAR + RG_MEASURE + '    mret\n', RG_CLEAR + '    bnez s0, fair\nearly:\n    addi s3, s3, 1\n    mret\nfair:\n' + RG_MEASURE.replace('    sw t2, 0x20(t0) # clears\n', '') + '    mret\n']], 'The LED stays on after the press'],
      // The test at the end of the press's part, after `s0` went back to 0.
      [[RG_S3, [RG_CLEAR + RG_MEASURE + '    mret\n', RG_CLEAR + RG_MEASURE + '    beq s0, x0, early\n    mret\nearly:\n    addi s3, s3, 1\n    mret\n']], 'comes after `s0` goes back to 0'],
      [[[RG_S3[0], RG_S3[1].replace('li s3, 0', 'li s3, 1')], RG_EARLY('    beq s0, x0, early\n')[1]], 'should start at 0'],
      // `s0` never goes back to 0: a press after the fair one counts as fair too.
      [[...RG_EARLY('    beq s0, x0, early\n'), ['    li s0, 0\n    mret\nearly:', '    mret\nearly:']], 'Does `s0` go back to 0 at the fair press?'],
      // The early part puts 1 in `s3` from `s0`, which is 0 there: right for one early press only.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('addi s3, s3, 1', 'addi s3, s0, 1')]), 'With two before the light'],
      // The test of `s0` goes to `light`: the early press lights the LED, and nothing counts it.
      [RG_EARLY('    beq s0, x0, light\n'), 'goes to the part `light` at the early press'],
      // The same two, with `timer` as the label of the timer's part.
      [RG_TIMER(RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n    mret\n', '    addi s3, s3, 1\n')])), 'runs on into the timer\u2019s part'],
      [RG_TIMER(RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n    mret\n', '    addi s3, s3, 1\n')]).map(RG_TOO)), 'runs on into the timer\u2019s part'],
      // The count after the `mret` of the early part never runs.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    addi s3, s3, 1\n    mret\n', '    mret\n    addi s3, s3, 1\n')]), '`mret` goes back before the count'],
      // The label `early` above the press's `mret`: the early part goes back before its count.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li s0, 0\n    mret\nearly:\n', '    li s0, 0\nearly:\n    mret\n')]), '`mret` goes back before the count'],
      // The test of `s0` below the subtraction: the press after the fair one writes `s1`.
      [RG_EARLY('').map(([a, b]) => [a, b.replace('    sub s1, t1, s0\n', '    sub s1, t1, s0\n    beq s0, x0, early\n')]), 'and `s1` changed at that press'],
      // The clear stores the cause that is still in `t1`: the early press comes again and again.
      [RG_EARLY('    beq s0, x0, early\n').map(([a, b]) => [a, b.replace('    li t1, 1 << 30 # pin 15 fell\n', '')]), 'Does the clear store bit 30 at INTR1'],
    ],
  },
  'projects/reaction-game/rounds': {
    fault: {phase: 'registers', hint: 'Only one round came'},
    right: [
      RG_FOUR(),
      RG_FOUR(undefined, RG_MORE).concat([['    li t1, -1\n', '    li t1, 0xFFFFFFFF\n']]),
      RG_FOUR(RG_ROUND.replace('bgeu s1, s2, slower', 'bltu s2, s1, slower')),
      RG_FOUR(RG_ROUND.replace('    li t2, 500000\n    add t1, t1, t2\n', '    lw t1, 0x1b0(t0)\n    li t2, 500000\n    add t1, t1, t2\n')),
      // The new lines at the left edge.
      RG_FOUR().map(RG_FLAT),
    ],
    wrong: [
      [RG_FOUR(RG_ROUND.replace('bgeu s1, s2', 'bgeu s2, s1')), 'keeps the slowest time'],
      // The copy into the best time goes to the wrong register: `s3` or `s4` then holds a time.
      [RG_FOUR(RG_ROUND.replace('mv s2, s1', 'mv s3, s1')), 'another line writes it too'],
      [RG_FOUR(RG_ROUND.replace('mv s2, s1', 'mv s4, s1')), 'another line writes it too'],
      // A signed `bge`: -1 is then the smallest number, and the best time stays -1.
      [RG_FOUR(RG_ROUND.replace('bgeu s1, s2', 'bge s1, s2')), 'compares numbers with a sign'],
      // `s3` set from `s4`, not counted: right while each early press follows one more round, as before.
      [[...RG_FOUR(), ['addi s3, s3, 1', 'addi s3, s4, 1']], 'pressed before the first light'],
      [RG_FOUR(undefined, [RG_MORE[0], RG_MORE[1].replace('li s2, -1', 'li s2, 0')]), 'Let it start at -1'],
      [RG_FOUR(undefined, [RG_MORE[0], RG_MORE[1].replace('li s4, 0', 'li s4, 1')]), 'should start at 0'],
      [RG_FOUR(RG_ROUND.replace('    addi s4, s4, 1\n', '')), 'should count the rounds'],
      [RG_FOUR(RG_ROUND.replace('    sw t1, 0x1b8(t0) # MTIMECMP\n', '')), 'Only one round came'],
      [RG_FOUR(RG_ROUND.replace('    sw t1, 0x1b8(t0) # MTIMECMP\n', '    sw t1, 0x1b8(t2)\n')), 'put the right address in its register'],
      [RG_FOUR(RG_ROUND.replace('    li t2, 500000\n    add t1, t1, t2\n', '    li t1, 500000\n')), 'from the MTIME of the press'],
      // Step 4's own presses are all fair. Other presses test what step 3 did: the early part, and `s0` back to 0.
      [[RG_MORE, ['    li s0, 0\n    mret\nearly:', RG_ROUND + '    mret\nearly:']], 'pressed before the first light'],
      [[...RG_FOUR(), ['    beq s0, x0, early\n', '']], 'pressed before the first light'],
      [[...RG_FOUR(), ['    li t1, 500000\n', '']], 'The first light should still come at half a second'],
      [[...RG_FOUR(), ['    li t1, -1\n', '']], 'store -1 at MTIMECMP each time it lights the LED'],
      // `s4` counts the lights, not the fair presses: right for three rounds, but not for one.
      [[...RG_FOUR(RG_ROUND.replace('    addi s4, s4, 1\n', '')), ['    lw s0, 0x1b0(t0) # MTIME\n', '    lw s0, 0x1b0(t0) # MTIME\n    addi s4, s4, 1\n']], 'Does only a fair press add 1 to `s4` there?'],
      // The label `slower` below the next light's wait: after a slower round, the wait is 1 << 25 ticks.
      [RG_FOUR(RG_ROUND.replace('slower:\n    li t2, 500000\n', '    li t2, 500000\nslower:\n')), 'With a round slower than the best'],
      // A wait of 400000: the lights come at other times, and the hint asks about the next light.
      [RG_FOUR(RG_ROUND.replace('    li t2, 500000\n', '    li t2, 400000\n')), 'Does the next light come 500000 ticks after the press'],
      // A wait of 550000: six changes and lit spans near a fair game's, but the lights come late.
      [RG_FOUR(RG_ROUND.replace('    li t2, 500000\n', '    li t2, 550000\n')), 'Does the next light come 500000 ticks after the press'],
      // The test of the best time goes to `early`: a slower round counts as early.
      [RG_FOUR(RG_ROUND.replace('bgeu s1, s2, slower', 'bgeu s1, s2, early')), 'a fair press counted as early'],
      // The lights come on time, but `s0` goes back to 0 before the subtraction.
      [[...RG_FOUR(), ['    sub s1, t1, s0\n', '    li s0, 0\n    sub s1, t1, s0\n']], 'before `s0` goes back to 0'],
      // The timer's part stops the timer through `mie` in place of -1 at MTIMECMP. Step 4 needs `mie` on.
      [[...RG_FOUR(), ['    li t1, -1\n    sw t1, 0x1b8(t0) # MTIMECMP\n', '    li t1, 0x80\n    csrc mie, t1\n']], 'bit 7 of `mie` is off after the light'],
      // The lines of the round below the press's `mret`: they never run.
      [[RG_MORE, ['    li s0, 0\n    mret\nearly:', '    li s0, 0\n    mret\n' + RG_ROUND + 'early:']], 'so it never runs'],
      // The same with the new lines at the left edge.
      [[RG_MORE, ['    li s0, 0\n    mret\nearly:', '    li s0, 0\n    mret\n' + RG_ROUND + 'early:']].map(RG_FLAT), 'so it never runs'],
      // The press's part shares the return of an early part named `too_early` here. Every press then counts as early.
      [[RG_MORE, ['    beq s0, x0, early\n', '    beq s0, x0, too_early\n'], ['    li s0, 0\n    mret\nearly:', '    li s0, 0\n' + RG_ROUND + 'too_early:']], 'runs on into the early part'],
      // The count under the test of the best time: a slower round is not counted.
      [RG_FOUR(RG_ROUND.replace('    addi s4, s4, 1\n    bgeu s1, s2, slower\n', '    bgeu s1, s2, slower\n    addi s4, s4, 1\n')), 'skips the count after a slower round'],
      // The LED turned off through `t1`, as the timer's part lights it, which is right in step 2. Then `t1` no longer holds MTIME.
      [[...RG_FOUR(), ['    li t2, 1 << 25 # pin 25\n    sw t2, 0x20(t0) # clears\n', '    li t1, 1 << 25 # pin 25\n    sw t1, 0x20(t0) # clears\n']], 'let no line between write over the register of MTIME'],
      [RG_FOUR(RG_ROUND.replace('    li t2, 500000\n', '    li t2, 5000000\n')), 'Store MTIME of the press plus 500000'],
      // The test of `s0` after the subtraction: an early press after the last fair one writes `s1`.
      [[...RG_FOUR(), ['    beq s0, x0, early\n    li t0, 0xd0000000 # SIO\n    lw t1, 0x1b0(t0) # MTIME\n    sub s1, t1, s0\n', '    li t0, 0xd0000000 # SIO\n    lw t1, 0x1b0(t0) # MTIME\n    sub s1, t1, s0\n    beq s0, x0, early\n']], 'pressed before the first light'],
    ],
  },
};
