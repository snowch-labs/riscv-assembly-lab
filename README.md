# RISC-V Assembly

This is a course in RISC-V assembly that runs in the browser. It starts from the
beginning and goes one short lesson at a time.

The course is being built. Eight chapters and a playground for your own programs are the
first parts. When `runtime.json` names a release of the runtime, they are online at
[snowch-labs.github.io/riscv-assembly-lab](https://snowch-labs.github.io/riscv-assembly-lab/).

## Work on the course

You need Node.js 22 and Python 3. There is nothing to install.

```sh
node --test tests/*.test.mjs
node serve.mjs
```

The first command checks the lessons. The second builds the site and serves it on
your own computer. It prints the address.

## The runtime

Programs run in a release of [runtime-riscv](https://github.com/snowch-labs/runtime-riscv).
Its files are never kept here. `runtime.json` names the release, and that is called the
pin. Without a pin the course is offline, and one small page says so.

To pin a release, open a pull request with two files. `runtime.json` holds:

```json
{
  "runtimes": [
    {
      "repository": "snowch-labs/runtime-riscv",
      "tag": "runtime-riscv-v0.1.0-rc.2",
      "commit": "the commit of the tag",
      "inventory_sha256": "the SHA-256 of inventory.json, from the release page",
      "runtime_url": "https://snowch-labs.github.io/runtime-riscv/v0.1.0-rc.2/"
    }
  ]
}
```

These commands check the release and write `runtime-block.html`, the list of its source
files that every page shows:

```sh
python3 -B runtime_pin.py release .work/runtime
python3 -B runtime_pin.py fill .work/runtime
```

Merging that pull request puts the course on GitHub Pages. The deploy stops if `main` has
no ruleset. After adding one, start the workflow "Deploy the course" on `main` by hand.

To try the lessons with a release that was built but not published, name the output
folder of runtime-riscv's `tools/release/make.py`. The second command also runs every
program in the course, with right and wrong answers to every task.

```sh
node serve.mjs --release FOLDER
RISCV_RELEASE=FOLDER node --test tests/*.test.mjs
```

## Measure the start on a phone

Each page starts a machine of its own, so the start has to be fast on an ordinary phone.
The shared project's rule SE-31 sets the limits: ready within 2 seconds, and the first
result within 3 seconds of Run. The phone is at least three years old, the files are on it
already, and each time is the middle of five page openings. Measure again for each new
version of the runtime.

1. On the phone, open [lesson 1](https://snowch-labs.github.io/riscv-assembly-lab/first-programs/first-program/).
2. Go to step 2 and choose Run. This opening downloads the runtime, so it does not count.
   Close the introduction if it opens.
3. Wait ten seconds, so that the phone can keep the files.
4. Load the page again and choose Run. Do this five times, in the same tab.
5. Choose Code runner in the header. The two times are at the end of the panel. If it says
   that there are fewer than five openings, do step 4 again.

Write the result here, also when it is over a limit. The panel rounds up.

| Date | Phone and its age | Browser | Runtime | Ready (limit 2 s) | First result (limit 3 s) |
| --- | --- | --- | --- | --- | --- |
| Not measured yet | | | | | |

## The shared header

This command takes the shared files from another revision of the shared project. It
stops if they need a file that the course does not take yet.

```sh
node shell.mjs import REVISION
```

A deploy stops while `shell.json` names a revision that is not on that project's main.

`tests/browser.cjs` tests the pages in Chromium with Playwright, and `tests/offline.cjs` tests the course
after it was saved and the server is gone. Their first lines say how.

Each page names its styles and scripts with the version of all of them (`?v=`), so that a browser
never shows a new page with old styles. `course-files.json` lists every file for the saved copy.
`node build.mjs` writes both.

| Folder or file | What it holds |
| --- | --- |
| `content/` | The lessons, as data. Its README is the guide for authors |
| `layout.mjs`, `build.mjs` | Turn the lessons into pages |
| `src/workbench.mjs`, `src/machine.mjs` | The editor, registers, Run and Step, and the link to the code runner and the runtime. They know nothing about lessons |
| `src/start-times.mjs` | The start times at the end of the Code runner panel |
| `src/shell/`, `shell.json`, `shell.mjs` | The header, Settings and the code runner of the [shared project](https://github.com/snowch-labs/course-and-lab-shared), unchanged, the revision they are from, and the command that takes them from another revision |
| `src/header.mjs`, `src/kept.mjs`, `src/save-words.mjs` | Put the shared header and Settings on every page. Settings saves the course for use without a connection, writes the learner's work to a file and reads it back, and starts the course again. Files of an older version of the runtime go by themselves after a run |
| `src/riscv.css` | The looks of the parts that only this course has. Everything else comes from the shared `course-parts.css`, and a check on every pull request keeps it so |
| `src/steps.mjs` | Shows a lesson as four steps |
| `src/lesson.mjs`, `src/check.mjs`, `src/messages.mjs` | The guess and the program to fix, the check, and plain words for errors |
| `src/playground.mjs`, `src/programs.mjs` | The playground page, and the learner's own programs, kept in the browser |
| `runtime_pin.py`, `deploy.py` | The checks of the pinned release, and of a deploy |
| `manuals/` | The manual pages that the Manuals panel opens, built by the shared tool (see Manual pages) |
| `served-files.json` | Every file of the built site, with its licence and where it comes from. Shared's licence check reads it |
| `CONFORMANCE.json` | The course's answers to the shared project's rules, at the shared revision it names |

## Manual pages

Three entries of the Manuals panel open a manual page in the panel, to read without a connection:
write, clone and wait4 open write(2), clone(2) and wait4(2). The pages are in `manuals/`. They come
from the Linux man-pages project, version 6.03, as Debian 12 ships them in `manpages-dev`. Each page
ends with its licence, its authors and a link to its unmodified source, which is in the same folder.
`page` and `anchor` in `content/manuals.mjs` say which page and which part of it an entry opens, and
the button names that part, as in "Read clone(2) at The child termination signal". These entries
have no link to man7.org, which has the newer man-pages 6.20.

exit keeps its link to man7.org. Its page is _exit(2), and the shared tool takes no page whose name
starts with `_`. The RISC-V manuals and the assembler manual stay links only.

A lesson keeps its own pages for use without a connection: the panel reads them once the page is
idle. It does not fetch the rest of the set (`keepAll` is off in `src/header.mjs`).

`manuals/pages.json` lists the pages and where each licence was read. `manuals/packages.lock` pins
the Debian packages and the converter by version and SHA-256. The shared project's
[`platform/manuals`](https://github.com/snowch-labs/course-and-lab-shared/tree/5c592c3203b780a92cd124c715d201206cff48d7/platform/manuals),
at the revision in `shell.json`, builds the set from them. To build it again, which needs Docker,
with a checkout of that project at that revision in `.work/shared`:

```sh
sh .work/shared/platform/manuals/build.sh manuals
rm -rf manuals/out
python3 .work/shared/platform/manuals/check.py manuals
```

To add a page, add it to `pages.json` with the licence read from its own header, build, and give
its entry `page` and `anchor`. CI runs `check.py` on every pull request. It fails when a page lacks
its notice, its licence text or its source. `tests/site.test.mjs` fails when an entry names a page
or a part that the set does not have.

## Take the course offline

If it has to go at once, for example because of a licence concern:

1. Open the [Pages settings](https://github.com/snowch-labs/riscv-assembly-lab/settings/pages).
2. Next to "Your site is live at", open the menu with three dots and choose Unpublish site.
3. Open the workflow ["Deploy the course"](https://github.com/snowch-labs/riscv-assembly-lab/actions/workflows/deploy.yml).
   In its menu with three dots choose Disable workflow. Then no merge puts the course back.

People then see GitHub's own page for a site that is not there. To put the course back,
enable the workflow and start it on `main` by hand.

A pull request can do it too. It takes longer, and one small page then says that the course
is not online now:

- **For the first release:** choose Revert on the pull request that pinned it, and merge the
  new pull request.
- **For a later release:** Revert goes back to the release before, and the course stays
  online with that one. To go offline, [edit `runtime.json`](https://github.com/snowch-labs/riscv-assembly-lab/edit/main/runtime.json)
  so that it holds only `{"runtimes": []}`, and merge that. To put the course back, revert it.

A learner who saved the course has a copy on their own device. With a connection the browser asks the
site first, so that learner sees too that the course is gone. Without a connection the saved copy
still opens, until the learner removes it. Nobody can remove it from here.

All of this takes only the course offline. The runtime has a site of its own, and that stays
up. If the concern is about the runtime,
[take that version down](https://github.com/snowch-labs/runtime-riscv/blob/main/tools/release/README.md#take-a-version-down) too.

## Licence

The course is under the [MIT licence](LICENSE).

Every pull request and every push to `main` runs the shared project's
[licence check](https://github.com/snowch-labs/course-and-lab-shared/blob/main/platform/licence-check/README.md)
on the built site, and a deploy waits for it. A file that the site serves must be in `served-files.json`.

Report a licence concern through the
[shared compliance and remediation policy](https://github.com/snowch-labs/course-and-lab-shared/blob/main/docs/licence-compliance-and-remediation.md#report-a-concern).
