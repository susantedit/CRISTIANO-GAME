/* The chapters added in version 3, and the order of the whole life story.
   game.js calls G.lifeChapters(helpers) and receives {defs, order}. Text comes from data/life-*.js (G.life).
   from: which part of G.life.chapters feeds the chapter; take: [first, last) memories when one part feeds several. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.lifeChapters = h => {
  const { stad, KIT, RIVAL, spotOf } = h, D = 'Dramatised';
  KIT.small = { ...KIT.child, age: 'small' };
  KIT.andorinha = { ...KIT.child, shirt: '#e8e6df', shirt2: '#2b5fa8', shorts: '#2b5fa8', socks: '#e8e6df', trim: '#2b5fa8', number: '7' };
  KIT.nacional = { ...KIT.child, shirt: '#17181a', shirt2: '#f1f0ec', pattern: 'stripes', shorts: '#17181a', socks: '#17181a', trim: '#f1f0ec', number: '7' };
  KIT.traveller = { ...KIT.child, clothes: 'coat', shirt: '#3d5169', shorts: '#2b2f36', number: '' };
  KIT.dorm = { ...KIT.child, clothes: 'casual', shirt: '#6b7a70', shorts: '#2b2f36', number: '' };
  KIT.teen = { ...KIT.sporting, age: 'teen' };
  KIT.gym = { ...KIT.portugal, shirt: '#1b1c1e', shirt2: '#1b1c1e', shorts: '#1b1c1e', socks: '#e9e7e0', trim: '#c9a55c', number: '' };
  KIT.dark = { ...KIT.gym, clothes: 'suit' };
  const near = (w, a) => G.nearestGoal(w.anchors[a].x, w.anchors[a].z);
  const four = [[-.36, .7], [.36, .7], [-.36, .27], [.36, .27]];
  const defs = [
    { id: 'home', from: 'home', kit: 'small', surface: 'stone', mood: 'home', bed: 'home', title: 'A small house on the hill', place: 'Santo Antonio, Funchal', years: '1985 to 1991', build: () => G.worlds.home({}), start: 'This is where he grew up. Walk through the house first.', spread: ['kitchen', 'bedroom', 'photo', 'yard', 'lane', 'view'],
      tasks: [
        { id: 'look', type: 'visit', at: ['kitchen', 'bedroom', 'photo'], label: 'Look around the house', next: 'Six people lived here. Now help in the yard.' },
        { id: 'sweep', type: 'play', at: 'broom', label: 'Pick up the broom in the yard', sign: 'Sweep the yard', tag: D, how: 'Walk to each pile of leaves and hold {act} to sweep it away.', def: w => ({ kind: 'sweep', spots: w.sweepSpots, need: 8, time: 100 }) },
        { id: 'ball', type: 'ball', at: 'ball', label: 'Find the football', next: 'His own ball. See how long you can keep it up.' },
        { id: 'keep', type: 'play', at: 'yard', label: 'Keep the ball in the air', sign: 'Keep it up', how: 'Press {shoot} each time the ball drops to the gold line.', def: w => ({ kind: 'keepups', spot: spotOf(w, 'yard'), need: 6 }) }
      ] },
    { id: 'andorinha', from: 'andorinha', kit: 'andorinha', surface: 'dirt', mood: 'home', bed: 'pitch', title: 'The kit man\'s son', place: 'Andorinha, Funchal', years: '1992 to 1995', build: () => G.worlds.pitch({ style: 'andorinha' }), start: 'His father looked after the kit here. Start at the shed.', spread: ['gate', 'shed', 'changing', 'bench', 'touchline', 'board'],
      tasks: [
        { id: 'kit', type: 'do', at: 'shed', act: 'interact', label: 'Collect the shirts from the shed', sign: 'Collect the shirts', text: 'His father helped at Andorinha in his spare time and looked after the shirts and the balls. That is how the boy came to the club.' },
        { id: 'pass', type: 'play', at: 'passing', label: 'Pass with your team-mates', sign: 'Passing', how: 'Look at the team-mate with the gold ring and tap {shoot} to pass. Hold it longer for a harder pass.', def: w => ({ kind: 'passing', spot: spotOf(w, 'passing'), need: 5, time: 60 }) },
        { id: 'sprint', type: 'play', at: 'sprintStart', label: 'Race to the far side', sign: 'Sprint', how: 'Hold {sprint} and run for the far gate.', def: w => ({ kind: 'sprint', from: spotOf(w, 'sprintStart'), to: spotOf(w, 'sprintEnd'), time: 9 }) },
        { id: 'match', type: 'play', at: 'pitch', label: 'Play a match', sign: 'First to two', how: 'Three against three. Score two goals before they do.', def: () => ({ kind: 'match', mates: 2, rivals: 3, need: 2, time: 150, size: 'child' }) }
      ] },
    { id: 'nacional', from: 'nacional', kit: 'nacional', surface: 'grass', mood: 'drive', bed: 'pitch', title: 'A bigger club', place: 'Nacional, Funchal', years: '1995 to 1997', build: () => G.worlds.pitch({ style: 'nacional' }), start: 'Real grass this time. Walk on to the pitch.', spread: ['gate', 'changing', 'bench', 'touchline', 'board', 'shed'],
      tasks: [
        { id: 'pass', type: 'play', at: 'passing', label: 'Quick passing', sign: 'Quick passing', how: 'Eight passes in a minute. Look at the team-mate with the gold ring and tap {shoot}.', def: w => ({ kind: 'passing', spot: spotOf(w, 'passing'), need: 8, time: 60 }) },
        { id: 'shoot', type: 'play', at: 'shoot', label: 'Shooting practice', sign: 'Shooting', how: 'Four targets in 70 seconds. Hold {shoot} for power.', def: w => ({ kind: 'targets', spot: spotOf(w, 'shoot'), goal: near(w, 'shoot'), need: 4, time: 70, radius: .6, places: four }) },
        { id: 'match', type: 'play', at: 'pitch', label: 'Play for Nacional', sign: 'Match', how: 'Four against four. Score two goals before they do.', def: () => ({ kind: 'match', mates: 3, rivals: 4, need: 2, time: 170, size: 'child' }) }
      ] },
    { id: 'goodbye', from: 'leaving', take: [0, 2], narrIn: 'leaving-in', kit: 'traveller', surface: 'tile', mood: 'farewell', bed: 'airport', title: 'Goodbye', outro: 'He was 12. The plane was waiting.', place: 'Madeira airport', years: '1997', build: () => G.worlds.journey({ part: 'airport' }), start: 'Your family has come to the airport. Say goodbye to each of them.', spread: ['checkin', 'window'], noBall: true,
      tasks: [
        { id: 'bye', type: 'visit', at: ['family1', 'family2', 'family3', 'family4'], act: 'hug', tag: D, label: 'Say goodbye to your family', next: 'Now the walk to the gate.' },
        { id: 'gate', type: 'reach', at: 'gate', r: 2.6, label: 'Walk to the gate' }
      ] },
    { id: 'flight', from: 'leaving', take: [2, 3], kit: 'traveller', surface: 'carpet', mood: 'farewell', bed: 'plane', title: 'The flight', lines: ['He had never lived anywhere but the island.', 'Now he was flying to a city almost 1,000 kilometres away.'], outro: 'Next stop, Lisbon.', place: 'Between Funchal and Lisbon', years: '1997', build: () => G.worlds.journey({ part: 'plane' }), start: 'Find your seat.', spread: ['window'], noBall: true,
      tasks: [
        { id: 'seat', type: 'do', at: 'seat', act: 'sit', hold: 9, view: true, tag: D, label: 'Sit by the window', sign: 'Sit by the window', text: 'The island gets smaller, then there is only cloud. Lisbon is almost 1,000 kilometres from home. He was 12.' }
      ] },
    { id: 'lisbon', from: 'leaving', take: [3, 99], narrOut: 'leaving-out', kit: 'dorm', surface: 'carpet', mood: 'lonely', bed: 'dorm', title: 'The first nights', lines: ['Sporting gave its young players a bed, a school and a training plan.', 'He was 12, and he was homesick.'], place: 'Sporting academy, Lisbon', years: '1997', build: () => G.worlds.journey({ part: 'lisbon' }), start: 'It is late and everyone is asleep. There is a phone in the corridor.', spread: ['window', 'corridor', 'bed', 'phone'], noBall: true,
      tasks: [
        { id: 'phone', type: 'do', at: 'phone', act: 'interact', then: 'cry', hold: 4, tag: D, sound: 'phone', label: 'Call home', sign: 'Call home', text: 'He has said he cried almost every day at first and missed his family badly. Calls home were short. This scene is staged: nobody recorded what was said.' },
        { id: 'bed', type: 'do', at: 'bed', act: 'sit', hold: 3, label: 'Go back to bed', sign: 'Try to sleep', text: 'Training starts in the morning. He stayed.' }
      ] },
    { id: 'debut', from: 'debut', kit: 'teen', surface: 'grass', mood: 'drive', bed: 'stadium', title: 'The night they noticed', place: 'Lisbon', years: '2002 to 2003', build: stad('portugal', ['#0f7a43', '#0f7a43', '#f1f1ec', '#16181a'], 'LISBON  2002 TO 2003'), start: 'First-team football. Walk out of the tunnel.', only: ['sporting-debut', 'sporting-friendly'],
      tasks: [
        { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
        { id: 'first', type: 'play', at: 'spotR', label: 'Score your first goals', sign: 'First goals', how: 'Two goals in 60 seconds. A new ball waits in the gold ring after each shot.', def: () => ({ kind: 'rush', goal: G.nearestGoal(52, 0), need: 2, time: 60 }) },
        { id: 'run', type: 'play', at: 'centre', label: 'Take on the famous visitors', sign: 'August 2003', how: 'Run at three defenders and score. They are slow to turn, so change direction late.', def: () => ({ kind: 'dribble', goal: G.nearestGoal(-52, 0), need: 1, kicks: 4, rivals: RIVAL, defenders: [[31, -6], [27, 6], [17, 0]] }) }
      ] },
    { id: 'mindset', from: 'mindset', kit: 'gym', surface: 'wood', mood: 'drive', bed: 'gym', title: 'The work nobody sees', place: 'Training, away from the crowd', years: 'All of his career', build: () => G.worlds.gym({}), start: 'Start with the ball against the wall.', spread: ['board', 'kitchen', 'recovery', 'sleep', 'weights', 'track'],
      tasks: [
        { id: 'wall', type: 'play', at: 'wall', label: 'Work the ball off the wall', sign: 'Rebound wall', how: 'Hit the wall, control the rebound, hit it again. Ten times in 45 seconds.', def: w => ({ kind: 'rebound', spot: spotOf(w, 'wall'), need: 10, time: 45 }) },
        { id: 'track', type: 'play', at: 'track', label: 'Sprint on the track', sign: 'Sprint', how: 'Hold {sprint} from the line to the end.', def: w => ({ kind: 'sprint', from: spotOf(w, 'track'), to: spotOf(w, 'trackEnd'), time: 6 }) },
        { id: 'cold', type: 'do', at: 'recovery', act: 'sit', hold: 4, label: 'Recover in the cold bath', sign: 'Cold bath', text: 'Recovery is part of the work. The boards in this room say which habits he and his coaches have described in public.' }
      ] },
    { id: 'family', from: 'family', kit: 'dark', surface: 'stone', mood: 'loss', bed: 'hall', title: 'The people behind him', place: 'Family and friends', years: '1985 to today', build: () => G.worlds.gallery({ theme: 'goat', exhibits: [] }), start: 'Walk the hall and read about the people who carried him.', noBall: true,
      where: (w, c) => { const s = w.spawn, e = w.anchors.exit, L = Math.hypot(e.x - s.x, e.z - s.z), ux = (e.x - s.x) / L, uz = (e.z - s.z) / L, rows = Math.ceil(c.memories.length / 2), gap = (L - 9) / Math.max(1, rows); return Object.fromEntries(c.memories.map((m, i) => { const k = 5.5 + gap * Math.floor(i / 2), q = i % 2 ? -1 : 1, x = s.x + ux * k - uz * q * 3, z = s.z + uz * k + ux * q * 3; return [m.id, { x, z, yaw: Math.atan2(uz * q, -ux * q) }]; })); },
      tasks: [{ id: 'read', type: 'boards', need: 4, label: 'Read about four of the people' }] }
  ];
  const order = ['home', 'madeira', 'andorinha', 'nacional', 'goodbye', 'flight', 'lisbon', 'sporting', 'debut', 'united', 'madrid', 'juventus', 'return', 'portugal', 'nassr', 'mindset', 'family', 'museum', 'final'];
  /* more to do in chapters that already existed */
  const more = {
    madeira: [
      { id: 'sweep', type: 'play', at: 'sweep', label: 'Help the neighbours clean the street', sign: 'Sweep the street', tag: D, how: 'Everyone is out with a broom today. Walk to each pile of leaves and dust and hold {act} to sweep it away.', def: w => ({ kind: 'sweep', spots: w.sweepSpots, need: 8, time: 110 }) },
      { id: 'friends', type: 'play', at: 'court', label: 'Play the other children on the court', sign: 'Street match', how: 'Two against two. First to three goals.', def: () => ({ kind: 'match', mates: 1, rivals: 2, need: 3, time: 150, size: 'child' }) }
    ],
    sporting: [
      { id: 'burgers', type: 'do', at: 'gate', act: 'interact', tag: D, label: 'Go out for the late burgers', sign: 'Closing time', text: 'Late at night the hungry academy boys asked for leftover burgers at a McDonald\'s near the stadium. Ronaldo told the story on television in 2019 and asked to find the women who had helped them. One of them, Paula Leca, was found within days.' },
      { id: 'semedo', type: 'do', at: 'dorm', act: 'hug', tag: D, label: 'Make room for Jose Semedo', sign: 'One more bed', text: 'The club decided that his friend Jose Semedo could no longer live in. Ronaldo asked them to put another bed in his own room. Semedo stayed, and he became a professional too.' }
    ]
  };
  return { defs, order, more };
};
})();
