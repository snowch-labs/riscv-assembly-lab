# Plan: Functions

Chapter 8, folder `functions`. All of it is written. Every program, fault and right answer below ran on
runtime-riscv v0.1.0-rc.2, and the numbers come from those runs.

**At the end the learner can** call a function with values, and write a function that calls another one and returns to
the right place.

**It needs** Chapter 4 (loads and stores) and Chapter 6 (a jump writes an address). The jump that keeps its way back is in Chapter 2.

## The lessons

| | Lesson | The one idea | The question, and what people believe | The program to fix |
|---|---|---|---|---|
| 1 | Call a function with a value | A value goes in by `a0`, and the answer comes out there. | Two calls of `triple` with 3: 3, 9 or **27** | The answer is left in `t0` |
| 2 | What a call leaves behind | Only the s registers are safe during a call. | What is left of a number in `t0`: 115, **25** or 15 | The first answer waits in `t1` |
| 3 | Room for a function on the stack | A function that uses an s register stores the old number and loads it again. | What `s1` holds after the call: 15, **110** or 10 in the sum | The load is missing |
| 4 | A function that calls another one | A function stores its own `ra` before it calls. | What `ra` holds after a call inside a function: the first way back, **the next line**, or both | `ra` is stored after the call |
| 5 | A function that calls itself | Each call has its own room. | How often the stack gets room for the number 3: once, **three times**, four times | The number waits in a register |

**The task: the average of a list.** `total` is given. The learner writes `average`, which calls `total`, keeps the count
and its own way back on the stack, and gives 0 for a list with no numbers.

**More practice, optional:** choose a function from a list of addresses (the old branch table), and a ninth value, which has no register.

## Choices

- Programs here may have 25 lines, because the learner has to see both sides of a call.
- `call` and `ret` come in lesson 1. The `jal` and `jr` of Chapter 2 do the same with a register that is named.
- The pictures of the stack have the low addresses on the left, as every other picture of memory in the course.
- A right answer that breaks the agreement passes, and the page says what is not safe about it.
- From the old course: leaf-call and argument-return-convention are lessons 1 and 2, stack-frame is lesson 3,
  nested-call-repair is lesson 4, stack-arguments-recursion is lesson 5 and a practice page. debug-statistics and the
  caller of array-string-library became the task.
