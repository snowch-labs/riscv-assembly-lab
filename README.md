# RISC-V Assembly

This is a course in RISC-V assembly that runs in the browser. It starts from the
beginning and goes one short lesson at a time.

The course is being built. There is nothing to try yet. Chapter 1 is written, and
its programs can run here when the runtime, the part that runs them, is released.

## Work on the course

You need Node.js 22. There is nothing to install.

```sh
node --test tests/*.test.mjs
node serve.mjs
```

The first command checks the lessons. The second builds the site and serves it on
your own computer. It prints the address.

`runtime.json` names the released runtime that the site uses. It is empty until there
is one, and the pages then say that programs cannot run. The runtime comes from
[runtime-riscv](https://github.com/snowch-labs/runtime-riscv), and its files are never
kept here. To try the lessons with a runtime that you built, name its folder:

```sh
node serve.mjs --runtime FOLDER
RISCV_RUNTIME=FOLDER node --test tests/*.test.mjs
```

The folder holds `worker.mjs`, `engine.mjs`, `vm.mjs`, `rvemu.mjs`, `rvemu.wasm`,
`machine.json` and `machine.gz`. The second command runs every program in the course,
with right and wrong answers to every task.

`tests/browser.cjs` tests the pages in Chromium with Playwright. Its first lines say how.

| Folder or file | What it holds |
| --- | --- |
| `content/` | The lessons, as data. Its README describes the fields |
| `layout.mjs`, `build.mjs` | Turn the lessons into pages |
| `src/workbench.mjs`, `src/machine.mjs` | The editor, registers, Run and Step, and the link to the runtime. They know nothing about lessons |
| `src/lesson.mjs`, `src/check.mjs`, `src/messages.mjs` | The guess and the program to fix, the check, and plain words for errors |

## Licence

The course is under the [MIT licence](LICENSE).

Report a licence concern through the
[shared compliance and remediation policy](https://github.com/snowch-labs/course-and-lab-shared/blob/main/docs/licence-compliance-and-remediation.md#report-a-concern).
