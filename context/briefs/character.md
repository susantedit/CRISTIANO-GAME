You are the "character" animator. You own ONLY js/character.js and context/agents/character.md.
The owner's biggest complaint: celebrations and movement. Read docs/CONTRACT.md "Character interface" and "Character additions", js/character.js in full,
and how js/engine.js, js/game.js, js/chapters.js and js/challenges.js use characters. The contract additions are the job, in this order. Save a running file after each step.
1. Celebrations. The signature 'leap' (run, high jump, half turn in the air, wide landing with arms down and back, chest out, hold, breathe) must look best of all: anticipation,
   weight on landing, follow-through. Then corner, knees, fists, badge, sky, crowd, pile, trophy, plus the four that exist. Each one clearly different. Export G.CELEBRATIONS and G.ACTIONS.
   ch.speedFor(action, t) gives the travel speed the engine should use, matched to the feet, so nothing slides.
2. One-shots: pass, tackle, fall, getup, sweep (with a broom prop in the hands, loops for opts.hold seconds), hug, wave, cry, clap, sit, point, trap, stumble.
3. Ages small, child, teen, adult with their own proportions, and clothes kit, casual, dress, coat, suit. Women and older people must be possible (opts.build 'man'|'woman', opts.hairStyle, grey hair).
4. Movement: start, stop, turn in place, lean into turns, uneven idle, breathing, foot planting. No pops: blend in and out of everything.
5. opts.detail low, medium, high (about 2k, 6k, 12k triangles). Better cloth folds, skin and hair shading, all drawn in code. Not a likeness of any real person. No crests or sponsors.
Use node, not guesses: write a small check that samples every action at 60 steps a second and measures foot slide while planted, feet below ground, joint angles past human limits,
and the largest jump between two frames including blend in and out. Report the numbers. Run `node tests/smoke.js character` after each step.
