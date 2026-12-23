# Who owns which file

One owner per file. Need a change in another file? Write it under "Requests" in your own notes file.
Each agent keeps `context/agents/<name>.md`: what was built, how it was checked, what is unfinished, requests.

| Agent | Owns |
|---|---|
| lead | js/game.js, js/chapters.js, index.html, css/, tests/, docs/CONTRACT.md, context/*.md |
| early-life | data/life-early.js, context/research/early-life.md |
| career | data/life-career.js, context/research/career.md |
| home | js/world-home.js, js/world-street.js |
| pitch | js/world-pitch.js |
| journey | js/world-journey.js, js/world-gym.js |
| character | js/character.js |
| graphics | js/engine.js, js/gfx.js |
| audio | js/audio.js |
| gameplay | js/challenges.js |
| native | native/ |
| qa | context/agents/qa.md only (reports, does not edit code) |

Rules for all: no browser, no server, no downloads of programs, no git commits, no edits outside your files, never
write to C:. Check scripts with `node --check` and scenes with `node tests/smoke.js`. Save work early and often:
a usage limit can stop you at any moment.
