/* strchr and its relatives keep const: a search cannot make a string writable (C23 7.26.5)
 *
 * Before C23, strchr took a const char * and returned a char *, so searching
 * a string that must not change gave a pointer that could change it, with no
 * warning. In C23, memchr, strchr, strpbrk, strrchr and strstr return a
 * pointer to const when they are given one, and a plain pointer otherwise.
 *
 * When to use it: always; it needs no change in correct code. If a compiler
 * now rejects "char *p = strchr(text, 'x')" because text is const, declare p
 * as const char *.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <stdio.h>
#include <string.h>

/* Names the type of a search result, without calling the function. */
#define TYPE(call)                    \
  _Generic((call),                    \
      const char *: "const char *",   \
      char *: "char *",               \
      const void *: "const void *",   \
      void *: "void *")

int main(void) {
  const char *path = "/home/ada/notes.txt"; /* must not change */
  char line[] = "color = blue # a comment"; /* may change */

  /* From const to const: only for reading. */
  const char *name = strrchr(path, '/');
  const char *extension = strchr(path, '.');
  printf("file %s, extension %s\n", name + 1, extension + 1);

  /* From non-const to non-const: the comment is cut off in place. */
  char *comment = strpbrk(line, "#;");
  if (comment != nullptr) *comment = '\0';
  printf("line \"%s\"\n", line);

  printf("strchr(path, ...)  gives %s\n", TYPE(strchr(path, '.')));
  printf("strchr(line, ...)  gives %s\n", TYPE(strchr(line, '=')));
  printf("strrchr(path, ...) gives %s\n", TYPE(strrchr(path, '/')));
  printf("strpbrk(path, ...) gives %s\n", TYPE(strpbrk(path, "./")));
  printf("strstr(path, ...)  gives %s\n", TYPE(strstr(path, "ada")));
  printf("memchr(path, ...)  gives %s\n", TYPE(memchr(path, 'h', 5)));
  printf("memchr(line, ...)  gives %s\n", TYPE(memchr(line, 'c', 5)));
  return 0;
}
