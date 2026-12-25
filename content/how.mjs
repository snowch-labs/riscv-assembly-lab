// SPDX-License-Identifier: MIT
// The question of a new learner, on the home page, and the page that answers it.
export const HOW = {
  folder: 'how-it-works',
  question: 'How can I run RISC-V programs without a RISC-V computer?',
  answer: 'Your browser runs a program that behaves like a RISC-V computer. Real Linux runs on that computer, and your program runs on Linux.',
  steps: [
    ['The assembler reads your lines', 'It turns each instruction into the number that a RISC-V processor runs.'],
    ['Linux starts your program', 'It is a small Linux, made for RISC-V computers.'],
    ['TinyEMU, the simulated computer, runs the instructions', 'When you press Step, it runs one instruction of your program, and then your program waits.'],
  ],
  see: 'You see the output, the registers and the memory',
  real: [
    ['The instructions.', 'They do the same as in a RISC-V processor, with its registers and with memory. A register is a place in the processor that holds one number.'],
    ['The tools.', 'People use the same Linux and the same assembler for real RISC-V computers.'],
    ['What Step shows.', 'The values come from your program while it runs. No result is prepared in advance.'],
  ],
  different: [
    ['Speed.', 'The simulated computer is much slower than a real one.'],
    ['Long runs.', 'The page stops a program that still runs after 5 seconds.'],
    ['Extra instructions.', 'It has no vector instructions, which work on many numbers at once.'],
    ['Things to plug in.', 'It has no pins, lights or buttons, as a small board has.'],
  ],
  more: [
    {title: 'What is TinyEMU?', text: 'TinyEMU is an open source program that behaves like a computer. This course uses a version with some changes. The maker of TinyEMU has no part in this course.',
      link: {name: 'The web page of TinyEMU', href: 'https://bellard.org/tinyemu/'}},
  ],
  work: 'Your programs run on your own device, and the course does not send them anywhere. Your work is kept in this browser. In Settings you can export your work to a file, and save the course to use it without a connection.',
};
