import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Clock3,
  CalendarRange,
  WrapText,
  Ruler,
  Type,
  Plus,
  X,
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

const TIME_LAST_PRESETS = [
  { label: "15m", amount: 15, unit: "m" },
  { label: "1h", amount: 1, unit: "h" },
  { label: "6h", amount: 6, unit: "h" },
  { label: "24h", amount: 24, unit: "h" },
  { label: "7d", amount: 7, unit: "d" },
  { label: "30d", amount: 30, unit: "d" },
  { label: "90d", amount: 90, unit: "d" },
];

const UNIT_SECONDS = { m: 60, h: 3600, d: 86400 };
const OP_SYMBOLS = { eq: "=", neq: "!=", gt: ">", gte: ">=", lt: "<", lte: "<=" };
const STRING_OPS = [
  { value: "contains", label: "contains (~)", sym: "~" },
  { value: "not_contains", label: "not contains (!~)", sym: "!~" },
  { value: "eq", label: "equals (=)", sym: "=" },
  { value: "neq", label: "not equals (!=)", sym: "!=" },
  { value: "prefix", label: "starts with (^)", sym: "^" },
  { value: "is_null", label: "is empty", sym: "is empty" },
  { value: "is_not_null", label: "is not empty", sym: "is not empty" },
];
const NUMERIC_COLS = new Set(["timestamp", "duration", "exit", "deleted_at"]);

function formatLocalDatetime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseSecondsToUnit(secs) {
  const s = Math.max(60, Number(secs) || 3600);
  if (s % 86400 === 0) return { amount: String(s / 86400), unit: "d" };
  if (s % 3600 === 0) return { amount: String(s / 3600), unit: "h" };
  return { amount: String(Math.max(1, Math.round(s / 60))), unit: "m" };
}

function truncateVal(str, max = 28) {
  const single = String(str).replace(/\s+/g, " ").trim();
  return single.length > max ? single.slice(0, max - 1) + "…" : single;
}

function ruleKind(rule) {
  if (rule.field === "multiline") return "multiline";
  if (rule.field === "time_last") return "time_last";
  if (rule.field === "timestamp") return "time_range";
  if (rule.field === "length") return "length";
  if (NUMERIC_COLS.has(rule.field)) return "number";
  return "string";
}

