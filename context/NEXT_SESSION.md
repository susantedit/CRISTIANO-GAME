# Next session: start here

State on 23 December 2026, 13:53. The app session reached its 5-hour limit (resets 18:25 Nepal time). The game runs after every commit.

## Teams
- Finished: early-life (data/life-early.js, research and notes). Its corrections are in the game.
- Cut off by the limit, work saved in files, probably unfinished: career (data/life-career.js), home (js/world-home.js, js/world-street.js),
  pitch (js/world-pitch.js), journey (js/world-journey.js; js/world-gym.js is only a stub), character (js/character.js had NOT been changed yet).
  No notes file in context/agents/ means that agent did not finish. Check each with `node --check` and `node tests/smoke.js <world>`,
  then restart it with its line in AGENT_RESPONSIBILITIES.md and docs/CONTRACT.md. Start one or two at a time: six used about 80 % of a 5-hour limit in 25 minutes.
- Claude CLI window (`run-cli-team.cmd`): audio, gameplay, graphics, review, one by one, from 3:15 pm. State: context/agents/cli-status.json.

## Next steps, in order
1. Check and finish the scenes above. CELEBRATIONS AND CHARACTERS come first: it is the owner's main complaint and nothing is done yet.
2. When gameplay is in: teach tests/bot.js the kinds sweep, keepups, passing, sprint, match, rebound and the task types visit, do, boards.
3. Play all 19 chapters with the bot, then free roam (day, evening, night), a version 2 save and a damaged save. Record in TESTING_REPORT.md.
4. Check that Low, Medium and High really differ. Note frame times in PERFORMANCE_REPORT.md.
5. Test app file for a phone: `bash native/build-test-apk.sh` (needs dl/templates.tpz.ok and the SDK packages, see below).
6. Native port: player, ball, camera, characters, boards, chapters, saves, sound. Scenes already come across.
7. Fill the remaining context files, commit, update the hosted page.

## Native app: what is proven
- Godot 4.8 opens on this PC (HD 4000, through ANGLE). Exported street: 1.8 MB, loads in 0.7 s, 26 frames a second at 960x540 with the PC busy.
- Export scenes: `node tools/scene-saver.js`, open http://localhost:8138, fetch and run tools/export-worlds.js in the page, `await exportWorld('street', G.worlds.street({}))`.
- Look at one: `. /h/android-tools/env.sh; cd native; $GODOT --path . -- --world=street --shot=H:/android-tools/street.png`
- The light was too strong; tone mapping white 16 and equal light values were just set and NOT looked at yet.
- Not carried over: points (dust), point lights, custom shaders (crowd, sky).
- Not proven: building an app file, running on a phone.

## Tools in H:\android-tools (approved by the owner on 23 December 2026)
godot 4.8, jdk 17, Android command-line tools: installed. Downloads: `bash /h/android-tools/get.sh` carries on where it stopped (templates.tpz, 1.35 GB).
SDK packages: see sdk.log. If sdk/platforms or sdk/build-tools is missing, run sdkmanager again for platform-tools, platforms;android-36, build-tools;36.1.0.
debug.keystore is for tests only. The release key must be made by the owner and never stored in this folder.
App id com.madeira.thejourney is provisional: it can never change after the first upload to Google Play.

Hosted version 2 (live, private): https://claude.ai/artifact/SMWXHZuuqJySkytvY3EawH
Update that same page (do not make a new one); leave out v1, tests, tools, docs, context, native, .claude.
