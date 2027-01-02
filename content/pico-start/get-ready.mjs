// SPDX-License-Identifier: MIT
// The first page of the chapter: no assembly, no guess and no fix. A check that the board and the cable work, with a file that the page
// builds from this program: it lights the LED, and stays in its loop.
import {asm} from '../system.mjs';
import {SETUP_LED} from '../pico/setup.mjs';

// A Pico 2 from above, with its USB socket at the top: the LED beside the socket, and the white BOOTSEL button below
// it. The pins stand along both long sides.
const BOARD = `<svg role="img" aria-labelledby="board-drawing-title" viewBox="0 0 320 400" width="320" height="400">
<title id="board-drawing-title">A Pico 2 from above. The USB socket is at the top. The small LED is to the left of the socket, and the white BOOTSEL button is below it.</title>
<rect x="70" y="30" width="140" height="350" rx="8" fill="#2f6b4a"/>
<rect x="115" y="14" width="50" height="30" rx="5" fill="#b8bcbd" stroke="currentColor" stroke-width="2"/>
<circle cx="100" cy="58" r="7" fill="#7ee08f" stroke="currentColor" stroke-width="2"/>
<rect x="120" y="92" width="40" height="26" rx="5" fill="#ffffff" stroke="currentColor" stroke-width="2"/>
<rect x="105" y="170" width="70" height="70" rx="4" fill="#1b2a2e"/>
<g fill="#d9b44a">${Array.from({length: 20}, (_, i) => `<circle cx="82" cy="${48 + i * 17}" r="4"/><circle cx="198" cy="${48 + i * 17}" r="4"/>`).join('')}</g>
<g stroke="currentColor" stroke-width="1.5"><line x1="165" y1="26" x2="228" y2="26"/><line x1="93" y1="58" x2="48" y2="58"/><line x1="160" y1="105" x2="228" y2="105"/></g>
<g fill="currentColor" font-size="15" font-family="system-ui, sans-serif"><text x="232" y="31">USB</text><text x="12" y="63">LED</text><text x="232" y="110">BOOTSEL</text></g>
</svg>`;

export default {
  id: 'get-ready',
  ready: true,
  title: 'Get your Pico 2 ready',
  objective: 'Put a first file on the board, see the LED come on, and know what to do if it does not. No assembly to write.',
  intro: [
    'Before any program of yours, check that the board and the cable work. The page builds a first file for you, which only switches the LED on.',
    'No board? Then go on to the next lesson. Every page runs its program on a model of the board too, and the board step is extra.',
  ],
  file: 'light-on',
  program: asm`
#file main.s
.text
.globl _start
_start:
    call setup
    li t0, 0xd0000018 # sets
    li t1, 1 << 25 # the LED
    sw t1, 0(t0)
stop:
    j stop
${SETUP_LED}`,
  steps: [
    'Hold down the white button BOOTSEL on the board. Keep holding it while you plug the cable into your computer, and then let go.',
    'A drive called RP2350 appears, like a USB stick. Copy the file onto it.',
  ],
  see: 'The drive goes away by itself, because the board has started again with your file. The small green LED next to the USB socket comes on and stays on.',
  picture: {svg: BOARD, caption: 'The parts of the Pico 2 that this chapter uses: the USB socket, the LED and the button BOOTSEL.'},
  trouble: [
    {strong: 'No RP2350 drive.', text: 'Try another cable, because many cables only charge. Hold BOOTSEL before you plug in, not after. A drive called RPI-RP2 means an original Pico, which cannot run this file.'},
    {strong: 'The drive went away, but the LED stays dark.', text: 'Check that the board is a Pico 2, not a Pico 2 W. The LED of a Pico 2 W is joined to its wireless chip, not to pin 25.'},
    {strong: 'To start again.', text: 'Unplug the board, hold BOOTSEL, and plug it in. That always brings back the drive.'},
  ],
};
