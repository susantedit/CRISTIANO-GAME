You are the "graphics" engineer. You own ONLY js/engine.js, js/gfx.js (new, loaded before engine.js; keep it safe if either loads first) and context/agents/graphics.md.
1. Three real levels, G.gfx as in the contract. LOW: render scale .7 to .85, small near shadow, no post effects, short far detail, thin grass, few particles, textures capped at 1024 where the engine
   creates them. MEDIUM: scale up to 1, 1024 shadow, better light, medium grass and particles. HIGH: scale up to the device ratio (max 2), 2048 soft shadow with wider range, bloom, colour grade, light vignette,
   gentle film-like contrast, sharper textures, dense grass, light shafts or haze where cheap. Hand-written post chain with half-size bloom targets; skip it entirely when off. No example files.
   Auto picks a level from the GPU name, memory, cores, screen size and a short measured warm-up, and steps down (never up and down repeatedly) when frames are slow. Intel HD 4000 must land on LOW and hold 30 fps.
2. Frame rate choice 30, 60 or unlimited; an FPS and frame-time display (G.gfx.showFps) that is a small plain element; G.gfx.info() returns level, scale, fps, triangles, calls.
3. Changing level while playing must work at once, without a reload, a black screen or a leak. Keep G.quality working for old code and fire G.on.gfx and world.setDetail.
4. Better picture at every level where it is cheap: sky with a real sun disc and soft clouds, height fog that matches the horizon colour, contact shadow under characters and ball, warmer sun and cooler shade,
   a grass system G.grass(area) worlds or the engine can use on 'grass' surfaces near the player (instanced blades that move in the wind, density by level).
5. Characters: the player's and others' updates must stay cheap. Add G.follow travel support: when P.ch.move or P.ch.speedFor asks for it during a one-shot, move the player forward with collision so knee slides and corner runs travel.
   Add G.addPerson(ch, x, z, yaw) / G.removePeople() for up to 24 standing characters updated at a lower rate when far away.
6. Lifecycle: pause rendering when hidden, recover from a lost WebGL context, handle resize and rotation, safe-area insets, no per-frame allocation.
7. Touch: fix anything clumsy you find in the joystick and swipe code; support two thumbs and a gamepad (standard mapping).
Read js/game.js to see what it uses from G. Prove what you can in node with a stub renderer, and write in your notes exactly what the lead must look at in the browser on each level.
