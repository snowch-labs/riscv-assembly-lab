// SPDX-License-Identifier: MIT
// Plain words for a program that did not build or did not end well. No page code, so
// tests can use it. Text in `backticks` is shown as code.
import {REGISTER, isFloat} from './check.mjs';

const NUMBER = /^[-+]?(0x[0-9a-f]+|0b[01]+|\d+)$/i;
// Characters that a phone keyboard or a copied document puts in place of plain ones.
const ODD = {'\u2212': 'a minus sign', '\u2013': 'a minus sign', '\u2014': 'a minus sign', '\u201c': 'a quotation mark', '\u201d': 'a quotation mark',
  '\u2018': 'a quotation mark', '\u2019': 'a quotation mark', '\u00a0': 'a space', '\u202f': 'a space', '\uff0c': 'a comma', '\u201a': 'a comma', '\u060c': 'a comma'};
const TEXT = /"(?:[^"\\]|\\.)*"/g;
// A line without its comment, and with every text in quotation marks emptied.
const plain = row => row.replace(TEXT, '""').replace(/#.*/, '');

// The first thing to look at after a failed build: {line, text}. Line 0 is the whole
// program. The page shows the assembler's own words under it.
export function buildHelp(source, build) {
  const rows = source.split('\n').map(plain);
  const first = build.messages.find(item => item.kind !== 'warning');
  if (build.stage === 'size') return {line: 0, text: 'The program is too long for this page. Make the program shorter.'};
  if (build.stage === 'memory') return {line: 0, text: 'The program is too large to build here. Make the program smaller.'};
  // A lost quotation mark makes the assembler read on to the end of the program, so
  // its own message is about something else.
  const open = rows.findIndex(row => row.replace(/""/g, '').includes('"'));
  if (open >= 0) return {line: open + 1, text: 'One quotation mark is missing on this line. The text needs a quotation mark before it and another after it.'};
  if (build.stage === 'link') {
    if (/_start' not defined/.test(build.out)) {
      const label = rows.findIndex(row => /^\s*_start\s*:/.test(row));
      if (label >= 0) return {line: label + 1, text: 'The label is here, but the tools that build the program cannot find it. A line above the label has to say `.globl` and then the name of the label.'};
      return {line: 0, text: 'The computer does not know where to begin. The label `_start` has to stand above the first instruction, with a colon after it.'};
    }
    const name = /undefined reference to `(.+?)'/.exec(first?.text ?? '')?.[1];
    if (name in REGISTER) return {line: first.line, text: `This line uses the register \`${name}\` as if it were the name of a place in memory. To load from the address in \`${name}\` write a 0 and then \`${name}\` in round brackets.`};
    if (name) return {line: first.line, text: `This line uses the name \`${name}\` but nothing in the program has that name. Check the spelling.`};
    return {line: first?.line ?? 0, text: 'The assembler could read every line, but the parts do not fit together.'};
  }
  if (!first) return {line: 0, text: 'The assembler could not read the program.'};
  const {line} = first, code = rows[line - 1] ?? '';
  const odd = [...code].find(char => ODD[char]);
  if (odd) return {line, text: `This line has a character that only looks like ${ODD[odd]}. Delete that character and type it again. Some keyboards change a character as you type.`};
  if (code.includes('//')) return {line, text: 'A comment starts with `#` here, not with two slashes.'};
  const strange = [...code].find(char => char.charCodeAt(0) > 126);
  if (strange) return {line, text: `The assembler cannot read the character \`${strange}\` on this line. Delete that character.`};
  const op = /^\s*(?:[\w.$]+:\s*)?(\S+)/.exec(code)?.[1] ?? '';
  // A number that stands for an instruction. The assembler's own words are about its length.
  if (op === '.insn') return {line, text: /^value conflicts/.test(first.text) ? 'This number cannot be an instruction of 4 bytes. After `.insn` write 0x and then all eight digits, and compare each digit.' :
    'After `.insn` the assembler needs one number: 0x and then eight digits, with no space between them.'};
  // A vector instruction in a program that does not say that it uses them.
  if (/^unrecognized opcode.*extension `v'/.test(first.text)) return {line, text: 'The assembler takes a vector instruction only after a line that turns them on. Put the line `.option arch, +v` back at the top of the program.'};
  // The assembler knows the instruction, but it belongs to a group that no line of the program allows.
  const group = /^unrecognized opcode .*extension `([\w.]+)'/.exec(first.text)?.[1];
  if (group === 'c') return {line, text: `The assembler knows \`${op}\` as an instruction of 2 bytes. It makes those only after a line \`.option rvc\` at the top of the program.`};
  if (group) return {line, text: `The assembler knows \`${op}\` but it belongs to the group ${group[0].toUpperCase() + group.slice(1)}, and no line above it lets the assembler use that group.`};
  if (/^unrecognized opcode/.test(first.text)) {
    if (/^[_a-z]\w*$/i.test(op) && code.trim() === op && rows.some(row => new RegExp(`\\.globl\\s+${op}\\b`).test(row))) return {line, text: 'A label ends with a colon. Put a colon after the name on this line.'};
    return {line, text: `The assembler does not know \`${op}\` on this line. Check the spelling, and put a space after the name of the instruction.`};
  }
  if (/improper shift amount/i.test(first.text)) return {line, text: `A shift moves the bits by 0 to ${/w$/.test(op) ? 31 : 63} places. Change the number after \`${op}\` on this line.`};
  // A vector load or store takes its address in round brackets, with no number before them.
  if (/^illegal operands/.test(first.text) && /^v[ls]e\d+\.v$/i.test(op)) return {line, text: `After \`${op}\` the assembler needs a vector register, a comma, and then a register in round brackets. No number stands before the brackets.`};
  if (/^illegal operands|requires absolute expression/.test(first.text)) return {line, text: operands(op.toLowerCase(), code, rows)};
  if (/already defined/.test(first.text)) return {line, text: 'The program has the label on this line twice. A label can mark only one place.'};
  if (/unknown pseudo-op/.test(first.text)) return {line, text: `The assembler does not know \`${op}\` on this line. Check the spelling.`};
  if (/^junk at end of line/.test(first.text) && /\.(ascii|asciz|string)\b/.test(code)) return {line, text: 'The text on this line needs one quotation mark before it and one after it, and none inside.'};
  if (/^junk/.test(first.text) && /\.(byte|half|word|dword|quad)\b/.test(code)) return {line, text: 'The assembler cannot read all the numbers on this line. Write only numbers, with a comma between two of them.'};
  if (/^lui expression not in range/.test(first.text)) return {line, text: `The number after \`${op}\` has to be from 0 to 1048575, because it has 20 bits.`};
  if (/^unsupported large constant/.test(first.text)) return {line, text: 'The number on this line needs more than 64 bits, and a register has only 64.'};
  if (/^bad expression|^junk/.test(first.text)) return {line, text: 'There is something extra or misspelt on this line.'};
  return {line, text: 'The assembler could not read this line.'};
}

const all = (shape, ...names) => Object.fromEntries(names.map(name => [name, shape]));
const SMALL = ['addi', 'addiw', 'andi', 'ori', 'xori', 'slti', 'sltiu'];
const SHAPE = {
  ...all(['register', 'register', 'number'], ...SMALL, 'slli', 'srli', 'srai'),
  ...all(['register', 'register', 'register'], 'add', 'addw', 'sub', 'subw', 'and', 'or', 'xor', 'slt', 'sltu', 'sgt', 'sgtu', 'sll', 'srl', 'sra',
    'mul', 'mulw', 'mulh', 'mulhu', 'mulhsu', 'div', 'divu', 'rem', 'remu', 'divw', 'divuw', 'remw', 'remuw'),
  ...all(['register', 'register', 'name'], 'beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu', 'bgt', 'ble', 'bgtu', 'bleu'),
  ...all(['register', 'register'], 'not', 'neg'), jr: ['register'],
  li: ['register', 'number'], lui: ['register', 'number'], auipc: ['register', 'number'], mv: ['register', 'register'], la: ['register', 'name'],
};
// A load or a store: a register, and then the place in memory.
const MOVES = ['lb', 'lbu', 'lh', 'lhu', 'lw', 'lwu', 'ld', 'sb', 'sh', 'sw', 'sd'];
const LETTER = 'For the number of a letter, write that one letter with a single quotation mark on each side.';
const NEEDS = {
  'register register number': 'two registers and then a number', 'register register register': 'three registers',
  'register register name': 'two registers and then the name of a label', 'register number': 'a register and then a number',
  'register register': 'two registers', 'register name': 'a register and then the name of a label', 'register place': 'a register, a comma, a number and then a register in round brackets', register: 'one register',
};
// Which kind of register each part of a line needs: a load or a store for fractions takes a register for fractions and an
// address in a register for whole numbers, and an instruction for whole numbers takes no register for fractions.
const FLOAT_MOVES = ['fld', 'fsd', 'flw', 'fsw'], FLOAT_MATH = /^f(?:add|sub|mul|div)\.[ds]$/;
function kinds(op, parts) {
  const names = parts.map(part => part.replace(/^.*\(\s*|\s*\)$/g, '')), inBrackets = parts.map(part => part.includes('('));
  const own = (name, why) => `The instruction \`${op}\` ${why}, and \`${name}\` is ${isFloat(name) ? 'a register for fractions' : 'a register for whole numbers'}.`;
  if (!op.startsWith('f')) {
    const name = names.find(name => name in REGISTER && isFloat(name));
    return name && own(name, 'works on registers for whole numbers');
  }
  if (FLOAT_MOVES.includes(op)) {
    if (names[0] in REGISTER && !isFloat(names[0])) return own(names[0], 'loads or stores a register for fractions');
    const at = names.find((name, i) => inBrackets[i] && name in REGISTER && isFloat(name));
    return at && `The register in brackets holds an address, so it has to be a register for whole numbers, and \`${at}\` is one for fractions.`;
  }
  // A conversion goes one way: the register it writes comes first.
  const [into, from] = {'fcvt.l.d': ['whole', 'fraction'], 'fcvt.w.d': ['whole', 'fraction'], 'fcvt.d.l': ['fraction', 'whole'], 'fcvt.d.w': ['fraction', 'whole']}[op] ?? [];
  if (into && names.slice(0, 2).every(name => name in REGISTER) && (isFloat(names[0]) !== (into === 'fraction') || isFloat(names[1]) !== (from === 'fraction'))) {
    const back = {'fcvt.l.d': 'fcvt.d.l', 'fcvt.w.d': 'fcvt.d.w', 'fcvt.d.l': 'fcvt.l.d', 'fcvt.d.w': 'fcvt.w.d'}[op];
    return into === 'whole' ? `The instruction \`${op}\` turns a number with a fraction into a whole number, so its first register is one for whole numbers. To go the other way, use \`${back}\` instead.`
      : `The instruction \`${op}\` turns a whole number into a number with a fraction, so its first register is one for fractions. To go the other way, use \`${back}\` instead.`;
  }
  if (FLOAT_MATH.test(op)) {
    const name = names.find(name => name in REGISTER && !isFloat(name));
    return name && own(name, 'works on registers for fractions');
  }
  return undefined;
}
function operands(op, code, rows) {
  const shape = MOVES.includes(op) ? ['register', 'place'] : SHAPE[op];
  // A space or a comma between single quotation marks is a number, and not a part of the line.
  const parts = code.replace(/^\s*(?:[\w.$]+:\s*)?\S+/, '').replace(/'[ ,]'/g, "'x'").split(',').map(part => part.trim());
  // A vector register in an instruction for whole numbers.
  const vector = parts.map(part => part.replace(/^.*\(\s*|\s*\)$/g, '')).find(name => /^v(?:[12]?\d|3[01])$/.test(name));
  if (vector && !op.startsWith('v')) return `The instruction \`${op}\` works on registers for whole numbers, and \`${vector}\` is a vector register. An instruction for vector registers starts with a v.`;
  // A register for fractions where one for whole numbers belongs, or the other way round.
  const mixed = kinds(op, parts);
  if (mixed) return mixed;
  if (!shape) return `The assembler knows \`${op}\` but not what follows it. Check the registers, the numbers and the commas.`;
  const needs = `After \`${op}\` the assembler needs ${NEEDS[shape.join(' ')]}.`;
  // What is wrong with a part that should be a register.
  const noRegister = (part, lower = part.toLowerCase()) => {
    if (lower in REGISTER) return `Write the names of registers in small letters: \`${lower}\` and not \`${part}\` here.`;
    if (lower === 'xo') return 'There is a letter O in this line where a zero should be. The register is `x0` with a zero.';
    if (NUMBER.test(part) || /['"]/.test(part)) return `${needs} There is a number where a register should be.`;
    if (part.includes('(')) return `${needs} Only a load or a store can use brackets. Load the number into a register first.`;
    if (rows.some(row => row.trim().startsWith(`${part}:`))) return `${needs} The name \`${part}\` marks a place in the program, and it is not a register.`;
    return `The assembler does not know a register called \`${part}\` here. Check the spelling.`;
  };
  if (MOVES.includes(op)) {
    const [first, place = ''] = parts, [, before, inside] = /^(.*?)\s*\(\s*([\w.$]+)\s*\)$/.exec(place) ?? [];
    if (parts.length === 1 && /^\w+\s+\S/.test(first)) return `${needs} Put a comma after the first register.`;
    if (first.includes('(')) return `${needs} The part with the brackets comes after the comma.`;
    if (!first && parts.length > 1) return `${needs} The first register is missing.`;
    if (first && !(first in REGISTER)) return noRegister(first);
    if (inside && !(inside in REGISTER)) return noRegister(inside);
    if (inside && parts.length > 2) return `${needs} There is too much here.`;
    if (before in REGISTER) return `${needs} There is a register where the number should be.`;
    if (NUMBER.test(before) && (Number(before) > 2047 || Number(before) < -2048)) return `${needs} The number has to be from -2048 to 2047.`;
    if (/^[A-Za-z_]/.test(before ?? '')) return `${needs} There is a name where the number should be.`;
    return `${needs} ${/\(\s*\)|\([^)]*$/.test(code) || !/\(/.test(code) ? 'The brackets go around the register that holds the address.' : 'Only a register goes in the brackets, and nothing comes after the brackets.'}`;
  }
  if (parts.length > shape.length) return `${needs} There is too much here.`;
  if (parts.length < shape.length || parts.some(part => part === '' || /\s/.test(part))) return `${needs} Put a comma after each part except the last.`;
  for (const [i, kind] of shape.entries()) {
    const part = parts[i];
    if (kind === 'register' && !(part in REGISTER)) return noRegister(part);
    if (kind === 'number') {
      if (part in REGISTER) return `${needs} There is a register where the number should be.`;
      if (SMALL.includes(op) && NUMBER.test(part) && (Number(part) > 2047 || Number(part) < -2048)) return `The number after \`${op}\` has to be from -2048 to 2047.`;
      if (op === 'li' && rows.some(row => new RegExp(`^\\s*${part.replace(/[^\w]/g, '')}\\s*:`).test(row))) return `The name \`${part}\` stands for an address, and \`li\` cannot find out what that address is. Use \`la\` to put the address in a register.`;
      if (/['"]/.test(part)) return LETTER;
      if (!NUMBER.test(part)) return /^[_a-z.]\w*$/i.test(part) && !rows.some(row => new RegExp(`^\\s*(${part}\\s*:|\\.equ\\s+${part}\\b)`).test(row))
        ? `Nothing in the program says what \`${part}\` is. ${part.length === 1 ? LETTER : 'Check the spelling, or write a number.'}` : 'The assembler could not work out the number on this line. Look at the lines that the number depends on.';
    }
  }
  return `The assembler knows \`${op}\` but not what follows it. Check the registers, the numbers and the commas.`;
}

// A step outside the program. Line 0 is no line of it.
export const PAST = 'The processor went on past the last line. What the processor runs now is not part of your program.';

// How a program ended, when it did not end well: {line, text}, or null when it did.
// `source` is the program, so that a fault at a vector instruction can say more.
export function endHelp({end, crash, csrs, regs}, source = '', machine) {
  if (!end || end.status !== undefined) return null;
  if (end.stopped) return {line: 0, text: 'You stopped the program.'};
  if (machine === 'pico2') return picoHelp(end, crash);
  if (machine === 'bare') return bareHelp(end, crash, atHandler({crash, csrs}), regs?.[2]);
  if (end.memory) return {line: 0, text: 'The program used more memory than this small computer has, so the system stopped the program.'};
  if (end.timeout) return {line: 0, text: 'The program was still running after 5 seconds, so it was stopped.'};
  // The program starts at 0x10000 and is small. Far from there, only a jump can have brought it.
  if (crash?.past && (crash.address < 0x10000 || crash.address >= 0x200000)) return {line: 0, text: `The program jumped to address ${crash.address}, where it has no instruction. So the system stopped the program.`};
  if (crash?.past) return {line: 0, text: 'The program ran past its last line and never asked the system to end it. So the system stopped the program.'};
  const line = crash?.line ?? 0, here = line ? 'This line' : 'An instruction';
  if (end.signal === 11 || end.signal === 7) return {line, text: `${here} used a part of memory that the program may not use, so the system stopped the program.`};
  if (end.signal === 5) return {line, text: `${here} asks for a debugger, and there is none here, so the program ended.`};
  const op = /^\s*(?:[\w.$]+:\s*)?([a-z][\w.]*)/.exec(plain(source.split('\n')[line - 1] ?? ''))?.[1] ?? '';
  if (end.signal === 4 && /^v/.test(op) && op !== 'vsetvli') return {line, text: 'This vector instruction could not run with the setting of the last `vsetvli`, or with none, so the system stopped the program. Does a `vsetvli` for this size of number run before it? Linux also undoes that setting at each `ecall`.'};
  // A control register of supervisor mode, or a counter that Linux does not let programs read.
  if (end.signal === 4 && /^(?:csr|rd(?:time|cycle|instret))/.test(op)) return {line, text: 'This line uses a control register that a program may not use in user mode. The processor refused it, so the system stopped the program.'};
  if (end.signal === 4) return {line, text: `${line ? 'This line is' : 'The program used'} an instruction that this processor does not have, so the system stopped the program.`};
  return {line, text: `${here} caused a fault, so the system stopped the program.`};
}

// How a program on the machine without Linux ended, when it did not turn the machine off. There is no
// Linux to stop it: a fault with no handler stops the machine. `crash` has `cause` (mcause) and `value` (mtval).
const hex = number => '0x' + BigInt(number).toString(16);
// Whether the program stopped at a fault on the first line of the handler that `mtvec` names. A fault there
// would only come back to the same line, so the runtime stops the machine. A run has `csrs`, a check does not.
const atHandler = ({crash, csrs}) => Boolean(crash && csrs?.mtvec && BigInt(crash.address) === (csrs.mtvec & ~3n));
// `first`: the fault came at the first line of the handler. `sp`: the stack pointer at the end, when the run has it.
function bareHelp(end, crash, first, sp) {
  if (end.timeout) return {line: 0, text: 'The program was still running after 5 seconds, so the page stopped it. A program here ends by turning the machine off, with its last three lines. Does it reach them?'};
  if (end.halted) return {line: 0, text: 'The program waits for an interrupt that cannot come, so the machine would sleep for ever. The page stopped it.'};
  if (end.reset) return {line: 0, text: 'The program reset the machine, so it would start again from the beginning. The page stopped it there.'};
  const line = crash?.line ?? 0, here = line ? 'This line' : 'An instruction', no = first ? 'It is the handler\u2019s first line, so the fault would only come back to it. So the machine stopped.' :
    'There is no Linux here and no handler for the fault, so the machine stopped.';
  // An interrupt names the instruction that it came before, which did not run.
  if (crash?.interrupt) return {line, text: `The timer\u2019s interrupt came before ${line ? 'this line' : 'an instruction'} could run. Nothing in \`mtvec\` names a handler for it, so the machine stopped.`};
  if (crash?.cause === 1) return {line: 0, text: `The program jumped to address ${hex(crash.value)}, where there are no instructions. ${no}`};
  if (crash?.past) return {line: 0, text: `The program ran past its last line into memory with left-over bytes, and stopped at a fault at address ${hex(crash.address)}. Does it end with the three lines that turn the machine off?`};
  if (crash?.cause === 5) return {line, text: `${here} loads from address ${hex(crash.value)}, where there is no memory and no device. ${no}`};
  if (crash?.cause === 7) return {line, text: `${here} stores to address ${hex(crash.value)}, where there is no memory and no device. ${no}`};
  if (crash?.cause === 11) return {line, text: `${here} is an \`ecall\` here, but there is no Linux to answer it. ${no}`};
  // Memory starts at 0x80000000 with the program. A stack that grew down to the line that cannot run wrote over it.
  if (crash?.cause === 2 && sp !== undefined && BigInt(sp) >= 0x80000000n && BigInt(sp) <= BigInt(crash.address)) return {line, text: `${here} is no longer an instruction. The stack grew down into the program, and a store on it wrote over this line. Now \`sp\` holds ${hex(sp)}, below this line. Does each handler and function load back what it saved, and give back its room on the stack? ${no}`};
  if (crash?.cause === 2) return {line, text: `${here} is an instruction that this processor cannot run. ${no}`};
  return {line, text: `${here} caused a fault. ${no}`};
}

// The same for a program of several files (files.mjs): {line, file, text}, and `head` when the
// fault is in how the files fit together. `files` is [{name, text}].
const JOINED = 'The files could not be joined.';
export function filesHelp(files, build) {
  const text = name => files.find(item => item.name === name)?.text ?? '';
  if (build.stage === 'size' || build.stage === 'memory') return buildHelp('', build);
  for (const {name, text} of files) {
    const open = text.split('\n').map(plain).findIndex(row => row.replace(/""/g, '').includes('"'));
    if (open >= 0 && name.endsWith('.s')) return {line: open + 1, file: name, text: 'One quotation mark is missing on this line. The text needs a quotation mark before it and another after it.'};
  }
  const first = build.messages.find(item => item.kind !== 'warning'), file = first?.file ?? null;
  if (build.stage === 'link') {
    const label = name => files.find(item => item.name.endsWith('.s') && new RegExp(`^\\s*${name}\\s*:`, 'm').test(item.text.split('\n').map(plain).join('\n')));
    if (/_start' not defined/.test(build.out)) {
      const has = label('_start');
      if (has) return {line: has.text.split('\n').map(plain).findIndex(row => /^\s*_start\s*:/.test(row)) + 1, file: has.name, head: JOINED, text: 'The label `_start` is here, but no file gives it to the others. A line above the label has to say `.globl _start`.'};
      return {line: 0, file: null, head: JOINED, text: 'No file has the label `_start`, so the computer does not know where to begin.'};
    }
    const missing = /undefined reference to `(.+?)'/.exec(first?.text ?? '')?.[1], twice = /multiple definition of `(.+?)'/.exec(first?.text ?? '')?.[1];
    if (missing && file && !(missing in REGISTER)) {
      const op = /^\s*(?:[\w.$]+:\s*)?(\S+)/.exec(plain(text(file).split('\n')[first.line - 1] ?? ''))?.[1], has = label(missing);
      const also = has && has.name !== file ? ` The file \`${has.name}\` has the label, but it does not give it with \`.globl ${missing}\`.` :
        has ? ` This file has the label, but no line says \`.globl ${missing}\`, so the label stays inside this file.` : '';
      return {line: first.line, file, head: JOINED, text: `Line ${first.line} of \`${file}\` ${['call', 'tail', 'jal'].includes(op) ? 'calls' : op === 'j' || /^b/.test(op) ? 'jumps to' : 'uses'} \`${missing}\`, but no file gives that name to the others.${also}`};
    }
    if (twice && file) return {line: first.line, file, head: JOINED, text: `Two files give the name \`${twice}\` to the others. A name that files share can mark only one place in the program.`};
    // A part that the script puts where the machine without Linux has no memory (the runtime's own words).
    const outside = /^section (\S+) is (?:at|loaded at) (0x[0-9a-f]+): a program (?:without Linux|for the Pico 2) must/.exec(first?.text ?? '');
    if (outside) return {line: 0, file, head: JOINED, text: `The script puts the part \`${outside[1]}\` at ${outside[2]}, where this machine has no memory. ${/Pico/.test(first.text) ? 'Its flash starts at 0x10000000, and its SRAM at 0x20000000.' : 'Its memory starts at 0x80000000.'}`};
    if (file?.endsWith('.ld')) return {line: first.line, file, head: JOINED, text: first.line ? 'The linker could not read this line of the script.' : 'The linker could not use the script. Its own words are below.'};
    if (file) return {...buildHelp(text(file), {...build, messages: [first]}), file};
    return {line: 0, file: null, head: JOINED, text: 'Each file could be read, but the parts do not fit together. The linker\u2019s own words are below.'};
  }
  if (!first || !file) return {line: 0, file: null, text: 'The assembler could not read the program.'};
  return {...buildHelp(text(file), {...build, messages: build.messages.filter(item => item.file === file)}), file};
}

// How a program on the model of the Pico 2 (pico.mjs) ended, when it did not reach a loop that does nothing.
// A program that still ran when the page stopped it is no problem: a board runs for ever. The model stops at
// every fault, and `crash.words` can say what the model knows of the address.
function picoHelp(end, crash) {
  if (end.running) return null;
  const line = crash?.line ?? 0, here = line ? 'This line' : 'An instruction', no = 'The model of the board stops at a fault.';
  const address = hex(crash?.value ?? 0), own = crash?.words ? ` ${crash.words}` : '';
  // A register that the chip has and the model leaves out is no fault of the program's.
  const missing = /leaves out(?: the register there)?, so the page stops here\.$/.test(crash?.words ?? '');
  if (crash?.past) return {line: 0, text: `The program ran past its last line, into flash that holds no program. ${no} A program for the board ends in a loop that jumps to itself, as \`stop: j stop\` does at its end.`};
  if (crash?.cause === 1 || crash?.cause === 0) return {line: 0, text: `The program jumped to address ${address}, where there are no instructions. ${no}`};
  if (crash?.cause === 4 || crash?.cause === 6) return {line, text: `${here} ${crash.cause === 4 ? 'loads from' : 'stores to'} address ${address}, which is not a multiple of the number of bytes that it moves. ${no}`};
  if (crash?.cause === 5 || crash?.cause === 7) return {line, text: `${here} ${crash.cause === 5 ? 'loads from' : 'stores to'} address ${address}.${own || ' There is no memory and no part of the chip there.'}${missing ? '' : ` ${no}`}`};
  if (crash?.cause === 11) return {line, text: `${here} is an \`ecall\` instruction, which asks Linux for something. There is no Linux on the board to answer it. ${no}`};
  if (crash?.cause === 3) return {line, text: `${here} asks for a debugger, and there is none here. ${no}`};
  if (crash?.cause === 2) return {line, text: `${here} is an instruction that this model of the board cannot run. ${no}`};
  return {line, text: `${here} caused a fault. ${no}`};
}
