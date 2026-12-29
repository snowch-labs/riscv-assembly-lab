# Plan: The order of loads and stores

Part 6, "Threads and Linux", optional. Chapter 18, folder `memory-order`. It goes live after Chapter 17.

**At the end of the chapter the learner can** see in which order another processor sees your changes, and keep
the order that your program needs.

**It needs** Chapter 17 (threads, `amoswap.d.rl`) and runtime-riscv rc.6 with `stores: 'wait'`.

## How the programs run

The thread page of Chapter 17, with store buffers (runtime `INTERFACE.md`, "Stores that wait"). Each thread's
plain stores wait in a store buffer of its own. The thread itself sees them at once, the other threads only once
they reach memory. A store reaches memory when the page sends it (Send to memory, or a turn of Run), and every
older store of the same thread to the same bytes goes first. Any fence, atomic instruction, system call or exit
sends all of them, oldest first. It is a model of store buffers on the real emulator, and the first lesson says so.

What the model does not show: a real processor may also let loads pass each other. Lesson 18.2 says that the
reader needs `fence r, r` between its loads, and that this model cannot show it. The programs to fix keep the
reader's `fence r, r`.

**The page:** as in Chapter 17. Each thread's box also lists its stores that wait, each with Send to memory.
Run's order can send a store early: `{drain: 'A', label: 'flag'}`. Picture: `pictures/memory-order-1280.png` and
`pictures/memory-order-390.png` (lesson 18.2, step 3, with both stores of thread A waiting).

**The checks:** as in Chapter 17, and also orders where a newer store of thread A reaches memory first, after each
number of instructions (`sendEarly` in `src/threads.mjs`, in `fix.orders`).

## The lessons

| | Lesson | The one idea | The question | The program to fix |
|---|---|---|---|---|
| 18.1 | A store that waits (`store-buffer`) | A store waits in a store buffer: its own thread sees it, the other does not yet | B loads after A stored 42: **0**, 42, or does the load wait? | Thread B copies a price too early: load again until it is not 0 |
| 18.2 | A flag that comes too early (`flag`) | Stores to different places can reach another thread in the other order; `fence w, w` keeps it; the reader needs `fence r, r` | B sees the flag: does `data` give 42, **0**, or does the processor stop B? | Add `fence w, w` between the temperature and `ready` |
| 18.3 | One place keeps its order (`one-place`) | Stores to one place reach memory in their order (coherence) | The page sends the 2 first: does B load **2 and 2**, 2 then 1, or 1 then 2? | Thread B loads once before its loop: load in each round |

**The task: keep the order that the reader needs** (`task`). Thread A hands a width and a height to thread B with a
flag. Add the fence that keeps the flag after both numbers.

**More practice** (`release-flag`): set the flag with `amoswap.d.rl`, with no fence. **A second page**
(`plain-release`): a lock given back with a plain `sd` lets another thread in too soon; give it back with
`amoswap.d.rl`.

## Left out, and why

- **`fence.i`** (the old `fence-i-local`): the runtime cannot change instructions of a running program, so a lesson
  could only talk about it. It stays owed.
- Loads that pass loads, and the full rules of RVWMO: the model does not show them; 18.2 says so.
