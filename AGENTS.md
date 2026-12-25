# Working on c23-compat

This repository holds a C23 compatibility overlay for wasi-libc: removable units of C23 library functions, their checks, the C23 labs and the release tooling. Its tasks come from Klisson's implementation checklist, and Klisson's browser IDE consumes its releases. These are its local instructions for every assistant (Claude, Codex, ChatGPT and others). They add to Klisson's project-wide policy and never replace it.

## Read the central policy first

- [Shared agent instructions (AGENTS.md)](https://github.com/Klisson-net/project-info/blob/main/AGENTS.md): stack, reading order, rights and handoff rules.
- [Incremental development policy](https://github.com/Klisson-net/project-info/blob/main/docs/development-workflow.md): the mandatory "one brick at a time" workflow.
- [Implementation checklist (TODO.md)](https://github.com/Klisson-net/project-info/blob/main/TODO.md): task IDs and their "done when" criteria (REL-01d, REL-11, REL-13 and the other C23 tasks).

If you cannot open these links, stop and ask for the handbook instead of guessing its rules. Where this file and the central policy differ, the central policy wins.

In short: one checklist task per change and per commit, with its tests and documentation; the task ID in the commit subject, as in `feat(REL-01d): …`; no unrelated refactoring, renaming, reformatting or dependency upgrades; commit and push only when the owner authorizes it, and never to `main`: changes arrive by pull request.

## Setup

| Tool    | Version | Pinned in                                  |
| ------- | ------- | ------------------------------------------ |
| Node.js | 26.14.0 | `.nvmrc` (`engines` accepts 26.14 to < 27) |
| pnpm    | 12.26.0 | `packageManager` in `package.json`         |

```sh
pnpm install --frozen-lockfile
```

## Checks to run before handing off

CI (`.github/workflows/ci.yml`) runs all of these on every pull request. Run the ones your change touches, and report which ones you actually ran.

| Command             | What it checks                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check` | Prettier formatting, Markdown included (`pnpm format` fixes it)                                                |
| `pnpm lint`         | ESLint with type-aware rules; any warning fails                                                                |
| `pnpm typecheck`    | Strict TypeScript on the scripts and tests                                                                     |
| `pnpm test`         | Fast checks without the compiler: units, labs, inventory, generated files, release helpers and licence         |
| `pnpm check`        | The units against the pinned toolchain: overlay, inventory, tests in C23 and C2y, headers, C17 (about 4 min)   |
| `pnpm labs`         | The C23 labs, built as strict C23 with the overlay, output compared exactly                                    |
| `pnpm crosscheck`   | The units against a native C library (needs a native `clang`)                                                  |
| `pnpm accuracy`     | The math functions against GNU MPFR (needs a native `clang` and MPFR 4.2)                                      |
| `pnpm faults`       | The checks themselves: each unit's planted mistakes must be caught (native `clang` and MPFR, or `--no-native`) |
| `pnpm independent`  | C23 tests of other projects, glibc's and GCC's, downloaded at a fixed version (needs Python 3; about 10 min)   |
| `pnpm pack:release` | The package that a release would publish: built, packed and checked against its manifest                       |

CI also runs `check`, `crosscheck`, `accuracy` and `faults` with musl, natively on Alpine Linux for 64-bit Arm (job `musl`). Run them the same way, in Docker, when a change could depend on the target, such as a type's size or a header of the C library: MAINTAINING.md's "Other C libraries" gives the commands. A unit must work on both targets, or say in `test.expected.<target>.txt` or a fault's `missed` note what differs.

## Repository rules

- **An overlay, never a fork.** Units add headers and a library beside the C library. Do not copy or patch the C library, and post nothing upstream (musl, wasi-libc, LLVM) without the owner's approval.
- **Units are independent.** Adding, updating or removing a unit follows the procedures of MAINTAINING.md. A new unit or provided item needs its lab, and every unit lists in `faults.json` mistakes that its checks must catch.
- **Generated files.** `INVENTORY.md` and `labs/COVERAGE.md` come from `pnpm check --markdown` and `pnpm labs --markdown`, and `INDEPENDENT.md` from `pnpm independent --record`; do not edit them by hand. `dist/` and `release/` are build output.
- **One compiler.** `@yowasp/clang` in `package.json` must be the version of Klisson's browser compiler. A toolchain upgrade happens here first, then in Klisson, and changes the major version.
- **Releases do not change.** A release is made from `main` by the Release workflow, from the version in `package.json` and its section in `CHANGELOG.md`. A fix gets a new version.
- **Licence.** The whole repository is MIT-0. Every C file and header says `SPDX-License-Identifier: MIT-0`. The tests of other projects have other licences: they are downloaded into `.cache/`, never copied here.
