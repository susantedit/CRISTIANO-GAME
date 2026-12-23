# Next session: start here

State on 23 December 2026, 13:50 (version 3 rebuild under way). The game runs after every commit.

## Working right now
- In the app: six agents (early-life, career, home, pitch, journey, character). Notes: `context/agents/<name>.md`.
- In a command window: `run-cli-team.cmd` runs the Claude CLI on Opus 5.6, extra high effort, ONE BY ONE:
  audio, gameplay, graphics, review. It waits for the CLI's own usage limit (reset 3:15 pm) and remembers finished jobs in
  `context/agents/cli-status.json`. Run the same file again to carry on. Briefs: `context/briefs/`.

## Done and seen running in the browser (early check only, not full play-tests)
Menu, 19 chapters in life order, people and objectives code, free roam, timeline page, new settings, versioned saves, the new
ending lines. The house, goodbye, mindset and family chapters load without errors with rough scenes.

## Next steps, in order
1. When an agent reports: run `node --check` and `node tests/smoke.js <world>`, look at it in the browser, send notes back.
2. When gameplay is in: teach tests/bot.js the kinds sweep, keepups, passing, sprint, match, rebound and the task types visit, do, boards.
3. Play all 19 chapters with the bot, one at a time, then free roam (day, evening, night), a save made in version 2, and a damaged save.
4. Check Low, Medium and High really differ and note the frame times in PERFORMANCE_REPORT.md.
5. Photos for the new chapters (PHOTO map in js/game.js), only licensed ones.
6. Native app (native/): needs the owner's yes to download Godot 4, a Java kit and the Android build tools on to H:, and to accept
   Google's Android SDK licence. Nothing has been downloaded. First test: does Godot 4 open on this HD 4000?
7. Fill the remaining context files, commit, update the hosted page.

Hosted version 2 (live, private): https://claude.ai/artifact/SMWXHZuuqJySkytvY3EawH
Update that same page (do not make a new one); leave out v1, tests, tools, docs, context, native, .claude.
