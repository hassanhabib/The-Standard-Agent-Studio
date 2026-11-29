# Contributing

This builder is built to [The Standard](https://github.com/hassanhabib/The-Standard) and draws the
agent defined by the [Standard for Agents specification](https://github.com/hassanhabib/The-Standard-Agent-Specs/blob/main/SPEC.md).
The agent document it reads and writes is the one the
[reference implementation](https://github.com/hassanhabib/The-Standard-Agent) composes.

## The shape of a change

- **One operation per branch**, named `users/<github-username>/<CATEGORY>-<entity>-<action>`.
- **Categories** are The Standard's: `INFRA`, `BROKERS`, `FOUNDATIONS`, `ORCHESTRATIONS`,
  `EXPOSERS`, `ACCEPTANCE`, `DOCUMENTATION`, `CODE RUB`, `MINOR FIX`, and their `MAJOR` / `MEDIUM` /
  `MINOR` forms.
- **Pull request titles** are `CATEGORY: Description In Pascal Case`.

## Test-first, in pairs

Every behaviour lands as two commits:

1. `ShouldDoSomething -> FAIL`: the new test, any models it needs, and a stub that throws. The test
   **must run and fail**.
2. `ShouldDoSomething -> PASS`: only the implementation that makes it pass, with the whole suite green.

Code with no behaviour of its own (brokers, models, configuration, views) lands as
`CATEGORY: Description` commits.

## The layers

| Layer | Folder | Rule |
|---|---|---|
| Brokers | `src/brokers` | One resource each, no branching: the schema, the validator, YAML, storage, files. |
| Foundations | `src/services/foundations` | One broker each. Validate, localize native errors, categorize. |
| Orchestrations | `src/services/orchestrations` | Two or three foundations each. |
| Clients | `src/clients` | Composition only. The views reach the builder through it. |
| Views | `src/views` | Draw what the client returns. No rules of their own. |

A foundation's validations and exception mapping live beside it, in `x.validations.ts` and
`x.exceptions.ts`, and every exception derives from `Xeption`.

## A new key in the agent document

When the framework adds a key, the schema drift check fails. Then:

1. Emit the schema from the reference implementation and take it:
   `dotnet run --project Standard.Agents.Host -- --schema > emitted.json`, then
   `node scripts/compare-schema.mjs emitted.json --write`.
2. Give the key its place in `src/models/capabilities/capabilityPlacements.ts`: its nature, its
   region, and its verbs. The capability tests fail until every key has a place.

Nothing else changes: the palette, the slot and the editor are drawn from the schema.
