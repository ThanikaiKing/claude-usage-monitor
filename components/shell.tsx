"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useData } from "./data-context";
import { type Filters, type RangeKey, allModels, allProjects, allSources, sourceLabel } from "@/lib/aggregate";
import type { Source } from "@/lib/types";
import { modelLabel } from "@/lib/pricing";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/streaks", label: "Streaks" },
  { href: "/timeline", label: "Timeline" },
  { href: "/projects", label: "Projects" },
  { href: "/models", label: "Models" },
  { href: "/tools", label: "Tools" },
  { href: "/sessions", label: "Sessions" },
];

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => {
    const attr = document.documentElement.dataset.theme as "light" | "dark" | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the theme the boot script applied
    setTheme(attr ?? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  }, []);
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("theme", next);
        } catch {
          /* storage unavailable */
        }
        setTheme(next);
      }}
      className="step h-8 shrink-0 border border-rule-2 px-2.5 text-[12px] text-ink-2 hover:bg-surface-2 hover:text-ink active:bg-accent-wash"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      --{next}
    </button>
  );
}

const selectCls =
  "step h-8 min-w-0 border border-muted bg-plane px-2 text-[13px] text-ink hover:border-ink-2 hover:bg-surface-1";

function hasFilters(f: Filters) {
  return Number(f.range !== "all") + Number(Boolean(f.project)) + Number(Boolean(f.model)) + Number(Boolean(f.source));
}

