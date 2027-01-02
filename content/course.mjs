// SPDX-License-Identifier: MIT
// The course's contents, in order. The home page, the chapter pages, the links between
// lessons and their numbers all come from this list. To move a lesson, move it here.
//
// A lesson is data. It holds no page layout. README.md in this folder describes it.
import {HOW} from './how.mjs';
import fractionRegister from './fractions/fraction-register.mjs';
import nearestFraction from './fractions/nearest-fraction.mjs';
import roundedSum from './fractions/rounded-sum.mjs';
import wholeNumbers from './fractions/whole-numbers.mjs';
import fractionCall from './fractions/fraction-call.mjs';
import thermometer from './fractions/task.mjs';
import fractionBits from './fractions/practice.mjs';
import roundedFlag from './fractions/second.mjs';
import howMany from './vectors/how-many.mjs';
import vectorLoad from './vectors/vector-load.mjs';
import vectorAdd from './vectors/vector-add.mjs';
import anyLength from './vectors/any-length.mjs';
import useVl from './vectors/use-vl.mjs';
import addLists from './vectors/task.mjs';
import priceRise from './vectors/practice.mjs';
import vectorTotal from './vectors/second.mjs';
import lostUpdate from './threads/lost-update.mjs';
import retry from './threads/retry.mjs';
import amoAdd from './threads/amo-add.mjs';
import lock from './threads/lock.mjs';
import sharedCounter from './threads/task.mjs';
import bestScore from './threads/practice.mjs';
import giveBack from './threads/second.mjs';
import systemCall from './system-calls/system-call.mjs';
import refused from './system-calls/refused.mjs';
import linuxOnly from './system-calls/linux-only.mjs';
import freshPage from './system-calls/fresh-page.mjs';
import readOnly from './system-calls/read-only.mjs';
import whisper from './system-calls/task.mjs';
import oneLetter from './system-calls/practice.mjs';
import storeBuffer from './memory-order/store-buffer.mjs';
import flag from './memory-order/flag.mjs';
import onePlace from './memory-order/one-place.mjs';
import keepOrder from './memory-order/task.mjs';
import releaseFlag from './memory-order/practice.mjs';
import plainRelease from './memory-order/second.mjs';
import realAddress from './address-translation/real-address.mjs';
import threeTables from './address-translation/three-tables.mjs';
import pageRights from './address-translation/page-rights.mjs';
import ownCopy from './address-translation/own-copy.mjs';
import lastStep from './address-translation/task.mjs';
import cutAddress from './address-translation/practice.mjs';
import mayWrite from './address-translation/second.mjs';
import neighbours from './caches/neighbours.mjs';
import sameLines from './caches/same-lines.mjs';
import twoPlaces from './caches/two-places.mjs';
import rowsColumns from './caches/rows-columns.mjs';
import sumTable from './caches/task.mjs';
import roomBetween from './caches/practice.mjs';
import noLinux from './bare-metal/no-linux.mjs';
import placement from './bare-metal/placement.mjs';
import ownStack from './bare-metal/own-stack.mjs';
import waitPort from './bare-metal/wait-port.mjs';
import clearBss from './bare-metal/clear-bss.mjs';
import helloNothing from './bare-metal/task.mjs';
import sendDigits from './bare-metal/practice.mjs';
import readClock from './interrupts/read-clock.mjs';
import trapHandler from './interrupts/trap-handler.mjs';
import timerInterrupt from './interrupts/timer-interrupt.mjs';
import nextTick from './interrupts/next-tick.mjs';
import saveRegisters from './interrupts/save-registers.mjs';
import tickCounter from './interrupts/task.mjs';
import resultsOnABeat from './interrupts/practice.mjs';
import getReady from './pico-start/get-ready.mjs';
import programLives from './pico-start/program-lives.mjs';
import chipParts from './pico-start/chip-parts.mjs';
import sleepingParts from './pico-start/task.mjs';
import copyToSram from './pico-start/practice.mjs';
import outOfReset from './pico-led/out-of-reset.mjs';
import pinFunction from './pico-led/pin-function.mjs';
import padIso from './pico-led/pad-iso.mjs';
import outputOn from './pico-led/output-on.mjs';
import setClearFlip from './pico-led/set-clear-flip.mjs';
import ownSetup from './pico-led/task.mjs';
import cutOffAgain from './pico-led/practice.mjs';
import blinking from './pico/blinking.mjs';
import followButton from './pico/follow-button.mjs';
import boardTimer from './pico/board-timer.mjs';
import blinkYouCanPause from './pico/pause.mjs';
import lightForASecond from './pico/practice.mjs';
import secondCore from './pico/second-core.mjs';
import {PLAN} from './plan.mjs';
import first from './first-programs/first-program.mjs';
import stepping from './first-programs/stepping.mjs';
import add from './first-programs/add.mjs';
import total from './first-programs/total.mjs';
import large from './first-programs/large-number.mjs';
import start from './first-programs/start.mjs';
import end from './first-programs/end.mjs';
import task from './first-programs/task.mjs';
import practice from './first-programs/practice.mjs';
import linux from './first-programs/linux.mjs';
import hexadecimal from './numbers/hexadecimal.mjs';
import negative from './numbers/negative.mjs';
import wrap from './numbers/wrap.mjs';
import carry from './numbers/carry.mjs';
import words from './numbers/words.mjs';
import testBit from './numbers/test-bit.mjs';
import flipBit from './numbers/flip-bit.mjs';
import shift from './numbers/shift.mjs';
import compare from './numbers/compare.mjs';
import overflow from './numbers/overflow.mjs';
import anyBit from './numbers/task.mjs';
import day from './numbers/practice.mjs';
import branch from './decisions/branch.mjs';
import loop from './decisions/loop.mjs';
import jump from './decisions/jump.mjs';
import multiply from './decisions/multiply.mjs';
import divide from './decisions/divide.mjs';
import digits from './decisions/task.mjs';
import card from './decisions/practice.mjs';
import load from './lists/load.mjs';
import store from './lists/store.mjs';
import nextNumber from './lists/next-number.mjs';
import walk from './lists/walk.mjs';
import place from './lists/place.mjs';
import largest from './lists/task.mjs';
import reverse from './lists/practice.mjs';
import loadByte from './text/load-byte.mjs';
import byteOrder from './text/byte-order.mjs';
import parts from './text/parts.mjs';
import textEnd from './text/text-end.mjs';
import changeLetter from './text/change-letter.mjs';
import room from './text/room.mjs';
import pastEnd from './text/past-end.mjs';
import copyText from './text/task.mjs';
import capitals from './text/practice.mjs';
import runNumber from './instructions/run-number.mjs';
import shortForms from './instructions/short-forms.mjs';
import findRegisters from './instructions/find-registers.mjs';
import numberInside from './instructions/number-inside.mjs';
import nextInstruction from './instructions/next-instruction.mjs';
import branchDistance from './instructions/branch-distance.mjs';
import readInstruction from './instructions/task.mjs';
import countBranches from './instructions/practice.mjs';
import branchPieces from './instructions/second.mjs';
import upperPart from './large-numbers/upper-part.mjs';
import lowerPart from './large-numbers/lower-part.mjs';
import takeAway from './large-numbers/take-away.mjs';
import inMemory from './large-numbers/in-memory.mjs';
import nearProgram from './large-numbers/near-program.mjs';
import splitNumber from './large-numbers/task.mjs';
import surprise from './large-numbers/practice.mjs';
import callFunction from './functions/call-function.mjs';
import keepNumber from './functions/keep-number.mjs';
import useStack from './functions/use-stack.mjs';
import nestedCall from './functions/nested-call.mjs';
import selfCall from './functions/self-call.mjs';
import averageList from './functions/task.mjs';
import chooseFunction from './functions/practice.mjs';
import ninthValue from './functions/second.mjs';
import multiplyProject from './projects/multiply.mjs';
import processorProject from './projects/processor.mjs';
import compilerOutput from './working-with-c/compiler-output.mjs';
import structLayout from './working-with-c/struct-layout.mjs';
import calledFromC from './working-with-c/called-from-c.mjs';
import functionForC from './working-with-c/task.mjs';
import threeValues from './working-with-c/practice.mjs';
import programParts from './whole-programs/program-parts.mjs';
import missingName from './whole-programs/missing-name.mjs';
import fillCall from './whole-programs/fill-call.mjs';
import fillAddress from './whole-programs/fill-address.mjs';
import finishedFile from './whole-programs/finished-file.mjs';
import linkerScript from './whole-programs/linker-script.mjs';
import joinFiles from './whole-programs/task.mjs';
import twoNames from './whole-programs/practice.mjs';
import statisticsProject from './projects/statistics.mjs';
import greenhouseProject from './projects/greenhouse.mjs';
import bikeProject from './projects/bike.mjs';
import electionProject from './projects/election.mjs';
import reactionProject from './projects/reaction.mjs';
import fiveStages from './pipelines/five-stages.mjs';
import passOn from './pipelines/pass-on.mjs';
import waitLoad from './pipelines/wait-load.mjs';
import jumpCost from './pipelines/jump-cost.mjs';
import fasterLoop from './pipelines/task.mjs';
import twoPerRound from './pipelines/practice.mjs';
import guessBack from './guessing/guess-back.mjs';
import remember from './guessing/remember.mjs';
import dataBranch from './guessing/data-branch.mjs';
import countWithoutGuessing from './guessing/task.mjs';
import notZero from './guessing/practice.mjs';
import zeroRegister from './first-programs/zero-register.mjs';
import shiftPlaces from './numbers/shift-places.mjs';
import signedUnsigned from './decisions/signed-unsigned.mjs';
import loopInLoop from './lists/loop-in-loop.mjs';
import halfWords from './text/half-words.mjs';
import twoBytes from './short-instructions/two-bytes.mjs';
import fitShort from './short-instructions/fit-short.mjs';
import countBits from './short-instructions/count-bits.mjs';
import smallerLoop from './short-instructions/task.mjs';
import mixedJump from './short-instructions/practice.mjs';
import playground from './playground.mjs';

