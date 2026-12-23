# RONALDO: THE JOURNEY TO GREATNESS - team contract

A playable third-person football documentary. Plain browser scripts, no build step, no bundler,
no imports. `THREE` is the global UMD build r149 (core only: no GLTFLoader, no examples).
Every file is an IIFE that adds to the global `window.G = window.G || {}`.
Each agent edits ONLY the files it owns. Units: metres, Y up, seconds, radians.
Yaw 0 faces -Z; forward = (-sin yaw, 0, -cos yaw).

Colour setup (done by the engine): `THREE.ColorManagement.legacyMode = false`, sRGB output, ACES tone mapping.
Colour textures need `encoding = THREE.sRGBEncoding`.

## Hard performance budget (target machine: Intel HD Graphics 4000, 1366x768, 30+ fps)
- Whole scene under 350k triangles and 120 draw calls. Use InstancedMesh and merged geometry.
- MeshLambertMaterial for big surfaces. MeshStandardMaterial with `envMap: G.env` only for metal, glass and polished floors.
- At most 4 lights besides the engine's sun and hemisphere. World lights never cast shadows.
- The engine owns ONE shadow-casting sun that follows the player. Set castShadow only on small nearby props, receiveShadow on floors.
- InstancedMesh: set frustumCulled = false. Canvas textures 2048 at most. Deterministic random only: `G.rng(seed)` returns () => 0..1.
- No Math.random in construction, no per-frame allocation in update().

## Provided by the engine (js/engine.js, lead)
G.env (PMREM texture), G.rng(seed), G.canvasTex(w,h,draw,{repeat,srgb}) -> CanvasTexture, G.glowTex,
G.loadTex(url) -> Promise<Texture> (sRGB, cached), G.quality 'low'|'high', G.reduced (reduced motion),
G.mergeGeos([geo...]) -> BufferGeometry (position, normal, uv, optional color).

## World interface: `G.worlds.<name> = (opts) => world`
world = {
  group,                       // THREE.Group, everything visible
  spawn: {x, z, yaw},
  height(x, z) -> y,           // walkable ground height
  bounds: {x0, x1, z0, z1},    // player and ball stay inside
  colliders: [                 // solid things. h = top height above ground (ball can fly over)
    {type:'box', x, z, hx, hz, rot, h}, {type:'circle', x, z, r, h}],
  goals: [{x, z, yaw, w, h, d}],   // goal mouth centre on the ground; yaw = direction the mouth faces (out to the field)
  anchors: {id: {x, y, z, yaw}},   // places where the lead puts memories, challenges, doors
  sky: {top, horizon, bottom, glow, glowDir:[x,y,z], stars 0..1, moon bool},   // hex colours
  light: {sun, sunColor, sunDir:[x,y,z], hemi, hemiSky, hemiGround, exposure, fog, fogDensity},
  update(dt, t, playerPos),    // small ambience
  cheer(level),                // optional: crowd reacts (stadiums)
  setLights(k),                // optional 0..1 floodlights off to on (stadiums; used in the finale)
  setScreen(url),              // optional: photo on the giant screens
  dispose()
}

### Worlds and required anchors
street  (js/world-street.js): Funchal hillside street at dusk that opens on a small walled concrete court with one goal.
        anchors: ball, home, club, church, viewpoint, court (centre of court), courtgoal, exit
training (js/world-training.js): Lisbon academy training ground in warm morning daylight, two goals on one 60 x 40 pitch, club building, trees, cones, mannequins, benches.
        anchors: gate, building, dorm, noticeboard, slalomStart, slalomEnd, shoot, pitch, exit
stadium (js/world-stadium.js) opts {style, palette:[4 hex], led:'text', night:true|false}, style in
        'oldtrafford','bernabeu','turin','portugal','riyadh','final'. Pitch 105 x 68 on X, goals at x = +-52.5.
        A walkable tunnel under the south (+Z) long stand leads on to the pitch at the halfway line.
        anchors: tunnel, tunnelMid, tunnelExit, bench, centre, spotR, spotL, freekick, cornerR, podium, screenView, exit
gallery (js/world-gallery.js) opts {theme:'united'|'madrid'|'goat', exhibits:[{id, kind, label}]}: a dark modern museum hall.
        kind: 'bigears','ballon','euro','nations','league','cup','boot','shirt','photo'. exhibits stand on lit plinths, photos hang framed.
        anchors: entrance, exit, and one per exhibit id. Also world.exhibits = {id: Object3D} (engine lets the visitor rotate them).

## Character interface (js/character.js): `G.makeCharacter(opts) => ch`
opts {shirt, shirt2, pattern:'plain'|'stripes'|'hoops'|'halves', shorts, socks, trim, number:'7', skin, hair, boots, gloves:false, child:false, long:false}
ch = {
  group,                       // origin at the feet, model faces -Z at rotation.y = 0
  height,
  setKit(opts),
  update(dt, {speed, grounded, vy, turn, dribble}),  // m/s; blends idle, walk (1.6), run (4.5), sprint (8)
  act(name, opts),             // one-shot, returns duration. 'kick' {power 0..1, left}, 'header', 'jump', 'celebrate' {kind:'leap'|'arms'|'slide'|'calm'},
                               // 'dive' {dir:-1..1, high 0..1}, 'lift' (raise a trophy), 'interact', 'overhead'
  busy,                        // true while a one-shot locks movement
  contact,                     // seconds after act('kick') at which the boot meets the ball
  hand,                        // Object3D between the raised hands, for a trophy
  dispose()
}
It is a generic number 7 footballer, not a likeness of a real person: no facial likeness, no crests, no sponsor logos.

## Story data (data/story.js): `G.story` (schema in the historian brief)
