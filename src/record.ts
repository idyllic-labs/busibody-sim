/* The record. Events are added at the end and never changed. Everything the
   shop knows about itself is worked out by reading them in order. */
import type { Action, Reason, Rules } from "./rules";

export type Answer = "yes" | "no";
export type Happened =
  /** The rules in force from here on. */
  | { type: "rules"; rules: Rules }
  | { type: "sold"; money: number; what: string }
  | { type: "news"; what: string }
  /** An agent wants to do something. */
  | { type: "proposed"; id: string; action: Action; what: string }
  /** It was inside the rules, so the agent did it. */
  | { type: "acted"; id: string }
  /** It was outside them, so it waits for the person. */
  | { type: "asked"; id: string; because: Reason[] }
  | { type: "answered"; id: string; answer: Answer; minutes: number }
  /** Nobody answered in time. */
  | { type: "lapsed"; id: string }
  /** How it turned out, once anyone could know. */
  | { type: "settled"; id: string; money: number; mistake: boolean; what: string };
/** `n` is its place in the record and `at` the minute of the week. */
export type Event = Happened & { n: number; at: number };

/** JSON has no word for infinity, so a rule without a limit is written "any". */
const written = (_: string, v: unknown) => (v === Infinity ? "any" : v);
const limits = (r: Rules) => Object.fromEntries(Object.entries(r).map(([k, v]: [string, unknown]) => [k, v === "any" ? Infinity : v])) as Rules;

/** An append-only list. There is no way to edit or remove an event. */
export class Log {
  #events: Event[] = [];
  constructor(events: Iterable<Event> = []) { for (const { n: _, at, ...e } of events) this.add(at, e as Happened); }
  add(at: number, e: Happened): Event {
    const last = this.#events.at(-1);
    if (last && at < last.at) throw new Error(`An event can't be added before the last one. Event ${last.n} happened at minute ${last.at}, and this one says ${at}.`);
    const event = Object.freeze({ n: this.#events.length + 1, at, ...e });
    this.#events.push(event);
    return event;
  }
  get events(): readonly Event[] { return this.#events; }
  /** One event on each line, ready for a file. */
  toString() { return this.#events.map((e) => JSON.stringify(e, written)).join("\n"); }
  /** Reads what `toString` wrote. Says which line is wrong if one is. */
  static parse(text: string): Log {
    const log = new Log();
    text.split("\n").forEach((line, i) => {
      if (!line.trim()) return;
      let e: Event;
      try { e = JSON.parse(line); } catch { throw new Error(`Line ${i + 1} is not JSON.`); }
      if (typeof e?.at !== "number" || typeof e.type !== "string") throw new Error(`Line ${i + 1} needs an "at" and a "type".`);
      const { n: _, at, ...rest } = e;
      log.add(at, (rest.type === "rules" ? { ...rest, rules: limits(rest.rules) } : rest) as Happened);
    });
    return log;
  }
}
