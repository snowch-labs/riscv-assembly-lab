// SPDX-License-Identifier: MIT
import first from './first-program.mjs';

// An optional page. It has nothing to check, so it carries no done mark.
export default {
  id: 'on-linux',
  title: 'Run your program on a Linux computer',
  objective: 'Optional. Build the program from lesson {first-program} outside this page.',
  intro: [
    'Your program is an ordinary text file. The tools that this course uses are free, and you can run them on your own Linux computer. You cannot do this on a phone. Nothing later depends on it.',
  ],
  download: {from: `first-programs/${first.id}`, file: 'hello.s', program: first.program,
    text: 'This is the program from lesson {first-program}, with your changes if this browser has any.',
    more: 'You can do the same with any program that you write in the playground. Download it there. In the commands below, put its name where you see hello.'},
  parts: [
    {title: 'On an ordinary computer', text: [
      'Most computers have another kind of processor. An emulator is a program that acts as a RISC-V processor. On Debian or Ubuntu, this installs the tools and an emulator called QEMU:',
    ], code: 'sudo apt install binutils-riscv64-linux-gnu qemu-user'},
    {text: ['Open a terminal in the folder that holds the file. The first command is the assembler. The second is the linker, which makes the file that can run. The third runs it.'],
      code: 'riscv64-linux-gnu-as -o hello.o hello.s\nriscv64-linux-gnu-ld -o hello hello.o\nqemu-riscv64 ./hello'},
    {text: ['You should see your message. This command shows the exit status from lesson {end}. Type it straight after the program has run:'], code: 'echo $?'},
    {title: 'On a RISC-V computer', text: ['A computer with a 64-bit RISC-V processor and Linux needs no emulator:'],
      code: 'as -o hello.o hello.s\nld -o hello hello.o\n./hello'},
  ],
};
