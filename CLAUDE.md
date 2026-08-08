# Claude Workspace Sync

VSCode extension (TypeScript) that syncs the root `CLAUDE.md` to reference each open workspace folder's `CLAUDE.md`.

## Architecture

- `src/extension.ts` — activation entry point; wires events (activation, workspace-folder changes, window focus) and commands to the service.
- `src/ClaudeSyncService.ts` — all sync logic: resolves the root path, collects references, rewrites the managed section, writes the file. Runs are serialized and coalesced.
- `src/IClaudeReference.ts` — reference model (interface).
- `src/constants.ts` — section markers and filenames.

## Conventions

- One interface/class per file.
- The extension only ever edits the block between `SECTION_BEGIN` and `SECTION_END`; everything else in the root file is preserved.
- References use Claude Code `@`-import syntax with absolute paths.

## Build

`npm run compile` (tsc to `out/`). Press `F5` to launch an Extension Development Host.
