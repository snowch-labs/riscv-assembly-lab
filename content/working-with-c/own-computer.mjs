// SPDX-License-Identifier: MIT
// CDG-203: the pages of this chapter run no C compiler and show no compiler's output.
// This points to the real tool, on the learner's own computer.
export const ownComputer = (file, c) => [
  `On a computer with clang, put ${c ? 'this' : 'the'} C code in a file \`${file}\` and run the command below. It writes the assembly to \`${file.replace(/\.c$/, '.s')}\` and it may differ in detail from this page.`,
  ...(c ? [{code: c}] : []),
  {code: `clang -O2 -S \\\n  --target=riscv64-linux-gnu \\\n  ${file}`},
];
