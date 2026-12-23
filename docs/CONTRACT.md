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

---
# Version 3 additions (life story rebuild, December 2026)

Test without a browser: `node tests/smoke.js <world> '<json opts>'` and `node tests/smoke.js character`. It must print PASS.

## New worlds
Same world interface as above. Real scale, distinct places, no plastic look: use texture, wear, dirt, varied colour,
contact shadows painted into textures. Doors and rooms need openings at least 1.2 m wide and 2.3 m high so the
follow camera works; ceilings at least 2.9 m or left open above the camera. Every anchor must be reachable on foot.

home (js/world-home.js) opts {}: a small working-class hillside house in Santo Antonio, Funchal, 1980s, daytime, tin or tile roof,
        with a walkable kitchen, a shared children's bedroom, a yard with washing line, vegetable patch, wall, lane outside, sea far below.
        anchors: door, kitchen, bedroom, photo (wall of family photographs), yard, washing, broom, ball, lane, view, exit
street  (js/world-street.js, exists): add anchors `sweep` (a stretch of street to clean), `friends` (where the other children wait), `cafe`.
        world.sweepSpots = [{x, z} x 10] on the road near `sweep`: leaves and dust the player clears. world.clearSpot(i) hides one, world.resetSpots().
pitch   (js/world-pitch.js) opts {style:'andorinha'|'nacional'}: a small island club ground. andorinha: hard dirt pitch 60 x 38 cut into a hillside,
        chicken-wire fence, small concrete changing block, kit shed. nacional: worn grass 90 x 56, one small covered stand, mountains behind.
        Two goals. anchors: gate, shed, changing, bench, touchline, pitch (centre), passing, shoot, sprintStart, sprintEnd, board, exit
journey (js/world-journey.js) opts {part:'airport'|'plane'|'lisbon'}: airport = Madeira departure hall, 1997, glass on to the runway;
        plane = a small jet cabin the player walks down, window with sea and island (`world.setView(k)` 0 island to 1 Lisbon);
        lisbon = academy dormitory room and corridor at night, bunk beds, pay phone in the corridor, window with city lights.
        anchors airport: family1..family4 (people stand here), checkin, window, gate, exit. plane: seat, window, exit. lisbon: bed, window, phone, corridor, exit
gym     (js/world-gym.js) opts {}: a private training room and a short outdoor track beside it.
        anchors: weights, track, trackEnd, wall (ball rebound wall), recovery (cold bath), kitchen, sleep, board, exit

world.people = [{x, z, yaw, role, kit}] is optional in any world: the lead places characters there.
roles: mother, father, brother, sister, friend, coach, teammate, fan, traveller.

## Character additions (js/character.js)
opts.age: 'small' (about 6), 'child' (about 12, same as child:true), 'teen' (about 17), 'adult'. opts.clothes: 'kit'|'casual'|'dress'|'coat'|'suit'.
opts.detail: 'low'|'medium'|'high' (triangles: about 2k, 6k, 12k).
New one-shots: 'pass', 'tackle', 'fall', 'getup', 'sweep' (loops while opts.hold seconds), 'hug', 'wave', 'cry' (head down, hand to face), 'clap',
'sit', 'point', 'trap', 'stumble'.
New celebrations: 'corner' (run, slide to a stop at the flag), 'knees' (long knee slide), 'heart' none (do not invent), 'fists', 'badge',
'sky' (points up), 'crowd' (hand to ear), 'pile' (for team-mates arriving), 'trophy' (jumps with the cup).
G.CELEBRATIONS = [names], G.ACTIONS = [names]. The existing 'leap' (run, jump, turn, land wide) stays the signature and must look best of all.
ch.speedFor(action) optional: metres per second the action wants the body to travel. No sliding feet, no pops: blend in and out.

## Graphics (js/engine.js, js/gfx.js)
G.gfx = { level:'low'|'medium'|'high', auto:true|false, set(level|'auto'), fps(30|60|0), showFps(bool), info() }. G.quality stays 'low' or 'high' for old code
('medium' and 'high' both read as 'high'). Each level really changes: render scale, shadow size and range, texture size limit, far detail,
grass, particles, crowd density, post effects (high only: bloom, colour grade, vignette; written by hand, no example files).
G.on.gfx(level) is called after a change so worlds may react through world.setDetail(level) (optional).

## Sound (js/audio.js)
Buses: Snd.level(name, 0..1) for master, music, fx, voice, ambient; Snd.mute(bool). Snd.scene(bed) beds: street, training, stadium, hall, dark (exist),
home, pitch, airport, plane, dorm, gym, night. Snd.score(mood) moods: calm, drive, grand (exist), home, farewell, lonely, loss, hope, triumph, defeat, none.
Snd.at(name, x, y, z, vol) places a sound in space; Snd.listener(x, y, z, yaw) once per frame.
New effects: sweep, door, phone, hug, footstep surfaces (stone, grass, wood, dirt, carpet, tile), chant, announce, clap, confetti, train, plane, bird, kettle.
Snd.say(id, text) plays assets/voice/<id>.mp3 when present, else the device's own speaking voice; Snd.hush() stops it; returns seconds or 0.
All music original (made by the code). Nothing copied from songs or broadcasts.

## Challenges (js/challenges.js) new kinds
sweep {spots, time}, keepups {need}, passing {mates, need, time}, sprint {from, to, time}, match {mates, rivals, need, time, size}, rebound {need, time}.
Same start and result callbacks as the existing kinds.

## Story data
data/life-early.js and data/life-career.js each do `G.life = G.life || {chapters:{}, timeline:[], people:[], narration:{}}` and add to it:
chapters[id] = { id, title, place, years, intro:[3 short lines], outro:[2 short lines], memories:[{id, date, title, text, label?, src:[urls]}] }
timeline: [{ y:1985, date:'5 February 1985', title, text, kind:'life'|'club'|'country'|'award'|'setback', src:[urls] }] - every year 1985 to 2026 has at least one.
people: [{ id, name, role, text, src }]   narration[id] = text the narrator speaks (40 to 70 words per chapter opening and ending: '<chapter>-in', '<chapter>-out').
label is 'Dramatised' or 'Often told, not confirmed' when needed. Text for each memory 40 to 60 words, plain English, no quotes over 14 words.
