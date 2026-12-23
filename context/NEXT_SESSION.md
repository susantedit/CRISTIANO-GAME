# Next session: start here

State on 23 December 2026 (version 3 rebuild under way).

1. Six agents were started on: data/life-early.js, data/life-career.js, js/world-home.js (+ world-street.js),
   js/world-pitch.js, js/world-journey.js + js/world-gym.js, js/character.js.
   Each writes its state in `context/agents/<name>.md`. If a file is missing or half done, restart that agent with the
   same brief: the ownership table in AGENT_RESPONSIBILITIES.md and the interface in docs/CONTRACT.md say what is needed.
2. Not started yet: audio (js/audio.js), graphics levels (js/engine.js, js/gfx.js), gameplay kinds (js/challenges.js).
3. Lead work: new chapters in js/game.js / js/chapters.js, story mode and free roam, characters placed from world.people,
   narration, saves with a version number, settings for graphics and sound.
4. Then: play every chapter with tests/bot.js in the browser, one at a time. Fix. Commit.
5. Native app: needs the owner's yes to download Godot 4, a Java kit and the Android build tools on to H: and to accept
   Google's Android SDK licence. Nothing has been downloaded.

Hosted version 2 (live, private): https://claude.ai/artifact/SMWXHZuuqJySkytvY3EawH
Update that same page (do not make a new one); leave out v1, tests, docs, context, native, .claude.
