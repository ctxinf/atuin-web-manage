import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  Monitor,
  Sun,
  Moon,
  Trash2,
  RefreshCw,
  Ellipsis,
  X,
  Search,
  Pencil,
  WrapText,
  ArrowUpDown,
  MoveHorizontal,
  Database,
  CircleHelp,
  ChevronLeft,
  ChevronRight,
  TriangleAlert,
  History,
  Star,
  Check,
  Play,
  ArrowUpToLine,
  ArrowDownToLine,
} from "lucide-react";
import {
  Group,
  stored,
  Menu,
  FilterAddMenu,
  FilterPill,
  CellFilterMenu,
  Columns,
  defaults,
  Pages,
  TurtleMark,
  SwitchRow,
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
  filters: [],
};

const format = (n) => (n == null ? "—" : n.toLocaleString("en-US"));

function formatBytes(bytes) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)} ${units[u]}`;
}

function formatLocalTs(ms) {
  if (ms == null) return "—";
  const d = new Date(ms);
  return `${d.toLocaleDateString("sv-SE")} ${d.toTimeString().slice(0, 8)}`;
}

function formatTs(ns) {
  if (ns == null) return "—";
  return formatLocalTs(ns / 1e6);
}

function formatRelativeTime(tsMs) {
  if (!tsMs) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} ${mins === 1 ? "min" : "mins"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(tsMs).toLocaleDateString("sv-SE");
}

function snapshotKey(s) {
  return JSON.stringify({
    q: s.q || "",
    filter: s.filter || "global",
    context: s.context || "",
    mode: s.mode || "fuzzy",
    filters: (s.filters || []).map(({ field, op, value }) => ({
      field,
      op,
      value,
    })),
  });
}

function isSnapshotEmpty(s) {
  return (
    !(s.q && s.q.trim()) &&
    (!s.filters || s.filters.length === 0) &&
    (s.filter || "global") === "global"
  );
}

const MAX_QUERY_HISTORY = 50;

function formatDuration(v) {
  if (v == null || v < 0) return "—";
  return v < 1e9 ? Math.round(v / 1e6) + " ms" : (v / 1e9).toFixed(2) + " s";
}

function formatCellPlain(row, key) {
  let v = row[key];
  if (v == null || v === "") return "";
  if (key === "timestamp") return formatTs(v);
  if (key === "duration") return formatDuration(v);
  return String(v);
}

function cell(row, key) {
  let v = row[key];
  if (v == null || v === "") return "—";
  if (key === "timestamp") {
    let date = new Date(v / 1e6);
    return (
      <span className="ts-val">
        <span className="ts-date">{date.toLocaleDateString("sv-SE")}</span>{" "}
        <span className="ts-time">{date.toTimeString().slice(0, 8)}</span>
      </span>
    );
  }
  if (key === "duration") {
    return formatDuration(v);
  }
  if (key === "exit") {
    return <span className={v ? "badge-err" : "badge-ok"}>{v}</span>;
  }
  return String(v);
}

function Editor({ row, close, save, busy }) {
  let dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <form
        className="modal-body"
        onSubmit={(e) => {
          e.preventDefault();
          save(e.target.elements.command.value);
        }}
      >
        <div className="modal-head">
          <span>// EDIT HISTORY RECORD</span>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <textarea name="command" required defaultValue={row.command} />
        <dl className="kv-grid">
          {Object.entries(row)
            .filter(([n]) => n !== "command")
            .map(([n, v]) => (
              <div key={n}>
                <dt>{n}</dt>
                <dd>{n === "timestamp" ? formatTs(v) : (v ?? "—")}</dd>
              </div>
            ))}
        </dl>
        <div className="modal-foot">
          <button type="button" onClick={close}>
            CANCEL
          </button>
          <button type="submit" disabled={busy} className="primary">
            SAVE CHANGES
          </button>
        </div>
      </form>
    </dialog>
  );
}

function StatusModal({ stats, close, onRefresh, onDedupe, loading, busy }) {
  let dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const dupes = stats ? Math.max(0, stats.total - stats.distinct_commands) : 0;
  return (
    <dialog
      ref={dialog}
      className="status-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="modal-body">
        <div className="modal-head">
          <span className="modal-title-row">
            <Database />
            <span>SYSTEM // DATABASE STATUS</span>
          </span>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {stats ? (
          <dl className="kv-grid status-kv">
            <div>
              <dt>ATUIN VERSION</dt>
              <dd>
                {stats.atuin_version ? (
                  stats.atuin_version
                ) : (
                  <span className="dim">Not found</span>
                )}
              </dd>
            </div>
            <div>
              <dt>ATUIN LOCATION</dt>
              <dd className="mono-path">
                {stats.atuin_path ? (
                  stats.atuin_path
                ) : (
                  <span className="dim">Not found</span>
                )}
              </dd>
            </div>
            <div>
              <dt>DB LOCATION</dt>
              <dd className="mono-path">{stats.db_path || "—"}</dd>
            </div>
            <div>
              <dt>DB FILE SIZE</dt>
              <dd>
                {formatBytes(stats.db_size_bytes)}{" "}
                <span className="dim">({format(stats.db_size_bytes)} B)</span>
                {stats.wal_size_bytes > 0 && (
                  <span className="dim">
                    {" "}
                    + WAL {formatBytes(stats.wal_size_bytes)}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>ACTIVE RECORDS</dt>
              <dd>{format(stats.total)}</dd>
            </div>
            <div>
              <dt>UNIQUE COMMANDS</dt>
              <dd>{format(stats.distinct_commands)}</dd>
            </div>
            <div>
              <dt>DUPLICATES</dt>
              <dd className="status-dupes-row">
                <span>{format(dupes)}</span>
                <button
                  type="button"
                  className="danger status-inline-btn"
                  disabled={busy || loading || dupes === 0}
                  onClick={onDedupe}
                >
                  <Trash2 />
                  REMOVE DUPLICATES
                </button>
              </dd>
            </div>
            <div>
              <dt>SOFT-DELETED</dt>
              <dd>{format(stats.deleted)}</dd>
            </div>
            <div>
              <dt>TIME SPAN</dt>
              <dd>
                {formatTs(stats.oldest_ts)} <span className="dim">-&gt;</span>{" "}
                {formatTs(stats.newest_ts)}
              </dd>
            </div>
            <div>
              <dt>SQLITE ENGINE</dt>
              <dd>
                v{stats.sqlite_version}{" "}
                <span className="dim">
                  (journal: {stats.journal_mode?.toUpperCase()})
                </span>
              </dd>
            </div>
          </dl>
        ) : (
          <div className="empty">LOADING TELEMETRY…</div>
        )}
        <div className="modal-foot">
          <button type="button" disabled={loading || busy} onClick={onRefresh}>
            <RefreshCw />
            REFRESH
          </button>
          <button type="button" className="primary" onClick={close}>
            CLOSE
          </button>
        </div>
      </div>
    </dialog>
  );
}

function GithubMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
      />
    </svg>
  );
}

function AboutModal({ version, close }) {
  let dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="about-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="modal-body">
        <div className="modal-head">
          <span>// ABOUT</span>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="about-main">
          <TurtleMark />
          <div>
            <div className="about-name">atuin-web-manage</div>
            <div className="about-version">
              {version ? `v${version}` : "—"}
            </div>
          </div>
        </div>
        <p className="about-desc">
          A local web UI for managing atuin shell history.
        </p>
        <div className="modal-foot about-foot">
          <a
            className="about-github"
            href="https://github.com/ctxinf/atuin-web-manage"
            target="_blank"
            rel="noopener noreferrer"
            title="ctxinf/atuin-web-manage on GitHub"
          >
            <GithubMark />
            <span>ctxinf/atuin-web-manage</span>
          </a>
          <button type="button" className="primary" onClick={close}>
            CLOSE
          </button>
        </div>
      </div>
    </dialog>
  );
}

function DedupeModal({ preview, error, busy, close, confirm }) {
  let dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current && !busy) close();
      }}
    >
      <div className="modal-body">
        <div className="modal-head danger-head">
          <span className="modal-title-row">
            <TriangleAlert />
            <span>WARNING // REMOVE DUPLICATES</span>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        <div className="confirm-warning">
          <p>
            Permanently delete <strong>{format(preview.duplicates)}</strong>{" "}
            duplicate records across all{" "}
            <strong>{format(preview.total)}</strong> active records, regardless
            of current filters?
          </p>
          <p className="dim">
            Keeps the newest copy of each distinct command (
            {format(preview.distinct_commands)} unique commands will remain).
            This action cannot be undone.
          </p>
        </div>
        {error && (
          <p className="error-banner" role="alert">
            [ERROR] {error}
          </p>
        )}
        <div className="modal-foot">
          <button type="button" disabled={busy} onClick={close}>
            CANCEL
          </button>
          <button
            type="button"
            className="danger-solid"
            disabled={busy}
            onClick={confirm}
          >
            <Trash2 />
            {busy
              ? "REMOVING…"
              : `DELETE ${format(preview.duplicates)} DUPLICATES`}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function HistoryModal({
  history,
  favorites,
  onApply,
  onToggleFav,
  onEditFavTitle,
  onRemoveHistory,
  onClearHistory,
  close,
}) {
  let dialog = useRef();
  const [tab, setTab] = useState("history");
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const favKeys = new Set(favorites.map((item) => snapshotKey(item.state)));
  const items = tab === "history" ? history : favorites;

  function startEdit(item) {
    setEditingId(item.id);
    setDraftTitle(item.title || "");
  }

  function saveEdit(id) {
    onEditFavTitle(id, draftTitle.trim());
    setEditingId(null);
    setDraftTitle("");
  }

  return (
    <dialog
      ref={dialog}
      className="history-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="modal-body">
        <div className="modal-head">
          <span className="modal-title-row">
            <History />
            <span>QUERY // FILTER HISTORY</span>
          </span>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>

        <div className="history-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            className={"history-tab" + (tab === "history" ? " active" : "")}
            onClick={() => {
              setTab("history");
              setEditingId(null);
            }}
          >
            <History />
            <span>HISTORY</span>
            <span className="history-tab-count">{history.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "favorites"}
            className={"history-tab" + (tab === "favorites" ? " active" : "")}
            onClick={() => {
              setTab("favorites");
              setEditingId(null);
            }}
          >
            <Star />
            <span>FAVORITES</span>
            <span className="history-tab-count">{favorites.length}</span>
          </button>
        </div>

        <div className="history-list">
          {!items.length ? (
            <div className="empty">
              {tab === "history"
                ? "NO FILTER HISTORY YET"
                : "NO FAVORITE FILTERS SAVED"}
            </div>
          ) : (
            items.map((item) => {
              const s = item.state;
              const isFav = favKeys.has(snapshotKey(s));
              const isEditing = tab === "favorites" && editingId === item.id;
              return (
                <div key={item.id} className="history-item">
                  <div className="history-item-head">
                    <div className="history-item-meta">
                      {tab === "favorites" &&
                        (isEditing ? (
                          <form
                            className="history-title-form"
                            onSubmit={(e) => {
                              e.preventDefault();
                              saveEdit(item.id);
                            }}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={draftTitle}
                              placeholder="Enter favorite title…"
                              onChange={(e) => setDraftTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") {
                                  e.stopPropagation();
                                  setEditingId(null);
                                }
                              }}
                            />
                            <button
                              type="submit"
                              className="history-icon-btn"
                              title="Save title"
                              aria-label="Save title"
                            >
                              <Check />
                            </button>
                            <button
                              type="button"
                              className="history-icon-btn"
                              title="Cancel"
                              aria-label="Cancel edit"
                              onClick={() => setEditingId(null)}
                            >
                              <X />
                            </button>
                          </form>
                        ) : (
                          <span className="history-fav-title">
                            {item.title ? (
                              <strong>{item.title}</strong>
                            ) : (
                              <span className="dim">Untitled favorite</span>
                            )}
                            <button
                              type="button"
                              className="history-icon-btn"
                              title="Edit title"
                              aria-label="Edit favorite title"
                              onClick={() => startEdit(item)}
                            >
                              <Pencil />
                            </button>
                          </span>
                        ))}
                      <span
                        className="history-time"
                        title={new Date(item.ts).toLocaleString()}
                      >
                        {formatRelativeTime(item.ts)}
                      </span>
                    </div>

                    <div className="history-item-actions">
                      <button
                        type="button"
                        className={"history-icon-btn star-btn" + (isFav ? " starred" : "")}
                        title={isFav ? "Remove from favorites" : "Add to favorites"}
                        aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                        onClick={() => onToggleFav(item)}
                      >
                        <Star />
                      </button>
                      {tab === "history" && (
                        <button
                          type="button"
                          className="history-icon-btn"
                          title="Delete history entry"
                          aria-label="Delete history entry"
                          onClick={() => onRemoveHistory(item.id)}
                        >
                          <Trash2 />
                        </button>
                      )}
                      <button
                        type="button"
                        className="history-run-btn"
                        title="Apply query and filters"
                        onClick={() => {
                          onApply(s);
                          close();
                        }}
                      >
                        <Play />
                        <span>RUN</span>
                      </button>
                    </div>
                  </div>

                  <div className="history-item-chips">
                    {s.q && (
                      <span className="history-chip query-chip">
                        <span className="dim">q:</span> {s.q}
                      </span>
                    )}
                    {s.filter && s.filter !== "global" && (
                      <span className="history-chip mode-chip">
                        {s.filter}
                        {s.context ? `: ${s.context}` : ""}
                      </span>
                    )}
                    {s.mode && s.mode !== "fuzzy" && (
                      <span className="history-chip mode-chip">{s.mode}</span>
                    )}
                    {(s.filters || []).map((rule, idx) => (
                      <span
                        key={idx}
                        className="history-chip"
                        title={rule.title || rule.label}
                      >
                        {rule.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="modal-foot">
          {tab === "history" && history.length > 0 && (
            <button
              type="button"
              className="danger"
              onClick={onClearHistory}
            >
              <Trash2 />
              CLEAR HISTORY
            </button>
          )}
          <div className="spacer" />
          <button type="button" className="primary" onClick={close}>
            CLOSE
          </button>
        </div>
      </div>
    </dialog>
  );
}

function App() {
  const [theme, setTheme] = stored("theme", "system");
  const [visible, setVisible] = stored("columns", defaults);
  const [colWidths, setColWidths] = stored("col_widths", {});
  const [queryHistory, setQueryHistory] = stored("query_history", []);
  const [queryFavorites, setQueryFavorites] = stored("query_favorites", []);
  const [size, resize] = stored("size", 50);
  const [multilineRender, setMultilineRender] = stored("ui_multiline_render", true);
  const [fixedScroll, setFixedScroll] = stored("ui_fixed_scroll", false);
  const [constrainedWidth, setConstrainedWidth] = stored("ui_constrained_width", false);
  const [modesOpen, setModesOpen] = stored("ui_modes_open", true);

  const [f, set] = useState(initial);
  const [contexts, setContexts] = useState([]);
  const [page, go] = useState(1);
  const [rev, reload] = useState(0);
  const [data, show] = useState({
    rows: [],
    total: 0,
    elapsed_ms: null,
    fetched_at: null,
  });
  const [stats, setStats] = useState(null);
  const [selected, select] = useState([]);
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const [loading, wait] = useState(true);
  const [editor, edit] = useState(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [dedupePreview, setDedupePreview] = useState(null);
  const [dedupeError, setDedupeError] = useState("");
  const [cellMenu, setCellMenu] = useState(null);
  const [notice, tell] = useState("");

  const search = useRef();
  const table = useRef();
  const anchor = useRef(null);
  const nextFilterId = useRef(1);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    function focus(e) {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
        !editor &&
        !statusOpen &&
        !aboutOpen &&
        !historyOpen &&
        !dedupePreview
      ) {
        e.preventDefault();
        search.current.focus();
      }
    }
    document.addEventListener("keydown", focus);
    return () => document.removeEventListener("keydown", focus);
  }, [editor, statusOpen, aboutOpen, historyOpen, dedupePreview]);

  function change(part) {
    set((old) => ({ ...old, ...part }));
    go(1);
  }

  function addFilter(rule) {
    set((old) => {
      const exists = old.filters.some(
        (x) =>
          x.field === rule.field &&
          x.op === rule.op &&
          x.value === rule.value,
      );
      if (exists) return old;
      return {
        ...old,
        filters: [...old.filters, { ...rule, id: nextFilterId.current++ }],
      };
    });
    go(1);
  }

  function updateFilter(id, updated) {
    set((old) => ({
      ...old,
      filters: old.filters.map((x) => (x.id === id ? { ...updated, id } : x)),
    }));
    go(1);
  }

  function removeFilter(id) {
    set((old) => ({
      ...old,
      filters: old.filters.filter((x) => x.id !== id),
    }));
    go(1);
  }

  function applyHistorySnapshot(snap) {
    set({
      q: snap.q || "",
      filter: snap.filter || "global",
      context: snap.context || "",
      mode: snap.mode || "fuzzy",
      filters: (snap.filters || []).map((rule) => ({
        ...rule,
        id: nextFilterId.current++,
      })),
    });
    go(1);
  }

  function toggleFavorite(item) {
    const key = snapshotKey(item.state);
    setQueryFavorites((old) => {
      const exists = old.some((x) => snapshotKey(x.state) === key);
      if (exists) return old.filter((x) => snapshotKey(x.state) !== key);
      return [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ts: Date.now(),
          title: item.title || "",
          state: item.state,
        },
        ...old,
      ];
    });
  }

  function editFavoriteTitle(id, title) {
    setQueryFavorites((old) =>
      old.map((x) => (x.id === id ? { ...x, title } : x)),
    );
  }

  function removeHistoryItem(id) {
    setQueryHistory((old) => old.filter((x) => x.id !== id));
  }

  function startResize(e, colName) {
    e.preventDefault();
    e.stopPropagation();
    const th = e.currentTarget.parentElement;
    const startX = e.clientX;
    const startWidth = th.getBoundingClientRect().width;
    document.body.classList.add("resizing-col");

    function onMove(ev) {
      const next = Math.max(60, Math.round(startWidth + (ev.clientX - startX)));
      setColWidths((old) => ({ ...old, [colName]: next }));
    }

    function onUp() {
      document.body.classList.remove("resizing-col");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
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
      let { filters, ...params } = f;
      if (filters.length) {
        params.filters = JSON.stringify(
          filters.map(({ field, op, value }) => ({ field, op, value })),
        );
      }
      if (!isSnapshotEmpty(f)) {
        const snap = {
          q: f.q,
          filter: f.filter,
          context: f.context,
          mode: f.mode,
          filters: f.filters.map(({ field, op, value, label, title }) => ({
            field,
            op,
            value,
            label,
            title,
          })),
        };
        const key = snapshotKey(snap);
        setQueryHistory((old) => {
          if (old.length && snapshotKey(old[0].state) === key) {
            return [{ ...old[0], ts: Date.now() }, ...old.slice(1)];
          }
          const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            ts: Date.now(),
            state: snap,
          };
          return [entry, ...old].slice(0, MAX_QUERY_HISTORY);
        });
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
        show({ ...result, fetched_at: Date.now() });
        if (fixedScroll && table.current) table.current.scrollTop = 0;
      } catch (e) {
        if (!controller.signal.aborted) {
          fail(e.message);
          show({ rows: [], total: 0, elapsed_ms: null, fetched_at: Date.now() });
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
    if (!notice) return;
    let t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  async function requestDedupe() {
    lock(true);
    setDedupeError("");
    try {
      let preview = await api("dedupe/preview");
      if (!preview.duplicates) {
        tell("NO DUPLICATES FOUND");
        refresh();
        return;
      }
      setDedupePreview(preview);
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }

  async function confirmDedupe() {
    lock(true);
    setDedupeError("");
    try {
      let result = await api("dedupe", { method: "POST" });
      setDedupePreview(null);
      tell(result.affected + " DUPLICATES REMOVED");
      refresh();
    } catch (e) {
      setDedupeError(e.message);
    } finally {
      lock(false);
    }
  }

  async function mutate(path, body) {
    lock(true);
    try {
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
      tell(result.affected + " RECORDS CHANGED");
      edit(null);
      refresh();
    } catch (e) {
      alert(e.message);
    } finally {
      lock(false);
    }
  }

  const { rows, total } = data;
  const last = Math.max(1, Math.ceil(total / size));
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

  function scrollEdge(toBottom) {
    if (fixedScroll && table.current) {
      table.current.scrollTo({
        top: toBottom ? table.current.scrollHeight : 0,
        behavior: "smooth",
      });
    } else {
      window.scrollTo({
        top: toBottom ? document.documentElement.scrollHeight : 0,
        behavior: "smooth",
      });
    }
  }

  return (
    <div className="app-shell">
      <main className={constrainedWidth ? "constrained" : "full-width"}>
        <header className="top-header">
          <button
            type="button"
            className="brand"
            onClick={() => setAboutOpen(true)}
            title="About atuin-web-manage"
            aria-label="About atuin-web-manage"
          >
            <TurtleMark />
            <span className="brand-name">atuin-web-manage</span>
          </button>
          <div className="spacer" />
          <button
            type="button"
            className="status-btn"
            onClick={() => setStatusOpen(true)}
            title="Show database path, count, and size"
          >
            <i className="led" />
            <span>status</span>
          </button>
          <Group
            label="Theme"
            className="theme-group"
            choices={{
              system: <Monitor />,
              light: <Sun />,
              dark: <Moon />,
            }}
            value={theme}
            onChange={setTheme}
          />
        </header>

        <section className="query-panel" aria-label="Query and filters">
          <div className="tui-query-row">
            <div className="tui-prompt-wrap">
              <span className="tui-prompt" aria-hidden="true">
                ›
              </span>
              <input
                aria-label="Search commands"
                ref={search}
                placeholder="search command history..."
                autoFocus
                spellCheck={false}
                value={f.q}
                onChange={(e) => change({ q: e.target.value })}
              />
              {f.q && (
                <button
                  type="button"
                  className="tui-clear"
                  aria-label="Clear query"
                  onClick={() => change({ q: "" })}
                >
                  <X />
                </button>
              )}
            </div>

            <div className="tui-modes-wrap">
              <button
                type="button"
                className="modes-toggle"
                aria-expanded={modesOpen}
                aria-label={modesOpen ? "Collapse mode controls" : "Expand mode controls"}
                title={modesOpen ? "Collapse modes" : "Expand modes"}
                onClick={() => setModesOpen(!modesOpen)}
              >
                {modesOpen ? <ChevronRight /> : <ChevronLeft />}
              </button>

              <div className={"tui-modes-drawer" + (modesOpen ? " open" : "")}>
                <div className="tui-modes-inline">
                  <a
                    className="mode-help"
                    href="https://docs.atuin.sh/latest/guide/advanced-usage/#filter-mode"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Atuin filter-mode & search-mode documentation"
                    aria-label="Atuin filter mode documentation"
                  >
                    <CircleHelp />
                  </a>

                  <div className="tui-tabs-group">
                    <span className="mode-label">filter-mode</span>
                    <Group
                      label="Filter mode"
                      className="tui-tabs"
                      choices={{
                        global: "global",
                        host: "host",
                        session: "session",
                        directory: "dir",
                        workspace: "workspace",
                        "session-preload": "preload",
                      }}
                      value={f.filter}
                      onChange={(filter) => {
                        if (filter !== f.filter) change({ filter, context: "" });
                      }}
                    />
                  </div>

                  <span className="tui-sep" aria-hidden="true">
                    |
                  </span>

                  <div className="tui-tabs-group">
                    <span className="mode-label">search-mode</span>
                    <Group
                      label="Search mode"
                      className="tui-tabs"
                      choices={{
                        fuzzy: "fuzzy",
                        "full-text": "full-text",
                        prefix: "prefix",
                      }}
                      value={f.mode}
                      onChange={(mode) => change({ mode })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {fields[f.filter] && (
            <label className="tui-context-row">
              <span className="tui-tabs-label">
                {f.filter === "workspace"
                  ? "workspace prefix"
                  : fields[f.filter]}
              </span>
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

          <div className="tui-filters-row">
            <span className="filter-label">filter:</span>
            <div className="filter-pills">
              {f.filters.map((rule) => (
                <FilterPill
                  key={rule.id}
                  rule={rule}
                  columns={names}
                  onUpdate={updateFilter}
                  onRemove={removeFilter}
                />
              ))}
              <FilterAddMenu columns={names} onAdd={addFilter} />
            </div>

            <div className="spacer" />

            <button
              type="button"
              className="tui-reset history-btn"
              onClick={() => setHistoryOpen(true)}
              title="Filter & query history"
            >
              <History />
              <span>history</span>
            </button>

            <button
              type="button"
              className="tui-reset"
              onClick={() => change({ ...initial, q: f.q })}
            >
              reset
            </button>

            <button
              type="button"
              className="refresh-btn"
              disabled={busy || loading}
              onClick={refresh}
              title="Refresh history and stats"
            >
              <RefreshCw className={loading ? "spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </section>

        <div className="tools">
          <div className="tools-title">
            <h2>RECORDS</h2>
            <span className="count-tag">{format(total)}</span>
            {data.elapsed_ms != null && (
              <span
                className="time-tag"
                title={
                  data.fetched_at
                    ? `Queried at ${formatLocalTs(data.fetched_at)}`
                    : "Query execution time"
                }
              >
                {data.elapsed_ms < 10
                  ? `${data.elapsed_ms.toFixed(1)} ms`
                  : `${Math.round(data.elapsed_ms)} ms`}
              </span>
            )}
            {selected.length > 0 && (
              <span className="sel-tag">{selected.length} SELECTED</span>
            )}
          </div>
          <div className="spacer" />
          {selected.length === 1 && (
            <button
              type="button"
              disabled={busy || loading}
              onClick={() => edit(rows.find((r) => r.id === selected[0]))}
            >
              <Pencil />
              <span>EDIT</span>
            </button>
          )}
          <Columns
            names={names}
            visible={visible}
            set={setVisible}
            reset={() => {
              setVisible(defaults);
              setColWidths({});
            }}
          />
          <button
            type="button"
            className="danger"
            disabled={!selected.length || busy || loading}
            onClick={() => mutate("delete", { ids: selected })}
          >
            <Trash2 />
            <span>DELETE{selected.length ? ` (${selected.length})` : ""}</span>
          </button>
          <Menu label={<Ellipsis aria-label="More options" />} hideCaret>
            {() => (
              <div className="more-menu">
                <div className="line popup-head">
                  <span className="popup-title">DISPLAY</span>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => {
                      setMultilineRender(true);
                      setFixedScroll(false);
                      setConstrainedWidth(false);
                    }}
                  >
                    RESET
                  </button>
                </div>
                <SwitchRow
                  icon={<WrapText />}
                  label="Multiline render"
                  hint="Render line breaks in commands"
                  checked={multilineRender}
                  onChange={setMultilineRender}
                />
                <SwitchRow
                  icon={<ArrowUpDown />}
                  label="Inner table scroll"
                  hint="Fixed table height vs page scroll"
                  checked={fixedScroll}
                  onChange={setFixedScroll}
                />
                <SwitchRow
                  icon={<MoveHorizontal />}
                  label="Constrained width"
                  hint="Center max-width vs full width"
                  checked={constrainedWidth}
                  onChange={setConstrainedWidth}
                />
              </div>
            )}
          </Menu>
        </div>

        {error && (
          <p className="error-banner" role="alert">
            [ERROR] {error}
          </p>
        )}

        <div
          className={
            "table-wrap" +
            (fixedScroll ? " fixed-scroll" : " full-height") +
            (multilineRender ? " multiline-on" : " multiline-off")
          }
          ref={table}
          aria-busy={loading}
        >
          <table>
            <colgroup>
              <col className="sel-col" style={{ width: 36 }} />
              {visible.map((n) => (
                <col
                  key={n}
                  style={colWidths[n] ? { width: `${colWidths[n]}px` } : undefined}
                />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th className="sel-col">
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
                {visible.map((n) => {
                  const w = colWidths[n];
                  const colStyle = w
                    ? { width: w, minWidth: w, maxWidth: w }
                    : undefined;
                  return (
                    <th key={n} className={"col-" + n} style={colStyle}>
                      <span className="th-label">{n}</span>
                      <span
                        className="col-resizer"
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${n} column`}
                        onPointerDown={(e) => startResize(e, n)}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.id}
                  aria-selected={selected.includes(r.id)}
                  onClick={(e) => toggle(i, e.shiftKey)}
                >
                  <td className="sel-col">
                    <input
                      type="checkbox"
                      aria-label={"Select row " + (i + 1)}
                      checked={selected.includes(r.id)}
                      readOnly
                    />
                  </td>
                  {visible.map((n) => {
                    const w = colWidths[n];
                    const colStyle = w
                      ? { width: w, minWidth: w, maxWidth: w }
                      : undefined;
                    const isMenuActive =
                      cellMenu?.rowId === r.id && cellMenu?.col === n;
                    return (
                      <td
                        key={n}
                        className={n + (w ? " col-resized" : "")}
                        style={colStyle}
                        title={String(r[n] ?? "")}
                      >
                        <div className="cell-wrap">
                          <span className="cell-val">{cell(r, n)}</span>
                          <button
                            type="button"
                            className={"cell-more" + (isMenuActive ? " active" : "")}
                            aria-label={`Filter by ${n}`}
                            title={`Filter by ${n}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isMenuActive) {
                                setCellMenu(null);
                              } else {
                                setCellMenu({
                                  rowId: r.id,
                                  col: n,
                                  rawValue: r[n],
                                  displayValue: formatCellPlain(r, n),
                                  rect: e.currentTarget.getBoundingClientRect(),
                                });
                              }
                            }}
                          >
                            <Ellipsis />
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty">
              <Search />
              <span>
                {loading
                  ? "SCANNING HISTORY…"
                  : error
                    ? "QUERY FAILED"
                    : "NO MATCHING RECORDS"}
              </span>
            </div>
          )}
        </div>

        <footer className="term-footer">
          <span className="range-info">
            {total ? (page - 1) * size + 1 : 0}–{(page - 1) * size + rows.length}{" "}
            OF {format(total)}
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
          <span>
            {stats
              ? `DB: ${format(stats.total)} TOTAL / ${format(stats.distinct_commands)} UNIQUE`
              : "DB: —"}
          </span>
          {data.fetched_at && (
            <span>LAST QUERY: {formatLocalTs(data.fetched_at)}</span>
          )}
          <span>CLICK ROW TO SELECT · SHIFT+CLICK RANGE · [/] FOCUS SEARCH</span>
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

        {statusOpen && (
          <StatusModal
            stats={stats}
            loading={loading}
            busy={busy}
            onRefresh={refresh}
            onDedupe={requestDedupe}
            close={() => setStatusOpen(false)}
          />
        )}

        {aboutOpen && (
          <AboutModal
            version={stats?.version}
            close={() => setAboutOpen(false)}
          />
        )}

        {historyOpen && (
          <HistoryModal
            history={queryHistory}
            favorites={queryFavorites}
            onApply={applyHistorySnapshot}
            onToggleFav={toggleFavorite}
            onEditFavTitle={editFavoriteTitle}
            onRemoveHistory={removeHistoryItem}
            onClearHistory={() => setQueryHistory([])}
            close={() => setHistoryOpen(false)}
          />
        )}

        {dedupePreview && (
          <DedupeModal
            preview={dedupePreview}
            error={dedupeError}
            busy={busy}
            confirm={confirmDedupe}
            close={() => {
              setDedupePreview(null);
              setDedupeError("");
            }}
          />
        )}

        <CellFilterMenu
          menu={cellMenu}
          onAdd={addFilter}
          onClose={() => setCellMenu(null)}
        />

        <div className="scroll-fab" aria-label="Scroll navigation">
          <button
            type="button"
            title="Go to top"
            aria-label="Go to top"
            onClick={() => scrollEdge(false)}
          >
            <ArrowUpToLine />
          </button>
          <button
            type="button"
            title="Go to bottom"
            aria-label="Go to bottom"
            onClick={() => scrollEdge(true)}
          >
            <ArrowDownToLine />
          </button>
        </div>

        {notice && <output>{notice}</output>}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
