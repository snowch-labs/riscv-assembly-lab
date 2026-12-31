// SPDX-License-Identifier: MIT
// What the table of instructions shows: a row for each instruction that the processor gets, with the
// line that it comes from, its address and its number. It has no page code, so tests can use it.

// The runtime's words for an instruction, in the form that the lessons use. `distance` shows a jump as
// far as it goes, and otherwise a jump to a label shows the name. With `decimal` a number at the end, such
// as the 0x1 of `lui t0,0x1`, is written as a learner writes it, before the lessons have met hexadecimal.
function words({address, text}, distance, decimal = false) {
  const [, op, rest = ''] = /^(\S+)\s*(.*)$/.exec(text), jump = /(^|,)([0-9a-f]+) <([^>]+)>$/.exec(rest);
  let parts = rest;
  if (jump) {
    const by = parseInt(jump[2], 16) - address, name = jump[3];
    parts = rest.slice(0, jump.index) + jump[1] + (distance || name.includes('+') ? `.${by < 0 ? '-' : '+'}${Math.abs(by)}` : name);
  }
  if (decimal || /^s(ll|rl|ra)iw?$/.test(op)) parts = parts.replace(/0x[0-9a-f]+$/, number => String(Number(number)));
  return `${op} ${parts.replace(/\bzero\b/g, 'x0').replace(/,/g, ', ')}`.trim();
}

// How many bytes an instruction takes: up to the next one, and for the last one from its two lowest bits,
// which are 11 only in an instruction of 4 bytes. Data in the last row, such as `.word 0`, takes 4.
const length = (code, i) => code[i + 1] ? code[i + 1].address - code[i].address : /^\.(?!insn 2,)/.test(code[i].text) || (code[i].word & 3) === 3 ? 4 : 2;
// When the instructions take a number of bytes that is not a multiple of 4, the assembler fills the part with
// one more of 2 bytes, `c.addi zero,0`, after the last one. It never runs, and it is not a line of the program.
const filler = (code, i) => i === code.length - 1 && i > 0 && code[i].word === 1 && code[i].line === code[i - 1].line;
const own = code => code.filter((item, i) => !filler(code, i));

// `code` is what a build gives. The runtime has no words for data between the instructions, or for a
// number that is no instruction. One of 2 bytes has four digits.
export const instructions = (code, distance = false, decimal = false) => own(code).map((item, i, list) => ({address: item.address, line: item.line, file: item.file,
  number: '0x' + item.word.toString(16).padStart(length(list, i) === 2 ? 4 : 8, '0'), text: /^\./.test(item.text) ? 'only a number' : words(item, distance, decimal)}));
// The bytes that the instructions of a build take, without the filler.
export const size = code => own(code).reduce((sum, item, i, list) => sum + length(list, i), 0);