const course = {
  name: 'RISC-V Assembly',
  mark: 'RV',
  repository: 'https://github.com/snowch-labs/riscv-assembly-lab',
  heading: 'Learn RISC-V assembly',
  // The page says once what the course is for: here, with what a learner can do at the end.
  lead: 'Assembly is the language closest to the one a processor runs, and RISC-V is a design for processors that anyone may use. Here you write small programs, watch what each line does, and learn to read, write and mend RISC-V programs on real Linux.',
  facts: ['For people who have written a little code in any language', 'Nothing to install', 'No sign-up'],
  playground,
  how: HOW,
  plan: PLAN,
  // The optional project at the end of a part. `part` is the place of the part in plan.mjs, from 0.
  projects: [multiplyProject, processorProject, statisticsProject, greenhouseProject, bikeProject, electionProject, reactionProject],
  // Addresses of pages that are gone, and the page each one leads to now. build.mjs writes a page at each that links
  // on and refreshes. Chapter 23 took in the pages of a second chapter on the board. Part 8 then gave the board
  // chapters of their own: its first page moved to the chapter Meet the Pico 2, and the set-up of the LED to the next one.
  moved: {
    'pico/light-on': 'pico-start/get-ready',
    'pico/get-ready': 'pico-start/get-ready',
    'pico/thirty-two-bits': 'pico-start/program-lives',
    'pico/pin-setup': 'pico-led',
    'pico/blink': 'pico/blinking',
    'pico/button': 'pico/follow-button',
    'pico/task': 'pico/follow-button',
    'pico/any-pin': 'pico-led',
    'pico-interrupts': 'pico',
    'pico-interrupts/board-tick': 'pico/board-timer',
    'pico-interrupts/board-timer': 'pico/board-timer',
    'pico-interrupts/button-interrupt': 'pico/pause',
    'pico-interrupts/which-interrupt': 'pico/pause',
    'pico-interrupts/task': 'pico/pause',
    'pico-interrupts/practice': 'pico/practice',
    'pico-interrupts/second-core': 'pico/second-core',
  },
  chapters: [{
    number: 1,
    folder: 'first-programs',
    title: 'Your first programs',
    summary: 'Run a program one step at a time, add numbers, and end a program.',
    lead: 'Start here. You run small programs, watch the numbers change inside the processor, and mend a program in every lesson.',
    lessons: [first, stepping, add, total, large, start, end],
    task,
    practice,
    second: zeroRegister,
    extra: linux,
  }, {
    number: 2,
    folder: 'numbers',
    title: 'How numbers are stored',
    summary: 'Read numbers as bits, change single bits, and compare.',
    lead: 'A register holds 64 bits, and nothing else. Here you see how those bits stand for numbers, also for negative ones, and what happens when a number does not fit.',
    lessons: [hexadecimal, negative, wrap, carry, words, testBit, flipBit, shift, compare, overflow],
    task: anyBit,
    practice: day,
    second: shiftPlaces,
  }, {
    number: 3,
    folder: 'decisions',
    title: 'Decisions and loops',
    summary: 'Skip lines, repeat lines, multiply and divide.',
    lead: 'Until now each program ran straight from its first line to its last. Now your programs choose which line runs next, and repeat lines as often as they need.',
    lessons: [branch, loop, jump, multiply, divide],
    task: digits,
    practice: card,
    second: signedUnsigned,
  }, {
    number: 4,
    folder: 'lists',
    title: 'Lists of numbers',
    summary: 'Load numbers from memory, store numbers there, and go through a list.',
    lead: 'Until now every number of a program was in a register. Here your programs keep numbers in memory, one after the other, and go through a whole list with a loop.',
    lessons: [load, store, nextNumber, walk, place],
    task: largest,
    practice: reverse,
    second: loopInLoop,
  }, {
    number: 5,
    folder: 'text',
    title: 'Text and bytes',
    summary: 'Read and change single bytes, and copy text without passing the end of its room.',
    lead: 'Until now every number in memory took 8 bytes. Here your programs load and store single bytes, go through a text, and stop before the room in memory is full.',
    lessons: [loadByte, byteOrder, parts, textEnd, changeLetter, room, pastEnd],
    task: copyText,
    practice: capitals,
    second: halfWords,
  }, {
    number: 6,
    folder: 'instructions',
    title: 'Instructions as numbers',
    summary: 'Read an instruction as a number, and say which instruction runs next.',
    lead: 'What does the processor get from the lines that you type? Here you read your own programs as the processor does, and see why some numbers do not fit in an instruction.',
    lessons: [runNumber, shortForms, findRegisters, numberInside, nextInstruction, branchDistance],
    task: readInstruction,
    practice: countBranches,
    second: branchPieces,
  }, {
    number: 7,
    folder: 'large-numbers',
    title: 'Large numbers and addresses',
    summary: 'Build a number that is too large for one instruction, and find data by its distance from the instruction.',
    lead: 'Some numbers do not fit in one instruction. Here you build such numbers from two parts, and see how a program finds its data wherever the program is in memory.',
    lessons: [upperPart, lowerPart, takeAway, inMemory, nearProgram],
    task: splitNumber,
    practice: surprise,
  }, {
    number: 8,
    folder: 'functions',
    title: 'Functions',
    summary: 'Call a function with values, and return to the right place.',
    lead: 'A function does one job and has a name, so a program can use it again and again. Here you write functions that work together and never lose each other\'s numbers.',
    lessons: [callFunction, keepNumber, useStack, nestedCall, selfCall],
    task: averageList,
    practice: chooseFunction,
    second: ninthValue,
  }, {
    number: 9,
    folder: 'working-with-c',
    title: 'Working with C',
    summary: 'Let C and assembly call each other, by the rules that C code keeps.',
    lead: 'Most programs are written in a language such as C, and a compiler turns them into assembly. Here you run assembly that does what some C code does, and make your own assembly fit with it.',
    lessons: [compilerOutput, structLayout, calledFromC],
    task: functionForC,
    practice: threeValues,
  }, {
    number: 10,
    folder: 'whole-programs',
    title: 'From files to a program',
    summary: 'Join several files into one program, fix a missing name, and finish a project.',
    lead: 'A real program is kept in several files. Here you see how the files become one program, mend files that cannot be joined, and finish the main course with a program of your own.',
    lessons: [programParts, missingName, fillCall, fillAddress, finishedFile, linkerScript],
    task: joinFiles,
    practice: twoNames,
  }, {
    number: 11,
    folder: 'pipelines',
    title: 'Inside the processor',
    summary: 'Follow an instruction through the processor, and see why the next instruction sometimes waits.',
    lead: 'A processor works on several instructions at once, each in another stage. Here you watch a model of a simple processor, count its cycles, and change programs so that fewer instructions wait.',
    lessons: [fiveStages, passOn, waitLoad, jumpCost],
    task: fasterLoop,
    practice: twoPerRound,
  }, {
    number: 12,
    folder: 'guessing',
    title: 'Guessing the next instruction',
    summary: 'Predict when a processor guesses a branch correctly, and what a wrong guess costs.',
    lead: 'A processor guesses where each branch goes before it knows. Here you count how often a model processor guesses wrong, and change programs so that it is wrong less often.',
    lessons: [guessBack, remember, dataBranch],
    task: countWithoutGuessing,
    practice: notZero,
  }, {
    number: 13,
    folder: 'caches',
    title: 'Caches',
    summary: 'Predict which loads are fast, and order a loop so that more loads are fast.',
    lead: 'A processor keeps the bytes it used last in a small, fast cache. Here you count which loads of a model processor find their number there, and change programs so that more of them do.',
    lessons: [neighbours, rowsColumns, sameLines, twoPlaces],
    task: sumTable,
    practice: roomBetween,
  }, {
    number: 14,
    folder: 'fractions',
    title: 'Numbers with a fraction',
    summary: 'Store a number with a fraction, calculate, and see where the result is rounded.',
    lead: 'A processor has registers of their own for numbers with a fraction. Here you store such numbers, calculate with them, and see where a result is rounded.',
    lessons: [fractionRegister, nearestFraction, roundedSum, wholeNumbers, fractionCall],
    task: thermometer,
    practice: fractionBits,
    second: roundedFlag,
  }, {
    number: 15,
    folder: 'short-instructions',
    title: 'Short and special instructions',
    summary: 'Mix short and long instructions, and count bits with one instruction.',
    lead: 'A processor may have more than the instructions of 4 bytes that you know. Here you make programs smaller with instructions of 2 bytes, and meet a group of instructions that work on bits.',
    lessons: [twoBytes, fitShort, countBits],
    task: smallerLoop,
    practice: mixedJump,
  }, {
    number: 16,
    folder: 'vectors',
    title: 'Vectors',
    summary: 'Add many numbers with one instruction, for a list of any length.',
    lead: 'A vector register holds several numbers side by side, and one instruction works on all of them. Here you load, add and store many numbers at once, for a list of any length.',
    lessons: [howMany, vectorLoad, vectorAdd, anyLength, useVl],
    task: addLists,
    practice: priceRise,
    second: vectorTotal,
  }, {
    number: 17,
    folder: 'threads',
    title: 'Sharing memory',
    summary: 'Let two threads change one number without losing an update.',
    lead: 'Two threads can run one program at the same time and share its memory. Here you step two threads in the order you choose, see an update get lost, and keep it with atomic instructions and a lock.',
    lessons: [lostUpdate, retry, amoAdd, lock],
    task: sharedCounter,
    practice: bestScore,
    second: giveBack,
  }, {
    number: 18,
    folder: 'memory-order',
    title: 'The order of loads and stores',
    summary: 'See in which order another processor sees your changes, and keep the order that your program needs.',
    lead: 'A processor may let your stores reach other processors in another order than your program has them. Here you watch stores wait in a store buffer, and keep the order that another thread needs with a fence.',
    lessons: [storeBuffer, flag, onePlace],
    task: keepOrder,
    practice: releaseFlag,
    second: plainRelease,
  }, {
    number: 19,
    folder: 'system-calls',
    title: 'How Linux runs a program',
    summary: 'Ask Linux to do work, and see what happens when a program breaks a rule.',
    lead: 'A program asks Linux for work with a system call, and Linux steps in when a program breaks a rule. Here you watch the processor hand itself to Linux, and see what Linux does each time.',
    lessons: [systemCall, refused, linuxOnly, freshPage, readOnly],
    task: whisper,
    practice: oneLetter,
  }, {
    number: 20,
    folder: 'address-translation',
    title: 'Every program has its own memory',
    summary: 'Turn a program\'s address into a real one, and see how Linux switches programs.',
    lead: 'Each program has addresses of its own, and Linux keeps a page table that turns them into real ones. Here you follow that table, read what its entries allow, and see two programs with one address.',
    lessons: [realAddress, threeTables, pageRights, ownCopy],
    task: lastStep,
    practice: cutAddress,
    second: mayWrite,
  }, {
    number: 21,
    folder: 'bare-metal',
    title: 'Starting from nothing',
    summary: 'Write a program that starts without Linux, and send text from the machine to your screen.',
    lead: 'Every program so far had Linux under it, to load it, give it a stack and print for it. Here your programs start on a machine with nothing under them, and do all of that themselves.',
    // Its programs run on the machine without Linux of runtime-riscv (machine: 'bare').
    machine: 'bare',
    lessons: [noLinux, placement, ownStack, waitPort, clearBss],
    task: helloNothing,
    practice: sendDigits,
  }, {
    number: 22,
    folder: 'interrupts',
    title: 'Timers and interrupts',
    summary: 'Let a timer interrupt your program, and continue where the program stopped.',
    lead: 'A program without Linux can let the machine\u2019s timer stop it now and then. Here you read the timer, write a handler for its interrupt, and let the program go on where it stopped.',
    machine: 'bare',
    lessons: [readClock, trapHandler, timerInterrupt, nextTick, saveRegisters],
    task: tickCounter,
    practice: resultsOnABeat,
  }, {
    number: 23,
    folder: 'pico-start',
    title: 'Meet the Pico 2',
    summary: 'Put a first file on a Raspberry Pi Pico 2, and find its program, its memory and its parts by their addresses.',
    lead: 'The Pico 2 is a small board with a chip of two RISC-V cores, and nothing under your program. Here you put a first file on it, and see where your program, its data and the parts of the chip are.',
    boxes: [
      {head: 'You need', text: 'A Pico 2 (not the Pico 2 W) and a USB cable that carries data. Nothing else: no soldering, and nothing to install.'},
      {head: 'No board?', text: 'Do every page on the model in the page. The board step is extra, and skipping it costs nothing.'},
    ],
    // Its programs are built for the Pico 2 by runtime-riscv (machine: 'pico2'), and run on the page's model (src/pico.mjs).
    machine: 'pico2',
    lessons: [getReady, programLives, chipParts],
    task: sleepingParts,
    practice: copyToSram,
  }, {
    number: 24,
    folder: 'pico-led',
    title: 'Light the LED yourself',
    summary: 'Get a pin of the chip ready one step at a time, until the LED comes on with your own set-up.',
    lead: 'A pin of the chip does nothing until a program gets it ready, in four steps. Here you write each step yourself, one lesson at a time, and the panel says which step is still missing.',
    boxes: [
      {head: 'What you know already', text: 'Loads and stores at an address, from chapter 4, and masks that test, set and clear bits, from chapter 2. Chapter 23 showed where the chip\u2019s parts are.'},
    ],
    machine: 'pico2',
    lessons: [outOfReset, pinFunction, padIso, outputOn, setClearFlip],
    task: ownSetup,
    practice: cutOffAgain,
  }, {
    number: 25,
    folder: 'pico',
    title: 'Your programs on a real board',
    summary: 'Blink the LED of a Raspberry Pi Pico 2, follow a button, and blink on its timer.',
    lead: 'You can get the LED ready yourself now. Here a given `setup.s` does that for you, and a little more, so that each page can blink, read a button or use the chip\u2019s timer. Each program runs on the model first, then on your board if you have one.',
    boxes: [
      {head: 'You need', text: 'The Pico 2 of chapter 23. For the pages with a button, the board needs its pins fitted, as on a Pico 2 H. You also need a push button and two wires.'},
      {head: 'No board?', text: 'Do every page on the model in the page. The board step is extra, and skipping it costs nothing.'},
    ],
    // What lies beyond this course, said once: real work on a chip is mostly in C, and needs tools on a computer.
    onward: {
      head: 'Where to go next',
      text: 'Real programs for a chip are mostly written in C, with assembly for small parts. That needs tools on your own computer, which this course does not use.',
      links: [
        {href: 'https://www.raspberrypi.com/documentation/microcontrollers/c_sdk.html', text: 'The Pico SDK for C', note: 'Raspberry Pi\u2019s own tools, with VS Code or without.'},
        {href: 'https://www.raspberrypi.com/documentation/microcontrollers/micropython.html', text: 'MicroPython', note: 'the gentlest start, with one file on the board and then Python.'},
        {href: 'https://www.raspberrypi.com/documentation/microcontrollers/debug-probe.html', text: 'The Debug Probe', note: 'to stop and step the real chip, with OpenOCD and gdb.'},
        {href: 'https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html', text: 'The Pico boards', note: 'with the Pico 2 H, whose pins are fitted for wires.'},
      ],
    },
    // Its programs are built for the Pico 2 by runtime-riscv (machine: 'pico2'), and run on the page's model (src/pico.mjs).
    machine: 'pico2',
    lessons: [blinking, followButton, boardTimer],
    task: blinkYouCanPause,
    practice: lightForASecond,
    second: secondCore,
  }],
};

