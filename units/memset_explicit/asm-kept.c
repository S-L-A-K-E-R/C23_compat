// expect-asm: \b(?:call|callq|bl|b|jmp)\s+memset_explicit\b
/* C23 7.26.6.2: the purpose of memset_explicit is to make sensitive data
 * inaccessible, so the store must happen even when the object is never read
 * again, where an optimizing compiler removes a plain memset. Compiled with
 * -O2 -S: a call is `call` on WebAssembly, `call` or `jmp` on x86-64 and `bl`
 * or `b` on AArch64. SPDX-License-Identifier: MIT-0 */
#include <string.h>

void use(char *key);

void handle_key(void) {
  char key[32];
  use(key);
  memset_explicit(key, 0, sizeof key);
}
