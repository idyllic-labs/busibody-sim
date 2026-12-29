/* Asking an old record a new question: what would these rules have stopped?
   It reads only the record, so it works on any log with the same events. */
import type { Event } from "./record";
import { decide, type Action, type Reason, type Rules } from "./rules";

export type Verdict = {
  id: string; at: number; action: Action; what: string;
  /** What happened at the time, and what the new rules would do. */
  before: "acted" | "asked"; after: "acted" | "asked";
  because: Reason[];
  /** Whether it went ahead at the time, by itself or because you said yes. */
  went: boolean;
  /** How it ended. Missing when it never went ahead, which no record can know,
      and when it did and no "settled" event says what followed. */
  outcome?: { money: number; mistake: boolean; what: string };
};

/** Applies new rules to every proposal in a record, in order. */
export function replay(events: readonly Event[], rules: Rules): Verdict[] {
  const acted = new Set<string>(), asked = new Set<string>(), went = new Set<string>(), settled = new Map<string, Extract<Event, { type: "settled" }>>();
  for (const e of events) {
    if (e.type === "acted") { acted.add(e.id); went.add(e.id); }
    else if (e.type === "asked") asked.add(e.id);
    else if (e.type === "answered" && e.answer === "yes") went.add(e.id);
    else if (e.type === "settled") settled.set(e.id, e);
  }
  const out: Verdict[] = [];
  let today = -1, spent = 0;
  for (const e of events) {
    if (e.type !== "proposed" || (!acted.has(e.id) && !asked.has(e.id))) continue;
    const day = Math.floor(e.at / 1440);
    if (day !== today) { today = day; spent = 0; }
    const because = decide(e.action, rules, spent), s = went.has(e.id) ? settled.get(e.id) : undefined;
    if (!because.length) spent += e.action.spends ?? 0;
    out.push({ id: e.id, at: e.at, action: e.action, what: e.what, before: acted.has(e.id) ? "acted" : "asked", after: because.length ? "asked" : "acted", because, went: went.has(e.id), ...(s && { outcome: { money: s.money, mistake: s.mistake, what: s.what } }) });
  }
  return out;
}

/** The part of a replay that changed. `unknown` holds the changes for which
    the record has no outcome. */
export function changes(verdicts: readonly Verdict[]) {
  const stops = verdicts.filter((v) => v.before === "acted" && v.after === "asked"), passes = verdicts.filter((v) => v.before === "asked" && v.after === "acted");
  return { stops, passes, unknown: [...stops, ...passes].filter((v) => !v.outcome) };
}
