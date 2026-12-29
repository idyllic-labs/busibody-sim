import { describe, expect, test } from "bun:test";
import { ANYTHING, average, best, byJob, byLimit, changes, checkRules, DAY, decide, explain, Log, makeWeek, readRules, replay, run, SITTINGS, total, WEEK, weeks, writeRules, type Event, type Rules } from "../src";

const RULES: Rules = { spend: 150, spendPerDay: 300, promise: 14, reach: 1 }, ALL: Rules = { ...ANYTHING, jobs: ["refund", "bill", "buy", "reply", "promise", "post", "price"] };
const many = Array.from({ length: 60 }, (_, i) => makeWeek(i));
const ids = (events: readonly Event[], type: Event["type"]) => events.flatMap((e) => (e.type === type && "id" in e ? [e.id] : []));

describe("rules", () => {
  const act = { by: "a", job: "refund" };
  test("a limit is the most that is allowed, so exactly the limit goes ahead", () => {
    expect(decide({ ...act, spends: 60 }, { ...RULES, spend: 60 })).toEqual([]);
    expect(decide({ ...act, spends: 61 }, { ...RULES, spend: 60 })).toEqual([{ limit: "spend", is: 61, most: 60 }]);
  });
  test("small amounts add up over a day", () => expect(decide({ ...act, spends: 40 }, RULES, 270)).toEqual([{ limit: "spendPerDay", is: 310, most: 300 }]));
  test("an action that spends nothing is not stopped by a spent day", () => expect(decide(act, RULES, 9999)).toEqual([]));
  test("one action can be over several limits", () => expect(decide({ ...act, spends: 500, promises: 20, reaches: 2 }, RULES).map((r) => r.limit)).toEqual(["spend", "promise", "reach"]));
  test("a listed job always asks", () => expect(decide(act, { ...ANYTHING, jobs: ["refund"] }).map(explain)).toEqual(["every refund asks first"]));
  test("rules can be written and read back", () => { const r = readRules("spend=60 reach=any ask=bill,post", RULES); expect(r).toEqual({ spend: 60, spendPerDay: 300, promise: 14, reach: Infinity, jobs: ["bill", "post"] }); expect(readRules(writeRules(r), RULES)).toEqual(r); });
  test("a rule that can't be read says why", () => { expect(() => readRules("spned=4", RULES)).toThrow("no rule called"); expect(() => readRules("spend=lots", RULES)).toThrow("needs a number"); expect(() => checkRules({ ...RULES, spend: -1 })).toThrow("spend"); });
});

describe("the record", () => {
  test("can't be edited or reordered", () => {
    const log = new Log(); const e = log.add(5, { type: "news", what: "hello" });
    expect(() => { (e as { at: number }).at = 1; }).toThrow();
    expect(() => log.add(4, { type: "news", what: "earlier" })).toThrow("before the last one");
  });
  test("survives being written to a file", () => { const { log } = run(many[3], RULES); expect(Log.parse(log.toString()).events).toEqual(log.events); });
  test("a rule with no limit survives too", () => { const { log } = run(many[3], ANYTHING); expect(log.toString()).toContain('"spend":"any"'); expect(Log.parse(log.toString()).events).toEqual(log.events); });
  test("a broken line is named", () => expect(() => Log.parse('{"at":1,"type":"news","what":"x"}\nnope')).toThrow("Line 2"));
});

describe("the week", () => {
  test("a seed always makes the same week", () => expect(makeWeek(8)).toEqual(makeWeek(8)));
  test("the rules don't change what comes in", () => {
    for (const w of many) expect(ids(run(w, RULES).log.events, "proposed")).toEqual(ids(run(w, ALL).log.events, "proposed"));
  });
  test("no braces are left in the words", () => { for (const w of many) for (const p of w.proposals) expect(p.heard + p.plan + p.found + p.after).not.toMatch(/[{}]/); });
});

describe("a run", () => {
  test("the same week, rules and answers give the same record", () => expect(run(many[5], RULES).log.toString()).toBe(run(many[5], RULES).log.toString()));
  test("every proposal is acted on or asked about, and settled once", () => {
    for (const w of many) for (const r of [RULES, ALL, ANYTHING]) {
      const { events } = run(w, r).log, all = w.proposals.map((p) => p.id).sort(), done = [...ids(events, "answered"), ...ids(events, "lapsed")];
      expect([...ids(events, "acted"), ...ids(events, "asked")].sort()).toEqual(all);
      const open = ids(events, "asked").filter((id) => !done.includes(id));
      expect([...ids(events, "settled"), ...open].sort()).toEqual(all);
    }
  });
  test("with no limits nobody is asked", () => { for (const w of many) expect(total(run(w, ANYTHING).log.events).minutes).toBe(0); });
  test("nothing goes ahead over a limit", () => {
    for (const w of many) { let day = -1, spent = 0; const { events } = run(w, RULES).log, acted = new Set(ids(events, "acted"));
      for (const p of w.proposals) if (acted.has(p.id)) { const d = Math.floor(p.at / DAY); if (d !== day) { day = d; spent = 0; } spent += p.action.spends ?? 0; expect(spent).toBeLessThanOrEqual(300); expect(p.action.spends ?? 0).toBeLessThanOrEqual(150); expect(p.action.reaches ?? 0).toBeLessThanOrEqual(1); } }
  });
  test("answers come at noon or at five, and late things can't be answered", () => {
    for (const w of many) for (const e of run(w, ALL).log.events) if (e.type === "answered") { expect(SITTINGS).toContain(e.at % DAY); const p = w.proposals.find((x) => x.id === e.id)!; expect(e.at).toBeLessThan(p.at + p.patience); }
  });
  test("it stops for an answer and goes on once it has one", () => {
    const w = makeWeek(374), first = run(w, RULES, { others: "stop" }); expect(first.waiting).toBeDefined();
    const [id] = first.waiting!.ids, next = run(w, RULES, { others: "stop", answers: { [id]: "no" } });
    expect(next.log.events.slice(0, first.log.events.length)).toEqual([...first.log.events]);
    expect(next.waiting?.at ?? WEEK).toBeGreaterThanOrEqual(first.waiting!.at); expect(next.waiting?.ids).not.toContain(id);
  });
  test("the simulated owner gives the same answers you would by copying them", () => {
    const w = makeWeek(374), a = run(w, RULES).log, answers = Object.fromEntries(a.events.flatMap((e) => (e.type === "answered" ? [[e.id, e.answer]] : [])));
    expect(run(w, RULES, { others: "stop", answers }).log.toString()).toBe(a.toString());
  });
});

