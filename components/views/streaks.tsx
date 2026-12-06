"use client";

import clsx from "clsx";
import { useMemo } from "react";
import { useData } from "../data-context";
import { PageHeader } from "../shell";
import { ActivityCalendar } from "../charts";
import { BarList, Card, StatTile, Tip } from "../ui";
import { calendar, dayKey } from "@/lib/aggregate";
import { fmtDay, fmtNum, fmtPct } from "@/lib/format";
import { type Milestone, spanDays, streakStats } from "@/lib/streaks";

const WEEKLY_GOAL = 5;
const MON_FIRST = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** A progress bar typed in cells: # for done, . for to go, | at the previous best. */
function TypedBar({ value, target, marker, label }: { value: number; target: number; marker?: number; label: string }) {
  const cells = 32;
  const filled = Math.min(cells, Math.round((value / Math.max(target, 1)) * cells));
  const mark = marker ? Math.min(cells - 1, Math.round((marker / Math.max(target, 1)) * cells)) : -1;
  return (
    <p role="img" aria-label={label} className="overflow-hidden text-[15px] leading-none whitespace-nowrap">
      <span className="text-muted">[</span>
      {Array.from({ length: cells }, (_, i) => (
        <span key={i} className={i === mark ? "text-ink" : i < filled ? "text-accent" : "text-rule-2"}>
          {i === mark ? "|" : i < filled ? "#" : "."}
        </span>
      ))}
      <span className="text-muted">]</span>
    </p>
  );
}

function Badge({ m, next }: { m: Milestone; next: boolean }) {
  const pct = Math.min(1, m.value / m.target);
  return (
    <Tip
      className="outline-none focus-visible:ring-2 focus-visible:ring-accent"
      content={
        <>
          <b>{m.label}</b>
          <br />
          {m.detail}: {fmtNum(m.value)}
          {!m.earned && (
            <>
              <br />
              {fmtNum(m.target - m.value)} to go
            </>
          )}
        </>
      }
    >
      <div
        className={clsx(
          "step flex h-full flex-col items-start gap-2 border p-3 text-left",
          m.earned ? "border-accent bg-accent-wash" : next ? "border-rule-2 bg-surface-1" : "border-line text-muted",
        )}
      >
        <span aria-hidden className={clsx("text-[13px]", m.earned ? "text-accent" : "text-muted")}>
          {m.earned ? "[x]" : "[ ]"}
        </span>
        <span className={clsx("text-[12px] leading-tight", m.earned ? "text-ink" : "text-ink-2")}>{m.label}</span>
        {!m.earned && (
          <span className="mt-auto w-full">
            <span className="block h-1.5 w-full bg-surface-3">
              <span className="bar-fill block h-1.5 w-full bg-accent" style={{ transform: `scaleX(${pct})` }} />
            </span>
            <span className="tabular mt-1 block text-[11px] text-muted">
              {fmtNum(m.value)}/{fmtNum(m.target)}
            </span>
          </span>
        )}
      </div>
    </Tip>
  );
}

