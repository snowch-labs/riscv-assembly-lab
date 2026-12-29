// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF, SCRIPT} from '../system.mjs';

export default {
  id: 'read-clock',
  title: 'A clock that runs by itself',
  objective: 'Read the count `mtime` of the timer, and wait until it has reached a number.',
  intro: [
    'The machine has a timer. Its count `mtime` is at the address 0x0200bff8, and a load reads it like memory. The name `mtime` is short for machine time.',
    'This program loads the count into `t1` first. After a loop of 100 rounds, it loads the count into `t2` as well.',
  ],
  program: asm`
#file main.s
.text
.globl _start
_start:
    li t0, 0x0200bff8
    ld t1, 0(t0)
    li t3, 100
loop:
    addi t3, t3, -1
    bne t3, x0, loop
    ld t2, 0(t0)
${OFF}#file link.ld
${SCRIPT}`,
  action: 'run',
  stepIn: 'why',
  registers: ['t1', 't2', 't3'],
  question: {
    file: 'main.s', line: 10, until: 'end',
    text: 'The first load gives 0. Nothing stores at that address. What does `t2` hold after the second load?',
    choices: [
      {value: 'A', label: '0, as nothing stored there', mistake: 'A device keeps what was last stored, as memory does',
        head: 'You chose A, but `t2` holds 12.',
        text: 'The timer is a device, not memory. It counts up by itself while the program runs, so the second load reads a larger number.'},
      {value: 'B', label: '12', right: true,
        head: 'You chose B. Your guess is right.',
        text: 'The loop ran about 200 instructions. On this machine the timer counts 1 for every 16 instructions, so it had reached 12.'},
      {value: 'C', label: '200, one for each instruction', mistake: 'The timer counts instructions',
        head: 'You chose C, but `t2` holds 12.',
        text: 'The timer counts ticks of a clock, not instructions. On this machine a tick takes the time of 16 instructions.'},
    ],
    none: {head: 'The register `t2` holds 12, as in B.', text: 'The timer counted up by itself while the loop ran, 1 for every 16 instructions.'},
  },
  run: 'Choose Run. Then compare `t1` with `t2` in Registers.',
  follow: 'Choose Step, then Next round a few times. Watch the loop count down, while the timer counts up out of sight.',
  why: [
    'Line 5 loads `mtime` at the start, when it is still 0. The loop then runs 200 instructions. Line 10 loads `mtime` again, and gets 12.',
    'Nothing in the program stored a number there. The timer is a device, and a device can change what a load reads. This one counts up by itself.',
    {head: 'How fast it counts'},
    'On a real board the timer counts at a fixed rate, such as a million ticks a second. This machine counts 1 tick for every 16 instructions, so each run gives the same numbers.',
    'QEMU\u2019s timer follows the real time instead. Its numbers there change from run to run.',
    {head: 'Wait for a time'},
    'A program can wait until the timer has reached a number. The loop must load `mtime` again in each round, or it never sees a new number:',
    {code: 'wait:\n    ld t1, 0(t0)\n    blt t1, t2, wait'},
  ],
  tries: ['Change the 100 on line 6 to 400. Run again. How large is `t2` now?'],
  takeaway: 'The timer `mtime` counts up by itself. A program that waits for it loads it again in each round.',
  fix: {
    goal: ['The program should wait until `mtime` has reached the number that `a3` holds. Then it turns the machine off. At the end `a4` should hold 50. The program never ends now.'],
    program: asm`
#file main.s
.text
.globl _start
_start:
    li a2, 0x0200bff8
    li a3, 50
    ld a4, 0(a2)
check:
    bge a4, a3, done
    j check
done:
${OFF}#file link.ld
${SCRIPT}`,
    registers: ['a3', 'a4'],
    expect: {a4: 50},
    again: [{register: 'a3', from: 50, to: 90, expect: {a4: 90}}],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'endless', source: String.raw`^(?![^]*\bcheck:\s*\n\s*l[bhwd]u?\s+a4\s*,\s*-?\d+\s*\(\s*a2\s*\))`, text: 'The loop compares `a4` again and again, but nothing loads a new number into it. So the program waits for ever. Put the label on the load.',
        more: 'Move the label `check` up one line, so that it stands right before the `ld` line.'},
      {phase: 'endless', source: String.raw`\bcheck:\s*\n\s*l[bh]u?\s`, text: 'The loop loads `mtime` in each round, but only 1 or 2 of its bytes. This timer gives its count only to a load of 4 or 8 bytes. Load it with an `ld` line.'},
      {phase: 'endless', text: 'The program never ends now. Does the loop load `mtime` again in each round? It should leave the loop once `a4` holds as much as `a3` does.'},
      {phase: 'registers', text: 'The program ends, but `a4` is not 50. Does `a3` still hold 50 there? The loop should go on only once `a4` is as large, and load the timer in each round.'},
      FAULTS.at(-1),
    ],
    general: 'The loop should load `mtime` again in each round. It goes on once the timer has reached the number that `a3` holds.',
    solution: {change: [['    ld a4, 0(a2)\ncheck:\n', 'check:\n    ld a4, 0(a2)\n']], why: 'The loop now loads `mtime` in each round, so it sees the timer count up.'},
    pass: 'The loop now loads `mtime` in each round, and goes on as soon as the timer has reached the number. The page also tried another number.',
  },
};
