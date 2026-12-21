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
      return JSON.parse(localStorage.getItem(key)) ?? initial;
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
export function Group({ label, choices, value, onChange }) {
  return (
    <div className="group" role="group" aria-label={label}>
      {Object.entries(choices).map(([key, name]) => (
        <button
          key={key}
          title={key}
          aria-label={key}
          aria-pressed={key === value}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
export function Menu({ label, children, align = "right" }) {
  const [open, set] = useState(false),
    ref = useRef();
  useEffect(() => {
    function outside(e) {
      if (!ref.current.contains(e.target) || e.key === "Escape") set(false);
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
      <button aria-expanded={open} onClick={() => set(!open)}>
        {label}
        <ChevronDown />
      </button>
      {open && (
        <div className={"popup " + align}>{children(() => set(false))}</div>
      )}
    </div>
  );
}
const presets = {
  "All time": 0,
  "Last 15 min": 0.25,
  "Last hour": 1,
  "Last 6 hours": 6,
  "Last 24 hours": 24,
  "Last 7 days": 168,
  "Last 30 days": 720,
  "Last 90 days": 2160,
};
export function TimePicker({ value, change }) {
  return (
    <Menu
      align="left"
      label={
        <>
          <Clock3 />
          {value.label}
        </>
      }
    >
      {(close) => (
        <>
          <strong>Time range</strong>
          <div className="presets">
            {Object.entries(presets).map(([label, hours]) => (
              <button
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
            onSubmit={(e) => {
              e.preventDefault();
              let [from, to] = ["from", "to"].map(
                (k) => e.target.elements[k].value,
              );
              if (from >= to) return alert("End must be after start");
              change({
                label: from.replace("T", " ") + " → " + to.replace("T", " "),
                from,
                to,
              });
              close();
            }}
          >
            <strong>Custom · local time</strong>
            <label>
              From
              <input
                required
                name="from"
                type="datetime-local"
                defaultValue={value.from}
              />
            </label>
            <label>
              Until
              <input
                required
                name="to"
                type="datetime-local"
                defaultValue={value.to}
              />
            </label>
            <button className="primary">Apply range</button>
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
          Columns
        </>
      }
    >
      {() => (
        <>
          <div className="line">
            <strong>Visible columns</strong>
            <button onClick={reset}>Reset</button>
          </div>
          {ordered.map((n, i) => {
            let on = visible.includes(n);
            return (
              <div
                className="col"
                key={n}
                draggable={on}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", n)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  let a = visible.indexOf(e.dataTransfer.getData("text/plain"));
                  if (a >= 0 && on) move(a, i);
                }}
              >
                <GripVertical />
                <label>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={on && visible.length === 1}
                    onChange={() =>
                      set(on ? visible.filter((k) => k !== n) : [...visible, n])
                    }
                  />
                  {n}
                </label>
                {on && (
                  <>
                    <button
                      aria-label={"Move " + n + " up"}
                      disabled={!i}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      aria-label={"Move " + n + " down"}
                      disabled={i === visible.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                  </>
                )}
              </div>
            );
          })}
          <button onClick={() => set(ordered)}>Show all</button>
        </>
      )}
    </Menu>
  );
}
export function Pages({ page, last, go, size, resize }) {
  let pages = Array.from(new Set([1, 2, 3, page - 1, page, page + 1, last]))
    .filter((i) => i > 0 && i <= last)
    .sort((a, b) => a - b);
  return (
    <nav>
      <button
        aria-label="Previous"
        disabled={page === 1}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft />
      </button>
      {pages.map((n, i) => (
        <span key={n}>
          {n - pages[i - 1] > 1 ? " … " : ""}
          <button
            aria-current={page === n ? "page" : undefined}
            onClick={() => go(n)}
          >
            {n}
          </button>
        </span>
      ))}
      <button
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
          <option key={n}>{n}</option>
        ))}
      </select>
    </nav>
  );
}
