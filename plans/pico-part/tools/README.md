# Tools from the measurements of 2027-01-02

- `blink.c`: the C blink that blinked on the owner's Pico 2.
- Compile it with Clang 14 (`apt install clang-14`):
  `clang-14 --target=riscv32 -march=rv32imac -mabi=ilp32 -ffreestanding -fno-pic -fno-addrsig -O2 -S blink.c -o .work/ctest/blink-O2.s`
  (and `-O0`).
- `c-on-model.mjs`: builds those `.s` files with rc.6 (`.work/release6`), with the given `setup.s` and a `main.s` that
  calls `setup` and then `blink`. It runs each on the model, and writes the UF2 files.
  `D=.work/ctest node plans/pico-part/tools/c-on-model.mjs O2 O0` from the repository's root.
- `c-runtime.cjs`: starts runtime-linux v0.2.0-rc.5 from its hosted copy in headless Chromium. A local server fetches its
  files with curl, so that they are served from the page's own origin. It runs shell steps in the Linux guest, and
  writes their output and times. `node c-runtime.cjs STEPS.json OUT.json`, where each step is `{name, script}`.
