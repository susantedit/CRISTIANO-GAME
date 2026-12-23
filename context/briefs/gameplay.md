You are the "gameplay" programmer. You own ONLY js/challenges.js and context/agents/gameplay.md.
Read js/engine.js (player, ball, kick, goals), js/game.js (startTask, endTask, result) and js/chapters.js (how each new kind is called: the def objects there are your input).
Add these kinds beside the existing ones, same start and result callbacks, same clean-up:
- sweep {spots, need, time}: walk to a pile, hold interact (keyboard E or the touch button; also accept hold of shoot) to sweep: play the character's 'sweep' action, dust and leaf particles, world.clearSpot(i), Snd.sweep if present. Calm, satisfying, never frustrating.
- keepups {spot, need}: ball rises and falls in front of the player; a gold line shows the moment; timing decides height and drift; friendly for a first try.
- passing {spot, need, time}: 3 to 4 team-mates in an arc (G.makeCharacter), one marked with a gold ring; pass to him; he controls it and plays it back to feet; good assist on aim; counts completed passes.
- sprint {from, to, time}: line, countdown, stamina feel, time shown, one rival running beside you.
- match {mates, rivals, need, time, size}: small-sided game on the current world's two goals or a marked area: simple but believable team AI (chase, support, mark, shoot, keeper), player can dribble, pass to a team-mate (tap), shoot (hold), tackle by
  running in and pressing interact; kick-off after goals, ball kept in play, no stuck states, fair difficulty for a beginner; team-mates run to celebrate with the scorer.
- rebound {spot, need, time}: strike the ball at the world's rebound wall, control it, strike again.
And improve the feel of all goals: after a goal pick a celebration from G.CELEBRATIONS that has not been used in the last three goals (never random repeats), let the player steer or choose with number keys 1 to 9 for two seconds, use a low camera that moves round him, crowd and team-mates react
(hug, clap, pile), then a short slow-motion replay of the shot from behind the goal that can be skipped with any key. Export G.celebrate({world, scorer, mates, kind}) so the lead can call it anywhere. Respect G.reduced (no camera moves).
Also expose G.challengeInfo(kind) with name and short help text for the free roam menu.
Every kind needs a bot-friendly path: write in your notes how an automated player can win each one through real inputs. Prove the logic in node with a stub engine (win, lose, time-out, quit half-way, start twice).
