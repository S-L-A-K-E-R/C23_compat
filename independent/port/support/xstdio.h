/* SPDX-License-Identifier: MIT-0 */
#ifndef PORT_SUPPORT_XSTDIO_H
#define PORT_SUPPORT_XSTDIO_H
#include <stdio.h>
#include <support/check.h>

static inline FILE *xfopen(const char *path, const char *mode) {
  FILE *file = fopen(path, mode);
  if (file == nullptr) FAIL_EXIT1("fopen: %s", path);
  return file;
}
static inline FILE *xfreopen(const char *path, const char *mode, FILE *stream) {
  FILE *file = freopen(path, mode, stream);
  if (file == nullptr) FAIL_EXIT1("freopen: %s", path);
  return file;
}
static inline void xfclose(FILE *file) {
  if (fclose(file) != 0) FAIL_EXIT1("fclose");
}
#endif
