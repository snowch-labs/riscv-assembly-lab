// SPDX-License-Identifier: MIT
// Every chapter of the course in order, by part, also the ones that are not written yet. The
// home page is made from this list. A chapter is a link when course.mjs has a chapter with the
// same folder, and then its title and summary come from there. Any other chapter needs a title
// and a summary here, and the page shows it as plain text, marked Planned. A chapter's number is
// its place in this list. The main course ends where the first optional part begins.
export const PLAN = [
  {title: 'First programs', summary: 'Run small programs, and see each line change the machine.', chapters: [
    {folder: 'first-programs'},
    {folder: 'numbers'},
    {folder: 'decisions'},
  ]},
  {title: 'Memory and instructions', summary: 'Keep data in memory, and see that instructions are numbers too.', chapters: [
    {folder: 'lists'},
    {folder: 'text', title: 'Text and bytes', summary: 'Read and change single bytes, and copy text without passing the end of its room.'},
    {folder: 'instructions', title: 'Instructions as numbers', summary: 'Read an instruction as a number, and say which instruction runs next.'},
    {folder: 'large-numbers', title: 'Large numbers and addresses', summary: 'Build a number that is too large for one instruction, and find data by its distance from the instruction.'},
  ]},
  {title: 'Functions and whole programs', summary: 'Write functions, join files, and finish a project of your own.', chapters: [
    {folder: 'functions', title: 'Functions', summary: 'Call a function with values, and return to the right place.'},
    {folder: 'working-with-c', title: 'Working with C', summary: 'Let C and assembly call each other, by the rules that C code keeps.'},
    {folder: 'whole-programs', title: 'From files to a program', summary: 'Join several files into one program, fix a missing name, and finish a project.'},
  ]},
  {title: 'How a processor gets fast', summary: 'See why the same program can run quickly or slowly.', optional: true, chapters: [
    {folder: 'pipelines', title: 'Inside the processor', summary: 'Follow an instruction through the processor, and see why the next instruction sometimes waits.'},
    {folder: 'guessing', title: 'Guessing the next instruction', summary: 'Predict when a processor guesses a branch correctly, and what a wrong guess costs.'},
    {folder: 'caches', title: 'Caches', summary: 'Predict which loads are fast, and order a loop so that more loads are fast.'},
  ]},
  {title: 'More kinds of instructions', summary: 'Use numbers with fractions, shorter instructions and vectors.', optional: true, chapters: [
    {folder: 'fractions', title: 'Numbers with a fraction', summary: 'Store a number with a fraction, calculate, and see where the result is rounded.'},
    {folder: 'short-instructions', title: 'Short and special instructions', summary: 'Mix short and long instructions, and count bits with one instruction.'},
    {folder: 'vectors', title: 'Vectors', summary: 'Add many numbers with one instruction, for a list of any length.'},
  ]},
  {title: 'Threads and Linux', summary: 'Share memory between threads, and see what Linux does for a program.', optional: true, chapters: [
    {folder: 'threads', title: 'Sharing memory', summary: 'Let two threads change one number without losing an update.'},
    {folder: 'memory-order', title: 'The order of loads and stores', summary: 'See in which order another processor sees your changes, and keep the order that your program needs.'},
    {folder: 'system-calls', title: 'How Linux runs a program', summary: 'Ask Linux to do work, and see what happens when a program breaks a rule.'},
    {folder: 'address-translation', title: 'Every program has its own memory', summary: 'Turn a program\'s address into a real one, and see how Linux switches programs.'},
  ]},
  {title: 'Without an operating system', summary: 'Start a machine from nothing, and let a timer interrupt it.', optional: true, chapters: [
    {folder: 'bare-metal', title: 'Starting from nothing', summary: 'Write a program that starts without Linux, and send text from the machine to your screen.'},
    {folder: 'interrupts', title: 'Timers and interrupts', summary: 'Let a timer interrupt your program, and continue where the program stopped.'},
  ]},
  {title: 'A real computer: the Pico 2', summary: 'Get a real chip ready one part at a time, and light, blink and time it.', optional: true, chapters: [
    {folder: 'pico-start', title: 'Meet the Pico 2', summary: 'Put a first file on a Raspberry Pi Pico 2, and find its program, its memory and its parts by their addresses.'},
    {folder: 'pico-led', title: 'Light the LED yourself', summary: 'Get a pin of the chip ready one step at a time, until the LED comes on with your own set-up.'},
    {folder: 'pico', title: 'Your programs on a real board', summary: 'Blink the LED of a Raspberry Pi Pico 2, follow a button, and blink on its timer.'},
  ]},
];
