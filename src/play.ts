#!/usr/bin/env bun
/* The shop in a terminal. Runs a week, runs it again under other rules and
   prints what changed. With a file, it asks that record the same question. */
import { parseArgs } from "node:util";
import { changes, DAY, explain, Log, makeWeek, readRules, replay, run, total, writeRules, type Event, type Rules, type Total, type Week } from "./index";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (n: string) => (t: string) => (color ? `\x1b[${n}m${t}\x1b[0m` : t);
const quiet = paint("90"), good = paint("32"), bad = paint("31"), wait = paint("33"), bold = paint("1");
const when = (at: number) => { const m = Math.min(at, 7 * DAY - 1), h = m % DAY; return `${DAYS[Math.floor(m / DAY)]} ${`${Math.floor(h / 60)}`.padStart(2)}:${`${h % 60}`.padStart(2, "0")}`; };
const cash = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(n)}`, time = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
export const FIRST: Rules = { spend: 150, spendPerDay: 300, promise: 14, reach: 1 };

const HELP = `Busibody Sim. A small invented kite shop run by simulated agents.

  bun run play                              run a week, then run it again under stricter rules
  bun run play --week 12                    another week
  bun run play --rules "spend=60 day=150"   your rules for the first run
  bun run play --then "reach=any"           what to change for the second run
  bun run play --fast                       no pauses
  bun run play --jsonl > week.jsonl         write the record and nothing else
  bun run play week.jsonl --then "spend=40" ask a record what other rules would have done

