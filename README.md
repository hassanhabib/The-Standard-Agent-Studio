# The Standard Agent Visual Builder

[![Build](https://github.com/hassanhabib/The-Standard-Agent-Visual-Builder/actions/workflows/build.yml/badge.svg)](https://github.com/hassanhabib/The-Standard-Agent-Visual-Builder/actions/workflows/build.yml)
[![Schema Drift](https://github.com/hassanhabib/The-Standard-Agent-Visual-Builder/actions/workflows/schema-drift.yml/badge.svg)](https://github.com/hassanhabib/The-Standard-Agent-Visual-Builder/actions/workflows/schema-drift.yml)
[![The Standard - COMPLIANT](https://img.shields.io/badge/The_Standard-COMPLIANT-2ea44f)](https://github.com/hassanhabib/The-Standard)

Build an agent on [The Standard Agent Framework](https://github.com/hassanhabib/The-Standard-Agent) by
dragging capabilities onto it. Free, open source, on the web and on the desktop.

![The Visual Builder: an agent drawn as its anatomy, Data, Decision and Direction around the Recall, Think, Act loop](assets/visual-builder.png)

## The agent, drawn as what it is

An agent on the framework is always the same shape: **Data · Decision · Direction**, turning in one
loop (*Recall → Think → Act*), at every size. So the builder does not hand you a blank canvas and a
pile of boxes. It draws the shape, and you fill it:

- **The core** is `new StandardAgent()`. It starts with a brain, because a brain alone is a working agent.
- **Three natures**, each in the two regions The Standard names: Data is *Retrieval* and
  *Recollection*, Decision is *Inference* and *Guardian*, Direction is *Perimeter* and *Execution*.
- **Loop bounds** (max turns, budget, resilience) sit on the loop itself.
- **The boundary** around everything holds what every model call and decision crosses: redaction,
  the trace log, the audit trail and telemetry.

Every capability has exactly one slot. A filled slot is something the agent has; a ghosted slot is
something it could opt into. Drag a capability from the palette (or click it) and it lands in its
own nature, so the diagram always reads the way the agent runs, and nothing can be wired that would
not compose.

Agents are fractal: an inline member of `agents` is a whole agent document, so **Open** on it
draws that sub-agent with the very same anatomy.

## Agent as data

The builder reads and writes the **agent document**: the whole configurable surface of a
`StandardAgent` as one JSON object, one key per builder verb, which both libraries compose as it is:

```csharp
var agent = StandardAgent.FromJson(document);          // C#
```

```python
agent = StandardAgent.from_json(document)              # Python
```

- **JSON** is the source of truth. **YAML** opens and saves as its mirror.
- **C# and Python** exports compose the same document, with a place to chain the tools, which
  stay code because they are code.
- The External and Custom ways of a capability (`.UseSkills(…)`, `.OnSkills(…)`) are code too, so
  the inspector names them and they chain onto the export.

### Drawn from the schema, so it cannot fall behind

The palette, every slot and every editor are generated from the agent document's JSON Schema, as
`Standard.Agents.Host --schema` emits it from the same table `FromJson` validates against. Nothing is
written per capability. A key the framework adds fails the
[schema drift check](.github/workflows/schema-drift.yml) until it has a place in the anatomy, so the
builder can never be silently missing one.

Validation reads the way `FromJson` refuses: a key the agent does not know refuses to compose, with
the key named, and each issue sits on the slot that owns it.

### Readiness

The bar above the anatomy shows which conformance profiles (**Core**, **Reliable**, **Enterprise**,
**Critical**) the configuration reaches. It is a hint drawn from configuration only. The
[conformance runner](https://github.com/hassanhabib/The-Standard-Agent#conformance) is the authority
that certifies a profile.

## Web and desktop

One build serves both:

```bash
npm install
npm run dev              # the web app, at http://localhost:5173
npm run desktop          # the desktop app, in Electron
npm run desktop:package  # installers for this platform, into release/
```

The web app is published by GitHub Pages from `main`. The desktop app is the same bundle in a
window, with native open and save dialogs; tagged releases (`v*`) attach installers for Windows,
macOS and Linux.

## Structure

Built to [The Standard](https://github.com/hassanhabib/The-Standard), in TypeScript:

```
src/
  brokers/            schema, validation, YAML, storage, profiles, files: one resource each
  services/
    foundations/      capabilities, document validation, serialization, readiness, code, drafts
    orchestrations/   anatomy (what the agent is), document exchange (what it is saved as)
  clients/            composition, the views' only way in
  views/              the anatomy, the palette, the inspector, the output
electron/             the desktop shell and its preload bridge
tests/
  unit/               every service, test first
  acceptance/         the app, driven the way a person drives it
```

```bash
npm test
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[The Standard Software License (TSSL)](LICENSE.txt).
