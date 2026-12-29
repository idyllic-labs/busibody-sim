/* What an agent may do without asking. A rule looks at what an action would
   cause, and never at which job it belongs to unless you list the job. */

/** What an action would cause if nobody stopped it. */
export type Effect = {
  /** Dollars that leave the shop. */
  spends?: number;
  /** Hours of work somebody will be owed. */
  promises?: number;
  /** People who will read it. A sent message can't be taken back. */
  reaches?: number;
};
export type Action = Effect & {
  /** The agent that wants to do it. */
  by: string;
  /** The kind of job, such as "refund". */
  job: string;
};
export type Rules = {
  /** Dollars one action may spend. */
  spend: number;
  /** Dollars all agents together may spend in a day without asking. */
  spendPerDay: number;
  /** Hours of work one action may promise. */
  promise: number;
  /** People one message may reach. */
  reach: number;
  /** Jobs that always ask, whatever they would cause. */
  jobs?: readonly string[];
};
/** The limit that stopped an action, with the two numbers it compared. */
export type Reason = { limit: "spend" | "spendPerDay" | "promise" | "reach"; is: number; most: number } | { limit: "job"; job: string };

/** Every reason to ask first. An empty list means the agent may go ahead.
    `spentToday` is what agents have already spent today without asking. */
export function decide(a: Action, rules: Rules, spentToday = 0): Reason[] {
  const why: Reason[] = [];
  const over = (limit: "spend" | "spendPerDay" | "promise" | "reach", is: number, most: number) => { if (is > most) why.push({ limit, is, most }); };
  const spends = a.spends ?? 0;
  if (spends > rules.spend) over("spend", spends, rules.spend);
  else if (spends > 0) over("spendPerDay", spentToday + spends, rules.spendPerDay);
  over("promise", a.promises ?? 0, rules.promise);
  over("reach", a.reaches ?? 0, rules.reach);
  if (rules.jobs?.includes(a.job)) why.push({ limit: "job", job: a.job });
  return why;
}

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`;
/** A reason in words. */
export function explain(r: Reason): string {
  switch (r.limit) {
    case "spend": return `${dollars(r.is)} is more than ${dollars(r.most)}`;
    case "spendPerDay": return `it would bring today to ${dollars(r.is)}, over ${dollars(r.most)}`;
    case "promise": return `it promises ${r.is} hours of work, more than ${r.most}`;
    case "reach": return `it goes to ${r.is.toLocaleString("en-US")} people`;
    case "job": return `every ${r.job} asks first`;
  }
}

/** Throws if a rule is missing or is not a number of zero or more. */
export function checkRules(r: Rules): Rules {
  for (const k of ["spend", "spendPerDay", "promise", "reach"] as const)
    if (typeof r[k] !== "number" || Number.isNaN(r[k]) || r[k] < 0) throw new Error(`The rule "${k}" has to be a number, zero or more. It is ${JSON.stringify(r[k])}.`);
  return r;
}

const NAMES = { spend: "spend", day: "spendPerDay", promise: "promise", reach: "reach" } as const;
/** Reads rules written as "spend=60 day=150 promise=8 reach=1 ask=refund,bill".
    Anything left out keeps its value from `base`. "any" means no limit. */
export function readRules(text: string, base: Rules): Rules {
  const out: Rules = { ...base };
  for (const part of text.trim().split(/\s+/).filter(Boolean)) {
    const [name, value] = part.split("=");
    if (name === "ask") { out.jobs = value ? value.split(",").filter(Boolean) : []; continue; }
    if (!(name in NAMES)) throw new Error(`There is no rule called "${name}". The rules are spend, day, promise, reach and ask.`);
    const n = value === "any" ? Infinity : value ? Number(value) : NaN;
    if (Number.isNaN(n)) throw new Error(`"${part}" needs a number, or "any" for no limit.`);
    out[NAMES[name as keyof typeof NAMES]] = n;
  }
  return checkRules(out);
}
/** Writes rules in the form that `readRules` reads. */
export const writeRules = (r: Rules) => [...Object.entries(NAMES).map(([k, f]) => `${k}=${r[f] === Infinity ? "any" : r[f]}`), ...(r.jobs?.length ? [`ask=${r.jobs.join(",")}`] : [])].join(" ");
