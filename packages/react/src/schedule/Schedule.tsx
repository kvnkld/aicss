"use client";

import { useState, type ReactNode } from "react";
import {
  Actions,
  AutoHeight,
  Button,
  Card,
  Stack,
  Crossfade,
  Fine,
  Header,
  Icon,
  IconTile,
  Notice,
  Pill,
  Rows,
  Spinner,
  Switch,
  Was,
  useSynced,
  wait,
  warnNoHandler,
  type Brand,
} from "../shared/AgentCard";
import { BRANDS, calendarGlyph } from "../shared/brands";
import k from "./Schedule.module.css";

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

export const SCHEDULE_VARIANTS = ["event", "routine"] as const;
export type ScheduleVariant = (typeof SCHEDULE_VARIANTS)[number];

export const EVENT_STATUSES = ["proposed", "adding", "added", "conflict", "moved", "failed", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const ROUTINE_STATUSES = ["proposed", "active", "running", "paused", "failed"] as const;
export type RoutineStatus = (typeof ROUTINE_STATUSES)[number];

export const SCHEDULE_STATUSES = {
  event: EVENT_STATUSES,
  routine: ROUTINE_STATUSES,
} as const;

type Base<S> = {
  status?: S;
  /** Called whenever the card moves to another status on its own. */
  onStatusChange?: (status: S) => void;
  /** Replaces the explanation in the notice of the current status. */
  note?: ReactNode;
  className?: string;
};

/** A slot on a day, in hours: 10.5 is 10:30. */
export type Slot = { title: string; start: number; end: number };

export type EventProps = Base<EventStatus> & {
  variant: "event";
  calendar?: Brand;
  calendarName?: string;
  title?: string;
  /** "Dec" */
  month?: string;
  /** "23" */
  day?: string;
  weekday?: string;
  start?: number;
  end?: number;
  /** The old start time when the event moved. */
  movedFrom?: number;
  location?: string;
  video?: string;
  people?: string[];
  reminder?: string;
  /** Other events that day, drawn in the day strip. */
  others?: Slot[];
  /** The event it overlaps with, in the conflict status. */
  clashWith?: Slot;
  /** A free start time to offer in the conflict status. */
  suggestedStart?: number;
  /** Resolve to finish, return false or throw to land on "failed". */
  onAdd?: () => void | boolean | Promise<void | boolean>;
  onDismiss?: () => void;
  onKeepBoth?: () => void;
  onMove?: (start: number) => void;
};

export type RoutineProps = Base<RoutineStatus> & {
  variant: "routine";
  /** "inline" is a single line, for a list of routines under a reply. */
  layout?: "card" | "inline";
  title?: string;
  schedule?: string;
  /** Short schedule for the inline layout: "Daily 09:00". */
  scheduleShort?: string;
  /** What the routine does, under the run history. */
  description?: string;
  nextRun?: string;
  lastRun?: string;
  /** Outcome of the last run: "no change". */
  lastResult?: string;
  /** Recent runs, oldest first. */
  runs?: ("ok" | "fail" | "skip")[];
  /** What went wrong in the failed status. */
  error?: string;
  /** Label of the button that fixes the error: "Sign in again". */
  fixLabel?: string;
  onToggle?: (on: boolean) => void;
  onRunNow?: () => void | Promise<void>;
  onFix?: () => void;
  onEnable?: () => void;
  onDismiss?: () => void;
};

export type ScheduleCardProps = EventProps | RoutineProps;

/* ------------------------------------------------------------------------ */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------ */

function clock(h: number) {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** The slot among the rest of the day. The window follows the slots, so any time of day fits. */
function DayStrip({ slot, others, clash }: { slot: Slot; others: Slot[]; clash?: boolean }) {
  const all = [slot, ...others];
  const from = Math.max(0, Math.floor(Math.min(...all.map((x) => x.start))));
  const to = Math.min(24, Math.max(from + 4, Math.ceil(Math.max(...all.map((x) => x.end)))));
  const span = to - from;
  const x = (h: number) => `${((h - from) / span) * 100}%`;
  const w = (a: number, b: number) => `${((b - a) / span) * 100}%`;
  const hours = Array.from({ length: span + 1 }, (_, i) => from + i);
  return (
    <div className={k.strip} aria-hidden>
      {hours.map((h, i) => (
        <span key={h}>
          {i > 0 && i < hours.length - 1 && <span className={k.hour} style={{ left: x(h) }} />}
          {i < hours.length - 1 && (
            <span className={k.hourLabel} style={{ left: x(h) }}>
              {clock(h)}
            </span>
          )}
        </span>
      ))}
      {others.map((o) => (
        <span
          key={`${o.title}-${o.start}`}
          className={k.block}
          data-kind="other"
          title={o.title}
          style={{ left: `calc(${x(o.start)} + 1px)`, width: `calc(${w(o.start, o.end)} - 2px)` }}
        />
      ))}
      <span
        className={k.block}
        data-kind="new"
        data-clash={clash ? "" : undefined}
        title={slot.title}
        style={{ left: `calc(${x(slot.start)} + 1px)`, width: `calc(${w(slot.start, slot.end)} - 2px)` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Event                                                                     */
/* ------------------------------------------------------------------------ */

function Event({
  status = "proposed",
  calendar = BRANDS.datewise,
  calendarName = "Personal",
  title = "Laptop repair pickup",
  month = "Dec",
  day = "23",
  weekday = "Tue",
  start = 10.5,
  end = 11,
  movedFrom = 9,
  location = "Voltra Service Center, 680 6th Ave, New York",
  video,
  people = ["Sam Patel", "Alex M."],
  reminder = "30 min before",
  others = [
    { title: "Standup", start: 9.5, end: 10 },
    { title: "Design review", start: 11.5, end: 12.5 },
  ],
  clashWith = { title: "Team lunch", start: 10.5, end: 11.5 },
  suggestedStart = 12.5,
  note,
  onAdd,
  onDismiss,
  onKeepBoth,
  onMove,
  onStatusChange,
  className,
}: Omit<EventProps, "variant">) {
  const [phase, setPhase] = useSynced<EventStatus>(status, onStatusChange);
  const dayOthers = phase === "conflict" ? [...others.filter((o) => o.end <= clashWith.start || o.start >= clashWith.end), clashWith] : others;
  const cancelled = phase === "cancelled";
  const open = phase === "proposed" || phase === "adding" || phase === "failed";

  const [from, setFrom] = useState<EventStatus>("proposed");
  const view: EventStatus = phase === "adding" ? from : phase;
  const add = async () => {
    if (!onAdd) return warnNoHandler("ScheduleCard event", "onAdd");
    setFrom(phase === "failed" ? "failed" : "proposed");
    setPhase("adding");
    try {
      const [result] = await Promise.all([onAdd(), wait(500)]);
      setPhase(result === false ? "failed" : "added");
    } catch {
      setPhase("failed");
    }
  };

  const meta: Record<EventStatus, ReactNode> = {
    proposed: <Pill>Not added yet</Pill>,
    adding: <Pill icon={<Spinner size={11} />}>Adding</Pill>,
    added: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Added
      </Pill>
    ),
    conflict: <Pill tone="bad">Overlaps</Pill>,
    moved: <Pill tone="warn">Moved</Pill>,
    failed: <Pill tone="bad">Not added</Pill>,
    cancelled: <Pill>Cancelled</Pill>,
  };

  return (
    <Card
      label={`${title}, ${weekday} ${month} ${day}`}
      busy={phase === "adding"}
      announce={phase === "added" ? `Added to ${calendarName}` : phase === "failed" ? "Could not add the event" : undefined}
      className={className}
      data-variant="event"
      data-status={phase}
    >
      <AutoHeight>
        <Header brand={calendar === BRANDS.datewise ? { ...calendar, glyph: calendarGlyph(day) } : calendar} source={`${calendar.name}: ${calendarName}`} meta={meta[phase]} metaKey={phase} />

        <div className={k.when}>
          <span className={k.date} data-muted={cancelled ? "" : undefined} aria-hidden>
            <span className={k.month}>{month}</span>
            <span className={k.day}>{day}</span>
          </span>
          <span className={k.whenText}>
            <span className={k.eventTitle} data-struck={cancelled ? "" : undefined}>
              {title}
            </span>
            <span className={k.eventTime}>
              {weekday}, {phase === "moved" && <Was>{clock(movedFrom)}</Was>}
              {clock(start)} to {clock(end)}
            </span>
          </span>
        </div>

        {!cancelled && <DayStrip slot={{ title, start, end }} others={dayOthers} clash={phase === "conflict"} />}

        <div className={k.lines}>
          {location && (
            <span className={k.line} data-muted={cancelled ? "" : undefined}>
              <Icon.pin size={14} />
              <span>{location}</span>
            </span>
          )}
          {video && (
            <span className={k.line} data-muted={cancelled ? "" : undefined}>
              <Icon.video size={14} />
              <span>{video}</span>
            </span>
          )}
          {people.length > 0 && (
            <span className={k.line} data-muted={cancelled ? "" : undefined}>
              <Icon.user size={14} />
              <span>{people.join(", ")}</span>
            </span>
          )}
          {!cancelled && (
            <span className={k.line}>
              <Icon.bell size={14} />
              <span>{reminder}</span>
            </span>
          )}
        </div>

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={view}>
          <Stack gap={12}>
            {view === "failed" && (
              <Notice tone="bad">
                <b>Could not add it to {calendarName}.</b> {note ?? `${calendar.name} did not respond. Nothing was changed.`}
              </Notice>
            )}
            {open && (
              <Actions split>
                <Button disabled={phase === "adding"} onClick={onDismiss}>
                  Not now
                </Button>
                <Button kind="primary" loading={phase === "adding"} onClick={add}>
                  {view === "failed" ? "Try again" : "Add to calendar"}
                </Button>
              </Actions>
            )}
            {phase === "added" && (
              <Notice tone="good">
                <b>Added to {calendarName}.</b> {note ?? `You get a reminder ${reminder}.`}
              </Notice>
            )}
            {phase === "conflict" && (
              <>
                <Notice tone="bad">
                  <b>Overlaps with {clashWith.title}.</b> {note ?? `${clock(suggestedStart)} is free if you want to move it.`}
                </Notice>
                <Actions split>
                  <Button onClick={onKeepBoth}>Keep both</Button>
                  <Button kind="primary" onClick={() => onMove?.(suggestedStart)}>
                    Move to {clock(suggestedStart)}
                  </Button>
                </Actions>
              </>
            )}
            {phase === "moved" && (
              <Notice tone="warn">
                <b>
                  Moved from {clock(movedFrom)} to {clock(start)}.
                </b>{" "}
                {note ?? "Everyone on the invite got the update."}
              </Notice>
            )}
            {cancelled && (
              <Notice icon={<Icon.x size={14} />}>
                <b>Removed from {calendarName}.</b> {note ?? "Everyone on the invite was told."}
              </Notice>
            )}
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Routine                                                                   */
/* ------------------------------------------------------------------------ */

const RUNS: ("ok" | "fail" | "skip")[] = ["ok", "ok", "ok", "skip", "ok", "ok", "ok", "ok", "skip", "ok", "ok", "ok", "ok", "ok"];

function Routine({
  status = "active",
  layout = "card",
  title = "Check the Aero headphones price",
  schedule = "Every day at 09:00",
  scheduleShort = "Daily 09:00",
  description = "Tells you when the price drops",
  nextRun = "Tomorrow, 09:00",
  lastRun = "Today, 09:00",
  lastResult = "no change",
  runs,
  error = "Cartwell asked to sign in again.",
  fixLabel = "Sign in again",
  note,
  onToggle,
  onRunNow,
  onFix,
  onEnable,
  onDismiss,
  onStatusChange,
  className,
}: Omit<RoutineProps, "variant">) {
  const [phase, setPhase] = useSynced<RoutineStatus>(status, onStatusChange);
  const on = phase === "active" || phase === "running" || phase === "failed";
  const history = runs ?? (phase === "failed" ? [...RUNS.slice(1), "fail" as const] : RUNS);

  const toggle = (next: boolean) => {
    if (!onToggle) return warnNoHandler("ScheduleCard routine", "onToggle");
    onToggle(next);
    setPhase(next ? "active" : "paused");
  };
  const enable = () => {
    if (!onEnable) return warnNoHandler("ScheduleCard routine", "onEnable");
    onEnable();
    setPhase("active");
  };
  const runNow = async () => {
    if (!onRunNow) return warnNoHandler("ScheduleCard routine", "onRunNow");
    setPhase("running");
    await Promise.all([onRunNow(), wait(600)]);
    setPhase("active");
  };

  if (layout === "inline") {
    const caption = phase === "paused" ? "Paused" : phase === "failed" ? "Last run failed" : phase === "proposed" ? "Suggested" : scheduleShort;
    return (
      <Card label={`Routine: ${title}`} className={`${k.inline} ${className ?? ""}`} data-layout="inline" data-variant="routine" data-status={phase}>
        <IconTile icon="repeat" />
        <span className={k.inlineText}>
          <span>{title}</span>
          <span data-tone={phase === "failed" ? "bad" : undefined}>
            {phase === "running" ? (
              <span className={k.running}>
                <Spinner size={11} />
                Running
              </span>
            ) : (
              caption
            )}
          </span>
        </span>
        <Crossfade k={phase === "proposed" ? "offer" : "switch"} align="end">
          {phase === "proposed" ? (
            <Button kind="primary" className={k.compact} onClick={enable}>
              Turn on
            </Button>
          ) : (
            <Switch checked={on} onChange={toggle} disabled={phase === "running"} label={title} />
          )}
        </Crossfade>
      </Card>
    );
  }

  return (
    <Card
      label={`Routine: ${title}`}
      busy={phase === "running"}
      announce={phase === "running" ? "Running" : phase === "paused" ? "Paused" : phase === "failed" ? "Last run failed" : undefined}
      className={className}
      data-variant="routine"
      data-status={phase}
    >
      <AutoHeight>
        <div className={k.head}>
          <IconTile icon="repeat" size="lg" />
          <span className={k.headText}>
            <span className={k.headName}>{title}</span>
            <span className={k.headSub}>{schedule}</span>
          </span>
          <Crossfade k={phase === "proposed" ? "offer" : phase === "running" ? "running" : "switch"} align="end" className={k.headEnd}>
            {phase === "proposed" ? (
              <Pill>Suggested</Pill>
            ) : phase === "running" ? (
              <Pill icon={<Spinner size={11} />}>Running</Pill>
            ) : (
              <Switch checked={on} onChange={toggle} label={title} />
            )}
          </Crossfade>
        </div>

        <Rows
          rows={[
            { label: "Next run", value: phase === "paused" ? "Paused" : phase === "running" ? "Now" : nextRun },
            {
              label: "Last run",
              value:
                phase === "proposed" ? (
                  "Never"
                ) : phase === "failed" ? (
                  <span className={k.bad}>{lastRun}, failed</span>
                ) : (
                  `${lastRun}, ${lastResult}`
                ),
            },
          ]}
        />

        {phase !== "proposed" && (
          <div>
            <div className={k.history} role="img" aria-label={`Last ${history.length} runs, ${history.filter((r) => r === "fail").length} failed`}>
              {history.map((r, i) => (
                <span key={i} className={k.run} data-ok={r === "ok" ? "" : undefined} data-fail={r === "fail" ? "" : undefined} data-skip={r === "skip" ? "" : undefined} />
              ))}
            </div>
            <div className={k.historyLabel}>
              <span>{history.length} days ago</span>
              <span>Today</span>
            </div>
          </div>
        )}

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={phase === "active" || phase === "paused" || phase === "running" ? "foot" : phase}>
          <Stack gap={12}>
            {phase === "proposed" && (
              <>
                <Fine>{description}</Fine>
                <Actions split>
                  <Button onClick={onDismiss}>Not now</Button>
                  <Button kind="primary" onClick={enable}>
                    Turn on
                  </Button>
                </Actions>
              </>
            )}
            {phase === "failed" && (
              <>
                <Notice tone="bad">
                  <b>The last run did not finish.</b> {note ?? error}
                </Notice>
                <Actions split>
                  <Button onClick={runNow}>Run now</Button>
                  <Button kind="primary" onClick={onFix}>
                    {fixLabel}
                  </Button>
                </Actions>
              </>
            )}
            {(phase === "active" || phase === "paused" || phase === "running") && (
              <div className={k.foot}>
                <Fine>{phase === "paused" ? "Paused, nothing runs until you turn it on" : description}</Fine>
                <Button kind="quiet" icon={<Icon.play size={12} />} disabled={phase !== "active"} onClick={runNow}>
                  Run now
                </Button>
              </div>
            )}
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Entry                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * Schedule cards for an agent that manages time: a calendar event it wants
 * to add, moved or cancelled, and a routine it runs for you on repeat.
 * Actions only move the card on when you pass their handler.
 */
export function ScheduleCard(props: ScheduleCardProps) {
  switch (props.variant) {
    case "event": {
      const { variant: _v, ...rest } = props;
      return <Event {...rest} />;
    }
    case "routine": {
      const { variant: _v, ...rest } = props;
      return <Routine {...rest} />;
    }
  }
}

export type { Brand };
