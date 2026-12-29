# Busibody Sim

Busibody Sim runs a small business with simulated agents, so you can change what they are allowed to do and compare the results.

![Boxes move along a counter towards a kite shop. Each is as tall as the money it would spend. Low ones pass under a bar marked $150. The bar drops to $40, and the tall ones turn blue and wait at the side](assets/hero.gif)

[Playground](https://idylliclabs.com/projects/busibody-sim) · [Write-up](https://idylliclabs.com/projects/busibody-sim#write-up) · [The record](docs/record.md)

## First run

You need [Bun](https://bun.sh) 1.3 or later. No account or model is involved.

```sh
git clone https://github.com/idyllic-labs/busibody-sim.git
cd busibody-sim
bun install
bun run play
```

The business is Small Weather, an invented kite shop. One agent answers customers, one buys materials and pays bills, and one writes posts and sets prices. Some of their plans are wrong. Your rules decide which plans go ahead and which wait for you.

`bun run play` runs a week, runs the same week again under stricter rules and prints the difference. It ends like this, with the first four of ten changes:

<picture>
  <source media="(max-width: 600px)" srcset="assets/terminal-narrow.svg">
  <img src="assets/terminal.svg" width="880" alt="The same week under two sets of rules. With the stricter rules the shop kept $895 instead of $666, six mistakes got through instead of nine, and answering took 2 hours 14 minutes instead of 59 minutes">
</picture>

In this run a simulated owner answers for you. In the [playground](https://idylliclabs.com/projects/busibody-sim) you answer yourself.

![The playground on Thursday at five. Three blue boxes wait in front of the shop. The question below them is whether to buy paper for $357, with what was heard and what was found. The record beside it lists each step of the day](assets/playground.png)

## Change the rules

| Rule | What it limits | Example |
|---|---|---|
| `spend` | Dollars in one action | `spend=60` |
| `day` | Dollars all the agents together spend in a day without asking | `day=150` |
| `promise` | Hours of work one action promises | `promise=8` |
| `reach` | People one message goes to | `reach=1` |
| `ask` | Jobs that always ask, whatever they would cause | `ask=refund,bill` |

An action goes ahead if it is at or under every limit. `any` removes a limit. `--rules` sets the first run and `--then` changes the second.

```sh
bun run play --week 12 --rules "spend=60 day=150" --then "reach=any"
```

`--fast` removes the pauses, and `--help` lists the rest.

## How it works

![Three plans meet the rules. Paying the courier $25 and the directory $140 are under the $150 limit and go ahead. Buying paper for $399 is over it and waits for an answer. Every step goes into the record, and replay reads the record again with other rules](assets/how.svg)

- **The week.** A number decides everything that comes in, including which plans are wrong. The rules have no effect on it, so the same week can be run twice.
- **The rules.** `decide` compares what an action would cause with the limits and returns the reasons to ask.
- **You.** Waiting plans are looked at twice a day, for up to 20 minutes. What is left over waits for the next time, and some plans expire in the queue.
- **The record.** Events are added at the end and never changed. Every total is worked out from them.

## Use the rules without the shop

`decide`, `Log` and `replay` know nothing about kites. Describe what your agent is about to do, and `decide` says whether to ask first:

```ts
import { decide, explain, type Rules } from "../src";

const rules: Rules = { spend: 50, spendPerDay: 120, promise: 0, reach: 1 };

for (const spends of [38, 210]) {
  const reasons = decide({ by: "travel", job: "book", spends }, rules);
  console.log(`$${spends}: ${reasons.length ? `ask first, because ${reasons.map(explain).join(" and ")}` : "go ahead"}`);
}
```

```
$ bun examples/decide.ts
$38: go ahead
$210: ask first, because $210 is more than $50
```

If you also keep a record, you can ask it what other rules would have done. Here the shop's own record stands in for yours:

```
$ bun run play --jsonl --rules "spend=60 day=150 promise=8" > week.jsonl
$ bun run play week.jsonl --then "reach=any"

33 proposals, read again with spend=60 day=150 promise=8 reach=any

Mon 11:33  would pass  Tell all 900 customers about mending day. It never went ahead, so the record can't say.
Thu 15:22  would pass  Tell all 900 customers about the moth. It was approved: The moth sold well, $154.
Thu 16:04  would pass  Tell all 900 customers about the moth. It never went ahead, so the record can't say.
Sat 12:07  would pass  Tell all 900 customers about Sunday’s wind. It was approved: People came to fly, and some bought kites, $69.

0 more would stop and 4 would pass. For 2 of them the record has no outcome.
```

[docs/record.md](docs/record.md) describes the events, and [examples/your-own-agents.ts](examples/your-own-agents.ts) writes a short record of its own.

## What is inside

| Path | Contents |
|---|---|
| [`src/rules.ts`](src/rules.ts) | The limits, `decide`, and reading rules from text |
| [`src/record.ts`](src/record.ts) | The events and the append-only `Log` |
| [`src/replay.ts`](src/replay.ts) | Other rules applied to an old record |
| [`src/week.ts`](src/week.ts) | A week made from a number. `ASSUMED` holds the assumptions behind it |
| [`src/stories.ts`](src/stories.ts) | What customers, suppliers and agents say |
| [`src/shop.ts`](src/shop.ts) | The week run under a set of rules, and the totals |
| [`src/many.ts`](src/many.ts) | The same rules over many weeks |
| [`src/play.ts`](src/play.ts) | The command |
| [`examples/`](examples) | Four short programs |
| [`test/`](test) | Tests, including the results below |

To try another business, change the stories, how often each job arrives, and the amounts in `week.ts`.

## Limits

- The agents are simulated. Nothing here shows how often real agents are wrong or what a real shop earns.
- Every result depends on the assumptions in `ASSUMED`. The main one is that 15 plans in 100 are wrong, whatever their size. In some weeks a run of small false bills comes on top.
- A mistake that spends, promises and announces nothing passes every limit. In the shop, a mistyped price does this.
- Customers and suppliers don't react to your rules, and the simulated owner never gets tired.
- `decide` trusts the amounts it is given. Take them from the payment and not from the agent's description of it.

## What we learned

These come from the simulation. `bun run compare` prints the numbers in about five seconds.

- We compared limits on amounts with rules that name jobs, such as “always ask about refunds”. When a person spent just under two hours a week answering, the best limits lost $163 a week to mistakes and the best job rules lost $188. Each was chosen on 200 weeks and measured on 200 others.
- When refunds went wrong half the time and other jobs rarely did, a rule that named refunds did better than any limit, from an hour a week upwards.
- Asking about everything cut mistakes to $33 a week. The shop still kept less than it did with moderate limits, because some answers came too late.
- When rules became looser, the record had no outcome for one changed decision in five. Those plans had been refused or had expired, so they never happened.

The [write-up](https://idylliclabs.com/projects/busibody-sim#write-up) explains each one with figures you can change.

## Related work

Busibody Sim uses ideas from Busibody, our platform for running a company with an AI agent. It is a separate program and doesn't connect to it. In Anthropic's Project Vend a model ran a real shop, described in [two](https://www.anthropic.com/research/project-vend-1) [reports](https://www.anthropic.com/research/project-vend-2). [Stripe's cards for agents](https://docs.stripe.com/issuing/agents) enforce spending limits where the money moves. The record is a form of [event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html).

## License

[MIT](LICENSE). Made by William Chen at Idyllic Labs.
