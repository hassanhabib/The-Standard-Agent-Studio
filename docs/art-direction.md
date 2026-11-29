# The Standard Agent Studio: Art Direction

This guide keeps every generated asset looking like it came from one artist. Every asset
for the map is described here, along with the one prompt template that produces it. Paste the
**style block** into every prompt without changing it, add one **asset block**, and the results
will match.

## 1. The look in one sentence

A frozen night outpost seen from a tactical camera. The buildings are dark, heavy industrial
metal dusted with snow, and each one glows with the light of the nature it serves: ore orange
for Data, green for Decision, blue for Direction. They are lit by their own glow and a cold moon.

## 2. Rules every asset follows

| Rule | Value |
|---|---|
| Camera | True isometric, 2:1 (the ground diamond is twice as wide as it is tall), camera elevation about 30°, looking from the south. No perspective distortion. |
| Canvas | 1024 × 1024 px PNG with a **transparent background**. |
| Footprint | The building sits on a ground diamond 768 px wide × 384 px tall, centered horizontally, with its bottom tip at 920 px from the top. A small building leaves the diamond partly empty; nothing goes past it. |
| Anchor | The center of the ground diamond, at (512, 728). The map places this point on the building's slot. |
| Light | A cold key light from the **upper left** (moonlight, #B8C7FF, soft). The emissive glow is the building's own light. No other light sources. |
| Shadow | Only a soft contact shadow inside the footprint. No long cast shadows: the map draws those. |
| Ground | A thin plate of packed snow and dark steel grating, the exact footprint shape. No terrain, sky, fog or particles past the footprint. |
| Text | **No text, letters, numbers or logos anywhere.** Labels are drawn by the map. |
| Detail | Mid-level detail, readable at 25% scale. Chunky silhouettes beat fine detail. |
| Materials | Gunmetal and blackened steel (#2B3038, #3A414C), rivets, pipes, frost on the upper surfaces (#DDE6EE). |

### Two states for every building

Generate each building twice, with the same composition and only the lighting changed:

- **Dormant**: unconfigured or ghosted. Every emissive surface is off and dark grey. There's faint frost on the glass, and no glow at all.
- **Active**: configured and running. Emissive panels, vents and beams glow in the nature color, with a soft bloom that stays inside the canvas.

## 3. Colors

| Use | Base | Glow |
|---|---|---|
| Data (Recall) | #FF9100 | #FFAB40 |
| Decision (Think) | #43A047 | #69F0AE |
| Direction (Act) | #1E88E5 | #40C4FF |
| HQ, the brain | warm white core #FFF3E0 with a ring of all three colors | |
| Approval and warnings | #AA00FF | #E040FB |
| Blocked, denied and errors (never a district) | #D50000 | #FF1744 |

Only the nature color glows. Everything else stays in the cold steel and snow range. Red is
reserved for things going wrong, so no building glows red. The three nature colors come from the
Okabe-Ito palette's orange, sky blue and bluish green, which stay distinct for colorblind players.

## 4. The prompt template

```
STYLE: Isometric 2:1 game asset, true isometric camera from the south, 30 degree elevation, no
perspective. Frozen night industrial outpost, dark gunmetal and blackened steel, rivets, pipes,
snow on upper surfaces. Cold moonlight from the upper left. Single building centered on a
transparent background, standing on a diamond-shaped plate of packed snow and steel grating,
soft contact shadow only. Chunky readable silhouette, mid-level detail, real-time strategy game
art, clean edges. No text, no letters, no logos, no sky, no terrain beyond the plate, no
characters.

ASSET: <the asset block from section 5>

STATE: <Dormant: all lights off, glass dark, faint frost, no glow. | Active: emissive panels,
vents and beams glowing <GLOW COLOR> with soft bloom.>
```

Keep the style block exactly as written. When an image drifts (a different angle, a sky,
text), regenerate it rather than fix it, because consistency comes from the prompt.

## 5. The assets

The ring shows where the building stands. Ring 0 is the center, and rings 1 to 3 hold the
Core, Reliable, and Enterprise or Critical maturity tiers. Every building is named
`buildings/<key>-<dormant|active>.png`.

### The center

| Key | Building | Asset block |
|---|---|---|
| `brain` | Orchestration HQ | A large round reactor citadel. Its glowing core is visible through vertical slits, three exhaust stacks rise from it, and three heavy conduits leave its base at 120° apart, one orange, one green, one blue. It is the biggest building, filling the whole diamond. Its glow is a warm white core with a tricolor ring. |

`nativeBrain` and `nativeBrainAnthropic` reuse the HQ. The map tints its core.

### Data (Recall), ore orange

| Key | Ring | Building | Asset block |
|---|---|---|---|
| `skills` | 1 | Skills Depot | A long warehouse with a sawtooth roof, rolling doors and stacked crates of glowing scrolls on pallets. |
| `knowledge` | 1 | Knowledge Refinery | A refinery with two distillation towers, a tangle of pipes and a conveyor carrying glowing cubes. |
| `memory` | 1 | Memory Silo | A tall cylindrical silo with ring bands, a ladder, and a glowing gauge window running up its side. |
| `sessions` | 3 | Session Vault | A squat armored vault with a round door, set into a mound of snow, with lights around the door frame. |

### Decision (Think), green

| Key | Ring | Building | Asset block |
|---|---|---|---|
| `gate` | 2 | Gate Turret | A heavy twin-barrel turret on a fortified base, with a glowing scanner eye between the barrels. |
| `ruleGate` | 2 | Rule Barrier | Three short pylons in a row, linked by glowing energy bars. |
| `judge` | 2 | Judge Station | A tall angular tower topped by a rotating lens array and a glowing verdict lamp. |
| `ruleJudge` | 2 | Rule Pylon | One tall pylon with three stacked glowing rings. |
| `contract` | 2 | Contract Press | A hydraulic stamping press with a glowing template plate under the ram. |
| `screenToolOutput` | 2 | Screening Arch | A walk-through scanner arch with glowing sensor strips on its inner faces. |
| `constitution` | 3 | Constitution Spire | A tall stone and steel arch shaped like an open book on its edge, with glowing engraved lines and no readable letters. |
| `consumption` | 3 | Consumption Codex | A small shrine holding a closed metal codex on a lectern, glowing from inside. |
| `redact` | 3 | PII Gap Generator | Two facing emitter plates with a glowing grid field between them, and cables running to a small generator. |
| `budget` | 3 | Budget Reactor | A compact reactor with a big round fuel gauge on the front and coolant pipes. |
| `resilience` | 2 | Backup Generator | A boxy diesel generator with twin exhausts and a glowing status panel. |
| `maxTurns` | 1 | Turn Clock | A small clock tower with a glowing segmented ring for a face and no numerals. |
| `telemetry` | 3 | Telemetry Radar | A radar station with a large rotating dish on a lattice mast and a glowing sweep display. |
| `audit` | 3 | Audit Archive | A low archive building with rows of glowing drawer fronts and a chain-link seal over its door. |
| `logTo` | 2 | Trace Beacon | A slim mast with a blinking beacon and a ticker of glowing dashes. |

### Direction (Act), blue

| Key | Ring | Building | Asset block |
|---|---|---|---|
| (tools, in code) | 1 | Tool Armory | A workshop with a glowing forge mouth, tool racks and a small crane. |
| `allowTools` | 1 | Perimeter Wall | A straight wall segment with glowing seams, made to tile end to end. |
| `permissions` | 2 | Command Post | A sandbagged command bunker with an antenna and a glowing map table under its awning. |
| `risk` | 2 | Hazard Depot | A fenced yard holding three glowing canisters behind hazard stripes, with no symbols. |
| `requireApproval` | 3 | Approval Bunker | A domed bunker with a heavy blast door and a large padlock emblem over it. The lock glows magenta when Active; the rest glows blue. |
| `mcp` | 3 | MCP Outpost | A satellite uplink with a large tilted dish on a turntable and a glowing cable trench. |
| `agents` | 3 | Sub-Agent Base | A miniature HQ about a third of the main citadel's size, on a raised pad. |
| `effectLedger` | 3 | Effect Ledger Vault | A vault with one big glowing tally wheel on its face. |
| `compensateOnFailure` | 3 | Recovery Yard | A gantry crane over a repair pad, with a glowing hook. |

### Units and effects

These sheets have the same style and transparent background, at 256 × 256 px per frame.

| Asset | Description |
|---|---|
| `units/harvester` | A small tracked hauler with a glowing orange cargo bed. Draw 8 facings in 45° steps. |
| `units/squad` | Three small armored figures in blue-lit suits, shoulder to shoulder, with no faces. Draw 8 facings. |
| `effects/packet` | A glowing data cube, 64 px, drawn once in white so the map can tint it. |
| `effects/padlock` | A magenta padlock icon, 128 px, flat-lit. |

## 6. Checking an asset

Before adding an asset to the map, check each of these:

- The background is transparent and the canvas is 1024 × 1024.
- The ground diamond's bottom tip sits at about 920 px, and the building is centered.
- The light comes from the upper left, and the only shadow is the contact shadow.
- There is no text, no sky and no terrain outside the plate.
- The Dormant and Active versions line up pixel for pixel, apart from the lighting.
- The glow uses its nature's color from section 3.
