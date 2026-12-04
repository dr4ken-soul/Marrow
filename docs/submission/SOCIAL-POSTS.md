# Social Blitz + Blog Prize posting pack — Marrow

Post these now. Every one of them carries `#KiroweenHackathon26` and a link to the
public project, which is what the Social Blitz Prize requires ("a public social post
with #KiroweenHackathon26").

**Links to use everywhere**
- Live app: https://marrow-iota.vercel.app
- Repo: https://github.com/dr4ken-soul/Marrow
- Demo film (166 s, direct MP4): https://github.com/dr4ken-soul/Marrow/releases/download/marrow-demo-video-v1/Marrow-demo.mp4
- Release page (same film): https://github.com/dr4ken-soul/Marrow/releases/tag/marrow-demo-video-v1
- Demo branch with all production source: https://github.com/dr4ken-soul/Marrow/tree/demo-video

---

## 1. X / Twitter (278 characters, fits one post)

```
Marrow turns any API-less web app into a formal statechart + typed MCP server. Playwright ARIA tree -> W3C SCXML -> fast-check PBT. Destructive actions stop for human approval. #KiroweenHackathon26 https://github.com/dr4ken-soul/Marrow
```

## 2. LinkedIn

```
We built Marrow for #KiroweenHackathon26: a formal Statechart-to-MCP compiler for API-less web apps.

Most legacy internal portals have no API, only a DOM. An agent asked to "release the hold on container GLNX7014458" has to guess from a screenshot which row, which button, what state it entered, and whether the click is destructive. Vision-based clicking fails for three reasons: it cannot name a control, it cannot prove the state transition happened, and it cannot tell a cancel button from a void button.

Marrow compiles that DOM into something an agent can reason about: a W3C SCXML statechart, an EARS specification, a typed MCP server, and a Kiro Power.

How it works:
- Extract: Playwright crawls the live target's accessibility tree and derives role + accessible-name locators (role=button[name="Void Manifest"]), with ancestor scoping for repeated names.
- Compile: the crawl becomes a deterministic SCXML statechart plus EARS requirements.
- Verify: fast-check fuzzes the statechart's invariants, including a reverse-graph dead-end check.
- Execute: the MCP runner validates typed arguments before it opens a browser, fills real controls, and reports the state it actually observed.
- Guard: destructive tools are refused with 409 and a dialog naming the selector and the consequence. Nothing runs until a human approves with the token.
- Watch: a Kiro Crew app runs scheduled DOM drift checks and emits Guardrail alerts.

What Kiro changed for us: pairing EARS specs and agent save hooks with fast-check PBT meant every statechart invariant was fuzzed automatically as we built. It caught a trapped-cycle statechart, a generator emitting invalid arguments, and a drift checker that cried wolf on every wizard control.

Live app: https://marrow-iota.vercel.app
Repo: https://github.com/dr4ken-soul/Marrow
Demo film (166 s): https://github.com/dr4ken-soul/Marrow/releases/download/marrow-demo-video-v1/Marrow-demo.mp4

#KiroweenHackathon26 #Kiro #KiroCrew #MCP
```

## 3. Kiro community Discord / Slack

```
Marrow is up for #KiroweenHackathon26 - it compiles an API-less web portal into a formal statechart, a typed MCP server and a Kiro Power, and it blocks destructive actions until a human approves.

Playwright accessibility tree -> W3C SCXML -> EARS -> fast-check PBT -> typed MCP -> Kiro Crew drift watcher.

Demo film (166 s): https://github.com/dr4ken-soul/Marrow/releases/download/marrow-demo-video-v1/Marrow-demo.mp4
Live: https://marrow-iota.vercel.app   Repo: https://github.com/dr4ken-soul/Marrow
```

## 4. Devpost project page "Social Blitz" field / comment

```
Social post: https://x.com/<your-handle>/status/<id>

Marrow compiles any API-less web app into a formal statechart, a typed MCP server and a Kiro Power. Agents drive it by role and accessible name, and destructive actions stop for human approval.

Demo film (166 s): https://github.com/dr4ken-soul/Marrow/releases/download/marrow-demo-video-v1/Marrow-demo.mp4
Live app: https://marrow-iota.vercel.app
Repo: https://github.com/dr4ken-soul/Marrow
```

## 5. Reddit (r/LocalLLaMA, r/programming, r/SoftwareEngineering)

```
We built Marrow for #KiroweenHackathon26: it compiles a DOM-only portal into a W3C SCXML statechart, an EARS spec, a typed MCP server and a Kiro Power, using Playwright's accessibility tree and fast-check property-based testing. Agents get role+name locators instead of screenshot guesses, arguments are validated before the browser opens, and destructive actions are refused with a 409 until a human approves with the token.

Source and demo film: https://github.com/dr4ken-soul/Marrow
```

## 6. Blog Prize

`docs/submission/BLOG.md` is the finished post. Publish it on a third-party platform during
the submission period (Dev.to, Hashnode, Medium or your own domain), link the published URL
into the Devpost submission, and mention **Kiro** explicitly - the prize requires a public
blog post *about Kiro and your project*.

Suggested title: `Building Marrow with Kiro: compiling API-less web apps into formal statecharts and typed MCP servers`

Suggested first paragraph (so the post reads as about Kiro):

```
Kiro's spec-driven workflow made Marrow possible, but only because we treated the statechart
as something to be verified rather than something to be written. Here is how we used Kiro
specs, hooks and Crew to compile a DOM-only legacy portal into a formal W3C SCXML statechart,
an EARS specification, a typed MCP server and a Kiro Power, and how fast-check property-based
testing kept the statechart honest.
```

## 7. YouTube

Upload `demo-video/out/Marrow-demo.mp4` (1920x1080, 30 fps, 166 s, H.264 + AAC) to your own
YouTube channel, set the visibility to Public, and put that URL in the Devpost demo field and
in the social posts (replace `YOUTUBE_URL` in `docs/submission/SOCIAL.md`). The film is
captioned throughout, so it is understandable muted, and it carries no copyrighted music.
