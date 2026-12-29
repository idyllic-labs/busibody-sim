/* The same rules over many weeks, to compare two ways of writing them. */
import type { Rules } from "./rules";
import { run, total, type Total } from "./shop";
import { ASSUMED, makeWeek, type Job, type Week } from "./week";

export const JOBS: Job[] = ["refund", "bill", "buy", "reply", "promise", "post", "price"];
export const ANYTHING: Rules = { spend: Infinity, spendPerDay: Infinity, promise: Infinity, reach: Infinity };

/** Every way to choose which jobs must ask. There are 128. */
export const byJob: Rules[] = Array.from({ length: 2 ** JOBS.length }, (_, m) => ({ ...ANYTHING, jobs: JOBS.filter((_, i) => (m >> i) & 1) }));
/** 128 ways to set limits on money, promises and messages. */
export const byLimit: Rules[] = [20, 40, 60, 80, 100, 150, 220, Infinity].flatMap((spend) => [4, 8, 14, Infinity].flatMap((promise) => [150, Infinity].flatMap((spendPerDay) => [1, Infinity].map((reach) => ({ spend, spendPerDay, promise, reach })))));

export type Point = { rules: Rules } & Pick<Total, "money" | "minutes" | "mistakesCost" | "late">;
/** The average week under some rules. */
export function average(weeks: readonly Week[], rules: Rules): Point {
  const p: Point = { rules, money: 0, minutes: 0, mistakesCost: 0, late: 0 };
  for (const w of weeks) { const t = total(run(w, rules).log.events); for (const k of ["money", "minutes", "mistakesCost", "late"] as const) p[k] += t[k] / weeks.length; }
  return p;
}
/** The rules that lose least for the time they ask of you. */
export function best(points: readonly Point[], minutes: number): Point | undefined {
  return points.reduce<Point | undefined>((a, p) => (p.minutes <= minutes && (!a || p.mistakesCost < a.mistakesCost) ? p : a), undefined);
}
/** Weeks in which one job goes wrong half the time and the others rarely do. */
export function weeks(from: number, count: number, weak?: Job): Week[] {
  const odds = weak && Object.fromEntries(JOBS.map((j) => [j, j === weak ? 0.5 : 0.05]));
  return Array.from({ length: count }, (_, i) => makeWeek(from + i, ASSUMED, odds));
}
