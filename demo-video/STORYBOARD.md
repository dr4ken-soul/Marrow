# MARROW — Hackathon Demo Film
## Storyboard, direction and production plan

**Branch:** `demo-video` · **Production directory:** `demo-video/` · **Status:** plan locked, production in progress

---

## 1. Intent

| Field | Decision |
|---|---|
| **Subject** | Marrow compiles a DOM-only portal into a formal statechart, a typed MCP server and a Kiro Power, and gates destructive actions behind a human. |
| **Claim** | An agent can drive an API-less portal through formal, verified state transitions, and a destructive action stops until a human approves it. |
| **Tension** | Legacy portals have no API. An agent that clicks screenshots cannot name a control, cannot prove the transition happened, and cannot tell Cancel from Void. |
| **Purpose** | Award submission (Frankenstein track), judged by people who know Kiro but not Marrow. |
| **Audience** | Kiroween judges and the Kiro community: technical, sceptical of marketing, attentive to proof. |
| **Feeling** | Surgical. Instrumented. Calm under load. |
| **Duration** | **166 s (2:46)**, strictly under the 3:00 limit. |
| **Platform** | YouTube, 16:9, 1920x1080, 30 fps. Silent-safe: every spoken line also appears as a caption plate. |
| **Promise** | After watching, the viewer knows Marrow turns any DOM-only portal into a guarded, verified MCP server they can call from Kiro. |

**Structure owner:** `evidence-demo` (cyclic claim → evidence → verdict).
**Support:** `product-ui-film` for interface craft, `narrative-world` for the persistent instrument layer.
**Not used:** 3D, abstract-generative, kinetic typography as a lead. Marrow is a compiler: the film shows work happening, not a mood.

---

## 2. Reference findings that shaped this

Measured from the eight videos in `dr4ken-soul/hackathon-demo` (duration, fps, ground shifts, loudness and scene cuts are in `analysis/references/manifest.json` and `analysis/profiles/`).

| Finding | Evidence | Borrowed as |
|---|---|---|
| Long-form survives on self-contained beats | 6 of 8 references run 109–210 s | 166 s runtime, each beat resolves on its own |
| Ground change is an argument, never atmosphere | shunt flips light/dark 6 times; Plinth drops to near-black for the agent acting; Ebbryn dark = the failure case | Marrow ground contract below |
| Caption plate is standard equipment over 60 s | 5 of 8 use a dark chip anchored to a margin | Every narration line is a caption plate |
| Numbers are the heroes | `4.7x`, `81,600.00`, `$1,000 -> $184` | Stat typography: number huge, unit and label in mono |
| The cursor is a performer | bolt.new, Ebbryn, Plinth animate a real cursor | Synthetic cursor that travels and clicks on the beat |
| Logo arrives last | Sunflower Land, Vano, bolt.new bookend with the mark | Endcard only, no logo earlier |
| Claiming what the product does NOT do is a credibility device | "Only when I confirm does it execute" | "It never approves a guarded action for you" |
| References mix at about -19 to -21 LUFS | measured per reference | Mix target -16 LUFS integrated, true peak below -1.5 dBFS |

**Reference register:** Marrow's own identity, not the references'. Marrow is surgical drafting: obsidian, bone, hairline rules, mono telemetry.

---

## 3. Visual identity

### Palette contract

| Role | Value | Use |
|---|---|---|
| GROUND dark | `#090A0C` | Every Marrow act. The compiler, the analyst, the workbench. |
| GROUND light | `#F2EFE9` | The target portal (Berth) and the specimen. |
| GROUND near-black | `#050608` | One act only: the agent acting (the Guardrail trap). |
| ACCENT act I | Guard Amber `#F5B749` | The problem act. |
| ACCENT act II | Verified Emerald `#3FE09C` | Mechanism, proof, verification. |
| ACCENT act III | Marrow Crimson `#FF4D5A` | The guarded action, the refusal. |
| SUPPORT | `#2A2F36` on dark, `#C9D0D9` on light | Hairlines, rules, panel borders. |

