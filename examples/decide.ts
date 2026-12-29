import { decide, explain, type Rules } from "../src";

const rules: Rules = { spend: 50, spendPerDay: 120, promise: 0, reach: 1 };

for (const spends of [38, 210]) {
  const reasons = decide({ by: "travel", job: "book", spends }, rules);
  console.log(`$${spends}: ${reasons.length ? `ask first, because ${reasons.map(explain).join(" and ")}` : "go ahead"}`);
}
