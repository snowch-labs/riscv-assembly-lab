#include <stdint.h>

// SIO's register that flips output bits: a store of a bit flips that pin.
#define SIO_OUT_XOR (*(volatile uint32_t *)0xd0000028u)
#define LED (1u << 25)

void blink(void)
{
    for (;;) {
        SIO_OUT_XOR = LED;
        for (uint32_t n = 3000000; n != 0; n--)
            __asm__ volatile ("");
    }
}
