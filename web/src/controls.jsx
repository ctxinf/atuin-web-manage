import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Clock3,
  GripVertical,
  Columns3,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

export function stored(key, initial) {
  const [value, set] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [value, key]);
  return [value, set];
}

export function TurtleMark() {
  return (
    <svg
      className="turtle-mark"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3"
        y="4"
        width="58"
        height="56"
        rx="7"
        fill="#fcf8ef"
        stroke="#13262e"
        strokeWidth="2.8"
      />
      <path
        d="M3 14 H61 V11 A7 7 0 0 0 54 4 H10 A7 7 0 0 0 3 11 Z"
        fill="#0f2933"
      />
      <circle cx="11" cy="9.2" r="2" fill="#22c55e" />
      <circle cx="18" cy="9.2" r="2" fill="#4cc4ff" />
      <circle cx="25" cy="9.2" r="2" fill="#f2ead6" />
      <path
        d="M40 9.2 H54"
        stroke="#4cc4ff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="49" cy="9.2" r="2.2" fill="#fcf8ef" />
      <g transform="translate(0, 4)">
        <path
          d="M13 39 C10 40 9 43 10 47 C11 49 15 49 17 47 L18 42 Z"
          fill="#1ea84f"
          stroke="#13262e"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M13 35 L16 23 L25 18 L38 19 L47 26 L48 37 L42 45 L21 45 L14 41 Z"
          fill="#0284c7"
          stroke="#13262e"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M16 23 L25 18 L38 19 L43 26 L34 32 L21 32 Z"
          fill="#4cc4ff"
          stroke="#13262e"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M25 18 L38 19 L36 22.5 L23 22.5 Z"
          fill="#b8ebff"
          stroke="#13262e"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M21 32 L14 41 M34 32 L42 45 M21 32 L24 44 M34 32 L33 45 M43 26 L48 37"
          fill="none"
          stroke="#13262e"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M34 43 L34 49 C34 51 42 51 43 48 L43 42 Z"
          fill="#1ea84f"
          stroke="#13262e"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M36 49 L36 47 M39 49.5 L39 47 M41.5 49 L41.5 47"
          stroke="#f8fafc"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M17 40 C16 45 17 50 20 51 L27 51 C29 50 30 45 28 41 C25 37 19 37 17 40 Z"
          fill="#22c55e"
          stroke="#13262e"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M20 50 L20 47.8 M23 50.5 L23 47.8 M26 50 L26 47.8"
          stroke="#f8fafc"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M33 44 C31 39 34 33 35 26 C35 20 37 12 43.5 11 C50 10 55 15 55 21 C55 26 51 29 47 30 C47 36 46 43 41.5 45.5 C38 47.5 34 46.5 33 44 Z"
          fill="#22c55e"
          stroke="#13262e"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="44" cy="20.5" r="1.8" fill="#13262e" />
        <circle cx="51" cy="20.5" r="1.8" fill="#13262e" />
        <path
          d="M45 24 Q46.5 26 48 24 Q49.5 26 51 24"
          fill="none"
          stroke="#13262e"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function Group({ label, choices, value, onChange, className = "" }) {
  return (
    <div
      className={"group" + (className ? " " + className : "")}
      role="group"
      aria-label={label}
    >
      {Object.entries(choices).map(([key, name]) => (
        <button
          key={key}
          type="button"
          title={typeof name === "string" ? name : key}
          aria-label={typeof name === "string" ? name : key}
          aria-pressed={key === value}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function Menu({ label, children, align = "right", hideCaret = false }) {
  const [open, set] = useState(false);
  const ref = useRef();
  useEffect(() => {
    function outside(e) {
      if (e.type === "keydown" && e.key === "Escape") return set(false);
      if (e.type === "pointerdown" && ref.current && !ref.current.contains(e.target)) {
        set(false);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", outside);
    };
  }, []);
  return (
    <div ref={ref} className="menu">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => set((v) => !v)}
      >
        {label}
        {!hideCaret && <ChevronDown />}
      </button>
      {open && (
        <div className={"popup " + align}>{children(() => set(false))}</div>
      )}
    </div>
  );
}

const presets = {
  "All time": 0,
  "Last 15m": 0.25,
  "Last 1h": 1,
  "Last 6h": 6,
  "Last 24h": 24,
  "Last 7d": 168,
  "Last 30d": 720,
  "Last 90d": 2160,
};

export function TimePicker({ value, change }) {
  return (
    <Menu
      align="left"
      label={
        <>
          <Clock3 />
          <span>{value.label}</span>
        </>
      }
    >
      {(close) => (
        <>
          <div className="popup-title">TIME RANGE</div>
          <div className="presets">
            {Object.entries(presets).map(([label, hours]) => (
              <button
                type="button"
                key={label}
                aria-pressed={value.label === label}
                onClick={() => {
                  change({ label, hours });
                  close();
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <form
            className="custom-time"
            onSubmit={(e) => {
              e.preventDefault();
              let [from, to] = ["from", "to"].map(
                (k) => e.target.elements[k].value,
              );
              if (from >= to) return alert("End must be after start");
              change({
                label: from.replace("T", " ") + " -> " + to.replace("T", " "),
                from,
                to,
              });
              close();
            }}
          >
            <div className="popup-title">CUSTOM // LOCAL TIME</div>
            <label>
              <span>FROM</span>
              <input
                required
                name="from"
                type="datetime-local"
                defaultValue={value.from}
              />
            </label>
            <label>
              <span>UNTIL</span>
              <input
                required
                name="to"
                type="datetime-local"
                defaultValue={value.to}
              />
            </label>
            <button type="submit" className="primary">
              APPLY RANGE
            </button>
          </form>
        </>
      )}
    </Menu>
  );
}

export const defaults = ["timestamp", "command", "cwd", "exit", "duration"];

export function Columns({ names, visible, set, reset }) {
  let ordered = [...visible, ...names.filter((n) => !visible.includes(n))];
  function move(a, b) {
    let next = visible.slice();
    next.splice(b, 0, ...next.splice(a, 1));
    set(next);
  }
  return (
    <Menu
      label={
        <>
          <Columns3 />
          <span>COLUMNS</span>
        </>
      }
    >
      {() => (
        <>
          <div className="line popup-head">
            <span className="popup-title">COLUMNS ({visible.length}/{ordered.length})</span>
            <button type="button" className="ghost" onClick={reset}>
              RESET
            </button>
          </div>
          <div className="col-list">
            {ordered.map((n, i) => {
              let on = visible.includes(n);
              return (
                <div
                  className={"col" + (on ? " on" : "")}
                  key={n}
                  draggable={on}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", n)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    let a = visible.indexOf(e.dataTransfer.getData("text/plain"));
                    if (a >= 0 && on) move(a, i);
                  }}
                >
                  <GripVertical className="grip" />
                  <label>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={on && visible.length === 1}
                      onChange={() =>
                        set(on ? visible.filter((k) => k !== n) : [...visible, n])
                      }
                    />
                    <span>{n}</span>
                  </label>
                  {on && (
                    <div className="col-arrows">
                      <button
                        type="button"
                        aria-label={"Move " + n + " up"}
                        disabled={!i}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        type="button"
                        aria-label={"Move " + n + " down"}
                        disabled={i === visible.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="full-btn"
            onClick={() => set(ordered)}
          >
            SHOW ALL COLUMNS
          </button>
        </>
      )}
    </Menu>
  );
}

export function SwitchRow({ icon, label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={"switch-row" + (checked ? " checked" : "")}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-icon">{icon}</span>
      <span className="switch-meta">
        <span className="switch-label">{label}</span>
        {hint && <span className="switch-hint">{hint}</span>}
      </span>
      <span className="switch-pill">{checked ? "ON" : "OFF"}</span>
    </button>
  );
}

export function Pages({ page, last, go, size, resize }) {
  let pages = Array.from(new Set([1, 2, 3, page - 1, page, page + 1, last]))
    .filter((i) => i > 0 && i <= last)
    .sort((a, b) => a - b);
  return (
    <nav aria-label="Pagination">
      <button
        type="button"
        aria-label="Previous"
        disabled={page === 1}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft />
      </button>
      {pages.map((n, i) => (
        <span key={n} className="page-slot">
          {n - pages[i - 1] > 1 ? <span className="ellipsis">..</span> : null}
          <button
            type="button"
            aria-current={page === n ? "page" : undefined}
            onClick={() => go(n)}
          >
            {n}
          </button>
        </span>
      ))}
      <button
        type="button"
        disabled={page === last}
        aria-label="Next"
        onClick={() => go(page + 1)}
      >
        <ChevronRight />
      </button>
      <select
        aria-label="Rows per page"
        value={size}
        onChange={(e) => resize(+e.target.value)}
      >
        {[10, 25, 50, 100, 200, 500].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </nav>
  );
}
