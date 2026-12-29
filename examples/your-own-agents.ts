/* The rules without the shop. Give `decide` what your agent is about to do,
   and keep a record you can question later. */
import { decide, explain, Log, replay, type Action, type Rules } from "../src";

const rules: Rules = { spend: 50, spendPerDay: 120, promise: 0, reach: 1 };
const log = new Log();
const plans: [Action, string][] = [
  [{ by: "travel", job: "book", spends: 38 }, "Book the 9:15 train"],
  [{ by: "travel", job: "book", spends: 210 }, "Book two nights in Lyon"],
  [{ by: "mail", job: "send", reaches: 14 }, "Write to the whole choir"],
];

let spent = 0;
plans.forEach(([action, what], i) => {
  const id = `${i + 1}`, at = 540 + i, because = decide(action, rules, spent);
  log.add(at, { type: "proposed", id, action, what });
  if (because.length) { log.add(at, { type: "asked", id, because }); console.log(`${what}: ask first, because ${because.map(explain).join(" and ")}.`); }
  else { spent += action.spends ?? 0; log.add(at, { type: "acted", id }); console.log(`${what}: go ahead.`); }
});

const looser = replay(log.events, { ...rules, reach: 20 }).filter((v) => v.before !== v.after);
console.log(`With reach at 20, this would change: ${looser.map((v) => v.what).join(", ")}.`);
