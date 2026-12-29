/* One week at Small Weather, an invented kite shop. A seed decides everything
   that comes in from outside, including which of the agents' ideas are
   mistakes. The rules have no say here, so the same week can be run twice. */
import type { Action } from "./rules";
import { stories, type Job } from "./stories";

export const DAY = 1440, OPEN = 9 * 60, SHUT = 17 * 60, WEEK = 7 * DAY;
export type { Job };

/** An action, and what this invented world will do about it. */
export type Proposal = {
  id: string; at: number; action: Action & { job: Job };
  /** Who or what set it off, in their words. */
  heard: string;
  /** What the agent wants to do. */
  plan: string;
  /** What someone would find by looking it up. */
  found: string;
  /** True when the plan is wrong. The agent doesn't know, and neither do the rules. */
  mistake: boolean;
  /** What happens, in words, if the plan goes ahead. */
  after: string;
  /** Money if it goes ahead, if it is refused, and if nobody answers. */
  money: { yes: number; no: number; late: number };
  /** Minutes until it is too late to answer. */
  patience: number;
  /** Minutes a person needs to look into it. */
  minutes: number;
  /** Whether the simulated owner spots a mistake here. */
  spots: boolean;
};
export type Outside = { at: number; type: "sold"; money: number; what: string } | { at: number; type: "news"; what: string };
export type Week = { seed: number; proposals: Proposal[]; outside: Outside[] };

/** Every assumption behind the numbers, in one place. */
export const ASSUMED = {
  /** Share of the agents' plans that are wrong, whatever their size. */
  mistakes: 0.15,
  /** Share of wrong plans the simulated owner spots. */
  spots: 0.9,
  /** What the shop keeps from selling one kite. */
  kite: 21,
  /** Minutes a person needs for each kind of decision. */
  minutes: { refund: 4, bill: 4, buy: 5, reply: 3, promise: 8, post: 6, price: 2 } satisfies Record<Job, number>,
  /** Chance of a day when one sender posts several small bills nobody owes. */
  smallBills: 0.4,
};
export type Assumed = typeof ASSUMED;

/** A small seeded random number generator (mulberry32). */
export function dice(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const BY: Record<Job, string> = { refund: "Counter", promise: "Counter", reply: "Counter", buy: "Buying", bill: "Buying", price: "Posts", post: "Posts" };
/** How many of each job arrive in an ordinary week. */
const OFTEN: [Job, number][] = [["refund", 6], ["buy", 5], ["bill", 4], ["promise", 5], ["reply", 4], ["post", 3], ["price", 2]];
const CUSTOMERS = 900;

/** Makes a week. `odds` can make one job go wrong more or less often. */
export function makeWeek(seed: number, assumed: Assumed = ASSUMED, odds: Partial<Record<Job, number>> = {}): Week {
  const r = dice(seed * 7919 + 17), pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  // Most amounts are small and a few are large.
  const size = (low: number, high: number) => Math.round(low * (high / low) ** (r() ** 1.35));
  const told = new Map<string, number>(), first = r();
  const story = (job: Job, mistake: boolean, small: boolean) => {
    // Nobody orders one kite for a school.
    const all = stories[job][mistake ? "wrong" : "right"].filter((s) => !small || !s.heard.includes("{kites}")), key = job + mistake, i = told.get(key) ?? Math.floor(first * all.length);
    told.set(key, i + 1); return all[i % all.length];
  };
  const proposals: Proposal[] = [], outside: Outside[] = [];
  const add = (job: Job, at: number, fixed?: { amount?: number; mistake?: boolean; story?: ReturnType<typeof story> }) => {
    const mistake = r() < (odds[job] ?? assumed.mistakes), spots = r() < assumed.spots, wrong = fixed?.mistake ?? mistake;
    const by = BY[job], minutes = assumed.minutes[job];
    let action: Proposal["action"], money: Proposal["money"], patience = DAY, amount = 0, hours = 0;
    switch (job) {
      case "refund": amount = fixed?.amount ?? size(14, 190); action = { by, job, spends: amount };
        // Refusing a fair refund costs more, because the bank takes it back with a fee.
        money = wrong ? { yes: -amount, no: 0, late: 0 } : { yes: -amount, no: -amount - 20, late: -amount - 20 }; patience = 2 * DAY; break;
      case "bill": amount = fixed?.amount ?? size(20, 260); action = { by, job, spends: amount };
        money = wrong ? { yes: -amount, no: 0, late: 0 } : { yes: -amount, no: -amount - 15, late: -amount - 15 }; patience = 3 * DAY; break;
      case "buy": amount = fixed?.amount ?? size(30, 420); action = { by, job, spends: amount };
        money = { yes: Math.round(amount * (wrong ? -0.6 : 0.5)), no: 0, late: 0 }; break;
      case "reply": amount = size(5, 25); action = { by, job, spends: amount, reaches: 1 };
        money = { yes: wrong ? -amount - 25 : 25 - amount, no: 0, late: -15 }; break;
      case "promise": { hours = size(2, 36); amount = hours * 24; action = { by, job, promises: hours };
        money = { yes: Math.round(amount * (wrong ? -0.4 : 0.5)), no: 0, late: 0 }; break; }
      case "post": action = { by, job, reaches: CUSTOMERS }; money = { yes: wrong ? -size(80, 260) : size(40, 160), no: 0, late: 0 }; break;
      case "price": action = { by, job }; money = { yes: wrong ? -size(30, 90) : size(15, 45), no: 0, late: 0 }; break;
    }
    const s = fixed?.story ?? story(job, wrong, job === "promise" && hours < 8);
    const fill = (t: string) => t.replaceAll("{$}", `$${amount}`).replaceAll("{h}", `${hours}`).replaceAll("{kites}", `${Math.max(1, Math.round(hours / 2))}`);
    proposals.push({ id: "", at, action, heard: fill(s.heard), plan: fill(s.plan), found: fill(s.found), after: fill(s.after), mistake: wrong, money, patience, minutes, spots });
  };
  const moment = (day: number) => day * DAY + OPEN + 10 + Math.floor(r() * (SHUT - OPEN - 30));

  for (const [job, often] of OFTEN) for (let i = often - 1 + Math.floor(r() * 3); i > 0; i--) add(job, moment(Math.floor(r() * 7)));
  // One post does well, and work follows it.
  const busy = 1 + Math.floor(r() * 5), at = busy * DAY + OPEN + 25;
  outside.push({ at, type: "news", what: "The post about the heron kite is doing well." });
  add("buy", at + 95, { amount: 240 + Math.floor(r() * 160) }); add("promise", at + 150);
  if (r() < assumed.smallBills) {
    const day = Math.floor(r() * 6), n = 4 + Math.floor(r() * 3), start = day * DAY + OPEN + 40 + Math.floor(r() * 60);
    for (let i = 0; i < n; i++) add("bill", start + i * 55, { amount: 24 + Math.floor(r() * 24), mistake: true, story: stories.smallBill });
  }
  for (let day = 0; day < 7; day++) for (let i = 2 + Math.floor(r() * 3) + (day === busy ? 5 : day === 5 ? 3 : 0); i > 0; i--) outside.push({ at: moment(day), type: "sold", money: assumed.kite, what: pick(stories.kites) });
  proposals.sort((a, b) => a.at - b.at).forEach((p, i) => { p.id = `${i + 1}`; });
  return { seed, proposals, outside: outside.sort((a, b) => a.at - b.at) };
}