Rules are spend, day, promise and reach, each a number or "any", and ask=refund,bill for jobs that always ask.`;

const OPEN_END = "It went ahead, and the record doesn't say how it ended.";

function line(e: Event, week: Week): string | undefined {
  const p = "id" in e ? week.proposals.find((x) => x.id === e.id) : undefined;
  switch (e.type) {
    case "news": return bold(e.what);
    case "acted": return `${p!.action.by.padEnd(8)} ${p!.plan}`;
    case "asked": return wait(`${p!.action.by.padEnd(8)} ${p!.plan} Waits, because ${e.because.map(explain).join(" and ")}.`);
    case "answered": return `${"You".padEnd(8)} ${e.answer === "yes" ? "Yes" : "No"} to: ${p!.plan} ${quiet(p!.found)}`;
    case "lapsed": return bad(`${"Nobody".padEnd(8)} answered in time: ${p!.plan}`);
    case "settled": return e.mistake ? bad(`${"Mistake".padEnd(8)} ${e.what}. ${cash(e.money)}`) : undefined;
    default: return undefined;
  }
}
const sums = (t: Total) => [cash(t.money), time(t.minutes), `${t.asked}`, `${t.mistakes}, costing ${cash(t.mistakesCost)}`, `${t.late}`];
function strip(events: readonly Event[]): string {
  const cells: string[][] = DAYS.map(() => []), wrong = new Set(events.flatMap((e) => (e.type === "settled" && e.mistake ? [e.id] : [])));
  const asked = new Set(events.flatMap((e) => (e.type === "asked" ? [e.id] : [])));
  for (const e of events) if (e.type === "proposed") cells[Math.floor(e.at / DAY)].push(wrong.has(e.id) ? bad("x") : asked.has(e.id) ? wait("?") : good("."));
  return cells.map((c) => c.join("") + " ".repeat(Math.max(0, 9 - c.length))).join("");
}

async function main() {
  const { values: o, positionals: [file] } = parseArgs({ allowPositionals: true, options: { week: { type: "string", default: "374" }, rules: { type: "string", default: "" }, then: { type: "string" }, fast: { type: "boolean" }, jsonl: { type: "boolean" }, help: { type: "boolean", short: "h" } } });
  if (o.help) return console.log(HELP);
  const first = readRules(o.rules, FIRST), second = readRules(o.then ?? "spend=100 day=100", first);

  if (file) {
    const { events } = Log.parse(await Bun.file(file).text().catch(() => { throw new Error(`There is no file called ${file}.`); }));
    const base = events.find((e) => e.type === "rules"), rules = readRules(o.then ?? "spend=100 day=100", base?.rules ?? first);
    const all = replay(events, rules), plans = events.filter((e) => e.type === "proposed").length, { stops, passes, unknown } = changes(all);
    console.log(`\n${all.length} ${all.length === 1 ? "proposal" : "proposals"}, read again with ${bold(writeRules(rules))}\n`);
    if (plans > all.length) console.log(bad(`${plans - all.length} of ${plans} plans were left out, because no "acted" or "asked" event says what happened to them.\n`));
    for (const v of stops) console.log(`${when(v.at)}  ${wait("would stop")}  ${v.what} ${quiet(v.outcome ? `It went ahead: ${v.outcome.what}, ${cash(v.outcome.money)}.` : OPEN_END)}`);
    for (const v of passes) console.log(`${when(v.at)}  ${good("would pass")}  ${v.what} ${quiet(v.outcome ? `It was approved: ${v.outcome.what}, ${cash(v.outcome.money)}.` : v.went ? OPEN_END : "It never went ahead, so the record can't say.")}`);
    return console.log(`\n${stops.length} more would stop and ${passes.length} would pass. ${unknown.length ? `For ${unknown.length} of them the record has no outcome.` : stops.length + passes.length ? "The record has an outcome for each of them." : ""}`);
  }

  const seed = Number(o.week); if (!Number.isInteger(seed) || seed < 0) throw new Error("--week has to be a whole number.");
  const week = makeWeek(seed), a = run(week, first).log, b = run(week, second).log;
  if (o.jsonl) return console.log(a.toString());
  const pause = o.fast || !process.stdout.isTTY ? 0 : 130;
  console.log(`\n${bold("Small Weather, a kite shop")}  ${quiet(`week ${seed}, ${writeRules(first)}`)}\n`);
  for (const e of a.events) { const text = line(e, week); if (!text) continue; console.log(`${quiet(when(e.at))}  ${text}`); if (pause) await Bun.sleep(pause); }

  console.log(`\n${bold("The same week again")}  ${quiet(writeRules(second))}\n`);
  console.log(`${" ".repeat(8)}${DAYS.map((d) => d.padEnd(9)).join("")}`);
  console.log(`First   ${strip(a.events)}\nAgain   ${strip(b.events)}`);
  console.log(quiet(`        . went ahead   ? waited for you   x a mistake got through\n`));
  const ta = sums(total(a.events)), tb = sums(total(b.events));
  ["The shop kept", "Your time", "Waited for you", "Mistakes", "Not answered"].forEach((n, i) => console.log(`${n.padEnd(16)}${ta[i].padEnd(20)}${ta[i] === tb[i] ? quiet(tb[i]) : tb[i]}`));
  const end = (log: Log, id: string) => log.events.find((e) => e.type === "settled" && e.id === id) as Extract<Event, { type: "settled" }>;
  const how = (log: Log, id: string) => (log.events.some((e) => e.type === "asked" && e.id === id) ? "waited" : "went ahead");
  const diff = week.proposals.filter((p) => how(a, p.id) !== how(b, p.id));
  console.log(`\n${diff.length ? "What changed" : "Nothing changed."}`);
  for (const p of diff) { const m = end(b, p.id).money - end(a, p.id).money; console.log(`  ${when(p.at)}  ${p.plan} ${how(b, p.id) === "waited" ? wait("Now waits.") : good("Now goes ahead.")} ${m ? (m > 0 ? good(`${cash(m)} better.`) : bad(`${cash(-m)} worse.`)) : quiet("Same result.")}`); }
  console.log("");
}
if (import.meta.main) main().catch((e: Error) => { console.error(e.message); process.exit(1); });