One accent per act. Ground switches only where the argument switches: **light = the target, dark = Marrow, near-black = the agent acting.**

### Type roles (three, fixed)

| Role | Face | Treatment |
|---|---|---|
| Display | Space Grotesk 700 | Hero claims, tracking -0.03em, 60–80% of frame width |
| Machine voice | IBM Plex Mono 600 | Labels, telemetry, caption plates, tracking +0.2em, uppercase |
| Accent | Inter 400/600 | Sentence-length body copy and narration captions |

### Persistent furniture

A fixed instrument layer in every frame: the `MARROW` wordmark top-left, and a top-right mono telemetry strip reading `RUNS`, `GUARDED`, `PBT`, and a running timecode. It is load-bearing: it tells the viewer this is a system under observation and it carries the real counters captured from the running deployment. Identical geometry in every frame, low contrast, never the accent colour.

### Motion vocabulary

`Reveal` (mask and type-on for claims), `Transform` (statechart edges drawing, panels scaling into place), `Travel` (the cursor, the telemetry numerals), `Stamp` (GUARDRAIL badge landing on the beat), `Sweep` (highlighter under exactly one phrase), `Drift` (1.2% beat pulse on the instrument layer). No wipes, no glitch, no decorative glow. Camera is locked: 2D, near-orthographic, crops and slow pushes only where they reveal information.

### Timing grid

`node demo-video/tools/timing-grid.mjs --seconds 166 --fps 30 --bpm 120 --cuts 0,16,36,58,82,108,132,158,166`
Result: every cut is **frame-exact on a bar line, worst offset 0 frames**. Beat = 15 frames, bar = 60 frames, total 4980 frames.

---

## 4. Scene plan

### Scene 1 · 0:00–0:16 · The portal with no API
1. **Purpose** The viewer meets the real problem, and the real product, in the first eight seconds.
2. **Composition** Light ground. Real Berth capture full frame, dimmed 15% behind a left-aligned display claim in the lower third. Instrument layer already present.
3. **Animation** Claim masks on from the left over 18 frames with a 3-frame stagger per line. Berth capture holds, cursor visible at rest.
4. **Typography** Display: "This portal has no API." Accent body: "Freight and customs. Every action lives in the DOM." Machine: `BERTH SPECIMEN TARGET · DOM-ONLY PORTAL`.
5. **Camera** Locked.
6. **Voice-over** "This is a working freight and customs portal. It has no API. Every action lives in the DOM: a table, a modal, a button."
7. **Audio** Music enters at -22 dB under speech. One soft UI tick on the claim reveal.
8. **Timing** 16 s, 8 bars. Caption plate enters at 1.2 s, leaves at 14.4 s.
9. **Transition** Hard cut to obsidian on the downbeat of bar 9.

### Scene 2 · 0:16–0:36 · Why screenshots fail
1. **Purpose** Name the three concrete failures, then show Marrow's answer.
2. **Composition** Obsidian ground. Three claim rows, each one line of display type with a mono counter, then the hero dissector capture enters on the right half (evidence split).
3. **Animation** Rows reveal on consecutive downbeats (bar 9, 11, 13). The dissector capture travels in from the right over 24 frames with a slight scale from 1.04 to 1.0.
4. **Typography** Claims: "A screenshot cannot name a control." / "cannot prove what changed." / "cannot tell Cancel from Void." Emerald highlight sweeps under exactly one phrase in the third row.
5. **Camera** Locked; the right panel is a crop of the live landing page.
6. **Voice-over** "But a screenshot cannot name a control, cannot prove what changed, and cannot tell Cancel from Void. Marrow starts from the accessibility tree instead, and gives every control a role and a name."
7. **Audio** Music rises to -19 dB between claims, ducks to -24 dB under speech.
8. **Timing** 20 s, 10 bars.
9. **Transition** Caption plate exits; capture cross-cuts to the workbench on the bar.

