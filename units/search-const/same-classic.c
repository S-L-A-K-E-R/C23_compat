/* What C17 programs do with the search functions must work and print the same
 * in C23: function pointers, results kept as pointers to const, a comparison
 * function, null results, and searches in the middle of a buffer.
 * SPDX-License-Identifier: MIT-0 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

struct entry {
  const char *name;
  int value;
};

static int by_name(const void *a, const void *b) {
  return strcmp(((const struct entry *)a)->name, ((const struct entry *)b)->name);
}

static size_t count(const char *text, char *(*find)(const char *, int), int c) {
  size_t n = 0;
  for (const char *at = find(text, c); at != NULL; at = find(at + 1, c)) n++;
  return n;
}

int main(void) {
  const struct entry table[] = {{"alpha", 1}, {"beta", 2}, {"delta", 4}, {"gamma", 3}};
  const char *names[] = {"beta", "epsilon", "gamma"};
  for (int i = 0; i < 3; i++) {
    struct entry key = {names[i], 0};
    const struct entry *hit = bsearch(&key, table, 4, sizeof table[0], by_name);
    printf("%s: %d\n", names[i], hit ? hit->value : -1);
  }
  char line[] = "key=value; other=thing";
  char *equals = strchr(line, '=');
  *equals = '\0';
  printf("%s | %s | %s\n", line, equals + 1, strrchr(equals + 1, '=') + 1);
  printf("%zu\n", count("banana", strchr, 'a'));
  printf("%s\n", strstr("one two three", "two"));
  printf("%s\n", strpbrk("path/to\\file", "\\"));
  printf("%s\n", (const char *)memchr("binary\0data", 'd', 11));
  printf("%ls %ls %ls\n", wcschr(L"wide text", L't'), wcsstr(L"wide text", L"de"),
         wcsrchr(L"wide text", L't'));
  return 0;
}
