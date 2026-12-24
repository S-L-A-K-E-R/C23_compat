// expect-error: discards qualifiers
/* C23 7.26.5.3: strchr on a const string returns const char *, so keeping the
 * result as char * needs a diagnostic. SPDX-License-Identifier: MIT-0 */
#include <string.h>

int main(void) {
  const char *text = "read-only";
  char *found = strchr(text, 'o');
  return found == nullptr;
}
