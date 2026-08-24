# Repository Provenance & History

This file documents the genuine source-control history of the RealEstate
repository as it exists locally and on the authoritative remote. It is provided
so a licensing/evaluation submission can reference the real history instead of
reconstructing it.

## Remote

- Origin: `https://github.com/arana07i/RealEstate.git`
- `origin/HEAD` -> `origin/main`
- The GitHub repository is the authoritative source of history, PRs and issues.

## Local Git statistics (measured 2026-08-20)

| Metric | Value |
| ------ | ----- |
| Commits on `HEAD` (`main`) | 32 |
| Git identities (authors/emails) | 3 |
| Unique human contributor | 1 (all three identities belong to the same developer, using different emails/machines) |
| Branches (local + remote) | `main`, `remotes/origin/main`, `remotes/origin/HEAD` |
| Tags | none |
| First commit | `3edf0b0` — 2026-07-02 |
| Most recent commit | `2f950de` — 2026-08-17 |

## Pull requests and issues

- **Pull request counts are NOT available from the local Git repository.** Git
  does not store PR metadata. PR/issue numbers must be obtained from GitHub
  (`https://github.com/arana07i/RealEstate`) via the GitHub API or web UI.
- No PR or issue counts have been invented here. If the evaluation requires
  them, query GitHub directly; they are not derivable from this snapshot's
  `.git` history.

## History integrity

- The `.git` directory is present and intact. No history was rewritten, squashed
  or otherwise altered for this evaluation.
- Original commits, authors and timestamps are preserved.
- Staged working-tree changes in this working copy are part of normal
  development and were not committed as part of producing this report.

## How to reference the real history in a submission

1. Point the submission at the GitHub repository
   `https://github.com/arana07i/RealEstate` for canonical history, PRs and
   issues.
2. If the platform supports attaching a Git bundle or the repository itself,
   include the `.git` directory so the 32 real commits are preserved.
3. Do not substitute fabricated commit/PR/issue counts for the figures above.

## License

The project is distributed under the MIT License (see `LICENSE`). All
first-party source in this repository was authored by the project owner. No
third-party source code is vendored into the tree; dependencies are managed via
`package.json` / `package-lock.json` and remain under their own licenses
(see `npm ls` / `package-lock.json` for the full dependency list).
