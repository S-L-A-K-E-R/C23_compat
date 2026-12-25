/* SPDX-License-Identifier: MIT-0 */
#ifndef PORT_SUPPORT_SUPPORT_H
#define PORT_SUPPORT_SUPPORT_H
#include <locale.h>
#include <stdlib.h>
#include <string.h>
#include <support/check.h>

/* The C library accepts any name of a locale, but only knows UTF-8. */
static inline char *xsetlocale(int category, const char *name) {
  const char *encoding = strchr(name, '.');
  if (encoding != nullptr && strcmp(encoding, ".UTF-8") != 0)
    FAIL_UNSUPPORTED("no locale %s", name);
  char *result = setlocale(category, name);
  if (result == nullptr) FAIL_EXIT1("setlocale: %s", name);
  return result;
}
static inline void *xmalloc(size_t size) {
  void *memory = malloc(size);
  if (memory == nullptr) FAIL_EXIT1("malloc");
  return memory;
}
#endif
