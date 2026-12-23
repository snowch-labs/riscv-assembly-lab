// SPDX-License-Identifier: MIT
// The shared header on every page: Settings, and the look of the controls beside it.
// machine.mjs adds Code runner on the pages that run programs.
import {mountHeaderControls} from './shell/header-controls.mjs';

mountHeaderControls({themeKey: 'riscv-assembly:theme'});
const offline = document.createElement('section'), title = document.createElement('h3'), words = document.createElement('p');
title.textContent = 'Offline';
words.textContent = 'The lessons need a connection. This course cannot be saved on your device yet.';
offline.append(title, words);
document.getElementById('settings-course-rows').append(offline);
