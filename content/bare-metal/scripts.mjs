// SPDX-License-Identifier: MIT
// The linker script of the chapter's task and practice: the code, the data, .bss with a label at
// each end, and the name stack_top for the top of the memory, where the stack starts.
export const WHOLE = `ENTRY(_start)
SECTIONS
{
  . = 0x80000000;
  .text : { *(.text) }
  .data : { *(.data) }
  . = ALIGN(8);
  .bss : {
    bss_start = .;
    *(.bss)
    bss_end = .;
  }
  stack_top = 0x80100000;
}
`;
