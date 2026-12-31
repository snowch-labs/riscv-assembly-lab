// SPDX-License-Identifier: MIT
// CDG-203: the pages of this chapter run no C compiler and show no compiler's output.
// This points to the real tool, on the learner's own computer.
export const ownComputer = file => [
  `On a computer with clang, put the C code in a file \`${file}\` and run the command below. It writes the assembly to \`${file.replace(/\.c$/, '.s')}\` and it may differ in detail from this page.`,
  {code: `clang -O2 -S \\\n  --target=riscv64-linux-gnu \\\n  ${file}`},
];
