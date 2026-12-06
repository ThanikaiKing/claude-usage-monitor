"use client";

import clsx from "clsx";
import { useId, useRef, useState } from "react";

export function Card({
  title,
  subtitle,
  children,
  table,
  className,
  action,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  table?: { columns: string[]; rows: (string | number)[][] };
  className?: string;
  action?: React.ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section className={clsx("min-w-0 border border-line bg-plane", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line bg-surface-1 px-4 py-3 sm:flex-nowrap">
        <div className="min-w-0">
          <h2 className="text-[14px] text-ink">{title}</h2>
          {subtitle && <p className="mt-1 text-[12px] text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {table && (
            <div className="flex text-[12px]" role="group" aria-label="View">
              {(["Chart", "Table"] as const).map((label) => {
                const active = (label === "Table") === showTable;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setShowTable(label === "Table")}
                    aria-pressed={active}
                    className={clsx(
                      "step lowercase border-b-2 px-2 py-1",
                      active ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink active:bg-accent-wash",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>
      <div className="p-4">{showTable && table ? <DataTable columns={table.columns} rows={table.rows} /> : children}</div>
    </section>
  );
}

export function DataTable({ columns, rows }: { columns: string[]; rows: (string | number)[][] }) {
  return (
    <div className="max-h-96 overflow-auto border border-line">
      <table className="w-full text-left text-[13px]">
        <thead className="sticky top-0 border-b border-rule-2 bg-surface-1 text-muted">
          <tr>
            {columns.map((c, i) => (
              <th key={c} className={clsx("px-3 py-2 font-normal", i > 0 && "text-right")}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular">
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line hover:bg-surface-1">
              {r.map((cell, j) => (
                <td key={j} className={clsx("px-3 py-1.5", j > 0 ? "text-right text-ink-2" : "text-ink")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  children,
  hero,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  hero?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col justify-between border border-line bg-plane p-4">
      <div>
        {/* The label comes first for a screen reader; on screen it sits under the figure as a # comment. */}
        <div className="flex flex-col-reverse">
          <p className="comment mt-2 text-[12px] text-ink-2 lowercase">{label}</p>
          <p className={clsx("reading text-ink", hero ? "text-[44px] sm:text-[60px]" : "text-[26px]")}>{value}</p>
        </div>
        {sub && <p className="mt-1 text-[12px] text-muted">{sub}</p>}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

/** Hover/focus tooltip for HTML marks. */
export function Tip({ content, children, className }: { content: React.ReactNode; children: React.ReactNode; className?: string }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const show = (x: number, y: number) => setPos({ x, y });
  return (
    <div
      ref={ref}
      className={className}
      tabIndex={0}
      aria-describedby={pos ? id : undefined}
      onMouseMove={(e) => show(e.clientX, e.clientY)}
      onMouseLeave={() => setPos(null)}
      onFocus={() => {
        const r = ref.current?.getBoundingClientRect();
        if (r) show(r.left + r.width / 2, r.top);
      }}
      onBlur={() => setPos(null)}
    >
      {children}
      {pos && (
        <div
          id={id}
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-xs border border-rule-2 bg-surface-1 px-3 py-2 text-[12px] text-ink"
          style={{
            left: Math.min(pos.x + 14, (typeof window !== "undefined" ? window.innerWidth : 9999) - 240),
            top: pos.y + 14,
          }}
        >
          {content}
        </div>
      )}
    </div>
  );
}

export function Swatch({ color, shape = "dot" }: { color: string; shape?: "dot" | "line" }) {
  return (
    <span
      aria-hidden
      className={clsx("inline-block shrink-0", shape === "dot" ? "h-2.5 w-2.5" : "h-0.5 w-3.5")}
      style={{ background: color }}
    />
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <Swatch color={i.color} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** One whole split into parts (tall segmented bar). */
export function SegmentedBar({
  parts,
  format,
}: {
  parts: { label: string; value: number; color: string }[];
  format: (n: number) => string;
}) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const shown = parts.filter((p) => p.value > 0);
  return (
    <div>
      <div className="flex h-6 w-full gap-px" role="img" aria-label={shown.map((p) => `${p.label} ${format(p.value)}`).join(", ")}>
        {shown.map((p) => {
          const share = p.value / total;
          return (
            <div key={p.label} style={{ flexGrow: share, flexBasis: 0 }} className="min-w-[3px]">
              <Tip
                className="h-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
                content={
                  <>
                    <b>{p.label}</b>
                    <br />
                    {format(p.value)} · {(share * 100).toFixed(1)}%
                  </>
                }
              >
                <div
                  className="flex h-full items-center px-1.5 text-[11px] font-medium whitespace-nowrap text-accent-ink"
                  style={{ background: p.color }}
                >
                  {share > 0.12 ? `${Math.round(share * 100)}%` : ""}
                </div>
              </Tip>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <Legend items={shown.map((p) => ({ label: p.label, color: p.color }))} />
      </div>
    </div>
  );
}

/** Horizontal bar list rendered in HTML for crisp labels. */
export function BarList({
  rows,
  format,
  color = "var(--series-1)",
}: {
  rows: { key: string; label: React.ReactNode; value: number; tip?: React.ReactNode; color?: string; aside?: React.ReactNode }[];
  format: (n: number) => string;
  color?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <Tip content={r.tip ?? format(r.value)} className="group outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-ink">{r.label}</span>
              <span className="tabular shrink-0 text-[12px] text-ink-2">
                {r.aside}
                {format(r.value)}
              </span>
            </div>
            <div className="h-2 w-full bg-surface-2">
              <div
                className="bar-fill h-2 w-full"
                style={{ transform: `scaleX(${Math.max(r.value / max, r.value > 0 ? 0.01 : 0)})`, background: r.color ?? color }}
              />
            </div>
          </Tip>
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ values, height = 36 }: { values: number[]; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values) || 1;
  const w = 100;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, height - 3 - (v / max) * (height - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <div className="relative h-9 w-full" aria-hidden>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <path d={`${d} L${w},${height} L0,${height} Z`} fill="var(--accent-wash)" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="miter" />
      </svg>
      {/* End marker in HTML so the stretched SVG doesn't squash it into an oval. */}
      <span
        className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2"
        style={{ left: "100%", top: `${(last[1] / height) * 100}%`, background: "var(--accent)" }}
      />
    </div>
  );
}

export function Empty({ children = "No activity in this range." }: { children?: React.ReactNode }) {
  return <p className="comment py-10 text-center text-[13px] text-muted">{children}</p>;
}