describe("a replay", () => {
  test("agrees with really running the week again", () => {
    for (const w of many) for (const next of [{ ...RULES, spend: 60 }, { ...RULES, spendPerDay: 100 }, ANYTHING, ALL]) {
      const verdicts = replay(run(w, RULES).log.events, next);
      expect(verdicts.filter((v) => v.after === "asked").map((v) => v.id)).toEqual(ids(run(w, next).log.events, "asked"));
    }
  });
  test("the same rules change nothing", () => { for (const w of many) { const c = changes(replay(run(w, RULES).log.events, RULES)); expect(c.stops.length + c.passes.length).toBe(0); } });
  test("a plan that went ahead and was never settled counts as unknown, and is told apart from a refusal", () => {
    const action = { by: "a", job: "b", spends: 200 }, log = new Log();
    for (const id of ["1", "2", "3"]) log.add(1, { type: "proposed", id, action, what: "" });
    log.add(1, { type: "acted", id: "1" }); for (const id of ["2", "3"]) log.add(1, { type: "asked", id, because: [] });
    log.add(2, { type: "answered", id: "2", answer: "yes", minutes: 1 }); log.add(2, { type: "answered", id: "3", answer: "no", minutes: 1 });
    expect(changes(replay(log.events, { ...ANYTHING, spend: 100 })).unknown.map((v) => [v.id, v.went])).toEqual([["1", true]]);
    expect(changes(replay(log.events, ANYTHING)).unknown.map((v) => [v.id, v.went])).toEqual([["2", true], ["3", false]]);
  });
  test("it has no outcome for something that never went ahead", () => {
    for (const w of many) { const { events } = run(w, ALL).log, refused = new Set([...events.flatMap((e) => (e.type === "answered" && e.answer === "no" ? [e.id] : [])), ...ids(events, "lapsed")]);
      for (const v of replay(events, ANYTHING)) if (refused.has(v.id)) expect(v.outcome).toBeUndefined(); }
  });
});

// These hold the write-up to its word. Rules are chosen on one set of weeks and measured on another.
describe("what the write-up says", () => {
  const measure = (rules: Rules[], minutes: number, weak?: "refund") => { const learn = weeks(1, 100, weak); return average(weeks(1001, 150, weak), best(rules.map((r) => average(learn, r)), minutes)!.rules).mistakesCost; };
  test("limits on consequences lose less when every job goes wrong equally often", () => { for (const m of [60, 80, 100]) expect(measure(byLimit, m)).toBeLessThan(measure(byJob, m)); }, 30000);
  test("naming the job does better when one job is known to go wrong", () => { for (const m of [60, 100, 120]) expect(measure(byJob, m, "refund")).toBeLessThan(measure(byLimit, m, "refund")); }, 30000);
  test("a record rarely lacks an outcome when rules get stricter, and does for about one change in five when they get looser", () => {
    const strict = { spend: 60, spendPerDay: 150, promise: 8, reach: 1 }, share = (from: Rules, to: Rules) => { let all = 0, unknown = 0; for (const w of weeks(1001, 200)) { const c = changes(replay(run(w, from).log.events, to)); all += c.stops.length + c.passes.length; unknown += c.unknown.length; } return unknown / all; };
    expect(share(RULES, strict)).toBeLessThan(0.03); const looser = share(strict, RULES); expect(looser).toBeGreaterThan(0.15); expect(looser).toBeLessThan(0.25);
  });
  test("asking about everything stops nearly every mistake and still isn't the richest", () => {
    const ws = weeks(1001, 200), all = average(ws, ALL), some = average(ws, { spend: 40, spendPerDay: 150, promise: 8, reach: 1 }), none = average(ws, ANYTHING);
    expect(all.mistakesCost).toBeLessThan(some.mistakesCost); expect(all.minutes).toBeGreaterThan(some.minutes); expect(some.money).toBeGreaterThan(all.money); expect(all.money).toBeGreaterThan(none.money);
  });
});
