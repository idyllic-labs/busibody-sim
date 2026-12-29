import { makeWeek, run, total, type Rules } from "../src";

const week = makeWeek(374);
const loose: Rules = { spend: 150, spendPerDay: 300, promise: 14, reach: 1 };

for (const rules of [loose, { ...loose, spendPerDay: 100 }]) {
  const { money, minutes, mistakes } = total(run(week, rules).log.events);
  console.log(`$${rules.spendPerDay} a day: kept $${money}, ${minutes} minutes of your time, ${mistakes} mistakes`);
}
