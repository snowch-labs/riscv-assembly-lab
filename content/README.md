# Lesson content

A lesson is data, with no page layout. The programs, the text and the checks are
here. `course.mjs` lists the lessons in order. `system.mjs` holds the service
numbers and the last lines that every program shares. `playground.mjs` holds the
blank program and the challenges of the playground page. A challenge is a `fix` with a title.

## How to write a lesson

Chapter 1 is the model. `chapter-1/add.mjs` is a good one to copy.

1. **Choose one idea.** If the text needs "also", it may be two lessons.
2. **Look at what comes before it.** Use only words, registers and instructions that an
   earlier lesson has explained. Put a lesson where the last one leaves the learner.
   Text names another lesson as `lesson {add}` and the build puts its number there. To
   move a lesson, move it in `course.mjs`.
3. **Write the example.** About ten lines, and 33 characters wide at most, so that a
   phone shows all of it. The new idea is on one line.
4. **Ask a question that is worth a guess.** It is about the new idea, and it comes
   before the run. Each wrong choice is something that people really believe. Say what
   in `mistake`. Two choices are often a coin toss, so look for a third.
5. **Say what to do, and let the learner see it.** Give `stepOnly` to a lesson whose
   point is lost when the whole program runs at once.
6. **Explain what happened.** Two to four short pieces that name the lines. The
   sentence to remember must be true for the whole course, also for instructions that
   come later. "An `addi` reads" is safe where "an instruction reads" is not.
7. **Give a program to mend that the example does not solve.** Use other numbers and
   other registers, or put the fault in another line. Copying the example must fail. A
   learner who has the idea needs one small change.
8. **Check what the program does, not how it is written.** Every right way passes. Say
   in `again` which numbers the page changes, for each number that the answer depends
   on, so that a typed answer fails.
9. **Write the hints from real mistakes.** A hint says what the learner can see and
   where to look. It does not give the answer.
10. **Put it all in `tests/attempts.mjs`:** several right ways, the wrong ways that you
    can think of, and copying the example. Run them on the real runtime.

Read the page as a beginner on a phone before you ask for a review. Most lessons should
take three to five minutes.

A chapter ends with a task, where the learner writes the calculation, and an optional
page with more practice.

## Fields

| Field | What it holds |
| --- | --- |
| `id` | The lesson's name. It is in the page's address, and the learner's saved work goes by it, so it never changes. No number in it |
| `title`, `objective` | The heading, and the line in the chapter's list |
| `intro`, `note` | What the learner reads before the question |
| `program` | The example |
| `action` | `run` or `step`: the main thing to do in this lesson |
| `output`, `status`, `registers` | What the page shows after a run. At most four registers, so they fit in one row on a phone |
| `noStep`, `stepOnly` | The lesson shows no Step button, or no Run button beside Step |
| `question` | `line` it is about, `choices` with one `right`, and `none` for a learner who did not guess. The answer comes when that line has run, with `until: 'end'` when the program has ended, or with `until: 'crash'` when it broke off |
| `run`, `why`, `tries`, `takeaway` | The rest of the steps |
| `fix` | A program to mend: `goal`, `program`, `expect`, `again`, `hints`, `general`, `pass`, and `registers` if they are not those of the example |

A choice shows its `label`, or its `output`, or else its `value`. Its `head` and `text`
show after the run. A wrong choice says in `mistake` which wrong idea it tests. The page does not show it.

In text, `` `code` `` marks code. A `list` is a bulleted list and `code` a block.

`expect` and `again` say how a program is checked, and `src/check.mjs` does it. A
hint is used when everything it names is true. The first one that fits is shown, so
put the particular ones first. `tests/attempts.mjs` holds right and wrong answers for
every program to mend. Add to it whenever a hint is added.