### Scene 3 · 0:36–0:58 · Crawl, compile, verify
1. **Purpose** Show the mechanism doing real work, on real infrastructure.
2. **Composition** Obsidian ground. Workbench capture filling the frame inside a hairline panel, with a left rail carrying the pipeline as a mono list: `ACCESSIBILITY TREE`, `SCXML`, `EARS`, `FAST-CHECK`.
3. **Animation** Each pipeline stage lights in sequence on the beat; the capture shows the live crawl progress and the graph resolving. The last stage lands with a 1.2% scale pulse.
4. **Typography** Display over the panel top: "It crawls the live tree and compiles a statechart." Mono stat: `100+ GENERATIVE SEQUENCES`, `PBT PASSED`.
5. **Camera** Locked; a slow 3% push into the graph region only while the graph is on screen.
6. **Voice-over** "Point Marrow at the portal and it crawls the live accessibility tree, compiles a W3C SCXML statechart, writes EARS requirements, and fuzzes the result with fast-check."
7. **Audio** Music steady -20 dB. A soft tick per stage light. No riser.
8. **Timing** 22 s, 11 bars.
9. **Transition** Hard cut to the runner on the downbeat.

### Scene 4 · 0:58–1:22 · Typed arguments, real execution
1. **Purpose** Prove that the agent drives the portal, not a mock of it.
2. **Composition** Dark ground, evidence split: left third is the typed schema (mono, JSON), right two-thirds is the live Berth page being driven, with the observed state readout.
3. **Animation** Schema block reveals line by line; the cursor travels to the control, the value appears in the field, the control is clicked, the page mutates, and the observed-state readout types in.
4. **Typography** Display: "Arguments are typed, not guessed." Mono schema: `containerId: pattern [A-Z]{4}[0-9]{7}`, `weightTons: number, exclusiveMinimum 0`. Observed state: `OBSERVED: LedgerView`.
5. **Camera** Locked.
6. **Voice-over** "Each tool gets a typed schema. The runner validates the arguments, fills the real controls, and reports the state it actually observed, not the state it expected."
7. **Audio** Music -21 dB; a click foley on the field fill and the button press.
8. **Timing** 24 s, 12 bars.
9. **Transition** Ground drops to near-black on the downbeat of bar 30.

### Scene 5 · 1:22–1:48 · The Guardrail trap
1. **Purpose** The emotional and technical centre of the film: the destructive action stops.
2. **Composition** Near-black ground. The real guardrail dialog centred, the selector and consequence legible in mono. A crimson `GUARDRAIL` badge stamps onto the frame on the beat.
3. **Animation** The dialog arrives with a 24-frame scale from 0.96; the badge stamps with a 4-degree rotation and an ease-out-back settle; the token field types `VOID`; the approval lands; the badge lifts and the live page shows the manifest voided.
4. **Typography** Display: "Nothing destructive runs on its own." Mono inside the dialog: selector `role=button[name="Void Manifest"]`, consequence `Voids a manifest`, status `409 GUARDRAIL_APPROVAL_REQUIRED`.
5. **Camera** Locked, slight 2% push into the dialog as it appears.
6. **Voice-over** "Destructive actions stop. The void tool is blocked with a four-oh-nine and a dialog naming the selector and the consequence. Nothing runs until a human approves with the token."
7. **Audio** Music drops to -26 dB at the block, a low impact on the badge, then returns to -21 dB on approval.
8. **Timing** 26 s, 13 bars.
9. **Transition** Ground returns to obsidian on the downbeat.

