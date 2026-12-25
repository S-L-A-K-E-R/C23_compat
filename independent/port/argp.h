/* glibc's option parser, for programs that get no options.
 * SPDX-License-Identifier: MIT-0 */
#ifndef PORT_ARGP_H
#define PORT_ARGP_H
#include <errno.h>
#include <getopt.h>
#include <stdio.h>

#define ARGP_ERR_UNKNOWN 7
#define ARGP_HELP_SEE 0
#define program_invocation_short_name "test"

typedef int error_t;
struct argp_state {
  int unused;
};
struct argp_option {
  const char *name;
  int key;
  const char *arg;
  int flags;
  const char *doc;
  int group;
};
struct argp {
  const struct argp_option *options;
  error_t (*parser)(int, char *, struct argp_state *);
  const char *args_doc;
  const char *doc;
};

static inline error_t argp_parse(const struct argp *parser, int argc, char **argv, unsigned flags,
                                 int *remaining, void *input) {
  (void)parser, (void)argv, (void)flags, (void)input;
  *remaining = argc;
  return 0;
}
static inline void argp_help(const struct argp *parser, FILE *stream, unsigned flags,
                             const char *name) {
  (void)parser, (void)stream, (void)flags, (void)name;
}
#endif
