/* Cross-check for unit "search-const": the eleven search functions give the
 * same positions as another C library's, for pseudo-random strings over a
 * small alphabet, so that most searches find something.
 * SPDX-License-Identifier: MIT-0 */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

static uint64_t state = 0x243F6A8885A308D3u;
static unsigned next_random(unsigned limit) { /* splitmix64 */
  uint64_t z = (state += 0x9E3779B97F4A7C15u);
  z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9u;
  z = (z ^ (z >> 27)) * 0x94D049BB133111EBu;
  return (unsigned)((z ^ (z >> 31)) % limit);
}

static int compare(const void *a, const void *b) { return *(const char *)a - *(const char *)b; }

/* A position as a number: -1 for a null pointer. */
#define AT(pointer, base) ((pointer) == NULL ? -1L : (long)((pointer) - (base)))

int main(void) {
  uint32_t hash = 2166136261u;
  for (int round = 0; round < 20000; round++) {
    char buffer[25], set[4];
    wchar_t wbuffer[25], wset[4];
    unsigned length = next_random(24), size = next_random(4);
    for (unsigned i = 0; i < length; i++) buffer[i] = (char)('a' + next_random(6));
    for (unsigned i = 0; i < size; i++) set[i] = (char)('a' + next_random(7));
    buffer[length] = set[size] = 0;
    for (unsigned i = 0; i <= length; i++) wbuffer[i] = (wchar_t)buffer[i];
    for (unsigned i = 0; i <= size; i++) wset[i] = (wchar_t)set[i];
    const char *text = buffer;
    const wchar_t *wide = wbuffer;
    int c = 'a' + (int)next_random(7);
    long at[] = {
        AT((const char *)memchr(text, c, length), text),
        AT(strchr(text, c), text),
        AT(strpbrk(text, set), text),
        AT(strrchr(text, c), text),
        AT(strstr(text, set), text),
        AT(wcschr(wide, (wchar_t)c), wide),
        AT(wcspbrk(wide, wset), wide),
        AT(wcsrchr(wide, (wchar_t)c), wide),
        AT(wcsstr(wide, wset), wide),
        AT(wmemchr(wide, (wchar_t)c, length), wide),
        0,
    };
    qsort(buffer, length, 1, compare);
    char key = (char)c;
    const char *hit = bsearch(&key, text, length, 1, compare);
    at[10] = hit == NULL ? -1 : *hit; /* equal letters: any of them may be found */
    for (int i = 0; i < 11; i++) hash = (hash ^ (uint32_t)at[i]) * 16777619u;
    if (round < 12) {
      printf("%s %c %s:", (const char *)buffer, c, set);
      for (int i = 0; i < 11; i++) printf(" %ld", at[i]);
      printf("\n");
    }
  }
  printf("20000 rounds, hash %08lx\n", (unsigned long)hash);
  return 0;
}
