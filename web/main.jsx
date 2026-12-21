import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  Monitor,
  Sun,
  Moon,
  Terminal,
  Trash2,
  RefreshCw,
  SlidersHorizontal,
  Ellipsis,
  X,
  Database,
  Search,
} from "lucide-react";
import {
  Group,
  stored,
  Menu,
  TimePicker,
  Columns,
  defaults,
  Pages,
} from "./controls";
async function api(path, options) {
  const response = await fetch("/api/" + path, options);
  if (!response.ok) throw Error(await response.text());
  return response.json();
}
const fields = {
  host: "hostname",
  session: "session",
  "session-preload": "session",
  directory: "cwd",
  workspace: "cwd",
};
const initial = {
  q: "",
  filter: "global",
  context: "",
  mode: "fuzzy",
  multiline: false,
  all: false,
  length: 0,
  time: { label: "All time" },
};
const format = (n) => n.toLocaleString("en-US");
function cell(row, key) {
  let v = row[key];
  if (v == null || v === "") return "—";
  if (key === "timestamp") {
    let date = new Date(v / 1e6);
    return (
      <>
        {date.toLocaleDateString("sv-SE")}{" "}
        <b>{date.toTimeString().slice(0, 8)}</b>
      </>
    );
  }
  if (key === "duration")
    return v < 0
      ? "—"
      : v < 1e9
        ? Math.round(v / 1e6) + " ms"
        : (v / 1e9).toFixed(2) + " s";
  if (key === "exit") return <span className={v ? "bad" : "ok"}>{v}</span>;
  return String(v);
}
function Editor({ row, close, save, busy }) {
  let dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(e.target.elements.command.value);
        }}
      >
        <div className="line">
          <strong>History entry</strong>
          <button type="button" onClick={close}>
            <X />
          </button>
        </div>
        <textarea name="command" required defaultValue={row.command} />
        <dl>
          {Object.entries(row)
            .filter(([n]) => n !== "command")
            .map(([n, v]) => (
              <div key={n}>
                <dt>{n}</dt>
                <dd>{v ?? "—"}</dd>
              </div>
            ))}
        </dl>
        <button disabled={busy} className="primary">
          Save changes
        </button>
      </form>
    </dialog>
  );
}
function App() {
  const [theme, setTheme] = stored("theme", "system"),
    [visible, setVisible] = stored("columns", defaults),
    [size, resize] = stored("size", 50);
  const [f, set] = useState(initial),
    [contexts, setContexts] = useState([]),
    [page, go] = useState(1),
    [rev, reload] = useState(0),
    [data, show] = useState({ rows: [], total: 0 }),
    [stats, setStats] = useState(null),
    [selected, select] = useState([]),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [loading, wait] = useState(true),
    [editor, edit] = useState(null),
    [notice, tell] = useState("");
  const search = useRef(),
    table = useRef(),
    anchor = useRef(null);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    function focus(e) {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
        !editor
      ) {
        e.preventDefault();
        search.current.focus();
      }
    }
    document.addEventListener("keydown", focus);
    return () => document.removeEventListener("keydown", focus);
  }, [editor]);
  function change(part) {
    set({ ...f, ...part });
    go(1);
  }
  function refresh() {
    reload((n) => n + 1);
  }
  useEffect(() => {
    let active = true;
    api("stats")
      .then((s) => {
        if (active) setStats(s);
      })
      .catch((e) => fail(e.message));
    return () => {
      active = false;
    };
  }, [rev]);
  useEffect(() => {
    setContexts([]);
    if (!fields[f.filter]) return;
    let active = true;
    api("contexts/" + fields[f.filter])
      .then((values) => {
        if (active) {
          setContexts(values);
          set((old) => ({ ...old, context: old.context || values[0] || "" }));
        }
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [f.filter]);
  useEffect(() => {
    let controller = new AbortController();
    wait(true);
    fail("");
    select([]);
    anchor.current = null;
    const timer = setTimeout(async () => {
      let { length, time, ...params } = f;
      if (length) params.min_length = length;
      if (time.hours)
        params.after = Date.now() - time.hours * 3600000 + "000000";
      if (time.from) {
        params.after = Date.parse(time.from) + "000000";
        params.before = Date.parse(time.to) + "000000";
      }
      try {
        let result = await api(
          "history?" +
            new URLSearchParams({
              ...params,
              limit: size,
              offset: (page - 1) * size,
            }),
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        let last = Math.max(1, Math.ceil(result.total / size));
        if (page > last) go(last);
        show(result);
        table.current.scrollTop = 0;
      } catch (e) {
        if (!controller.signal.aborted) {
          fail(e.message);
          show({ rows: [], total: 0 });
        }
      } finally {
        if (!controller.signal.aborted) wait(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [f, size, page, rev]);
  useEffect(() => {
    let t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  async function mutate(path, body) {
    lock(true);
    try {
      if (path === "dedupe") {
        let { duplicates, total } = await api("dedupe/preview");
        if (!duplicates) return tell("No duplicates found");
        if (
          !confirm(
            "Permanently delete " +
              duplicates +
              " duplicates across ALL " +
              total +
              " records, regardless of filters? Keeps the newest copy of each command.",
          )
        )
          return;
      }
      if (
        path === "delete" &&
        !confirm("Permanently delete " + selected.length + " selected records?")
      )
        return;
      let result = await api(path, {
        method: path.startsWith("edit/") ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      tell(result.affected + " records changed");
      edit(null);
      refresh();
    } catch (e) {
      alert(e.message);
    } finally {
      lock(false);
    }
  }
  const { rows, total } = data,
    last = Math.max(1, Math.ceil(total / size));
  const names = [
    ...new Set([
      ...defaults,
      ...(stats?.columns ?? Object.keys(rows[0] ?? {})),
      ...visible,
    ]),
  ];
  function toggle(i, range) {
    if (loading || busy) return;
    let ids =
      range && anchor.current !== null
        ? rows
            .slice(Math.min(i, anchor.current), Math.max(i, anchor.current) + 1)
            .map((r) => r.id)
        : [rows[i].id];
    anchor.current = i;
    select(
      selected.includes(rows[i].id)
        ? selected.filter((id) => !ids.includes(id))
        : [...new Set([...selected, ...ids])],
    );
  }
  return (
    <main>
      <header>
        <div className="brand">
          <Terminal />
          ATUIN <span>/</span> <small>HISTORY</small>
        </div>
        <div className="spacer" />
        <span className="status">
          <i /> LOCAL DB
        </span>
        <Group
          label="Theme"
          choices={{ system: <Monitor />, light: <Sun />, dark: <Moon /> }}
          value={theme}
          onChange={setTheme}
        />
      </header>
      <section className="panel">
        <div className="query">
          <b>❯</b>
          <input
            aria-label="Search commands"
            ref={search}
            placeholder="Search command history…"
            autoFocus
            spellCheck={false}
            value={f.q}
            onChange={(e) => change({ q: e.target.value })}
          />
          {f.q ? (
            <button aria-label="Clear" onClick={() => change({ q: "" })}>
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="modes">
          <div>
            <strong>Filter mode</strong>
            <Group
              label="Filter mode"
              choices={{
                global: "Global",
                host: "Host",
                session: "Session",
                directory: "Directory",
                workspace: "Workspace",
                "session-preload": "Session preload",
              }}
              value={f.filter}
              onChange={(filter) => {
                if (filter !== f.filter) change({ filter, context: "" });
              }}
            />
          </div>
          <div>
            <strong>Search mode</strong>
            <Group
              label="Search mode"
              choices={{
                fuzzy: "Fuzzy",
                "full-text": "Full text",
                prefix: "Prefix",
              }}
              value={f.mode}
              onChange={(mode) => change({ mode })}
            />
          </div>
        </div>
        {fields[f.filter] && (
          <label className="context">
            {f.filter === "workspace"
              ? "Workspace path prefix"
              : fields[f.filter]}
            <input
              list="contexts"
              value={f.context}
              onChange={(e) => change({ context: e.target.value })}
            />
            <datalist id="contexts">
              {contexts.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>
        )}
        <div className="filters">
          <SlidersHorizontal />
          <TimePicker value={f.time} change={(time) => change({ time })} />
          <label>
            <input
              type="checkbox"
              checked={f.multiline}
              onChange={() => change({ multiline: !f.multiline })}
            />
            Multiline only
          </label>
          <label title="Include agents and duplicate commands without the 200-result limit">
            <input
              type="checkbox"
              checked={f.all}
              onChange={() => change({ all: !f.all })}
            />
            All records
          </label>
          <label className="length">
            Length &gt;{" "}
            <input
              aria-label="Command length"
              type="range"
              min="0"
              max="10000"
              step="50"
              value={f.length}
              onChange={(e) => change({ length: +e.target.value })}
            />
            <input
              aria-label="Minimum length exclusive"
              type="number"
              min="0"
              value={f.length || ""}
              placeholder="0"
              onChange={(e) =>
                change({ length: Math.max(0, Math.floor(+e.target.value)) })
              }
            />
          </label>
          <button
            className="reset"
            onClick={() => change({ ...initial, q: f.q })}
          >
            Reset filters
          </button>
        </div>
      </section>
      <div className="tools">
        <h2>
          <Database /> Records <em>{format(total)}</em>
        </h2>
        <div className="spacer" />
        <button disabled={busy || loading} onClick={refresh}>
          <RefreshCw />
          Refresh
        </button>
        {selected.length === 1 && (
          <button
            disabled={busy || loading}
            onClick={() => edit(rows.find((r) => r.id === selected[0]))}
          >
            Edit selected
          </button>
        )}
        <Columns
          names={names}
          visible={visible}
          set={setVisible}
          reset={() => setVisible(defaults)}
        />
        <button
          className="danger"
          disabled={!selected.length || busy || loading}
          onClick={() => mutate("delete", { ids: selected })}
        >
          <Trash2 />
          Delete selected {selected.length || ""}
        </button>
        <Menu label={<Ellipsis aria-label="More" />}>
          {(close) => (
            <button
              className="danger"
              disabled={busy}
              onClick={() => {
                close();
                mutate("dedupe");
              }}
            >
              Remove duplicates…
            </button>
          )}
        </Menu>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="table" ref={table} aria-busy={loading}>
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select page"
                  ref={(el) => {
                    if (el)
                      el.indeterminate =
                        selected.length > 0 && selected.length < rows.length;
                  }}
                  disabled={loading || !rows.length || busy}
                  checked={!!rows.length && selected.length === rows.length}
                  onChange={(e) =>
                    select(e.target.checked ? rows.map((r) => r.id) : [])
                  }
                />
              </th>
              {visible.map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.id}
                aria-selected={selected.includes(r.id)}
                onClick={(e) => toggle(i, e.shiftKey)}
              >
                <td>
                  <input
                    type="checkbox"
                    aria-label={"Select row " + (i + 1)}
                    checked={selected.includes(r.id)}
                    readOnly
                  />
                </td>
                {visible.map((n) => (
                  <td key={n} className={n} title={String(r[n] ?? "")}>
                    {cell(r, n)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty">
            <Search />
            {loading
              ? "Searching…"
              : error
                ? "Search failed"
                : "No matching commands"}
          </div>
        )}
      </div>
      <footer>
        <span>
          {total ? (page - 1) * size + 1 : 0}–{(page - 1) * size + rows.length}{" "}
          of {format(total)} {f.all ? "" : "· Atuin top 200"}
        </span>
        <Pages
          {...{ page, last, size, go }}
          resize={(n) => {
            resize(n);
            go(1);
          }}
        />
      </footer>
      <div className="summary">
        {stats && (
          <span>
            {format(stats.total)} total / {format(stats.distinct_commands)}{" "}
            unique
          </span>
        )}
        <span>Select one row to edit · Shift + click to select a range</span>
      </div>
      {editor && (
        <Editor
          row={editor}
          close={() => edit(null)}
          busy={busy}
          save={(command) =>
            mutate("edit/" + encodeURIComponent(editor.id), { command })
          }
        />
      )}
      {notice && <output>{notice}</output>}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