function FilterConfigForm({
  kind,
  initialRule,
  columns = [],
  title,
  submitLabel = "ADD FILTER",
  onBack,
  onSubmit,
}) {
  const textCols = columns.filter((c) => !NUMERIC_COLS.has(c));
  const defaultStrField = textCols.includes("command")
    ? "command"
    : textCols[0] || "command";

  const initLast = initialRule && kind === "time_last"
    ? parseSecondsToUnit(initialRule.value)
    : { amount: "1", unit: "h" };

  const [lastAmount, setLastAmount] = useState(initLast.amount);
  const [lastUnit, setLastUnit] = useState(initLast.unit);

  const [rangeOp, setRangeOp] = useState(
    initialRule && kind === "time_range" ? initialRule.op : "gte",
  );
  const [rangeDt, setRangeDt] = useState(() => {
    if (initialRule && kind === "time_range") {
      const ms = Number(initialRule.value) / 1e6;
      if (!Number.isNaN(ms)) return formatLocalDatetime(new Date(ms));
    }
    return formatLocalDatetime(new Date());
  });

  const [lenOp, setLenOp] = useState(
    initialRule && kind === "length" ? initialRule.op : "gte",
  );
  const [lenVal, setLenVal] = useState(
    initialRule && kind === "length" ? initialRule.value : "50",
  );

  const [strField, setStrField] = useState(
    initialRule && kind === "string" ? initialRule.field : defaultStrField,
  );
  const [strOp, setStrOp] = useState(
    initialRule && kind === "string" ? initialRule.op : "contains",
  );
  const [strVal, setStrVal] = useState(
    initialRule && kind === "string" ? initialRule.value : "",
  );

  const [numOp, setNumOp] = useState(
    initialRule && kind === "number" ? initialRule.op : "eq",
  );
  const [numVal, setNumVal] = useState(
    initialRule && kind === "number" ? initialRule.value : "0",
  );

  function handleSubmit(e) {
    e.preventDefault();
    if (kind === "time_last") {
      const n = Math.max(1, Math.floor(Number(lastAmount) || 0));
      if (!n) return;
      const secs = n * (UNIT_SECONDS[lastUnit] || 3600);
      onSubmit({
        field: "time_last",
        op: "last",
        value: String(secs),
        label: `time: last ${n}${lastUnit}`,
      });
      return;
    }
    if (kind === "time_range") {
      const ms = Date.parse(rangeDt);
      if (Number.isNaN(ms)) return;
      const sym = OP_SYMBOLS[rangeOp] || ">=";
      onSubmit({
        field: "timestamp",
        op: rangeOp,
        value: String(ms * 1e6),
        label: `time ${sym} ${rangeDt.replace("T", " ")}`,
      });
      return;
    }
    if (kind === "length") {
      const n = Math.max(0, Math.floor(Number(lenVal) || 0));
      const sym = OP_SYMBOLS[lenOp] || ">=";
      onSubmit({
        field: "length",
        op: lenOp,
        value: String(n),
        label: `len ${sym} ${n}`,
      });
      return;
    }
    if (kind === "string") {
      const isNullOp = strOp === "is_null" || strOp === "is_not_null";
      if (!isNullOp && !strVal.length) return;
      const opInfo = STRING_OPS.find((o) => o.value === strOp) || STRING_OPS[0];
      const label = isNullOp
        ? `${strField} ${opInfo.sym}`
        : `${strField} ${opInfo.sym} ${truncateVal(strVal, 28)}`;
      onSubmit({
        field: strField,
        op: strOp,
        value: isNullOp ? "" : strVal,
        label,
        title: isNullOp ? label : `${strField} ${opInfo.sym} ${strVal}`,
      });
      return;
    }
    if (kind === "number" && initialRule) {
      const n = Math.floor(Number(numVal));
      if (Number.isNaN(n)) return;
      const sym = OP_SYMBOLS[numOp] || "=";
      const field = initialRule.field;
      const disp =
        field === "duration" && n >= 0
          ? n < 1e9
            ? Math.round(n / 1e6) + " ms"
            : (n / 1e9).toFixed(2) + " s"
          : String(n);
      onSubmit({
        field,
        op: numOp,
        value: String(n),
        label: `${field} ${sym} ${disp}`,
      });
    }
  }

  const isNullStrOp = strOp === "is_null" || strOp === "is_not_null";

  return (
    <form className="filter-config" onSubmit={handleSubmit}>
      <div className="line popup-head">
        {onBack ? (
          <button
            type="button"
            className="ghost filter-back-btn"
            onClick={onBack}
          >
            <ChevronLeft />
            <span>BACK</span>
          </button>
        ) : (
          <span className="popup-title">EDIT FILTER</span>
        )}
        <span className="popup-title">{title}</span>
      </div>

      {kind === "time_last" && (
        <div className="filter-field-group">
          <div className="presets">
            {TIME_LAST_PRESETS.map((p) => (
              <button
                type="button"
                key={p.label}
                aria-pressed={
                  String(lastAmount) === String(p.amount) && lastUnit === p.unit
                }
                onClick={() => {
                  setLastAmount(String(p.amount));
                  setLastUnit(p.unit);
                }}
              >
                Last {p.label}
              </button>
            ))}
          </div>
          <div className="filter-inline-inputs">
            <span className="tui-tabs-label">last</span>
            <input
              type="number"
              min="1"
              required
              value={lastAmount}
              onChange={(e) => setLastAmount(e.target.value)}
            />
            <select
              value={lastUnit}
              onChange={(e) => setLastUnit(e.target.value)}
            >
              <option value="m">minutes (m)</option>
              <option value="h">hours (h)</option>
              <option value="d">days (d)</option>
            </select>
          </div>
        </div>
      )}

      {kind === "time_range" && (
        <div className="filter-field-group">
          <div className="presets">
            <button
              type="button"
              aria-pressed={rangeOp === "gte"}
              onClick={() => setRangeOp("gte")}
            >
              &gt;= (from)
            </button>
            <button
              type="button"
              aria-pressed={rangeOp === "lte"}
              onClick={() => setRangeOp("lte")}
            >
              &lt;= (until)
            </button>
          </div>
          <label className="filter-stack-label">
            <span>LOCAL DATETIME</span>
            <input
              type="datetime-local"
              required
              value={rangeDt}
              onChange={(e) => setRangeDt(e.target.value)}
            />
          </label>
        </div>
      )}

      {kind === "length" && (
        <div className="filter-field-group">
          <div className="filter-inline-inputs">
            <select
              aria-label="Comparison operator"
              value={lenOp}
              onChange={(e) => setLenOp(e.target.value)}
            >
              <option value="gte">&gt;= (gte)</option>
              <option value="lte">&lt;= (lte)</option>
              <option value="gt">&gt; (gt)</option>
              <option value="lt">&lt; (lt)</option>
              <option value="eq">= (eq)</option>
            </select>
            <input
              type="number"
              min="0"
              required
              value={lenVal}
              onChange={(e) => setLenVal(e.target.value)}
              placeholder="50"
            />
          </div>
        </div>
      )}

      {kind === "string" && (
        <div className="filter-field-group">
          <div className="filter-inline-inputs">
            <select
              aria-label="Column field"
              value={strField}
              onChange={(e) => setStrField(e.target.value)}
            >
              {(textCols.length ? textCols : ["command", "cwd", "hostname", "session"]).map(
                (col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ),
              )}
            </select>
            <select
              aria-label="String operator"
              value={strOp}
              onChange={(e) => setStrOp(e.target.value)}
            >
              {STRING_OPS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {!isNullStrOp && (
            <input
              type="text"
              required
              autoFocus
              value={strVal}
              onChange={(e) => setStrVal(e.target.value)}
              placeholder={`Match ${strField}…`}
            />
          )}
        </div>
      )}

      {kind === "number" && initialRule && (
        <div className="filter-field-group">
          <div className="filter-inline-inputs">
            <select
              aria-label="Comparison operator"
              value={numOp}
              onChange={(e) => setNumOp(e.target.value)}
            >
              <option value="eq">= (eq)</option>
              <option value="neq">!= (neq)</option>
              <option value="gte">&gt;= (gte)</option>
              <option value="lte">&lt;= (lte)</option>
              <option value="gt">&gt; (gt)</option>
              <option value="lt">&lt; (lt)</option>
            </select>
            <input
              type="number"
              required
              autoFocus
              value={numVal}
              onChange={(e) => setNumVal(e.target.value)}
            />
          </div>
        </div>
      )}

      <button type="submit" className="primary full-btn">
        {submitLabel}
      </button>
    </form>
  );
}

const FILTER_OPTIONS = [
  {
    key: "multiline",
    icon: <WrapText />,
    title: "multiline only",
    hint: "Apply immediately — show multiline commands",
    instant: true,
  },
  {
    key: "string",
    icon: <Type />,
    title: "string",
    hint: "Match text columns (command, cwd, hostname…)",
  },
  {
    key: "time_last",
    icon: <Clock3 />,
    title: "time relative",
    hint: "Relative lookback window (e.g. last 1h, 7d)",
  },
  {
    key: "time_range",
    icon: <CalendarRange />,
    title: "time range",
    hint: "Timestamp >= or <= a specific time",
  },
  {
    key: "length",
    icon: <Ruler />,
    title: "len",
    hint: "Command length >= or <= a value",
  },
];

export function FilterAddMenu({ columns, onAdd }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(null);
  const ref = useRef();

  function close() {
    setOpen(false);
    setStep(null);
  }

  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (e.type === "keydown" && e.key === "Escape") return close();
      if (
        e.type === "pointerdown" &&
        ref.current &&
        !ref.current.contains(e.target)
      ) {
        close();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", outside);
    };
  }, [open]);

  return (
    <div ref={ref} className="menu">
      <button
        type="button"
        className="filter-add-btn"
        aria-expanded={open}
        aria-label="Add filter"
        title="Add filter"
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <Plus />
      </button>
      {open && (
        <div className="popup left filter-popup">
          {!step ? (
            <>
              <div className="popup-title">ADD FILTER</div>
              <div className="filter-opt-list">
                {FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className="filter-opt-row"
                    onClick={() => {
                      if (opt.instant) {
                        onAdd({
                          field: "multiline",
                          op: "is",
                          value: "true",
                          label: "multiline only",
                        });
                        close();
                      } else {
                        setStep(opt.key);
                      }
                    }}
                  >
                    <span className="switch-icon">{opt.icon}</span>
                    <span className="switch-meta">
                      <span className="switch-label">{opt.title}</span>
                      <span className="switch-hint">{opt.hint}</span>
                    </span>
                    {!opt.instant && <ChevronRight className="dim" />}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <FilterConfigForm
              kind={step}
              columns={columns}
              title={FILTER_OPTIONS.find((o) => o.key === step)?.title.toUpperCase()}
              submitLabel="ADD FILTER"
              onBack={() => setStep(null)}
              onSubmit={(rule) => {
                onAdd(rule);
                close();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function FilterPill({ rule, columns, onUpdate, onRemove }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const kind = ruleKind(rule);
  const editable = kind !== "multiline";

  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (e.type === "keydown" && e.key === "Escape") return setOpen(false);
      if (
        e.type === "pointerdown" &&
        ref.current &&
        !ref.current.contains(e.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", outside);
    };
  }, [open]);

  const title =
    kind === "number"
      ? rule.field.toUpperCase()
      : FILTER_OPTIONS.find((o) => o.key === kind)?.title.toUpperCase() ||
        rule.field.toUpperCase();

  return (
    <div ref={ref} className="menu filter-pill-wrap">
      <span
        className={"filter-pill" + (open ? " editing" : "")}
        title={rule.title || rule.label}
      >
        {editable ? (
          <button
            type="button"
            className="filter-pill-edit"
            aria-expanded={open}
            title="Click to edit filter"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="filter-pill-text">{rule.label}</span>
          </button>
        ) : (
          <span className="filter-pill-text">{rule.label}</span>
        )}
        <button
          type="button"
          className="filter-pill-remove"
          aria-label={`Remove filter ${rule.label}`}
          onClick={() => onRemove(rule.id)}
        >
          <X />
        </button>
      </span>
      {open && editable && (
        <div className="popup left filter-popup">
          <FilterConfigForm
            kind={kind}
            initialRule={rule}
            columns={columns}
            title={title}
            submitLabel="SAVE FILTER"
            onSubmit={(updated) => {
              onUpdate(rule.id, updated);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function CellFilterMenu({ menu, onAdd, onClose }) {
  const ref = useRef();

  useEffect(() => {
    if (!menu) return;
    function dismiss(e) {
      if (e.type === "keydown" && e.key === "Escape") return onClose();
      if (
        e.type === "pointerdown" &&
        ref.current &&
        !ref.current.contains(e.target)
      ) {
        onClose();
      }
    }
    function onScroll() {
      onClose();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const { col, rawValue, displayValue, rect } = menu;
  const isNumeric = NUMERIC_COLS.has(col);
  const isEmpty = rawValue == null || rawValue === "";
  const shortDisp = truncateVal(displayValue ?? rawValue ?? "", 32);

  let actions = [];
  if (isEmpty) {
    actions = [
      {
        op: "is_null",
        value: "",
        opLabel: "is empty",
        label: `${col} is empty`,
      },
      {
        op: "is_not_null",
        value: "",
        opLabel: "is not empty",
        label: `${col} is not empty`,
      },
    ];
  } else if (isNumeric) {
    const valStr = String(rawValue);
    actions = [
      { op: "eq", value: valStr, opLabel: "=", label: `${col} = ${shortDisp}` },
      { op: "neq", value: valStr, opLabel: "!=", label: `${col} != ${shortDisp}` },
      { op: "gte", value: valStr, opLabel: ">=", label: `${col} >= ${shortDisp}` },
      { op: "lte", value: valStr, opLabel: "<=", label: `${col} <= ${shortDisp}` },
    ];
  } else {
    const valStr = String(rawValue);
    actions = [
      { op: "eq", value: valStr, opLabel: "==", label: `${col} = ${shortDisp}` },
      { op: "neq", value: valStr, opLabel: "!=", label: `${col} != ${shortDisp}` },
      {
        op: "contains",
        value: valStr,
        opLabel: "contains",
        label: `${col} ~ ${shortDisp}`,
      },
      {
        op: "not_contains",
        value: valStr,
        opLabel: "not contains",
        label: `${col} !~ ${shortDisp}`,
      },
      {
        op: "prefix",
        value: valStr,
        opLabel: "starts with",
        label: `${col} ^ ${shortDisp}`,
      },
    ];
  }

  const menuWidth = 260;
  const approxHeight = 52 + actions.length * 32;
  const left = Math.min(
    Math.max(8, rect.right - menuWidth),
    window.innerWidth - menuWidth - 8,
  );
  const top =
    rect.bottom + 4 + approxHeight > window.innerHeight
      ? Math.max(8, rect.top - approxHeight - 4)
      : rect.bottom + 4;

  return (
    <div
      ref={ref}
      className="popup cell-filter-popup"
      style={{ top, left, width: menuWidth }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="cell-filter-head">
        <span className="popup-title">FILTER // {col.toUpperCase()}</span>
        <span className="cell-filter-preview" title={String(rawValue ?? "")}>
          {isEmpty ? "(empty)" : shortDisp}
        </span>
      </div>
      <div className="cell-filter-actions">
        {actions.map((a) => (
          <button
            key={a.op}
            type="button"
            className="cell-filter-item"
            onClick={() => {
              onAdd({
                field: col,
                op: a.op,
                value: a.value,
                label: a.label,
                title: `${col} ${a.opLabel} ${String(rawValue ?? "")}`,
              });
              onClose();
            }}
          >
            <span className="cell-filter-op">{a.opLabel}</span>
            <span className="cell-filter-val">
              {isEmpty ? "" : shortDisp}
            </span>
          </button>
        ))}
      </div>
    </div>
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