### Scene 6 · 1:48–2:12 · What you get, and how it is checked
1. **Purpose** Show the deliverable and that it is verified, not merely generated.
2. **Composition** Dark ground. Export inspector capture on the left, the Kiro Crew app capture on the right, a mono file list between them.
3. **Animation** File names reveal one per beat; the second panel wipes in with the Crew telemetry counts (`RUNS 21`, `GUARDED ACTIONS 8`, `PENDING APPROVALS 9`) counting up in mono.
4. **Typography** Display: "A typed server, a statechart, and the tests that prove them." Mono: `server.ts`, `statechart.scxml`, `spec.ears.md`, `pbt.test.ts`, `plugin.json`.
5. **Camera** Locked.
6. **Voice-over** "Every run exports a typed MCP server, the statechart, the EARS spec, the property tests, and a Kiro Power manifest. The generated server is typechecked and its tests are run before you get it."
7. **Audio** Music -20 dB, a small UI tick per revealed file name.
8. **Timing** 24 s, 12 bars.
9. **Transition** Caption plate exits; claim comes in on the downbeat.

### Scene 7 · 2:12–2:38 · What it is, and what it refuses
1. **Purpose** Land the value and the trust story.
2. **Composition** Dark ground. One display claim, one restraint line in Inter, and the install command in mono at the bottom.
3. **Animation** Claim reveals per line; the install command types on character by character; the highlight sweeps under the single emphasised phrase.
4. **Typography** Display: "A formal statechart and a typed MCP server for any DOM-only portal." Inter: "And a watcher that keeps checking it after the demo." Mono command: `kirocrew app install https://github.com/dr4ken-soul/Marrow.git --ref main --subdirectory apps/crew-app`.
5. **Camera** Locked.
6. **Voice-over** "And the Kiro Crew app keeps watching after the demo, running scheduled drift checks and surfacing Guardrail alerts. One command installs it."
7. **Audio** Music opens slightly to -18 dB for the claim, ducks under speech.
8. **Timing** 26 s, 13 bars.
9. **Transition** Everything clears on the downbeat into the endcard.

### Scene 8 · 2:38–2:46 · Endcard
1. **Purpose** Close cleanly, put the wordmark last, give the two links.
2. **Composition** Obsidian ground. Wordmark centred, URL and repository in mono beneath, restraint line in Inter, hairline rule above.
3. **Animation** Wordmark reveals on the downbeat over 18 frames; the links fade in 6 frames later; the restraint line settles last.
4. **Typography** Display: `MARROW`. Mono: `marrow-iota.vercel.app` and `github.com/dr4ken-soul/Marrow`. Inter: "It never approves a guarded action for you."
5. **Camera** Locked.
6. **Voice-over** "Marrow compiles any API-less web interface into a formal statechart and a typed MCP server. It never approves a guarded action for you."
7. **Audio** Music resolves to its final cadence and fades deliberately over the last 4 s. No abrupt cut.
8. **Timing** 8 s, 4 bars.
9. **Transition** None. The film ends on the held wordmark.

---

## 5. Narration, music and mix

- **Voice:** one narrator, British English, generated with the Hermes text-to-speech engine, one WAV per scene, processed to 48 kHz stereo, then aligned to the scene start with `adelay` and trimmed with `apad`/`atrim`.
- **Music:** no third-party track could be sourced in this environment (the licence catalogue is unreachable from the sandbox and GitHub hosts no CC0 bed with a verifiable licence file). The bed is therefore synthesised from scratch: a 120 BPM sub pulse, a filtered-noise texture and a sparse fifth on the major third of a D minor bed, rendered by the project scripts and covered by the repository licence. No third-party recording is used anywhere in the film.
- **SFX:** synthesised in-project: a UI tick, a field click, a low impact for the guardrail block.
- **Mix:** narration at -16 LUFS integrated, music ducked with `sidechaincompress` keyed on the narration, limiter at -1.5 dBTP, deliberate 4 s music fade at the end.

## 6. Verification plan

1. `ffprobe` the final MP4: 1920x1080, 30 fps, H.264, AAC, duration 166 s.
2. Decode the whole file to null to prove it plays without corrupt frames.
3. Extract 1 fps frames plus every scene boundary and inspect them chronologically for type, cropping, composition, blank frames and claim accuracy.
4. Measure integrated loudness and true peak independently.
5. Re-render until the Tier 1 quality gate passes.
