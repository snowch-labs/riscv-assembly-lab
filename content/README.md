# Lesson content

A lesson is data, with no page layout. The programs, the text and the checks are
here. `course.mjs` lists the lessons in order. `system.mjs` holds the service
numbers and the last lines that every program shares. `playground.mjs` holds the
blank program and the challenges of the playground page. A challenge is a `fix` with a title.

| Field | What it holds |
| --- | --- |
| `id`, `folder` | The lesson's number, and its page's address inside the chapter |
| `title`, `objective` | The heading, and the line in the chapter's list |
| `intro`, `note` | What the learner reads before the question |
| `program` | The example |
| `action` | `run` or `step`: the main thing to do in this lesson |
| `output`, `status`, `registers` | What the page shows after a run. At most four registers, so they fit in one row on a phone |
| `noStep` | The lesson shows no Step button yet |
| `question` | `line` it is about, `choices` with one `right`, and `none` for a learner who did not guess. The answer comes when that line has run, or with `until: 'end'` when the program has ended |
| `run`, `why`, `tries`, `takeaway` | The rest of the steps |
| `fix` | A program to mend: `goal`, `program`, `expect`, `again`, `hints`, `general`, `pass` |

A choice shows its `label`, or its `output`, or else its `value`. Its `head` and `text`
show after the run. A wrong choice says in `mistake` which wrong idea it tests. The page does not show it.

In text, `` `code` `` marks code. A `list` is a bulleted list and `code` a block.

`expect` and `again` say how a program is checked, and `src/check.mjs` does it. A
hint is used when everything it names is true. The first one that fits is shown, so
put the particular ones first. `tests/attempts.mjs` holds right and wrong answers for
every program to mend. Add to it whenever a hint is added.
