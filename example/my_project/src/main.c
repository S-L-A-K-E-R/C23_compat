#include <stdbit.h>
#include <stdio.h>
#include <string.h>

int main(void) {
  unsigned int settings = 0b1010'0110;
  printf("settings: %#b\n", settings);
  printf("turned on: %u\n", stdc_count_ones(settings));

  char password[] = "hunter2";
  memset_explicit(password, 0, sizeof password);
  printf("password erased: %s\n", password[0] == '\0' ? "yes" : "no");
}
