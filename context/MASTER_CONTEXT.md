# Master context (every agent reads this first)

Updated 23 December 2026.

## What the owner wants
A playable life story of Cristiano Ronaldo, 5 February 1985 to December 2026, with a **story mode** and a
**free roam (open world) mode**, published on a **website** and on **Google Play as a native app (not a WebView)**.
Must have: every stage of his childhood, better celebrations, sound everywhere, Low / Medium / High graphics,
no known bugs, and this context folder so work can resume anywhere. "GTA 6 level" is the ambition; the honest
target is the best the player's device can run. Never tell the owner it equals GTA 6.

## Rules
- Facts need a source in `docs/SOURCES.md` or `context/research/`. No invented quotes, private talks or statistics.
- Anything staged is labelled `Dramatised`. Anything widely told but unproven is labelled `Often told, not confirmed`.
- No AI-made or AI-altered picture is ever shown as a historical photo. `H:\website\street cleaner.webp` and
  `street-cleaner.png` (owner's files) carry the Gemini watermark star: reference for the broom scene only.
- Only licensed photos and audio, recorded in `docs/ATTRIBUTION.md` and `assets/credits.json`.
- The player is a generic number 7. No facial likeness, club crests, sponsor logos.
- Look: black, white, charcoal, subtle gold, red only where it belongs. No purple gradients, emoji, glass panels,
  heavily rounded cards, fake loading, stock imagery.
- Never mark an untested feature as complete. Only the lead writes COMPLETED_FEATURES.md.
- Plain English in all text the player sees. Short sentences. No em dashes.

## The machine
Intel i5-3427U, HD Graphics 4000, 8 GB RAM (about 1 GB free), Windows 10. **C: is completely full**: never write there.
H: has 900 GB free (exFAT), F: about 10 GB. Never run heavy jobs in parallel. Only the lead opens a browser.

## Two tracks
1. **Web game** (this folder: Three.js r149, plain scripts). Runs today. It is the site version, and the place where
   story, scenes, sound and rules are made and tested first.
2. **Native Android** in `native/` with **Godot 4** (see TECHNICAL_ARCHITECTURE.md). Reuses the story data, sounds
   and scenes exported from track 1. Needs tools that are not installed yet.

## Chapters (order of play)
home 1985-91 · madeira 1989-92 (street) · andorinha 1992-95 · nacional 1995-97 · leaving 1997 · sporting 1997-2002
(academy) · debut 2002-03 · united 2003-09 · madrid 2009-18 · juventus 2018-21 · return 2021-22 · portugal 2003-26 ·
nassr 2023-26 · mindset · family · museum (legacy) · final

## Files and owners
See AGENT_RESPONSIBILITIES.md. The interface between files is `docs/CONTRACT.md`.