function FilterBar({ stacked = false, narrow = false }: { stacked?: boolean; narrow?: boolean }) {
  const { snapshot, filters, setFilters } = useData();
  const sources = allSources(snapshot);
  const ranges: { key: RangeKey; label: string }[] = [
    { key: "7d", label: "7D" },
    { key: "14d", label: "14D" },
    { key: "30d", label: "30D" },
    { key: "all", label: "All" },
  ];
  return (
    <div className={clsx(narrow ? "grid grid-cols-1 gap-2" : stacked ? "grid grid-cols-2 gap-2" : "flex flex-wrap items-center gap-2")}>
      <div className={clsx("border border-muted", narrow ? "grid grid-cols-4" : stacked ? "col-span-2 grid grid-cols-4" : "flex")} role="group" aria-label="Date range">
        {ranges.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={filters.range === r.key}
            onClick={() => setFilters({ range: r.key })}
            className={clsx(
              "step lowercase text-[13px] border-b-2",
              stacked || narrow ? "h-8" : "h-8 px-3",
              filters.range === r.key
                ? "border-accent bg-accent-wash text-ink"
                : "border-transparent text-muted hover:bg-surface-1 hover:text-ink active:bg-accent-wash",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>
      <select
        aria-label="Project"
        className={clsx(selectCls, (stacked || narrow) && "w-full")}
        value={filters.project ?? ""}
        onChange={(e) => setFilters({ project: e.target.value || null })}
      >
        <option value="">All projects</option>
        {allProjects(snapshot).map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <select
        aria-label="Model"
        className={clsx(selectCls, (stacked || narrow) && "w-full")}
        value={filters.model ?? ""}
        onChange={(e) => setFilters({ model: e.target.value || null })}
      >
        <option value="">All models</option>
        {allModels(snapshot).map((m) => (
          <option key={m} value={m}>
            {modelLabel(m)}
          </option>
        ))}
      </select>
      {(sources.length > 1 || filters.source) && (
        <select
          aria-label="Source"
          className={clsx(selectCls, (stacked || narrow) && "w-full")}
          value={filters.source ?? ""}
          onChange={(e) => setFilters({ source: (e.target.value || null) as Source | null })}
        >
          <option value="">All sources</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {sourceLabel(s)}
            </option>
          ))}
        </select>
      )}
      {hasFilters(filters) > 0 && (
        <button
          type="button"
          onClick={() => setFilters({ range: "all", project: null, model: null, source: null })}
          className={clsx(
            "step h-8 px-2 text-[13px] text-muted underline decoration-dotted underline-offset-4 hover:text-accent active:bg-accent-wash",
            stacked && "col-span-2 h-9 border border-line no-underline",
            narrow && "text-left",
          )}
        >
          Reset filters
        </button>
      )}
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={clsx("step group block", !compact && "mb-6 px-2")}>
      <span className="inline-block bg-accent px-2 py-0.5 text-[13px] font-medium whitespace-nowrap text-accent-ink group-hover:bg-ink">usage-monitor</span>
      {!compact && <span className="mt-1.5 block text-[11px] text-muted">Claude Code &amp; Cowork</span>}
    </Link>
  );
}

/** Phone/tablet header: brand + actions, scrollable section tabs, collapsible filters. */
function MobileHeader({ isActive }: { isActive: (href: string) => boolean }) {
  const { filters } = useData();
  const [open, setOpen] = useState(false);
  const active = hasFilters(filters);
  const tabsRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  // Keep the current section's tab in view.
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  return (
    <header className="z-30 border-b border-line bg-plane max-lg:sticky max-lg:top-0 lg:hidden">
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <Brand compact />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-filters"
            className={clsx(
              "step flex h-8 items-center gap-2 border px-2.5 text-[12px] active:bg-accent-wash",
              open || active ? "border-accent bg-accent-wash text-ink" : "border-rule-2 text-ink-2 hover:bg-surface-2",
            )}
          >
            Filters
            {active > 0 && <span className="bg-accent px-1 text-[11px] font-medium text-accent-ink">{active}</span>}
          </button>
          <ThemeToggle />
        </div>
      </div>
      {open && (
        <div id="mobile-filters" className="border-t border-line px-4 py-3">
          <FilterBar stacked />
        </div>
      )}
      <nav
        ref={tabsRef}
        className="no-scrollbar flex overflow-x-auto px-2 [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-24px),transparent)]"
        aria-label="Sections"
      >
        {NAV.map((n, i) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={isActive(n.href) ? "page" : undefined}
            className={clsx(
              "step flex shrink-0 items-baseline gap-1.5 border-b-2 px-2.5 py-2 text-[13px] lowercase",
              isActive(n.href) ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            <span className={clsx("text-[11px]", isActive(n.href) ? "text-accent" : "text-muted")}>{i + 1}</span>
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { snapshot } = useData();
  const generated = new Date(snapshot.generatedAt);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-line bg-plane px-3 py-5 lg:flex">
        <Brand />
        <nav className="flex flex-col border-t border-line" aria-label="Sections">
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={clsx(
                "step flex items-baseline gap-3 border-b border-line px-2.5 py-2 text-[13px] lowercase",
                isActive(n.href) ? "bg-accent-wash text-ink" : "text-ink-2 hover:bg-surface-1 hover:text-ink active:bg-accent-wash",
              )}
            >
              <span className={clsx("w-3 text-[11px]", isActive(n.href) ? "text-accent" : "text-muted")}>{i + 1}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 px-0.5">
          <p className="mb-2 px-2 text-[12px] text-muted">Filters</p>
          <FilterBar narrow />
        </div>
        <div className="mt-auto space-y-1 px-2 pt-6 text-[11px] text-muted">
          <div className="mb-3">
            <ThemeToggle />
          </div>
          <p>
            Read{" "}
            <span className="reading">{generated.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: snapshot.timeZone })}</span>
          </p>
          <p>{snapshot.timeZone}</p>
          {snapshot.redacted && <p>Redacted build</p>}
        </div>
      </aside>

      <div className="mx-auto flex min-h-screen max-w-[1200px] min-w-0 flex-col">
        <MobileHeader isActive={isActive} />
        <main className="flex-1 px-4 pt-6 pb-8 sm:px-6 lg:pt-8">
          {/* Keyed by route so each page gets one entrance, not one per card. */}
          <div key={pathname} className="rise">
            {children}
          </div>
        </main>
        <footer className="comment mx-4 border-t border-line py-4 text-[11px] text-muted sm:mx-6">
          Costs are API-equivalent estimates at list prices; subscription plans bill differently.
        </footer>
      </div>
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-[22px] text-ink sm:text-[26px]">
        {title}
        <span className="caret" aria-hidden />
      </h1>
      {children && <p className="mt-2 max-w-2xl text-[13px] text-muted">{children}</p>}
    </div>
  );
}