export function StreaksView() {
  const { snapshot } = useData();
  const today = dayKey(new Date(snapshot.generatedAt));
  const cal = useMemo(() => calendar(snapshot), [snapshot]);
  const st = useMemo(() => streakStats(cal, today), [cal, today]);

  const cur = st.currentLength;
  const best = st.previousBest;
  const isRecord = cur > 0 && cur > best;
  const tied = cur > 0 && cur === best;
  const target = Math.max(best + 1, cur + 1);

  let headline: string;
  let message: string;
  if (cur === 0) {
    headline = "Fresh start";
    message = `No active streak. Send a prompt today and you're on day one. Your record is ${best} days.`;
  } else if (!st.activeToday) {
    headline = "Streak at risk";
    message = `Nothing logged today yet. One prompt keeps it alive and makes it ${cur + 1} days${cur + 1 > best ? ", a new record" : ""}.`;
  } else if (isRecord) {
    headline = "New personal record";
    message = `${cur} days and counting, ${cur - best} past your previous best of ${best}. Every day from here extends the record.`;
  } else if (tied) {
    headline = "Record tied";
    message = `You've matched your best ever run of ${best} days. Show up tomorrow and it's a new record.`;
  } else {
    headline = "On a roll";
    message = `${best - cur + 1} more day${best - cur + 1 === 1 ? "" : "s"} to beat your record of ${best}.`;
  }

  const allBadges = [...st.milestones.streak, ...st.milestones.days, ...st.milestones.prompts];
  const earned = allBadges.filter((m) => m.earned).length;
  const weeksHit = st.weeks.filter((w) => w.activeDays >= WEEKLY_GOAL).length;
  const thisWeek = st.weeks[st.weeks.length - 1];
  const daysLeftThisWeek = thisWeek.days.filter((d) => d.future).length;
  const topRuns = [...st.runs].sort((a, b) => b.length - a.length || b.end.localeCompare(a.end)).slice(0, 8);
  const strongest = MON_FIRST.reduce((a, d) => (st.weekdayRate[d] > st.weekdayRate[a] ? d : a), 1);

  return (
    <>
      <PageHeader title="Streaks">
        Consecutive days with at least one prompt, as of the {fmtDay(today)} snapshot. Not affected by filters.
      </PageHeader>

      <div className="space-y-4">
        {/* The current run, read out at size. */}
        <section className="border border-line">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex flex-col justify-end border-line p-5 max-lg:border-b sm:p-7 lg:border-r">
              <div className="flex flex-col-reverse">
                <p className="comment mt-3 text-[13px] text-ink-2">current streak, in days</p>
                <p className={clsx("reading text-[88px] sm:text-[120px]", cur > 0 ? "text-accent" : "text-muted")}>{cur}</p>
              </div>
            </div>
            <div className="min-w-0 p-5 sm:p-7">
              <h2 className="flex flex-wrap items-baseline gap-x-3 text-[18px] text-ink">
                {headline}
                {(isRecord || tied) && <span className="bg-accent px-1.5 text-[12px] text-accent-ink">{isRecord ? "Record" : "Tied"}</span>}
              </h2>
              <p className="mt-2 text-[14px] text-ink-2">{message}</p>
              <div className="mt-6">
                <div className="mb-2 flex justify-between gap-3 text-[12px] text-muted">
                  <span>Progress to {isRecord ? "your next day" : "a new record"}</span>
                  <span className="tabular">
                    {cur} / {target} days
                  </span>
                </div>
                <TypedBar value={cur} target={target} marker={best > 0 ? best : undefined} label={`${cur} of ${target} days`} />
                {best > 0 && <p className="mt-2 text-[11px] text-muted">Marker shows your previous best ({best} days).</p>}
              </div>
              {st.current && (
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-4 text-[12px] text-muted">
                  <span>Running since {fmtDay(st.current.start)}</span>
                  <span>{fmtNum(st.current.prompts)} prompts in this streak</span>
                  {st.activeToday && <span>{fmtNum(st.todayPrompts)} today</span>}
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatTile label="Longest streak" value={`${st.longest.length} days`} sub={st.longest.length ? `${fmtDay(st.longest.start)} – ${fmtDay(st.longest.end)}` : "—"} />
          <StatTile label="Active days" value={fmtNum(st.activeDays)} sub={st.firstDay ? `since ${fmtDay(st.firstDay)} · ${fmtPct(st.activeDays / spanDays(st.firstDay, today))} of days` : undefined} />
          <StatTile label="Best day" value={st.bestDay ? fmtNum(st.bestDay.prompts) : "—"} sub={st.bestDay ? `prompts on ${fmtDay(st.bestDay.day)}` : undefined} />
          <StatTile label="Badges earned" value={`${earned} / ${allBadges.length}`} sub={`${fmtNum(st.totalPrompts)} prompts all time`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <Card
            title="Weekly goal"
            subtitle={`Show up ${WEEKLY_GOAL} of 7 days · hit in ${weeksHit} of the last 12 weeks`}
          >
            <div>
              <div className="grid grid-cols-12 gap-0.5 sm:gap-1.5">
                {st.weeks.map((w, wi) => {
                  const hitGoal = w.activeDays >= WEEKLY_GOAL;
                  const isThisWeek = wi === st.weeks.length - 1;
                  return (
                    <div key={w.start} className={clsx("flex flex-col items-center gap-1 py-1.5", isThisWeek && "bg-accent-wash")}>
                      {w.days.map((d) => (
                        <Tip
                          key={d.day}
                          className="outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          content={
                            <>
                              <b>{fmtDay(d.day)}</b>
                              <br />
                              {d.future ? "Still to come" : d.active ? `${fmtNum(d.prompts)} prompts` : "Rest day"}
                            </>
                          }
                        >
                          <span
                            className={clsx(
                              "block h-3.5 w-3.5",
                              d.future ? "border border-dashed border-rule-2" : d.active ? "" : "bg-surface-3",
                            )}
                            style={d.active ? { background: hitGoal ? "var(--accent)" : "var(--seq-3)" } : undefined}
                          />
                        </Tip>
                      ))}
                      <span className={clsx("tabular mt-1 text-[11px]", hitGoal ? "text-accent" : "text-muted")}>
                        {w.activeDays}/7
                      </span>
                      <span className="text-[11px] whitespace-nowrap text-muted">
                        {isThisWeek
                          ? "now"
                          : wi === 0 || Number(w.start.slice(8)) <= 7
                            ? fmtDay(w.start).split(" ")[1]
                            : fmtDay(w.start).split(" ")[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-3 text-[12px] text-muted">
              {thisWeek.activeDays >= WEEKLY_GOAL
                ? `Goal met this week with ${thisWeek.activeDays} active days.`
                : `This week: ${thisWeek.activeDays} of ${WEEKLY_GOAL} days${
                    thisWeek.activeDays + daysLeftThisWeek >= WEEKLY_GOAL
                      ? `, still reachable with ${WEEKLY_GOAL - thisWeek.activeDays} more`
                      : ", out of reach this week, so aim for next"
                  }.`}{" "}
              Brighter cells are weeks that hit the goal.
            </p>
          </Card>

          <Card title="Hall of streaks" subtitle={`Your ${topRuns.length} longest runs of ${st.runs.length}`}>
            <BarList
              format={(n) => `${n} day${n === 1 ? "" : "s"}`}
              rows={topRuns.map((r) => {
                const isCurrent = st.current === r;
                return {
                  key: r.start,
                  label: (
                    <span className="flex items-center gap-2">
                      {r.start === r.end ? fmtDay(r.start) : `${fmtDay(r.start)} – ${fmtDay(r.end)}`}
                      {isCurrent && (
                        <span className="bg-accent px-1 text-[11px] text-accent-ink">Current</span>
                      )}
                    </span>
                  ),
                  value: r.length,
                  color: isCurrent ? "var(--accent)" : "var(--seq-3)",
                  tip: `${fmtNum(r.prompts)} prompts across ${r.length} days`,
                };
              })}
            />
          </Card>
        </div>

        <Card title="Milestones" subtitle={`${earned} of ${allBadges.length} earned · hover a badge for progress`}>
          <div className="divide-y divide-line">
            {(
              [
                ["Streaks", st.milestones.streak],
                ["Active days", st.milestones.days],
                ["Prompts", st.milestones.prompts],
              ] as const
            ).map(([label, list]) => {
              const nextId = list.find((m) => !m.earned)?.id;
              return (
                <div key={label} className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[9rem_minmax(0,1fr)]">
                  <h3 className="text-[13px] text-ink-2 md:pt-3">{label}</h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {list.map((m) => (
                      <Badge key={m.id} m={m} next={m.id === nextId} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
          <Card title="Your strongest days" subtitle={`Share of each weekday you showed up · best: ${WEEKDAY_NAMES[strongest]}`}>
            <BarList
              format={(n) => fmtPct(n)}
              rows={MON_FIRST.map((d) => ({
                key: String(d),
                label: WEEKDAY_NAMES[d],
                value: st.weekdayRate[d],
                color: d === strongest ? "var(--accent)" : "var(--seq-3)",
              }))}
            />
          </Card>
          <Card title="Every day you showed up" subtitle="Prompts per day">
            <ActivityCalendar days={cal} today={today} />
          </Card>
        </div>
      </div>
    </>
  );
}
