You are the "scenes" builder. You own ONLY js/world-journey.js, js/world-gym.js, js/world-pitch.js and context/agents/scenes.md.
1. js/world-pitch.js style nacional has NaN vertices in a mesh called 'prop'. Find the root cause and fix it. Do not hide it with a filter.
2. js/world-journey.js part 'lisbon' is a stub of boxes. Build it for real: the academy dormitory at night in 1997. A shared room with bunk beds with rumpled blankets, desks, school books, boots, bags, posters without
   real faces or logos, a radiator, a window with rain and city lights; a door on to a long corridor with a pay phone, notice board, strip lights, one flickering, lino floor with wear. Lonely, blue and one warm lamp.
   Anchors bed, window, phone, corridor, exit must keep working with js/chapters.js.
3. js/world-gym.js is a stub. Build it for real from the contract: weights, mats, mirror wall, bench, bikes, cold bath, small kitchen, rest corner, information board, and the outdoor track with lanes, a rebound wall,
   trees, floodlight and a view. Early morning light.
4. Look at airport, plane, andorinha and nacional for unfinished parts, and make airport and plane build at least twice as fast (they take 9 and 12 seconds in node, so the player waits). Same look, less work.
Match the quality of js/world-home.js and js/world-street.js: wear, dirt, varied colour, no plastic. Check with `node tests/all.js journey`, `node tests/all.js gym`, `node tests/all.js pitch`. It must print ALL PASS.
