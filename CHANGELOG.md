# Changelog

## 2.0.2 — 2026-12-21

- Selected/primary buttons (filter-mode, search-mode, theme, pagination,
  modal CLOSE) now use the brand blue instead of near-black.

## 2.0.1 — 2026-12-21

- Rewrite README around the core loop — list, filter, clean up — with
  screenshots (browser-wrapped hero shot, collapsed detail shots).
- Add `LICENSE-MIT` and `LICENSE-APACHE` (dual MIT OR Apache-2.0, as
  already declared in `Cargo.toml`).

## 2.0.0 — 2026-12-21

### Terminal Web UI Redesign
- Replace the legacy static HTML page (`static/index.html`) with an embedded React
  terminal-style web UI bundled at build time via esbuild, requiring no Node.js
  at runtime.
- Add configurable table columns, drag-to-resize column widths, persisted
  light/dark themes, Shift-click range selection, and edge scroll controls to
  jump to the top or bottom of results.

### Atuin Search Modes & Contexts
- Add `fuzzy`, `full-text`, and `prefix` search modes alongside Atuin filter
  scopes (`global`, `host`, `session`, `session-preload`, `directory`, and
  `workspace`), backed by `/api/contexts/:field`.
- Add an **All records** view for uncapped, newest-first browsing including
  duplicates and agent commands.

### Composable Filters & Query History
- Add composable SQL filter rules (time presets/ranges, duration, exit code,
  command length, multi-line, and text/column operators) with validated column
  names and one-click cell quick-filters.
- Add a Query & Filter History / Favorites modal with local persistence, custom
  favorite titles, query timestamps, and per-query execution timing (`elapsed_ms`).

### Status & Maintenance
- Expand `/api/stats` and add a Status modal displaying local `atuin` version
  and path, database/WAL sizes, SQLite version, journal mode, record counts,
  date range, and table columns.
- Move whole-database duplicate cleanup into the Status modal with a preview
  step before deletion.

### Build & Development
- Reorganize frontend sources and build tooling under `web/` and `scripts/`
  (`scripts/build.rs`, `scripts/build-web.mjs`), with `npm --prefix web run preview`
  for local frontend development.
- Building from source now requires Node.js and npm to bundle the embedded UI
  (prebuilt release binaries remain standalone).

## 1.1.0 — 2026-11-02

- Match Atuin 18.16.1 default GLOBAL fuzzy search in the relevance view,
  including query syntax, regex, smart case, author filtering, deduplication,
  the 200-command window, and minspan ordering.
- Add compact `sort by: time | relevance` controls below the search box.
  Relevance is the default; time preserves all matching records for management.
- Rank before web pagination and ignore stale search responses.
- Add search regression tests, a direct CLI parity check, and Atuin attribution.