// Gives every page its number, its folder and the name its saved work has. None but the
// number depends on the order. In text, {end} stands for the number of the lesson `end`.
// Programs and patterns are left as they are. So a lesson's name is the only one of its
// kind in the whole course. The pages of a chapter also differ in their names.
const NOT_TEXT = new Set(['program', 'blank', 'answer', 'change', 'code', 'source', 'message', 'out', 'output', 'id']);
// A project is one program in steps. Each step is a program to write, as a chapter task is: it has a `fix`.
// A project for the Pico 2 (Part 8) gives each step its `machine`. A step may name the presses that Run makes, and `csrs`.
const projectPage = project => ({...project, kind: 'project', folder: project.id, key: `projects/${project.id}`, steps: project.steps.map(({id, title, registers, help, outline, answer, why, model, presses, csrs, ...fix}) =>
  ({id, key: `projects/${project.id}/${id}`, kind: 'project-step', title, registers, help, outline, model, ...(project.machine && {machine: project.machine}), ...(presses && {presses}), ...(csrs && {csrs}),
    fix: {...fix, registers, whole: true, solution: {change: [[fix.program, answer]], why}}}))});
export function numbered({chapters, projects = [], playground, ...rest}) {
  const numbers = {};
  chapters = chapters.map(chapter => {
    // A chapter whose programs run on the machine without Linux gives its pages `machine`.
    const page = (unit, kind, number) => unit && {...unit, ...(chapter.machine && {machine: chapter.machine}), kind, number, folder: unit.id, key: `${chapter.folder}/${unit.id}`};
    for (const [i, {id}] of chapter.lessons.entries()) {
      if (numbers[id]) throw Error(`Two lessons are called ${id}: ${numbers[id]} and ${chapter.number}.${i + 1}. Give one of them another name.`);
      numbers[id] = `${chapter.number}.${i + 1}`;
    }
    const names = [...chapter.lessons, chapter.task, chapter.practice, chapter.second, chapter.extra].filter(Boolean).map(unit => unit.id), twice = names.find((name, i) => names.indexOf(name) !== i);
    if (twice) throw Error(`Two pages of chapter ${chapter.number} are called ${twice}. Give one of them another name.`);
    return {...chapter, lessons: chapter.lessons.map(unit => page(unit, 'lesson', numbers[unit.id])), task: page(chapter.task, 'task'),
      practice: page(chapter.practice, 'practice'), second: page(chapter.second, 'practice'), extra: page(chapter.extra, 'extra')};
  });
  const fill = item => typeof item === 'string' ? item.replace(/\{([a-z][a-z-]*)\}/g, (all, id) => { if (!numbers[id]) throw Error(`There is no lesson ${id}: ${item}`); return numbers[id]; }) :
    Array.isArray(item) ? item.map(fill) : item && typeof item === 'object' ? Object.fromEntries(Object.entries(item).map(([key, part]) => [key, NOT_TEXT.has(key) ? part : fill(part)])) : item;
  return {...rest, projects: fill(projects.map(projectPage)), playground: fill({...playground, challenges: playground.challenges.map(item => ({...item, key: item.id}))}), chapters: fill(chapters)};
}
export const COURSE = numbered(course);
// The steps of every project. Each is a program to write, with a check.
export const PROJECT_STEPS = COURSE.projects.flatMap(project => project.steps);
