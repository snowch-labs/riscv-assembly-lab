// SPDX-License-Identifier: MIT
// The question of a new learner, on the home page, and the page that answers it.
export const HOW = {
  folder: 'how-it-works',
  question: 'How can I run RISC-V programs without a RISC-V computer?',
  answer: 'Your browser runs a program that behaves like a RISC-V computer. Real Linux runs on that computer, and your program runs on Linux.',
  steps: [
    ['The assembler reads your lines', 'It turns each instruction into the number that a RISC-V processor runs.'],
  ],
  // What runs the instructions, as boxes from top to bottom. A list is one row. A box may hold
  // more boxes. "chapter" is the first chapter that uses the machine: until that chapter has
  // pages, the page says Planned.
  machines: {title: 'TinyEMU, the simulated computer, runs the instructions', list: [
    {name: 'With Linux', chapter: 'first-programs', boxes: [{yours: 'Your program'}, 'Linux', 'RISC-V processor', 'Memory'],
      text: 'This is a small Linux, made for RISC-V computers. Linux starts your program and prints its text. When you press Step, one instruction runs, and then your program waits.'},
    {name: 'Without Linux', chapter: 'bare-metal', boxes: [{yours: 'Your program'}, 'RISC-V processor', ['Memory', 'Timer', 'Serial port']],
      text: 'Your program is the first thing that runs. It sends each letter to the screen itself, and a timer can interrupt it. These chapters are optional.'},
  ]},
  desk: {title: 'Optional: a real board', list: [
    {name: 'Raspberry Pi Pico 2', chapter: 'pico-start', boxes: [{yours: 'Your program'}, 'Two RISC-V processors', ['Memory', 'Light', 'Button']],
      text: 'Blink a light and read a button. One optional chapter can use this board, and every page also works without it.'},
  ]},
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
    ['Things to plug in.', 'The simulated computer has no pins, lights or buttons, as a small board has.'],
  ],
  more: [
    {title: 'What makes this possible in a browser?', text: 'WebAssembly does. It is a form of program that every modern browser can run. TinyEMU was written for ordinary computers, and WebAssembly brings it into your browser, so you have nothing to install. WebAssembly itself is fast. The simulation takes the time, because the simulator does many steps for one instruction of your program.',
      link: {name: 'The web page of WebAssembly', href: 'https://webassembly.org/'}},
    {title: 'What is TinyEMU?', text: 'TinyEMU is an open source program that behaves like a computer. This course uses a version with some changes. The makers of TinyEMU and of the Raspberry Pi have no part in this course.',
      link: {name: 'The web page of TinyEMU', href: 'https://bellard.org/tinyemu/'}},
  ],
  work: 'Your programs run on your own device, and the course does not send them anywhere. Your work is kept in this browser. In Settings you can export your work to a file, and save the course to use it without a connection.',
};
