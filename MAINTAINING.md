# Maintaining C23_compat

How the module is built, checked, changed and released. To use it, [README.md](README.md) and [USING.md](USING.md) are enough. [CONTRIBUTING.md](CONTRIBUTING.md) says how to propose a change.

- [Why it exists](#why-it-exists)
- [Commands](#commands)
- [Labs and documentation](#labs-and-documentation)
- [The graphs of the README](#the-graphs-of-the-readme)
- [Planted faults](#planted-faults)
- [Other C libraries](#other-c-libraries)
- [Layout of a unit](#layout-of-a-unit)
- [Replacing a function the C library already has](#replacing-a-function-the-c-library-already-has)
- [Adding a unit](#adding-a-unit), [updating](#updating-a-unit) and [removing](#removing-a-unit) one
- [When the toolchain is upgraded](#when-the-toolchain-is-upgraded)
- [Removing the whole module](#removing-the-whole-module)
- [Releases](#releases)
- [History](#history)
- [Licence](#licence)

## Why it exists

Clang 21 accepts the whole C23 _language_, but the C library it compiles against, wasi-libc (based on musl), has almost none of the C23 _library_ additions: no `<stdbit.h>`, no `memset_explicit`, no `printf("%b")` (found by Klisson's WEB-01b experiment, see [C standards (C89 to C23)](https://github.com/Klisson-net/website_ide/blob/main/experiments/web-01-clang-wasm/README.md#c-standards-c89-to-c23)). Neither musl 1.2.6 (March 2026) nor the wasi-libc in wasi-sdk 34 (August 2026) adds them. This module fills the gaps for programs compiled as C23 or later, until wasi-libc catches up.

It is an **overlay**: extra headers and a small static library that sit beside the C library, never a modified copy of it. Removing it restores the toolchain exactly as shipped.

## Commands

Run them at the root of this repository, after `pnpm install --frozen-lockfile` with the Node.js and pnpm versions that `.nvmrc` and `packageManager` in `package.json` pin.

| Command                                   | What it does                                                                                                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                              | All checks below, with the pinned toolchain (about two minutes). CI runs it on every pull request.                                                                                                |
| `pnpm crosscheck`                         | Builds each `crosscheck.c` natively and for WebAssembly and compares the output. CI runs it too.                                                                                                  |
| `pnpm check --markdown > INVENTORY.md`    | The same, then rewrites [INVENTORY.md](INVENTORY.md). Commit it whenever an item's status changes.                                                                                                |
| `pnpm accuracy`                           | Compares the results of the math functions with GNU MPFR and checks each function's error bound. CI runs it too.                                                                                  |
| `pnpm faults`                             | Plants each unit's recorded mistakes, one at a time, and checks that its checks catch them ([Planted faults](#planted-faults)). CI runs it too.                                                   |
| `pnpm independent`                        | Runs the C23 tests of glibc and GCC, as [Independent tests](#independent-tests) explains. CI runs it too.                                                                                         |
| `pnpm graphs`                             | Draws the pictures of README.md in `images/` again, from the inventory, the units, the labs and the last `pnpm accuracy --record`. Commit them whenever `pnpm test` says that one is out of date. |
| `pnpm labs`                               | Builds and runs every [C23 lab](labs/README.md) with the overlay and compares its output. CI runs it too.                                                                                         |
| `pnpm labs --markdown > labs/COVERAGE.md` | The same, then rewrites [labs/COVERAGE.md](labs/COVERAGE.md). Commit it whenever a lab, a feature or an item changes.                                                                             |
| `pnpm build`                              | Writes the overlay and `manifest.json` to `dist/` for the runtime to bundle.                                                                                                                      |
| `pnpm pack:release`                       | Builds and packs the package that a release publishes, in `release/`, and checks it ([Releases](#releases)). CI runs it too.                                                                      |
| `pnpm test`                               | Fast checks without the compiler: units, labs, inventory, generated headers, labs/COVERAGE.md and the units' faults agree.                                                                        |
| `pnpm format:check`                       | Formatting with Prettier, Markdown included (`pnpm format` fixes it).                                                                                                                             |
| `pnpm lint`                               | ESLint with type-aware rules on the scripts and tests; any warning fails.                                                                                                                         |
| `pnpm typecheck`                          | Strict TypeScript on the scripts and tests.                                                                                                                                                       |

`pnpm check`:

1. loads every unit and checks that it only provides items listed in [inventory.ts](inventory.ts), each by one unit;
2. builds the overlay twice and compares the results;
3. probes every inventory item **without** the overlay and compares the result with the `upstream` status recorded in `inventory.ts` (with musl, its `musl` status where it has one);
4. probes every item **with** the overlay: items a unit provides must pass, and nothing else may change;
5. compiles, runs and compares every unit's `test.c` with `test.expected.txt` (or the target's `test.expected.<target>.txt`), in C23 and C2y, checks that each `fail-*.c` is rejected with its expected message, and that the `-O2` assembly of each `asm-*.c` matches its `expect-asm` line;
6. checks that a program using none of it is byte-identical with and without the overlay;
7. checks that a C17 program is byte-identical with and without the overlay, even when it uses the new names for its own functions;
8. checks that each header the overlay adds or extends declares exactly the `identifiers` its units list, plus reserved names, and nothing below C23;
9. checks that the overlay's header text uses no name a program may define as a macro;
10. compiles each of those headers twice, before and after every other standard header;
11. for a unit that `replaces` functions: checks that C23 and C2y programs call the replacements and C17 programs never do, and that the archive defines them;
12. checks that each unit's `same-*.c` prints the same with and without the overlay.

`pnpm crosscheck` compiles each unit's `crosscheck.c` with the native compiler (`clang`, or `KLISSON_NATIVE_CC`) and C library, runs it in UTC, then builds it for WebAssembly with the overlay in C23 and C2y, and requires identical output. CI runs it on Ubuntu 24.04 (Clang 18, glibc 2.39). `--save-native <folder>` only saves the native outputs there, and `--native-outputs <folder>` compares with saved outputs instead of building natively, as the musl run does ([Other C libraries](#other-c-libraries)).

`pnpm accuracy` checks the functions that approximate a mathematical result, such as `fadd` or `sinpi`. Each such unit has an `accuracy.c` that prints one line per case, `function arguments = result`, in C's hexadecimal notation. The script runs it for WebAssembly with the overlay and passes the lines to [`scripts/mpfr-reference.c`](scripts/mpfr-reference.c), a native program built against [GNU MPFR](https://www.mpfr.org/), which computes each exact value and the error of the result in units in the last place (ulps) of its type. Each function's largest error must stay within its bound in `unit.json` (`"accuracy"`); a bound of 0.5 means correctly rounded, so every result must then be the exact value rounded to nearest. NaNs, infinities and signed zeros must match exactly. `pnpm accuracy <unit>` checks only that unit. It needs a native C compiler and MPFR 4.2 or later with its headers (`apt-get install libmpfr-dev` on Debian and Ubuntu, `brew install mpfr` on macOS); CI installs MPFR 4.2.1 on Ubuntu 24.04. MPFR is only a test tool: nothing of it goes into the overlay or into programs.

The probes use the same Clang, LLD and wasi-libc as the browser (`@yowasp/clang`, run by Node.js), and run programs under the IDE's WASI host (`@bjorn3/browser_wasi_shim`).

## Labs and documentation

[docs/](docs/README.md) describes what C23 added to each header of the standard library: every function, type and macro, an example with its output, links to the official documentation, and what is not available, with the reason. `pnpm labs` builds and runs the examples, and `pnpm test` checks that the pages name every item of the inventory.

[labs/](labs/README.md) holds short, commented programs that each show one C23 addition, of the language or of the library, with the exact output each prints. They are examples to read and copy (MIT-0), and the C23 test suite: `pnpm labs` builds each one as strict C23 with the overlay and compares its output.

[language.ts](language.ts) lists the features that C23 adds to the language, with the ones the pinned Clang lacks and why, as [inventory.ts](inventory.ts) lists the library additions. [annex-m.ts](annex-m.ts) maps each change of the standard's own list, Annex M.2, to those features and library items. Each feature that the pinned Clang supports and each item that the C library or a unit provides has a lab, which `pnpm test` and `pnpm labs` check; [labs/COVERAGE.md](labs/COVERAGE.md) lists every feature and item with its labs, or the reason that none shows it.

[example/my_project](example/my_project) is the small project that README.md shows. `pnpm labs` compiles its program, and CI installs the package that a release would publish into it and runs it.

## Independent tests

`pnpm independent` runs C23 tests that other projects wrote: glibc's for the library, and GCC's for the language. They can find mistakes that our own tests share with our code. [INDEPENDENT.md](INDEPENDENT.md) has their results, and [`independent/`](independent) the code that runs them:

- **They are downloaded, never copied here.** [`sources.ts`](independent/sources.ts) names the commit of each project. The tests go into `.cache/independent/`, and their licences stay out of this repository.
- **They run unchanged.** A test expects its own project around it, such as glibc's test driver. [`port/`](independent/port) has our own small replacements for those headers. They must not hide a failure.
- **Every failure has a reason** in [`known.ts`](independent/known.ts). The command fails when another test fails, when one of those passes, or when a count is not the recorded one.

`pnpm independent --group math` runs one group: `math`, `library`, `headers` or `language`. After a change in the results, `--record` writes them to `independent/results/` and draws INDEPENDENT.md again. Then run `pnpm graphs`.

To test another compiler and C library, `--toolchain <file>` takes a module whose default export makes an `Implementation` ([`toolchain.ts`](independent/toolchain.ts)), with what it adds to its C library for `true` and without it for `false`. Clover Notebook's is [`c23-implementation.mjs`](https://github.com/clover-notebook/website-ide/blob/main/scripts/c23-implementation.mjs). To move to newer tests, change the commit in `sources.ts`, run everything, and explain each new failure or correct it.

## The graphs of the README

`pnpm graphs` draws them, for light and for dark pages, so nobody types a number into a picture. `pnpm test` fails when one no longer matches the repository, or when README.md gives another number in its text. The accuracy totals need MPFR, so `pnpm accuracy --record` writes them to [images/accuracy.json](images/accuracy.json) and `pnpm accuracy` compares them. The graphs say that every test passes because CI must pass before a change is merged; the CI badge shows the state of `main`.

## Planted faults

A check that passes on code with a known mistake proves nothing. So each unit lists, in `units/<id>/faults.json`, small and plausible mistakes in its own code, such as a wrong constant, `<` for `<=` or a missing case, and `pnpm faults` tests the checks with them. It plants each fault alone, in memory (the files never change), builds the overlay again and runs that unit's checks until one fails: the overlay build itself, then the letters of [CONFORMANCE.md](CONFORMANCE.md#the-checks), A and B (`test.c`), G (`fail-*.c`), H (`asm-*.c`), J (replacements and `same-*.c`), L (the inventory probes of what the unit provides), I (programs that use none of it, and C17 programs), E, D and F (only for a fault in a header, since a fault in `src/` cannot change them), C (`crosscheck.c`) and K (accuracy against MPFR).

```json
{
  "faults": [
    {
      "fault": "stdc_bit_ceil(0) returns 0",
      "file": "src/stdbit.c",
      "replace": "if (value <= 1) return 1;",
      "with": "if (value == 1) return 1;"
    }
  ]
}
```

`fault` says what the mistake is, `file` is one of the unit's `src/*.c`, `src/*.h`, `include/*.h` or `extends/*.h` files, and `replace` must occur in it exactly once. A fault that no check can catch says why in `missed`: a difference that no program can observe on this target, or one that a test still has to be found for ([REL-13](https://github.com/Klisson-net/project-info/blob/main/TODO.md) tracks those of the math units). A fault missed on some targets only gives a note for each of them instead, as in `"missed": {"wasm32-wasip1": "why"}` ([Other C libraries](#other-c-libraries)). `pnpm faults` fails when a fault is not caught, and also when a fault with a `missed` note is caught, so that the note and CONFORMANCE.md are kept true. `pnpm test` checks that every unit lists at least one fault its checks catch, and that each fault's text is still in its file.

`pnpm faults <unit>...` plants only the faults of the units named, `--all` runs every check on each fault to list all that catch it, `--shard 2/4` takes every fourth fault, from the second (CI runs four shards on every pull request), `--no-native` leaves out C and K where no native compiler or MPFR is installed: a fault that only they would catch then shows as unseen instead of failing, and `--native-outputs <folder>` makes C compare with saved outputs, as `pnpm crosscheck` does.

## Other C libraries

The overlay is made for wasi-libc, but its units are portable C, and wasi-libc is built from musl. So the checks also run with musl itself, natively: another compiler build, other headers and other type sizes show where a unit or a test depends on wasm32 by accident. CI does this on every pull request, with Clang 21 and musl 1.2.6 on Alpine Linux 3.25, on GitHub's runner for 64-bit Arm (`aarch64-linux-musl`), in the container that [.github/musl.Dockerfile](.github/musl.Dockerfile) describes. To do the same with Docker:

```sh
pnpm install --frozen-lockfile
docker build --platform linux/arm64 --tag c23-musl - < .github/musl.Dockerfile
docker run --rm --platform linux/arm64 --volume "$PWD:/src" --workdir /src \
  --env C23_COMPAT_TARGET=native --env C23_COMPAT_CC=clang-21 \
  c23-musl node scripts/check.ts
```

On an x86-64 computer, Docker runs the Arm container in an emulator ([QEMU](https://www.qemu.org/); Docker Desktop has it, and on Linux the `qemu-user-static` package installs it), which is much slower: the whole `check`, under a minute on CI's Arm runner, then takes 20 to 30 minutes. The emulator also ignores the memory ceiling that native programs get (512 MiB, so that a test catches a leak as in WebAssembly's 64 MiB), so there `faults` reports the planted fault of `free_sized` as not caught; CI's Arm runner catches it.

`C23_COMPAT_TARGET=native` makes the scripts use the computer's own compiler, `C23_COMPAT_CC` (`clang` by default), with its C library, instead of the pinned toolchain: they build the overlay for it, build every program as a native executable and run it. The container has Node.js but not pnpm, so it runs the scripts in `scripts/` directly: those of `pnpm check`, `pnpm crosscheck`, `pnpm accuracy`, `pnpm faults` and `pnpm build` accept the variable, while `pnpm labs`, `pnpm pack:release` and `pnpm check --markdown` refuse it, because the labs, the releases and INVENTORY.md are for the pinned toolchain. The native C library must be musl, and its `long double` IEEE binary128.

- **Why binary128.** The math units compute their `long double` functions for IEEE binary128, the `long double` of wasm32. 64-bit Arm Linux has the same format. x86-64 Linux has the 80-bit x87 format, for which those units would need other code, so the scripts refuse it.
- **What musl has that wasi-libc lacks, and the reverse.** On a musl target, Clang reads musl's own `<stddef.h>`, `<stdarg.h>`, `<limits.h>`, `<float.h>` and `<tgmath.h>` before its own, so some C23 items differ from wasi-libc, where Clang's headers come first. `inventory.ts` records the status of each such item with musl (`musl`), `pnpm check` verifies it there, and [INVENTORY.md](INVENTORY.md#with-musl) lists them. musl lacks `nullptr_t`, `unreachable`, `va_start` with one argument, the `*_WIDTH` macros of `<limits.h>`, `FLT_NORM_MAX` and its relatives, and `INFINITY` and `NAN` in `<float.h>`, and it declares `strdup` for POSIX and GNU programs only. No unit adds them for musl yet.
- **Units that musl does not need are left out.** musl's own `<tgmath.h>` already accepts bit-precise integers and gives `conj` of a real argument, so the overlay for musl leaves out `tgmath-bit-precise` and `tgmath-conj-real`. It also leaves out `header-versions-wasi`: a header's version macro says that the header has everything C23 requires, which musl's five headers above do not. A unit is left out when the C library provides all its items; a unit that provides some items the C library has and some it lacks would have to be split, and `pnpm check` says so.
- **A test's output can depend on the target.** Where a unit's test prints a size or a limit that differs, such as `size_t: 64 bits`, the unit has a `test.expected.<target>.txt` for that target beside `test.expected.txt`, as [`units/stdint-widths`](units/stdint-widths) has.
- **The cross-check compares with outputs saved from glibc.** Alpine has no glibc, so CI first runs `pnpm crosscheck --save-native glibc-outputs` on its Ubuntu runner, also a 64-bit Arm computer: each `crosscheck.c`, built against glibc, writes its output to that folder. The musl run then compares with those files, `node scripts/crosscheck.ts --native-outputs glibc-outputs`, and so does `pnpm faults` with the same option. `pnpm accuracy` needs MPFR in the container, and the compiler for its reference program in `KLISSON_NATIVE_CC`, as CI's musl job gives them.
- **A planted fault can be missed on one target only.** Its `missed` note then names the targets, as in `"missed": {"aarch64-linux-musl": "why"}`. The fault planted in `call_once` is such a fault: the unit defines `call_once` for wasm32-wasip1 only, since musl defines its own, safe for threads. So is the `math-narrowing` fault that trusts the C library's `fma`, which is the processor's own on 64-bit Arm. The reverse also happens: a `math-ieee-bits` fault is missed on wasm32-wasip1 only, where `long` is as wide as `int`.

The container installs the packages that Alpine Linux 3.25 has on the day, so an update of its musl or Clang can change a result without any change here. `pnpm check` then says what changed, as after a [toolchain upgrade](#when-the-toolchain-is-upgraded): record the new status, or fix the unit, in a pull request of its own. The results with musl are in [CONFORMANCE.md](CONFORMANCE.md#with-musl).

## Layout of a unit

A unit is one folder in `units/`. Nothing else lists the units, so adding or deleting the folder is the whole change.

```text
units/memset_explicit/
  unit.json            title, C23 clause, the inventory items it provides ("provides"),
                       every name C23 adds to the header for them ("identifiers"),
                       and the C library functions it replaces ("replaces", optional)
  extends/string.h     declarations appended to <string.h> (optional)
  include/<name>.h     a header the C library does not have at all (optional)
  src/*.c              definitions compiled into libc23compat.a (optional)
  src/*.h              private headers that only this unit's src/*.c include (optional)
  test.c               a program that exercises everything the unit adds
  test.expected.txt    its exact standard output
  test.expected.<target>.txt
                       its output on a target where it differs (optional), such as
                       test.expected.aarch64-linux-musl.txt (Other C libraries)
  fail-*.c             programs that must not compile (optional); the first line
                       says what the error must contain: // expect-error: ...
  asm-*.c              programs whose -O2 assembly must match a regular expression
                       (optional): // expect-asm: ...
  crosscheck.c         a program whose output must equal a native C library's
  same-*.c             for a unit that replaces functions or changes the C library's
                       own macros: programs using only what C17 had, whose output
                       must not change with the overlay
  accuracy.c           for functions that approximate a result: prints the cases
                       that `pnpm accuracy` compares with MPFR (optional)
  faults.json          mistakes in the unit's code that its checks must catch,
                       which `pnpm faults` plants one at a time (Planted faults)
```

`unit.json` may also give `testLinkFlags` for the unit's test, as `strfrom` does to link the long-double `printf` support, and, with `accuracy.c`, `accuracy`: the largest error `pnpm accuracy` accepts for each function, in ulps, as in `{"fadd{,l}": 0.5}`. `identifiers` may use braces, as in `"stdc_leading_zeros{,_uc,_us}"`, and is empty for a unit that adds reserved names only, such as one that only `replaces` functions or changes the C library's own macros. A unit without `crosscheck.c` must say why in `crossCheckSkipped`, usually because the native C library does not have the function yet.

## Replacing a function the C library already has

C23 changed some functions that the C library already defines: `printf` gained `%b`, `strtol` reads `0b`. A unit cannot simply define `printf` again, since the C library's archive already does. Instead, its `extends/` header redeclares the function with an assembler name, as glibc does for its own C23 `strtol`:

```c
int printf(const char *restrict, ...) __asm__("__klisson_c23_printf");
```

Because the header does this only under the C23 guard, a C23 program's calls to `printf` link to `__klisson_c23_printf` in `libc23compat.a`, while C17 programs, and the C library's own calls, still reach the C library's `printf`. The prototype is unchanged, so `&printf`, `-Wformat` and the builtin optimisations keep working. The replacement handles only what C23 added and passes everything else to the C library's function, which it reaches by its real name (`__asm__("vfprintf")`). A format without a C23 conversion goes straight to the C library, so its output and speed are exactly the C library's.

The unit lists the functions in `replaces` in `unit.json`. `pnpm check` then verifies (steps 11 and 12) that each is redirected in C23 and C2y and not in C17, that the archive defines every replacement, and that each `same-*.c` program, which uses only what C17 already had, prints the same with and without the overlay.

`pnpm crosscheck` also compares the results with a second implementation, the native glibc. [CONFORMANCE.md](CONFORMANCE.md) maps each C23 requirement to the check that covers it, with the results of planting deliberate faults and the limits of the checks. [UPSTREAM.md](UPSTREAM.md) tracks each unit's upstream patch and holds the quarterly check log.

## Adding a unit

1. Check [INVENTORY.md](INVENTORY.md). If the item is not listed, add it to [inventory.ts](inventory.ts) with a probe and `upstream: "missing"` (or `"hidden"`), and run `pnpm check` to confirm the status.
2. Create `units/<id>/` with `unit.json` (including `identifiers`), the header additions or new header, the sources, `test.c` and `test.expected.txt`, and `crosscheck.c` where the native C library has the function. For a function that approximates a mathematical result, add `accuracy.c` and the `accuracy` bounds. Copy an existing unit of the same kind. In `test.c`, assert each function's exact C23 type, as the other units do.
3. Follow the rules:
   - Declare things only for C23 and later. The wrappers already do this for `extends/`; a new header in `include/` should `#error` below C23, as `stdbit.h` does.
   - Use reserved names (`__klisson_…`, `__KLISSON_…`) for anything that is not part of the standard, and no parameter names in declarations.
   - Do not define a function the C library already defines. Replace it as described in [Replacing a function the C library already has](#replacing-a-function-the-c-library-already-has), list it in `replaces`, keep the C library's behaviour for everything C23 did not change, and add a `same-*.c` that shows it.
   - Change a macro of the C library's own header, as `tgmath-conj-real` does, only where C23 requires it, keep everything else as it was, and add a `same-*.c` that shows it.
   - Define a header's `__STDC_VERSION_*_H__` macro, as `math-version` does, only when every other item of that header in `inventory.ts` is provided, by the C library or a unit, or marked optional (a note that starts with "Optional"). `pnpm check` refuses it otherwise.
   - Where C23 leaves behaviour undefined and the unit chooses something, write it in a comment and test it.
   - Mark every file that ends up in programs `SPDX-License-Identifier: MIT-0` (see [Licence](#licence)).
4. Write a [lab](labs/README.md#adding-a-lab) for what the unit provides, or add its items to the `lab.json` of a lab that already shows them: `pnpm test` fails until every provided item has one.
5. List in `faults.json` plausible mistakes in the unit's code, such as one for each special case, boundary or constant it relies on, and run `pnpm faults <id>`. When a fault is not caught, add the test that catches it; record it as `missed` only when no program can observe it ([Planted faults](#planted-faults)).
6. Run `pnpm check`, `pnpm crosscheck` and, for a unit with `accuracy.c`, `pnpm accuracy`, then `pnpm check --markdown > INVENTORY.md`, `pnpm labs --markdown > labs/COVERAGE.md` and `pnpm graphs`, add the unit to the [unit table](USING.md#what-each-unit-adds), to [CONFORMANCE.md](CONFORMANCE.md) and its upstream patch to [UPSTREAM.md](UPSTREAM.md), and commit with the task ID. The next [release](#releases) carries the unit.

## Updating a unit

Edit its files and run `pnpm check`. If the output changes on purpose, update `test.expected.txt`, and any `test.expected.<target>.txt`, and explain why in the commit. Then run `pnpm test` and `pnpm faults <id>`: a fault whose text the change removed must be written again for the new code, keeping the same mistake; new code gets faults of its own; and a fault recorded as `missed` that a new test now catches loses its note, and CONFORMANCE.md its line. Any change to a unit changes the overlay, which reaches a project with the next [release](#releases), when the project moves to it. Klisson's browser IDE moves by changing the package's address and hash, then re-pinning its toolchain bundle, as its toolchain README says.

## When the toolchain is upgraded

This module must use the same `@yowasp/clang` version as the compiler it is for: Klisson's browser compiler, today 21.1.4-3, as in Klisson's WEB-01 experiment. The two are upgraded together, here first, with a release, then in Klisson, whose toolchain bundle refuses an overlay built for another compiler. To upgrade here:

1. Change the version of `@yowasp/clang` in `package.json` (`devDependencies`) and run `pnpm install`.
2. Run `pnpm check`. Each difference from the recorded inventory is reported with what to do:

| Message                                                                               | What it means                                   | What to do                                                                                                                                          |
| ------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"X": the C library now provides it, so units/U must not.`                            | wasi-libc caught up on X.                       | [Remove](#removing-a-unit) X from unit U (or the whole unit), and set X to `upstream: "provided"` in `inventory.ts`.                                |
| `inventory.ts "X": expected upstream "missing", found "hidden"` (or any other change) | The C library changed X, but no unit covers it. | Record the new status in `inventory.ts`. If X is now provided, the planned task for it may no longer be needed.                                     |
| `units/U/test.c ... does not build cleanly` or a different output                     | The new compiler or library interacts with U.   | Read the diagnostic. A redeclaration conflict usually means the C library now declares the function: check its probe, then remove it from the unit. |
| `units/U defines __STDC_VERSION_X_H__, but <x.h> still lacks "Y"`                     | Y, which C23 requires, is no longer provided.   | Provide Y again (an item was added to the inventory, or a unit was removed), or remove unit U until the header is complete.                         |

3. Run `pnpm labs`. Read a lab that no longer builds cleanly, or prints something else, as a unit's test above. When the new compiler brings a C23 language feature that [language.ts](language.ts) marks unsupported, `pnpm labs` says `language.ts: "X" now compiles with the pinned toolchain`: mark X supported and [write its lab](labs/README.md#adding-a-lab). When only the compiler's message changed (`the probe of "X" is rejected, but not with ...`), check that X is still unsupported and update its `expect`.
4. When `pnpm check` and `pnpm labs` pass, run `pnpm faults` (a new compiler can turn a caught fault into a missed one), regenerate INVENTORY.md and labs/COVERAGE.md, run `pnpm test`, which asks for a lab for any item that the C library now provides, and commit everything together with the toolchain change. The release that follows changes the major version ([Releases](#releases)).

## Removing a unit

When wasi-libc provides what a unit adds, `pnpm check` says so. Then:

1. Delete the unit's folder, `units/<id>/`. If only some of its items are now provided, remove just those declarations, sources, test lines and faults instead, and remove them from `provides`.
2. In `inventory.ts`, set those items to `upstream: "provided"`.
3. Run `pnpm check`, `pnpm check --markdown > INVENTORY.md`, `pnpm labs --markdown > labs/COVERAGE.md` and `pnpm graphs`, update the [unit table](USING.md#what-each-unit-adds), remove the unit from [CONFORMANCE.md](CONFORMANCE.md), and note the removal in the [check log](UPSTREAM.md#check-log). The labs stay: they now show what the C library provides.
4. Commit with the task ID of the toolchain upgrade.

Programs need no change: they keep including the standard header and calling the standard function, which now comes from the C library.

## Removing the whole module

When the last unit is gone, because the C library provides everything, or when a project no longer needs any of it, the project stops using the overlay: it no longer adds `compileFlags` and `linkInputs`, and it drops the package. In Klisson's browser IDE, that is the overlay's entry in its toolchain bundle, as its toolchain README says. Programs need no change.

Here, the last row of the [check log](UPSTREAM.md#check-log) then says "module removed", the quarterly check stops, and the repository can be archived. The labs keep showing C23 wherever they are useful.

## Releases

Each release is a Git tag, `v<version>`, and a [GitHub release](https://github.com/S-L-A-K-E-R/C23_compat/releases) with three files:

| File                                 | What it is                                                                                                                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `c23-compat-<version>.tgz`           | The package: the overlay in `dist/c23-compat/`, built with the pinned toolchain, its `dist/manifest.json`, the sources of its library in `units/`, and this README, the licence and the changelog. |
| `c23-compat-<version>.manifest.json` | The package's `dist/manifest.json`: the toolchain it was built with, the standards and flags it is for, its units, and the SHA-256 of every overlay file.                                          |
| `SHA256SUMS`                         | The SHA-256 of the two files above.                                                                                                                                                                |

To check a download, put the files in one folder and run `sha256sum -c SHA256SUMS` (on macOS, `shasum -a 256 -c SHA256SUMS`). A package manager that installs the package from its address records a hash of its own, such as `integrity` in `pnpm-lock.yaml`, and refuses a file that has changed. The package is reproducible: `pnpm pack:release` on the same commit, with the pinned Node.js and pnpm, writes the same bytes, so anyone can build it again and compare. [CHANGELOG.md](CHANGELOG.md) says what each release changed.

**Version numbers** follow [Semantic Versioning](https://semver.org/). The major version changes when a release needs another compiler or C library (a toolchain upgrade) or changes the manifest's format; the minor version when a unit, an item it provides or a lab is added or removed; the patch version for fixes that change no unit's interface. Version 1.0.0 came once the checks ran with the native musl target and planted every recorded fault in CI; before it, the minor version played the major version's role.

### Making a release

1. In a pull request, set `version` in `package.json` and add a `## <version>` section at the top of [CHANGELOG.md](CHANGELOG.md) that says what changed. Give the new version in the addresses in README.md, USING.md and [example/my_project](example/my_project/package.json) too, and run `pnpm graphs`. Merge it once CI passes.
2. In the repository's **Actions** tab, choose **Release**, then **Run workflow** on `main`, and type the version, such as `0.1.0`.
3. The workflow runs every CI check again on that commit, then `pnpm pack:release <version>`, which refuses a version that `package.json` and `CHANGELOG.md` do not both give, builds the overlay, packs it and checks the package against its manifest. Then it creates the tag and the release with its three files, and the changelog section as notes. It refuses a version whose tag already exists.

A published release is never changed: a fix gets a new version. A project that uses the package updates by pinning the new release's address and hash.

## History

Until version 0.1.0, the module lived in `packages/c23-compat` of Klisson's browser IDE ([Klisson-net/website_ide](https://github.com/Klisson-net/website_ide)). It moved here on 2026-12-15 with its history: the first 34 commits of this repository are that folder's commits up to `dd9621f`, split out with `git subtree split`, with their authors, dates and messages. Their task IDs, paths and pull request numbers refer to Klisson's repositories.

The module was built as the tasks REL-01a, REL-01b, REL-01c and REL-01d, its labs as REL-12, and it moved here as REL-11, all in [Klisson's implementation checklist](https://github.com/Klisson-net/project-info/blob/main/TODO.md), which also plans what comes next.

## Licence

Everything in this repository is licensed under [MIT-0](LICENSE), the MIT No Attribution licence: the units, whose code ends up inside compiled programs, the [labs](labs/README.md), and the scripts and tests that build and check them. Anyone may use, copy, change and share any of it, in any project, without conditions and without keeping the notice, so programs built with the overlay carry no conditions from it. `units/` and `labs/` hold copies of the same licence, so that a unit or a lab copied on its own keeps it.

GNU MPFR (LGPL-3.0-or-later), which `pnpm accuracy` uses as its reference, is only linked into that native test program and never distributed. The other tools that the scripts use, such as `@yowasp/clang`, are development dependencies: none of them is part of the overlay.

C23 references are to ISO/IEC 9899:2024. The implementation is original; no code was copied from other C libraries.
