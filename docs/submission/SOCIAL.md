#KiroweenHackathon26 built Marrow: a formal Statechart-to-MCP compiler for API-less web apps.

Instead of letting AI agents blindly click screenshots, Marrow uses Playwright ARIA trees, W3C SCXML, and fast-check property-based testing to compile legacy portals into verified MCP servers and Kiro Powers.

The biggest shift with @kirodotdev was pairing EARS specs + agent save hooks with fast-check PBT - every statechart invariant was fuzzed automatically as we built. It caught a trapped-cycle statechart, a generator emitting invalid arguments, and a drift checker that cried wolf on every wizard control.

Live workbench + Kiro Crew app: https://marrow-iota.vercel.app
Repo: https://github.com/dr4ken-soul/Marrow
Demo: YOUTUBE_URL
