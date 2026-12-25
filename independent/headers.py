"""Lists the checks that glibc's conform/ makes on each standard header.

    python3 -I headers.py <glibc/conform> <work> <header>...

glibc's scripts call the compiler themselves. Here the compiler is WebAssembly
inside Node.js, so headers.ts has already preprocessed what they ask for, in
<work>/data and <work>/namespace, and this program only prints the C programs
to compile and run, as JSON. The checks themselves stay glibc's.

SPDX-License-Identifier: MIT-0
"""

import contextlib
import io
import json
import os
import re
import shlex
import sys
import tempfile

conform, work, *headers = sys.argv[1:]
sys.dont_write_bytecode = True
sys.path.insert(0, conform)
import conformtest
import glibcconform

STANDARD = "ISO23"
glibcconform.CFLAGS[STANDARD] = "-std=c23"
glibcconform.KEYWORDS[STANDARD] = glibcconform.KEYWORDS_C99 | set(
    "alignas alignof bool constexpr false nullptr static_assert thread_local true typeof"
    " typeof_unqual".split()
)


def answer(path):
    """A "compiler" that prints a file, whatever its arguments."""
    return "sh -c %s --" % shlex.quote("cat " + shlex.quote(path))


class Header(conformtest.HeaderTests):
    """Reads the preprocessed data of a header and of those it allows."""

    def load_tests(self, header, allow):
        self.cc = answer(os.path.join(work, "data", header))
        super().load_tests(header, allow)


result = {}
for name in headers:
    header = Header(name, STANDARD, "", "", "", "", "", False, None)
    with tempfile.TemporaryDirectory() as header.temp_dir:
        header.load_tests(name, False)
        header.cc = answer(os.path.join(work, "namespace", name))
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            header.check_namespace("namespace")
    result[name] = {
        "namespace": re.findall(r'Namespace violation: "(.*)"', printed.getvalue()),
        "tests": [
            {
                "optional": bool(test.optional or test.xfail),
                "parts": [
                    {
                        "name": part.name,
                        "text": part.text,
                        "run": isinstance(part, conformtest.ExecuteSubTest),
                    }
                    for part in test.subtests
                ],
            }
            for test in header.tests
        ],
    }
json.dump(result, sys.stdout)
