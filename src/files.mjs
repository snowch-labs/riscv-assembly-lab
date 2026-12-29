// SPDX-License-Identifier: MIT
// A program of several files, kept as one text. No page code, so tests can use it.
//
// Lessons, saved work and the checks all keep a program as one text. A program of several
// files is that text with a line `#file NAME` before each file:
//
//   #file main.s
//   .text
//   ...
//   #file twice.s
//   ...
//
// The line is a comment to the assembler, so the checks read the text as before. The editor
// shows each file in a tab of its own, and the runtime gets them as its list of files.
const HEAD = /^#file +([A-Za-z_][\w-]{0,40}\.(?:s|ld)) *$/;

// The files of a text, as [{name, text}], or null when it is one plain program.
export function split(source) {
  const lines = source.split('\n');
  if (!HEAD.test(lines[0])) return null;
  const files = [];
  for (const line of lines) {
    const head = HEAD.exec(line);
    if (head) files.push({name: head[1], lines: []});
    else files.at(-1).lines.push(line);
  }
  return files.map(({name, lines}) => ({name, text: lines.join('\n')}));
}
// The one text of several files.
export const join = files => files.map(({name, text}) => `#file ${name}\n${text}`).join('\n');
// What the runtime's build gets. machine: 'bare' for a program that runs without Linux (Part 7).
export const program = (source, machine) => { const files = split(source); return {...(files ? {files} : {source}), ...(machine && machine !== 'linux' && {machine})}; };
// The name of the file and the line in it, for a line of the one text. Line 0 stays 0.
export function place(source, line) {
  const files = split(source);
  if (!files || !line) return {file: files?.[0]?.name, line};
  let at = line;
  for (const {name, text} of files) {
    at--;                               // the head
    const count = text.split('\n').length;
    if (at <= count) return {file: name, line: Math.max(at, 0)};
    at -= count;
  }
  return {file: files.at(-1).name, line: 0};
}
// A line of a file as a line of the one text.
export function lineOf(source, file, line) {
  const files = split(source);
  if (!files || !line) return line;
  let at = 0;
  for (const {name, text} of files) {
    at++;
    if (name === file) return at + line;
    at += text.split('\n').length;
  }
  return 0;
}
// Words for a place: "line 4 of `main.s`", or "line 4" in a program of one file.
export const where = (line, file) => file ? `line ${line} of \`${file}\`` : `line ${line}`;
