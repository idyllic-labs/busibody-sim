/* Compares rules about jobs with rules about consequences. Each kind has 128
   settings. The best one for a given amount of time is chosen on 200 weeks
   and then measured on 200 others, so it can't win by luck. */
import { ANYTHING, average, best, byJob, byLimit, changes, JOBS, replay, run, weeks, writeRules, type Job, type Rules } from "../src";

const ways: [string, Rules[]][] = [["by job", byJob], ["by consequence", byLimit]];
const label = (r: Rules) => (r.jobs ? `ask about ${r.jobs.join(", ") || "nothing"}` : writeRules(r));
for (const weak of [undefined, "refund", "promise"] as (Job | undefined)[]) {
  console.log(weak ? `\nA ${weak} goes wrong half the time, anything else one time in twenty` : "\nEvery job goes wrong equally often");
  const learn = weeks(1, 200, weak), test = weeks(1001, 200, weak);
  const points = ways.map(([, rules]) => rules.map((r) => average(learn, r)));
  for (const minutes of [40, 60, 80, 100, 120]) for (const [i, [name]] of ways.entries()) {
    const chosen = best(points[i], minutes)!, t = average(test, chosen.rules);
    console.log(`  up to ${`${minutes}`.padStart(3)} min  ${name.padEnd(14)}  mistakes cost $${t.mistakesCost.toFixed(0).padStart(3)}  time ${t.minutes.toFixed(0).padStart(3)} min  kept $${t.money.toFixed(0).padStart(4)}  ${label(chosen.rules)}`);
  }
}

console.log("\nHow much to ask, over the same 200 weeks");
const every: Rules = { ...ANYTHING, jobs: JOBS }, some: Rules = { spend: 40, spendPerDay: 150, promise: 8, reach: 1 };
for (const [name, rules] of [["nothing", ANYTHING], ["what matters", some], ["everything", every]] as [string, Rules][]) {
  const t = average(weeks(1001, 200), rules);
  console.log(`  ${name.padEnd(13)} mistakes cost $${t.mistakesCost.toFixed(0).padStart(3)}  time ${t.minutes.toFixed(0).padStart(3)} min  kept $${t.money.toFixed(0).padStart(4)}  answered too late ${t.late.toFixed(1)}`);
}

// Rules written one way, replayed over records made under another.
const strict: Rules = { spend: 60, spendPerDay: 150, promise: 8, reach: 1 }, loose: Rules = { spend: 150, spendPerDay: 300, promise: 14, reach: 1 };
console.log("\nWhat a record can answer, over 200 weeks");
for (const [name, a, b] of [["made stricter", loose, strict], ["made looser", strict, loose]] as [string, Rules, Rules][]) {
  let changed = 0, unknown = 0;
  for (const w of weeks(1001, 200)) { const c = changes(replay(run(w, a).log.events, b)); changed += c.stops.length + c.passes.length; unknown += c.unknown.length; }
  console.log(`  ${name.padEnd(13)} ${(changed / 200).toFixed(1)} decisions change in a week, ${(100 * unknown / changed).toFixed(0)}% of them with no known outcome`);
}
