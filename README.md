# Claude Workspace Sync

VSCode extension that keeps your root `CLAUDE.md` pointing at every workspace folder's `CLAUDE.md`.

It maintains a managed block in your root `CLAUDE.md` (default `~/.claude/CLAUDE.md`) containing `@`-import references to each open workspace folder that has its own `CLAUDE.md`.

## What it does

- Creates the root `CLAUDE.md` if it does not exist.
- Rewrites a managed section (between marker comments) with a reference to each workspace folder's `CLAUDE.md`.
- Re-syncs on: window open/reload, adding/removing a workspace folder, and gaining window focus.
- Focus-based syncing means the last-selected window's workspace is what the root `CLAUDE.md` points at, which keeps things correct across multiple open windows.

Only the block between the markers is touched; the rest of your `CLAUDE.md` is left alone.

```
<!-- BEGIN CLAUDE-SYNC MANAGED SECTION -->
...
<!-- END CLAUDE-SYNC MANAGED SECTION -->
```

## Settings

- `claudeSync.enabled` — enable/disable auto syncing (default `true`).
- `claudeSync.rootClaudeMdPath` — path to the root `CLAUDE.md` (default `~/.claude/CLAUDE.md`, supports a leading `~`).
- `claudeSync.syncOnWindowFocus` — re-sync when this window gains focus (default `true`).

## Commands

- `Claude Sync: Sync root CLAUDE.md now` — force a sync.
- `Claude Sync: Open root CLAUDE.md` — open the root file.

## Development

Requires Node.js and npm.

```bash
npm install      # install dependencies
npm run compile  # build to ./out
npm run watch    # rebuild on change
```

Test it: open this folder in VSCode and press `F5` (the "Run Extension" launch config). This opens an Extension Development Host window with the extension loaded. Open a workspace with one or more folders that contain a `CLAUDE.md`, then check your root `CLAUDE.md` for the managed section. Run `Claude Sync: Sync root CLAUDE.md now` from the Command Palette to trigger a sync manually. Logs are in the "Claude Workspace Sync" output channel.

## Install

Package into a `.vsix` and install it:

```bash
npm install -g @vscode/vsce   # one-time
npm run package               # produces claude-workspace-sync-<version>.vsix
code --install-extension claude-workspace-sync-0.1.0.vsix
```

Or from the Extensions view: `...` menu -> `Install from VSIX...` -> pick the `.vsix`.
