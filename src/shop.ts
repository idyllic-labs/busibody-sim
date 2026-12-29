/* The shop running for a week. Agents act inside the rules, everything else
   waits for the person, and each step goes into the record. */
import { Log, type Answer, type Event, type Happened } from "./record";
import { decide, type Rules } from "./rules";
import { DAY, WEEK, type Proposal, type Week } from "./week";

/** The person looks at the queue at noon and at five. */
export const SITTINGS = [12 * 60, 17 * 60];
/** Minutes it takes to sit down, and the most they will spend each time. */
export const SIT_DOWN = 5, LONGEST = 20;

export type Options = {
  /** Answers already given, by proposal. */
  answers?: Readonly<Record<string, Answer>>;
  /** "owner" answers everything else for you. "stop" halts there and waits. */
  others?: "owner" | "stop";
};
export type Run = {
  log: Log;
  /** Set when the run has halted. These need an answer before it can go on. */
  waiting?: { at: number; ids: string[] };
};

/** The simulated owner refuses a mistake if they spot it, and allows the rest. */
export const owner = (p: Proposal): Answer => (p.mistake && p.spots ? "no" : "yes");

/** Runs a week. The same week, rules and answers always give the same record. */
export function run(week: Week, rules: Rules, { answers = {}, others = "owner" }: Options = {}): Run {
  const log = new Log(), queue: Proposal[] = [], later: { at: number; e: Happened }[] = [];
  let today = -1, spent = 0;
  log.add(0, { type: "rules", rules });

  const soon = (at: number, e: Happened) => { const i = later.findIndex((x) => x.at > at); later.splice(i < 0 ? later.length : i, 0, { at, e }); };
  const settle = (p: Proposal, at: number, how: "yes" | "no" | "late") => {
    // A mistake comes to light the next day. Anything else is known at once.
    const bad = how === "yes" && p.mistake;
    soon(bad ? Math.min(at + DAY, WEEK) : at, { type: "settled", id: p.id, money: p.money[how], mistake: bad, what: how === "yes" ? p.after : how === "no" ? (p.mistake ? "Stopped in time" : "Turned down") : "Nobody answered in time" });
  };
  /** Moves the record forward to a moment, writing down what falls due on the way. */
  const until = (at: number) => {
    for (;;) {
      const lapse = queue.reduce<Proposal | undefined>((a, p) => (p.at + p.patience <= at && (!a || p.at + p.patience < a.at + a.patience) ? p : a), undefined);
      const due = later[0]?.at <= at ? later[0] : undefined;
      if (lapse && (!due || lapse.at + lapse.patience < due.at)) {
        queue.splice(queue.indexOf(lapse), 1);
        log.add(lapse.at + lapse.patience, { type: "lapsed", id: lapse.id });
        settle(lapse, lapse.at + lapse.patience, "late");
      } else if (due) { later.shift(); log.add(due.at, due.e); } else return;
    }
  };

  const steps: { at: number; p?: Proposal; e?: Happened }[] = [
    ...week.outside.map(({ at, ...e }) => ({ at, e })), ...week.proposals.map((p) => ({ at: p.at, p })),
    ...Array.from({ length: 7 }, (_, d) => SITTINGS.map((m) => ({ at: d * DAY + m }))).flat(),
  ].sort((a, b) => a.at - b.at);

  for (const step of steps) {
    until(step.at);
    const { at, p, e } = step;
    if (e) log.add(at, e);
    else if (p) {
      const day = Math.floor(at / DAY);
      if (day !== today) { today = day; spent = 0; }
      log.add(at, { type: "proposed", id: p.id, action: p.action, what: p.plan });
      const because = decide(p.action, rules, spent);
      if (because.length) { log.add(at, { type: "asked", id: p.id, because }); queue.push(p); }
      else { spent += p.action.spends ?? 0; log.add(at, { type: "acted", id: p.id }); settle(p, at, "yes"); }
    } else if (queue.length) {
      const seen: Proposal[] = []; let used = SIT_DOWN;
      for (const q of queue) { if (seen.length && used + q.minutes > LONGEST) break; used += q.minutes; seen.push(q); }
      const open = others === "stop" ? seen.filter((q) => !answers[q.id]) : [];
      if (open.length) return { log, waiting: { at, ids: open.map((q) => q.id) } };
      seen.forEach((q, i) => {
        const answer = answers[q.id] ?? owner(q);
        queue.splice(queue.indexOf(q), 1);
        log.add(at, { type: "answered", id: q.id, answer, minutes: q.minutes + (i ? 0 : SIT_DOWN) });
        settle(q, at, answer);
      });
    }
  }
  until(WEEK);
  return { log };
}

export type Total = {
  /** What the shop kept, before rent. */
  money: number;
  /** Minutes the person spent answering. */
  minutes: number;
  /** Things that stopped and waited. */
  asked: number;
  /** Mistakes that went through, and the money they cost. */
  mistakes: number; mistakesCost: number;
  /** Things nobody answered in time. */
  late: number;
};
/** Adds up a record. Nothing is counted anywhere else. */
export function total(events: readonly Event[]): Total {
  const t: Total = { money: 0, minutes: 0, asked: 0, mistakes: 0, mistakesCost: 0, late: 0 };
  for (const e of events) {
    if (e.type === "sold") t.money += e.money;
    else if (e.type === "settled") { t.money += e.money; if (e.mistake) { t.mistakes++; t.mistakesCost -= e.money; } }
    else if (e.type === "answered") t.minutes += e.minutes;
    else if (e.type === "asked") t.asked++;
    else if (e.type === "lapsed") t.late++;
  }
  return t;
}
