// SPDX-License-Identifier: MIT
import {asm, FAULTS, OFF} from '../system.mjs';
import {WHOLE} from './scripts.mjs';

export default {
  id: 'more-practice',
  title: 'Send a number as digits',
  objective: 'Optional. Send the decimal digits of a number through the serial port.',
  intro: [
    'The serial port sends bytes, so a number goes out as the letters of its digits. The digit 4 is the byte 48 + 4, because 48 is the letter 0.',
  ],
  action: 'run',
  registers: ['a0', 's0', 's1'],
  fix: {
    goal: [
      'Write the function `digits` here. It gets a number from 0 to 999 in `a0` and sends its decimal digits, without zeros in front.', 'For the number in the program, Output should show exactly this:',
      {code: '407'},
      'The function `put` waits for the port and sends the byte in `a0` for you. The page also tries the numbers 7, 90 and 0.',
    ],
    program: asm`
#file main.s
.text
.globl _start
_start:
    la sp, stack_top
    li a0, 407
    call digits
${OFF}
# Send the digits of a0
digits:
    ret

# Send the byte in a0
put:
    li t0, 0x10000000
wait:
    lbu t1, 5(t0)
    andi t1, t1, 0x20
    beq t1, x0, wait
    sb a0, 0(t0)
    ret
#file link.ld
${WHOLE}`,
    expect: {out: '407'},
    again: [
      {name: 'one digit', register: 'a0', from: 407, to: 7, expect: {out: '7'}},
      {name: 'two digits', register: 'a0', from: 407, to: 90, expect: {out: '90'}},
      {name: 'zero', register: 'a0', from: 407, to: 0, expect: {out: '0'}},
    ],
    hints: [
      ...FAULTS.slice(0, -1),
      {phase: 'crash', source: String.raw`^(?![^]*\bdigits:[^]*\bsd\s+ra\b)`, text: 'The machine stopped at a fault. The function `digits` calls `put` so it must save its return address on the stack first. It keeps its numbers in registers that `put` does not change.'},
      {phase: 'endless', source: String.raw`^(?![^]*\bdigits:[^]*\bsd\s+ra\b)`, text: 'The program never ends. Does `digits` save `ra` before its first call, and load it back at the end? Without that, `ret` goes back into `digits` again.'},
      {phase: 'again', fails: ['zero'], text: 'Nearly. For 0 the function should send one digit, 0.'},
      {phase: 'again', text: 'Nearly. Another number came out with zeros in front, or with a digit missing. Send the hundreds only when the number is 100 or more, and the tens when it is 10 or more.'},
      {phase: 'output', text: 'Output is not right yet. Take each digit with `divu` and `remu` by 100 and 10. Add 48, and send it with a call of `put` each time.'},
      FAULTS.at(-1),
    ],
    general: 'Take the digits with `divu` and `remu` by 100 and 10. Add 48 to each, and send it with `put` without zeros in front. Output should show exactly this:',
    solution: {change: [['digits:\n    ret\n', `digits:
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
`]], why: 'Each digit comes from `divu` and `remu` with 48 added, and the hundreds and tens go out only for a number that large.'},
    pass: 'The function sends the digits of any number from 0 to 999, with no zeros in front. The page also tried 7, 90 and 0.',
  },
};
