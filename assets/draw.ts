/* Draws the pictures in the README from a real run, so their numbers are the
   ones the program gives.   bun assets/draw.ts */
import { FIRST } from "../src/play";
import { DAY, decide, makeWeek, run, total, type Event, type Rules } from "../src";

const INK = { ground: "#0f1012", panel: "#17181c", raised: "#262a35", mark: "#8a8f98", text: "#f1efe8", body: "#b4b8c1", blue: "#8fb8ff", pink: "#ffaab3", dark: "#121317" };
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace", SANS = "system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";
const safe = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (x: number, y: number, s: string, fill = INK.text, more = "") => `<text x="${x}" y="${y}" fill="${fill}" xml:space="preserve" ${more}>${safe(s)}</text>`;
const page = (w: number, h: number, font: string, size: number, title: string, about: string, body: string[]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="${font}" font-size="${size}" role="img"><title>${title}</title><desc>${about}</desc>\n<rect width="${w}" height="${h}" rx="18" fill="${INK.ground}"/>\n${body.join("\n")}\n</svg>\n`;
const save = (name: string, svg: string) => Bun.write(new URL(name, import.meta.url), svg);

const week = makeWeek(374), second: Rules = { ...FIRST, spend: 100, spendPerDay: 100 }, logs = [FIRST, second].map((r) => run(week, r).log.events), [a, b] = logs.map(total);
const about = `The first run kept $${a.money} and took ${a.minutes} minutes, with ${a.mistakes} mistakes. The second kept $${b.money} and took ${b.minutes} minutes, with ${b.mistakes}.`;

{ // The end of `bun run play`, line for line.
  const out = Bun.spawnSync(["bun", "src/play.ts", "--fast"], { cwd: new URL("..", import.meta.url).pathname }).stdout.toString();
  const all = out.slice(out.indexOf("The same week again")).trimEnd().split("\n"), lines = all.slice(0, all.findIndex((l) => l === "What changed") + 5);
  const color = (l: string) => {
    if (/^(First|Again) /.test(l)) return `<tspan fill="${INK.body}">${l.slice(0, 8)}</tspan>` + [...l.slice(8).trimEnd()].map((c) => `<tspan fill="${c === "x" ? INK.pink : c === "?" ? INK.blue : INK.mark}"${c === "x" || c === "?" ? ' font-weight="700"' : ""}>${c}</tspan>`).join("");
    if (l.startsWith("The same week") || l === "What changed") return `<tspan fill="${INK.text}" font-weight="700">${l.slice(0, 19)}</tspan><tspan fill="${INK.mark}">${l.slice(19)}</tspan>`;
    return safe(l).replace(/(Now waits\.)/, `<tspan fill="${INK.blue}">$1</tspan>`).replace(/( x )(a mistake)/, `<tspan fill="${INK.pink}" font-weight="700">$1</tspan>$2`).replace(/( \? )(waited)/, `<tspan fill="${INK.blue}" font-weight="700">$1</tspan>$2`);
  };
  const rows = [`<text x="40" y="54" fill="${INK.mark}">$ <tspan fill="${INK.text}">bun run play</tspan></text>`, ...lines.map((l, i) => `<text x="40" y="${94 + i * 27}" fill="${INK.body}" xml:space="preserve">${color(l)}</text>`)];
  await save("terminal.svg", page(880, 94 + lines.length * 27 + 8, MONO, 18, "The same week under two sets of rules", about, rows));
}

{ // The same comparison for a narrow screen.
  const out: string[] = [text(24, 46, "The same week, twice", INK.text, 'font-size="24"')], X = (i: number) => 92 + i * 10;
  ["M", "T", "W", "T", "F", "S", "S"].forEach((d, i) => out.push(text(X(week.proposals.findIndex((p) => p.at >= i * DAY)) - 6, 84, d, INK.mark, 'font-size="16"')));
  logs.forEach((events: readonly Event[], k) => {
    const y = 112 + k * 40, has = (type: string, id: string, bad = false) => events.some((e) => e.type === type && "id" in e && e.id === id && (!bad || (e.type === "settled" && e.mistake)));
    out.push(text(24, y + 6, k ? "Again" : "First", INK.body, 'font-size="18"'));
    week.proposals.forEach((p, i) => { const x = X(i); out.push(has("settled", p.id, true) ? `<path d="M${x - 3.6} ${y - 3.6}l7.2 7.2m0 -7.2l-7.2 7.2" stroke="${INK.pink}" stroke-width="2.6" stroke-linecap="round"/>` : has("asked", p.id) ? `<circle cx="${x}" cy="${y}" r="3.7" fill="none" stroke="${INK.blue}" stroke-width="2.4"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="${INK.mark}"/>`); });
  });
  const span = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
  [["The shop kept", `$${a.money}`, `$${b.money}`], ["Your time", span(a.minutes), span(b.minutes)], ["Mistakes", `${a.mistakes}`, `${b.mistakes}`], ["They cost", `$${a.mistakesCost}`, `$${b.mistakesCost}`]].forEach(([n, x, y], i) => out.push(text(24, 212 + i * 34, n, INK.body, 'font-size="19"'), text(188, 212 + i * 34, x, INK.text, 'font-size="19"'), text(300, 212 + i * 34, y, INK.text, 'font-size="19"')));
  out.push(`<circle cx="29" cy="361" r="3" fill="${INK.mark}"/>`, text(40, 367, "went ahead", INK.body, 'font-size="16"'), `<circle cx="151" cy="361" r="4.6" fill="none" stroke="${INK.blue}" stroke-width="2.4"/>`, text(163, 367, "waited", INK.body, 'font-size="16"'), `<path d="M242 356.500l9 9m0 -9l-9 9" stroke="${INK.pink}" stroke-width="2.6" stroke-linecap="round"/>`.replace("356.500", "356.5"), text(260, 367, "mistake got through", INK.body, 'font-size="16"'));
  await save("terminal-narrow.svg", page(440, 392, SANS, 19, "The same week under two sets of rules", about, out));
}

{ // How a plan moves through the rules, with three plans the shop really made.
  const out: string[] = [], arrow = (d: string, fill = INK.mark) => `<path d="${d}" fill="none" stroke="${fill}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const head = (x: number, y: number, fill = INK.mark) => arrow(`M${x - 8} ${y - 7}l8 7l-8 7`, fill), down = (x: number, y: number, fill = INK.mark) => arrow(`M${x - 7} ${y - 8}l7 8l7 -8`, fill);
  const card = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}"/>`;
  const shown = ["12", "2", "16"].map((id) => week.proposals.find((p) => p.id === id)!), limit = FIRST.spend;
  out.push(text(36, 50, "Plans from the agents", INK.body), text(372, 50, "The rules", INK.body), text(566, 50, "What happens", INK.body));
  shown.forEach((p, i) => {
    const y = 74 + i * 76, stops = decide(p.action, FIRST).length > 0, wide = 14 + (p.action.spends! / 400) * 262;
    out.push(card(24, y, 300, 62, INK.panel), text(40, y + 26, p.plan.replace(/\.$/, ""), INK.text, 'font-size="18"'), `<rect x="40" y="${y + 40}" width="${wide.toFixed(0)}" height="9" rx="4.5" fill="${stops ? INK.blue : INK.mark}"/>`);
    out.push(arrow(`M334 ${y + 31}H548`, stops ? INK.blue : INK.mark), head(548, y + 31, stops ? INK.blue : INK.mark));
  });
  const lx = (54 + (limit / 400) * 262).toFixed(0);
  shown.forEach((_, i) => out.push(`<path d="M${lx} ${108 + i * 76}v21" stroke="${INK.text}" stroke-width="3" stroke-linecap="round"/>`));
  out.push(card(366, 74, 138, 214, INK.raised), text(386, 112, "decide", INK.text, `font-family="${MONO}"`), text(386, 150, `$${limit} each`, INK.body, 'font-size="17"'), text(386, 176, `$${FIRST.spendPerDay} a day`, INK.body, 'font-size="17"'), text(386, 202, `${FIRST.promise} hours`, INK.body, 'font-size="17"'), text(386, 228, "1 person", INK.body, 'font-size="17"'));
  out.push(card(556, 74, 300, 138, INK.panel), text(576, 118, "It goes ahead"), text(576, 146, "Nobody is asked. A mistake", INK.body, 'font-size="17"'), text(576, 169, "comes to light later.", INK.body, 'font-size="17"'));
  out.push(card(556, 226, 300, 62, INK.blue), text(576, 264, "It waits for your answer", INK.dark));
  out.push(arrow("M706 296V330", INK.mark), down(706, 330), arrow("M174 296V330", INK.mark), down(174, 330), arrow("M435 296V330", INK.mark), down(435, 330));
  out.push(card(24, 340, 832, 104, INK.panel), text(44, 376, "The record"), text(156, 376, "Every plan, reason, answer and result is added at the end.", INK.body, 'font-size="17"'));
  const kinds = logs[0].filter((e) => e.type !== "sold").slice(0, 52);
  out.push(...kinds.map((e, i) => `<rect x="${44 + i * 15.3}" y="${e.type === "proposed" ? 396 : 404}" width="9" height="${e.type === "proposed" ? 28 : 20}" rx="3" fill="${e.type === "asked" || e.type === "answered" ? INK.blue : e.type === "settled" && e.mistake ? INK.pink : e.type === "proposed" ? INK.text : "#4a4d57"}"/>`));
  out.push(arrow("M435 454V486"), down(435, 486), text(222, 520, "replay", INK.text, `font-family="${MONO}"`), text(306, 520, "reads it again with other rules.", INK.body));
  await save("how.svg", page(880, 548, SANS, 20, "How a plan moves through the rules", `Three plans meet the rules. Two spend less than the $${limit} limit and go ahead. Buying paper for $399 is over it and waits for an answer. Every step is added to the record, and replay reads the record again with other rules.`, out));
}
