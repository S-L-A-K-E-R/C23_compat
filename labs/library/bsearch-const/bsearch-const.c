/* bsearch keeps const: an element of a const table stays read-only (C23 7.24.5.1)
 *
 * bsearch finds an element in a sorted array. In C23 its result points to
 * const when the array is const, so that a program cannot change a table that
 * it promised not to change. The key does not matter, only the array.
 *
 * When to use it: always, when looking something up in a sorted array. Keep
 * the result of searching a const table in a pointer to const. In C23,
 * bsearch may be a macro, so put a key such as &(struct item){"x", 0} in
 * parentheses, or give it a name first as here.
 *
 * SPDX-License-Identifier: MIT-0 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct color {
  const char *name;
  unsigned rgb;
};

static int by_name(const void *a, const void *b) {
  const struct color *x = a, *y = b;
  return strcmp(x->name, y->name);
}

int main(void) {
  /* Sorted by name, as bsearch needs. */
  static const struct color colors[] = {
      {"black", 0x000000}, {"blue", 0x0000FF}, {"green", 0x008000}, {"white", 0xFFFFFF}};
  static const char *const wanted[] = {"blue", "orange", "white"};

  for (size_t i = 0; i < 3; i++) {
    struct color key = {.name = wanted[i]};
    const struct color *found = bsearch(&key, colors, 4, sizeof colors[0], by_name);
    if (found != nullptr) printf("%s is #%06X\n", found->name, found->rgb);
    else printf("%s is not in the table\n", key.name);
  }

  int primes[] = {2, 3, 5, 7, 11};
  printf("const table: %s\n",
         _Generic(bsearch(&primes[0], colors, 0, sizeof colors[0], by_name),
             const void *: "const void *", void *: "void *"));
  printf("plain array: %s\n",
         _Generic(bsearch(&primes[0], primes, 0, sizeof primes[0], by_name),
             const void *: "const void *", void *: "void *"));
  return 0;
}
