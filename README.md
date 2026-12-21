<h1 align="center">
  <img src="./docs/img/icon.svg" width="28" alt=""/>
  atuin-web-manage
</h1>

<p align="center">A local web UI for managing <a href="https://github.com/atuinsh/atuin">atuin</a> shell history</p>

The atuin CLI is great for finding commands, but not for cleaning up the
noise: half-typed one-liners, secrets you accidentally pasted, huge
multi-line blobs that clutter `Ctrl+R`. This is a small web page for that.

<img src="./docs/img/screenshot.webp" alt="atuin-web-manage main view"/>

<details>
  <summary>Search &amp; filters</summary>
  <img src="./docs/img/search-filters.webp" alt="Search with the filter menu open"/>
</details>

<details>
  <summary>Select &amp; bulk-delete</summary>
  <img src="./docs/img/bulk-delete.webp" alt="Rows selected for bulk delete"/>
</details>

<details>
  <summary>Status &amp; duplicate cleanup</summary>
  <img src="./docs/img/status.webp" alt="Database status modal"/>
</details>

## Features

- **Search** — fuzzy, full-text and prefix modes, with atuin's filter modes
  (global, host, session, directory, workspace, preload)
- **Filters** — multi-line only, text columns, time, command length;
  or click a cell to filter by its value
- **Clean up** — click / Shift-click to select, edit a record, bulk-delete,
  or remove duplicates across the whole database (with preview)
- **Query history & favorites** — saved locally in your browser
- **Status** — atuin version, database location and size, record counts
- Single binary with the UI embedded; light/dark theme, configurable columns

## Install

```sh
brew install ctxinf/tap/atuin-web-manage
```

Or download a binary from [Releases](https://github.com/ctxinf/atuin-web-manage/releases)
(Linux / macOS, x86_64 / aarch64), or build from source (needs Rust + Node.js):

```sh
git clone https://github.com/ctxinf/atuin-web-manage
cd atuin-web-manage
cargo build --release   # target/release/atuin-web-manage, no Node.js at runtime
```

## Usage

```sh
atuin-web-manage                            # http://127.0.0.1:28057
atuin-web-manage --bind 127.0.0.1:9000      # custom port
atuin-web-manage --db /path/to/history.db   # non-default DB path
```

> **No auth.** Anyone who can reach the bind address can read and delete your
> shell history — keep it on `127.0.0.1`.
>
> It also assumes plaintext local history (atuin sync off, the default if you
> never set sync up). Deletes are hard deletes on the local SQLite file; with
> sync on, other machines can re-hydrate rows you thought were gone.

<details>
  <summary>Run as a systemd user service</summary>

Save to `~/.config/systemd/user/atuin-web-manage.service`:

```ini
[Unit]
Description=atuin-web-manage (local shell history UI)
After=default.target

[Service]
Type=simple
ExecStart=%h/.local/bin/atuin-web-manage --bind 127.0.0.1:28057
Restart=on-failure
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=%h/.local/share/atuin
PrivateTmp=true

[Install]
WantedBy=default.target
```

```sh
systemctl --user daemon-reload
systemctl --user enable --now atuin-web-manage
```

</details>

## Development

```sh
npm --prefix web run preview   # dev server on http://127.0.0.1:28058, real DB
cargo test --locked
```

Releases are built by [cargo-dist](https://github.com/axodotdev/cargo-dist):
push a semver tag and CI publishes the GitHub Release and updates the
Homebrew tap (needs the `HOMEBREW_TAP_TOKEN` repo secret).

## License

MIT OR Apache-2.0. Search behavior is adapted from atuin, covered by
[its MIT license](licenses/Atuin-MIT.txt).
