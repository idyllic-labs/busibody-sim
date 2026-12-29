# The record

The record is a list of events in the order they happened. In a file, each event is one line of JSON. `bun run play --jsonl` writes one, and `bun run play <file>` reads one.

Every event has `n`, its place in the list, and `at`, the minute since Monday began. An event can't be earlier than the one before it. `n` is worked out again when a file is read, so you can leave it out.

| `type` | Other fields | Meaning |
|---|---|---|
| `rules` | `rules` | The rules in force from here on. `"any"` means no limit |
| `proposed` | `id`, `action`, `what` | An agent wants to do something. `what` is a sentence for people |
| `acted` | `id` | It was inside the rules and went ahead |
| `asked` | `id`, `because` | It was over a limit and waits. `because` lists each limit with the amounts compared |
| `answered` | `id`, `answer`, `minutes` | A person said `"yes"` or `"no"` |
| `lapsed` | `id` | Nobody answered in time |
| `settled` | `id`, `money`, `mistake`, `what` | How it turned out |
| `sold`, `news` | `what`, and `money` for a sale | Things that happened in the shop without a decision |

An `action` says who wants to do it (`by`), what kind of job it is (`job`), and what it would cause:

| Field | Compared with the rule |
|---|---|
| `spends` | `spend`, and `spendPerDay` together with what was spent earlier that day without asking |
| `promises` | `promise` |
| `reaches` | `reach` |

## A record of your own

To ask a record about other rules, it needs a `proposed` event for each plan, followed by `acted` or `asked`. Add `answered` and `settled` when you know them. Without `settled`, the reply says that the record has no outcome for the plan.

```json
{"at": 540, "type": "proposed", "id": "1", "action": {"by": "travel", "job": "book", "spends": 210}, "what": "Book two nights in Lyon."}
{"at": 540, "type": "asked", "id": "1", "because": [{"limit": "spend", "is": 210, "most": 50}]}
{"at": 720, "type": "answered", "id": "1", "answer": "yes", "minutes": 3}
{"at": 720, "type": "settled", "id": "1", "money": -210, "mistake": false, "what": "The rooms are booked"}
```

Write the plan down before you decide about it. A log of finished actions can't tell you about the ones that were stopped.
