// The run without a screen: ten parts of one unbroken descent, seven kinds of creatures, a boss in the middle and at the end.
// The hero shoots the nearest creature while standing; a run while creatures are out charges a volley that stopping lets go; to touch a creature costs a heart.
// Builds are made of ways (Hades-like): six ways, four places (the shot, the volley, the run, the act); a card sits in one place and
// changes it: hunt marks and executes, pack calls the fireflies and the wolf, trap lays bombs and gins, echo repeats, blood pays hearts for strength, storm strikes, freezes and burns.
// Two ways at once make a link. The third step of a card is its peak.
// Units: the world is W wide and grows upwards (y falls, it runs through the whole run), the hero is 0.36 in radius, time is
// in seconds. A part is a stretch of the world between two gates, a locked arena: the creatures come in waves (the next one when one or nobody is left), after the last one a prize
// lies before the gate, the prize gives the reward (a card or hearts), then the gate opens in two passages (one before a boss), each
// with a sign of what the next part gives; once the hero goes into one, the next part is built and the way back is shut.
// step() takes the finger's direction and leaves what happened in `events` for the picture and the sound.
// While `pick` is set the fight waits for choose(). A card: { way, slot, step, swap?, link?, now? } (or { id: 'breath' }); a sign: { k: 'card', way }.
// A kit (`create(seed, at, sign, { bow, act })`): a bow part changes how the volley flies, the act is a move the screen calls with act(g) when g.actReady.
// The second part of the crossbow (`g.part2`, '' or an id of PARTS): the prize of the boss of part 5 gives three of them as cards { part: id } (then the usual reward); the last boss gives none.
// A kit may carry `part2`; `create(seed, at)` with at > 4 has none. Events: weight {x,y,r} (a full charge let go pushes the close ones off), sole {x,y} (a start from standing: 0.4 s of safety), shard {x,y} (a creature killed by a bolt throws shards), part2 {id}.
// Waves: g.wave {n, of}, event wave {n, of}; foe.born > 0 — it is only a mark on the ground yet (foe.bornMax: how long it was). Touch: hurt by 'touch', she is thrown off the creature, it halts (foe.halt).
// Events for the picture: act {id,x,y,r}, actready, shove {id,x,y,ax,ay}, bump {x,y,id}, reverse {x,y,r} (a pop turned on the creatures), back {x,y} (a shuttle bolt turns),
// snare {ax,ay,bx,by}, snarearm {}, trip {x,y,ax,ay,bx,by}, snareend, mark {id,x,y}, exec {id,x,y}, pet {kind,x,y}, bite {x,y}, rush {x,y}, bomb {x,y,r}, blast {x,y,r,how},
// ginset {x,y}, ginsnap {x,y}, hit {x,y,how,dmg}, dead {x,y,r,kind}, hurt {x,y,by} (a heart lost), give {x,y} (a heart paid), twin {x,y}, zap {ax,ay,x,y}, freeze {x,y,r}, overkill {x,y} (a charged volley goes), echo {x,y} (a volley comes again), iceboom {x,y}.
// The echo's copies carry `copy: true` (event act/shot/volley/snare/trip too) and never make copies of their own.
// Fields for the picture: g.own[slot] = { way, step }, g.bow, g.act, g.actReady, g.actFill (0..1), g.snare {ax,ay,bx,by,t,armed}, bolt.back, foe.shove / foe.stun / foe.mark (seconds),
// zone.rev, me.spool, me.over (0..1, blood: the second charge), me.brace (0..1, the brace's run past a full charge), me.cloak (seconds left of the soles' safety), g.part2, g.pets [{id,kind:'fly'|'wolf',x,y,a,t,life,src}], g.bombs [{x,y,t,fuse,r,copy}], g.gins [{x,y,t}], g.puffs [{x,y,t,r,life,src}] (the trail and burning ground),
// g.twins [{id,x,y,t,life}] (the echo's double), g.echoRays [the snare's second ray, like g.snare with copy:true], foe.ice / foe.mark / foe.fire (seconds), bolt.copy, bomb.copy.
// Talismans and vows (a kit's `talis`, `vows`: lists of ids): TALIS id -> price, VOWS; both are read through g.talis / g.vows (Sets). g.max is the run's heart limit (RULES.hearts, one more with `heart`): the screen shows g.max hearts, not RULES.hearts.
// Events of them: second {x,y} (the second chance: two hearts and a push round her), bonus {id,x,y} (a talisman did its thing: spring, grit, bold (a heart for a passed danger)).
// New attacks (MOVES, next to SECTOR; "part N" counts from one: g.part.i + 1). A creature doing one has f.act 'wind' (shown) or 'go' (on) and f.move says which:
// crab 'leap' (f.tx/f.ty the place she is shown, f.sx/f.sy where it set off, f.air while flying, f.fly the seconds of flight left; the circle is f.tx,f.ty with r MOVES.leap.r), ray 'redash' (the second dash, aimed anew),
// clam 'trail' (f.cast the circles still to come; the circles are g.zones with by 'trail'), boss 'ram' (first boss) / 'chain' (second: f.chain the rams done, f.pause the rest between them) / 'stomp' (a zone r MOVES.stomp.r round it) /
// 'rocks' (a row of zones) / 'cracks' (g.cracks, f.fan 1 or 2) / 'call' (the mushrooms of the call grow for a while). f.form: 1 or 2 (the boss). f.daze (seconds): open, stands still and takes more (MOVES.open, the boss 1.6): after a leap, a stomp, a dash into a wall, a broken armour.
// f.armor / f.armorMax: the armour (extra health) of one creature of a group. g.zones may carry by (what the heart is counted to), set (zones of one attack are one threat), own (the creature whose wind-up it is), solid (the push does not turn it).
// g.cracks [{x,y,a,ex,ey,half,t,full,set,own,fan}]: the strips of the second boss from (x,y) to (ex,ey), they strike when t reaches full. A boss or a crack is never touched by the push.
// Events: mstart {id,kind,move,x,y,t,tx?,ty?,r?} (a move is shown) and mend {id,kind,move,x,y} (it is over); daze {id,x,y,len,why} (leap, stomp, wall, armor), dazeend {id,x,y}, armorbreak {id,x,y,max}, call {id,ids}, crack {x,y,ex,ey,half,fan} (a strip strikes); hit has armor: true when the armour took it and weak: true on an open one.
// g.log.hurts {key: hearts} (touch, crab, leap, ray, clam, trail, ram, stomp, rocks, cracks, bubble, puff, spikes, flame) and g.log.hurtAt {part index: {key: hearts}}.
// g.log is what the meta deeds are read from: shoved (creatures killed by the push), trapKills (by the traps), dares (dangerous parts cleared), streak / best (parts in a row cleared without a hit, now / most), bossHp [hearts left at each boss cleared], maxStep (the highest step of a card she ever had), maxWays (most ways at once), links [the links she ever had on]; g.secondUsed, g.secondAt.
export const W = 16, VIEW = 12, ARENA = 24, BOSS_LEN = 13.5, EDGE_SEEN = 0.8;   // the field is W wide, the screen shows VIEW of it round the hero (g.view when a client sets it); the camera may show EDGE_SEEN beyond the side walls
export const frameLeft = (x, v) => Math.max(-EDGE_SEEN, Math.min(W - v + EDGE_SEEN, x - v / 2));   // the left edge of the screen for a hero at x: the camera and the rule of what is seen both take it from here
export const inFrame = (g, x) => { const v = Math.min(W, g.view || VIEW); if (v >= W) return true; const l = frameLeft(g.me.x, v); return x >= l && x <= l + v; };   // x is on the screen
export const RULES = {
  speed: 5.2, hearts: 6, hurt: 1.1,          // seconds of safety after a hit
  aim: 0.12, every: 0.45, bolt: 14, dmg: 1.5, reach: 8,   // nothing further than `reach` is shot or struck by the hero
  chargeRun: 5.5, chargeMin: 0.3, volley: 7, volleyDmg: 1.8,   // a full charge is a run of 5.5 units while any creature is out, near it or far
  touch: 0.08, knock: 1.2, knockTime: 0.12, halt: 0.5, groggy: 0.4,   // touch: how deep the bodies must overlap; she is thrown `knock` off in `knockTime`; the creature stands `halt` seconds; one that has just come round from a stun or the ice does not bump for `groggy`
  waveIn: 0.6, born: 0.9, waveNear: 4.5, waveFar: 10,   // waves: the first one after she enters; the mark on the ground before a creature is out; how near her and how far it may appear
  still: 2, bubble: 1, bubbleR: 1.15,
  slots: 4, rerolls: 2, breath: 2, spring: 2, danger: 1.25,
};
export const KINDS = {
  crab: { hp: 10, r: 0.5, speed: 2 },
  ray: { hp: 8, r: 0.48, speed: 1.6 },
  clam: { hp: 12, r: 0.55, speed: 0 },
  hog: { hp: 6, r: 0.45, speed: 2 },
  bug: { hp: 3, r: 0.3, speed: 3.4 },
  turtle: { hp: 18, r: 0.65, speed: 1.1 },
  owl: { hp: 9, r: 0.45, speed: 2.2 },
  boss: { hp: 110, r: 1.05, speed: 1.1 },
};
// The traps of the places (parts counted from one): puffballs in the forest (1–4), spike plates in the ruins (5–7), flame heads in the dungeon (8–10).
// They strike the hero (a heart) and the creatures (damage times the part's health; the boss takes half), every strike is shown first; a cleared part is quiet.
export const TRAPS = {
  puff: { r: 1.8, body: 0.45, warn: 0.7, on: 0.4, dmg: 9 },   // body: what sets it off by a touch; r: the burst
  spikes: { w: 2.4, h: 2.4, warn: 0.6, on: 0.9, rest: 1.2, dmg: 7 },   // once a go to each; `rest` — before it can go again
  flame: { r: 0.8, len: 7, half: 0.6, every: 5, first: 1.6, shift: 2.5, warn: 1, on: 1.3, dps: 12, tick: 0.25 },   // the head is a rock; the second one is `shift` behind the first
  boss: 0.5, far: 4, way: 2.5,   // far: from the entrance and the prize; way: what is left to walk past them
};
const C = 'crab', R = 'ray', L = 'clam', H = 'hog', T = 'turtle', O = 'owl', B = (n) => Array(n).fill('bug');   // B(n): a pack of bugs
export const ROOMS = [   // the waves of a part: one of the `sets` is taken by the seed; hp multiplies the creatures' health; threats — how many may attack at once. A boss hall has one wave, there from the start
  // each wave has one that presses and, mostly, one that shoots; no more than two hogs and flowers in a wave
  { hp: 1.6, threats: 2, sets: [[[C, C], [C, H]], [[C, C], [C, C, H]]] },
  { hp: 2, threats: 2, sets: [[[C, C], [...B(4), H], [R, C]], [[C, C, H], B(4), [C, L]]] },
  { hp: 2.4, threats: 2, sets: [[[...B(4), R], [C, C, H], [C, R, L]], [[C, R], [...B(4), H], [L, C, C]]] },
  { hp: 2.7, threats: 3, sets: [[[T, C, C], [L, C, R], [...B(4), H]], [[R, C, H], [T, H, C], [R, ...B(4)]]] },
  { hp: 1.6, threats: 2, sets: [[['boss']]] },
  { hp: 3.08, threats: 3, sets: [[[T, C, O], [...B(4), R], [C, R, H, L]], [[R, R, H], [C, C, C, O], [T, ...B(4)]]] },
  { hp: 3.24, threats: 3, sets: [[[R, C, O], [T, C, H], [R, ...B(4)]], [[C, T, H, O], [L, L, C], [R, ...B(4)]]] },
  { hp: 3.48, threats: 3, sets: [[[C, C, L, R], [T, T, H], [O, ...B(4)]], [[C, T, C, H], [R, ...B(4)], [C, C, C, O, L]]] },
  { hp: 3.48, threats: 3, sets: [[[C, C, T, R, O], [...B(4), H], [C, C, T, L, R]], [[R, R, T, H], [C, C, C, C, O], [T, ...B(4)]]] },
  { hp: 8.97, threats: 3, sets: [[['boss', C, C, L]]] },
];

// ---------- the ways: six directions, four places; a card sits in a place and changes the shot, the volley, the run or the act ----------
export const WAYS = ['hunt', 'pack', 'trap', 'echo', 'blood', 'storm'];
export const SLOTS = ['shot', 'volley', 'run', 'act'];
export const READY = [...WAYS];   // the ways the cards deal
export const BOWS = {   // the parts of the crossbow: `volley` — it has a volley a stop lets go; without one, a full charge turns into a unit of the act at once
  shuttle: { volley: true }, needle: { volley: true }, snare: { volley: true }, shot: { volley: true },
  stride: { volley: false }, spool: { volley: false },
};
export const ACTS = ['push'];
export const TALIS = {   // talisman -> price; the six omens: the card of that way is surely in the first deal, then comes half as often again
  'omen.hunt': 1, 'omen.pack': 1, 'omen.trap': 1, 'omen.echo': 1, 'omen.blood': 1, 'omen.storm': 1,
  look: 1, spring: 1, bold: 1, knot: 2, grit: 2, heart: 2, early: 2, ripe: 3, second: 3,
};
export const VOWS = ['fast', 'crowd', 'tough', 'dry', 'narrow'];
export const PARTS = ['brace', 'double', 'weight', 'grip', 'sole', 'eye', 'shard', 'crank'];   // the second part of the crossbow, taken after the first boss
const hasVolley = (bow) => !bow || BOWS[bow].volley;
const NEEDS = { brace: (bow) => hasVolley(bow), double: (bow) => hasVolley(bow), grip: (bow, act) => !!act, eye: (bow) => bow !== 'shot' };   // a part that would do nothing with this first part is never offered; the rest go with all
export const fits = (id, bow = '', act = '') => PARTS.includes(id) && (!NEEDS[id] || NEEDS[id](bow, act));
export const partsFor = (bow = '', act = '') => PARTS.filter((id) => fits(id, bow, act));
export const LINKS = { houndmark: ['hunt', 'pack'], twice: ['trap', 'echo'], wrath: ['blood', 'storm'], trophy: ['hunt', 'blood'], kennel: ['pack', 'echo'], scorch: ['storm', 'trap'] };
export const POWER = {   // two numbers are for the first and the second step
  markMul: 1.5, markLen: 5,                                 // a marked creature takes this much more from everything
  hunt: [5, 2], exec: [0.3, 0.65], execBack: 0.5, rush: [5, 12], rushDist: 2, actMark: [5, 7], bumpKill: 0.5, near: 3,   // hunt: bolts in a row to mark; the share of health that is executed; the charge an execution gives back; the first bolt after a run; marks of the act; the reach of a volley without bolts
  flyEvery: [7, 3], flyLife: 6, flyCap: [3, 6], flyDmg: 1.0, flyBite: 0.6, flySpeed: 9, flyOrbit: 1.2,   // pack: a firefly every n-th bolt
  wolf: [4, 8], wolfDmg: 2.8, wolfBite: 0.55, wolfSpeed: 8,
  runFlies: [2, 3], runFlyDmg: 1.2, runFlyR: 3, runCharge: 0.04, actFlies: [3, 5], actFlyLife: 5, actWolf: 4,
  bombEvery: [8, 3], bomb: [6, 15], bombR: [1.5, 2.2], fuse: 0.9, pullR: 3.2, pull: 4.2,   // trap: a bomb under every n-th bolt; damage, blast radius, fuse; the pull of the peak
  gins: [1, 3], ginHold: [1.5, 2], ginDmg: 4, ginR: 0.75, ginLife: 12, ginMax: 4, ginBoom: 8, ginBoomR: 1.6,
  runBomb: [3.5, 2.5], runNear: 3.2, frags: 4, frag: 2, shoveBoom: [6, 9], shoveBoomR: 1.6, shoveHold: 1.5,
  shotBack: 4,   // a shot turned by the push wounds a creature this much, times the health of the part
  // echo: a bolt in n is doubled (and tripled at the peak); the volley comes again after a second at this share; a double of her stands where she set off; the ring strikes again
  echoEvery: [5, 2], echoFan: 0.14, echoVol: [0.8, 1.2], echoGap: 1, echoNear: 0.6, twinLife: [3, 7], twinDmg: 1, twinEvery: 0.35, twinStill: 0.4, twinCap: 2, echoAct: [0.6, 1], echoActGap: 0.6, echoWide: 1.5,
  // blood: more damage for each heart lost; the second charge of the volley (what it costs, what it does); a finishing touch on the run; the push
  bloodDmg: [0.4, 0.6], bloodTempo: 1.5, bloodLow: 2, bloodMul: [4, 6], bloodKills: 2, bloodKill: [0.25, 0.45], bloodTouch: 1, bloodPush: [2, 2], pushWin: 1.5,
  // storm: lightning on every n-th bolt (to how many), the chill of a volley, the fire behind her, the lightning of the push
  stormEvery: [6, 2], stormJump: [3, 4], stormR: 3.5, zap: 3.2, stormFreeze: 1.3, chillNeed: [4, 2], iceBoomR: 1.6, iceBoom: 7, trailStep: 0.6, trailR: 0.5, trailBoomR: 1.1, trailBoom: 2.2, actZap: 4, actFreeze: 1.5,
  // the links
  houndMul: 2.5, houndMark: 3, twiceGap: 0.4, wrath: 8, trophy: 5, kennel: 3, kennelBite: 1.2, scorchLife: 2, scorchR: 1.1,
  // the limits: copies, bombs and the like never run away
  boltCap: 70, shotCap: 40, bombCap: 14, petCap: 20, laterCap: 60, puffCap: 60, rayCap: 3,
  jump: 0.9, jumpR: 2.4, iceMore: 1.6, ice: 1.8, puff: 0.45, puffLife: 1.8, burn: 4,
  // the second parts: brace — the share a run past a full charge adds; double — the share of each of the two volleys, the pause; weight — the reach and the throw; eye — from how far, how much more; shard — how many, how far they look, their damage; crank — the speed of the charge; sole — seconds of safety, the pause
  braceMul: 0.6, doubleMul: 0.65, doubleGap: 0.35, weightR: 1.7, weightDist: 2, gripNeed: 1, soleLen: 0.4, soleGap: 2.5, eyeR: 4.5, eyeMul: 1.5, shardN: 2, shardR: 4, shardDmg: 2.2, crankMul: 1.5,
  // talismans: omen (the weight of its way's cards), knot (the weight of a card that makes a link), look (rerolls), heart (hearts), second (hearts after it); vows: fast (the wind-up left), crowd (more at once), tough (health), dry (the share of a heal)
  omen: 3, knotMul: 2, look: 3, heart: 4, secondHearts: 5, secondSafe: 2, fastMul: 0.8, crowd: 1, toughMul: 1.3, dryMul: 0.5,
  shuttle: 1.3,                                      // shuttle: the share of the volley's damage a bolt does, on each way
  needle: 1.15, needleLen: 12,                       // needle: the share of the summed damage; how far it flies
  snare: 1.5, snareLife: 6, snareArm: 0.5, snareLen: 1.5, snareBack: 1, snareWide: 0.5,   // snare: the share of the summed damage to each on the ray; seconds; seconds to arm; how far the ray goes past its mark and behind her; how much wider than a creature it is
  shot: 3.8, shotR: 2.6, shotFan: 0.9,            // shot: damage of a bolt (times the volley's); how far a bolt flies; the fan's width in radians
  bareRun: 0.07,                                        // the speed of the charge for the bows without a volley (stride, spool)
  stride: 1.7, strideEvery: 0.33,                  // stride: damage and pace of a shot on the run
  spoolStep: 0.3, spoolMax: 8, spoolMin: 0.2, spoolDmg: 2.8,     // spool: the pace grows by this much with each shot, up to `spoolMax` shots; the shortest wait
  push: 3.2, pushDist: 3, pushTime: 0.3, pushDmg: 3, pushBump: 9, pushStun: 1, pushTurn: 12, actNeed: 2,   // push: ring, the way a creature is thrown, seconds of the throw, damage of the ring, of the blow, the stun, the damage of a turned pop; full charges for the act
};
export const has = (g, slot, way) => (g.own[slot] && g.own[slot].way === way ? g.own[slot].step : 0);   // the step of a card of that way in that place, or 0
export const ways = (g) => new Set(Object.values(g.own).map((c) => c.way));
export const linked = (g, id) => { const w = ways(g); return LINKS[id].every((x) => w.has(x)); };
export const tl = (g, id) => !!g.talis && g.talis.has(id), vw = (g, id) => !!g.vows && g.vows.has(id);   // a talisman worn / a vow taken
const dry = (g, n) => (vw(g, 'dry') ? Math.max(1, Math.ceil(n * POWER.dryMul)) : n);
const lv = (pair, s) => pair[Math.min(2, s) - 1];   // a pair of numbers: the first step, the second (the peak keeps the second)

// ---------- the cards: what they offer ----------
const mix = (g, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const places = (g, way) => SLOTS.filter((s) => (s !== 'act' || g.act) && (s !== 'volley' || way !== 'blood' || !g.bow || BOWS[g.bow].volley));   // blood's volley needs a bow with a volley
function card(g, way, slot) {   // what the way's card in that place is now: an empty place — step 1; the same way — one step on; another way — a swap at the same step, 2 at most
  const o = g.own[slot];
  if (!o) return { way, slot, step: 1 };
  if (o.way === way) return o.step < 3 ? { way, slot, step: o.step + 1 } : null;
  return { way, slot, step: Math.min(2, o.step), swap: o.way };
}
function linkOf(g, c) {   // the link this card switches on (both its ways are there after it, not before)
  const after = new Set(SLOTS.filter((s) => s !== c.slot && g.own[s]).map((s) => g.own[s].way)), now = ways(g);
  after.add(c.way);
  for (const [l, p] of Object.entries(LINKS)) if (p.every((w) => after.has(w)) && !p.every((w) => now.has(w))) { c.link = l; c.now = true; return; }
}
// three cards: three ways in three places; a sign's way — three cards of it. At most one swap while there are others; short of three — other ways, then the Broth
const wmix = (g, a, wt) => {   // a shuffle in which the heavier come first more often; with nothing heavier it is the plain shuffle (the same draws)
  if (!a.some((x) => wt(x) !== 1)) return mix(g, a);
  return a.map((x) => [g.rnd() ** (1 / wt(x)), x]).sort((p, q) => q[0] - p[0]).map((o) => o[1]);
};
const weigh = (g) => {   // how much the cards of a way are wanted: its omen, a link it would make (the knot)
  if (!g.talis.size) return () => 1;
  return (w) => (tl(g, 'omen.' + w) ? POWER.omen : 1) * (tl(g, 'knot') && places(g, w).some((s) => { const c = card(g, w, s); if (!c) return false; linkOf(g, c); return !!c.link; }) ? POWER.knotMul : 1);
};
export function offer(g, want) {
  const N = 3, cards = [], used = new Set(), swaps = () => cards.filter((c) => c.swap).length;
  const add = (way, free) => {
    const list = mix(g, places(g, way).filter((s) => !used.has(s))).map((s) => card(g, way, s)).filter((c) => c && (free || !c.swap || !swaps()));
    list.sort((a, b) => (a.swap ? 1 : 0) - (b.swap ? 1 : 0));
    if (!list.length) return false;
    cards.push(list[0]); used.add(list[0].slot);
    return true;
  };
  const w = want && READY.includes(want) ? want : null;
  if (w) for (let i = 0; i < N; i++) add(w, false);   // a sign: three cards of its way
  else {   // three ways (the first deal has the omens' ways first)
    let order = wmix(g, READY, weigh(g));
    if (g.room < 0) order = [...order.filter((x) => tl(g, 'omen.' + x)), ...order.filter((x) => !tl(g, 'omen.' + x))];
    for (const x of order) if (cards.length < N) add(x, false);
  }
  for (const free of [false, true]) {   // short of three: the other ways, then any, a second swap only when nothing else is left
    for (const x of mix(g, READY.filter((y) => y !== w))) if (cards.length < N) add(x, free);
    for (const x of mix(g, READY)) while (cards.length < N && add(x, free));
  }
  for (let n = 0; n < 3 && swaps() > 1; n++) {   // a card of another place in place of a second swap, if there is one
    const i = cards.findIndex((c) => c.swap), rest = new Set(cards.filter((_, j) => j !== i).map((c) => c.slot));
    const last = w && cards[i].way === w && !cards.some((c, j) => j !== i && c.way === w);   // a sign's way keeps its last card
    const alt = mix(g, (w ? [w] : []).concat(mix(g, READY)).filter((x) => !last || x === w).flatMap((x) => places(g, x).filter((sl) => !rest.has(sl)).map((sl) => card(g, x, sl)))).filter((c) => c && !c.swap)[0];
    if (!alt) break;
    cards[i] = alt;
  }
  if (g.me.hp <= 3 && g.rnd() < 0.4 && cards.length >= N) cards.splice(1 + Math.floor(g.rnd() * (N - 1)), 0, { id: 'breath' });
  while (cards.length < N) cards.push({ id: 'breath' });
  cards.length = N;
  if (g.room < 0 && tl(g, 'ripe')) for (const c of cards) if (c.way && c.step < 2) c.step = 2;   // the ripe: the first cards start at the second step
  for (const c of cards) if (c.way) linkOf(g, c);
  if (vw(g, 'narrow')) {   // narrow: one of the three is gone, whichever (but not the card of a worn omen in the first deal, unless all three are)
    const keep = (c) => g.room < 0 && c.way && tl(g, 'omen.' + c.way), free = cards.map((c, i) => i).filter((i) => !keep(cards[i]));
    const from = free.length ? free : cards.map((c, i) => i);
    cards.splice(from[Math.floor(g.rnd() * from.length)], 1);
  }
  if (want === 'breath' && !cards.some((c) => c.id === 'breath')) cards[0] = { id: 'breath' };
  return cards;
}
export function partOffer(g) { return mix(g, partsFor(g.bow, g.act)).slice(0, 3).map((part) => ({ part })); }   // three different parts
export function choose(g, i) {
  const c = g.pick && g.pick[i];
  if (!c) return;
  const owe = g.owe; g.owe = false;
  if (c.id === 'breath') heal(g, dry(g, RULES.breath));
  else if (c.part) { g.part2 = c.part; g.events.push({ k: 'part2', id: c.part }); }
  else {
    const old = g.own[c.slot];
    if (old && old.way !== c.way) {   // a swap: what the old card keeps going goes with it
      g.pets = g.pets.filter((p) => p.src !== c.slot); g.me.over = 0;
      if (c.slot === 'run') { g.twins = []; g.puffs = g.puffs.filter((p) => p.src !== 'run'); }
    }
    g.own[c.slot] = { way: c.way, step: c.step }; if (!old || old.way !== c.way) g.cnt[c.slot] = 0;   // the counters go only with another card, not with a higher step of the same
    noteOwn(g);
  }
  g.pick = null;
  if (c.part && owe) { g.pick = offer(g, g.want); g.events.push({ k: 'pick' }); return; }   // the part is taken: now the usual reward
  if (g.room < 0) { g.room = 0; g.events.push({ k: 'room', n: 0 }); }   // the first card: the dive begins
  else if (g.picks > 0) { g.picks--; g.want = undefined; g.pick = offer(g); g.events.push({ k: 'pick' }); }   // a danger gives two in a row
  else if (g.part.cleared && !g.fork && !g.next && !g.prize) open(g);
}
export function reroll(g) { if (g.pick && g.rerolls > 0) { g.rerolls--; g.pick = g.pick.some((c) => c.part) ? partOffer(g) : offer(g, g.want); } }   // the way a sign promised stays
function noteOwn(g) {   // what the meta deeds look at: the highest step, the most ways, the links
  const L = g.log, o = Object.values(g.own);
  L.maxStep = Math.max(L.maxStep, ...o.map((c) => c.step));
  L.maxWays = Math.max(L.maxWays, ways(g).size);
  for (const id of Object.keys(LINKS)) if (linked(g, id) && !L.links.includes(id)) L.links.push(id);
}
function heal(g, n) {
  const was = g.me.hp;
  g.me.hp = Math.min(g.max, was + n);
  if (g.me.hp > was) g.events.push({ k: 'heal', n: g.me.hp - was });
}

const hyp = Math.hypot, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const k = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return hyp(px - ax - dx * k, py - ay - dy * k);
}
export const clear = (g, ax, ay, bx, by, pad = 0) => {   // no rock between the two points
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
  for (const o of g.rocks) if (o.x + o.r + pad > x0 && o.x - o.r - pad < x1 && o.y + o.r + pad > y0 && o.y - o.r - pad < y1 && segDist(o.x, o.y, ax, ay, bx, by) <= o.r + pad) return false;
  return true;
};
function random(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- the world: parts, their rocks, their gates ----------
// rocks are circles only; a wall or a narrow way is a row of them. A layout is [x, u, r] with u the distance from the entrance
const line = (x1, u1, x2, u2, r) => { const n = Math.max(1, Math.ceil(hyp(x2 - x1, u2 - u1) / (r * 1.5))); return Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, u1 + (u2 - u1) * i / n, r]); };
const ring = (x, u, rr, r, skip) => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * TAU) * rr, u + Math.sin(i / 10 * TAU) * rr, r]).filter((_, i) => !skip.includes(i));
export const LAYOUTS = [   // every way between them is 2.5 wide or more; the field is W = 16 wide, the gates stand at W/2 ± 3
  [[3, 7, 1], [8, 9.5, 1], [13, 7, 1], [5, 14.5, 0.9], [11, 13.5, 0.9], [8, 18, 0.9]],   // pillars
  [...line(0, 8.5, 10, 8.5, 0.7), ...line(16, 15, 6, 15, 0.7), [4, 19.5, 0.8], [12, 19.5, 0.8], [13.5, 4.5, 0.8]],   // chicane
  [[8, 11, 2], [2, 16.5, 0.8], [14, 6, 0.8], [13.5, 19, 0.7], [3, 7, 0.9], [13, 14.5, 0.8]],   // block
  [...line(0, 12, 6, 12, 0.75), ...line(10, 12, 16, 12, 0.75), [4, 6.5, 0.9], [12, 6.5, 0.9], [8, 17, 0.9], [3, 17.5, 0.7], [13, 17.5, 0.7]],   // door
  [[0, 11, 0.8], [4.2, 11, 0.8], ...line(8.3, 11, 11.6, 11, 0.8), [16, 11, 0.8], [2, 6.5, 0.7], [14, 6.5, 0.7], [8, 17, 0.7], [4, 18.5, 0.7], [12, 18, 0.7]],   // three doors
  [...line(0, 7.5, 9.5, 12, 0.65), ...line(16, 14.5, 6.5, 19, 0.65), [13.5, 9, 0.8], [2.5, 17, 0.8]],   // diagonals
  [...ring(8, 12.5, 1.9, 0.6, [4, 5]), [3, 6.5, 0.7], [13, 6.5, 0.7], [3, 16, 0.7], [13, 16, 0.7]],   // hideout: a ring open towards the entrance
  [[3, 6, 0.7], [9.5, 7.2, 0.6], [13.8, 10, 0.7], [6, 11, 0.6], [10.5, 14, 0.7], [2.5, 16, 0.6], [13, 18, 0.6], [7, 19.5, 0.6], [1.5, 11.5, 0.6]],   // scatter
];
export const layoutRocks = (k, mirror, bottom, shift = 0) => LAYOUTS[k].map(([x, u, r]) => ({ x: mirror ? W - x : x, y: bottom - u - shift, r }));
const spread = (a, b, step) => { if (b - a < 1e-9) return [a]; const n = Math.ceil((b - a) / step); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
export function gateRow(w, closed) {   // the circles of a gate: the pillars, and the passages too while it is shut (or the ones not chosen)
  const cut = [0, ...w.ops.flatMap((o) => [o.x - w.hw - 0.5, o.x + w.hw + 0.5]), W], rows = [];
  for (let i = 0; i < cut.length; i += 2) for (const x of spread(cut[i], cut[i + 1], 0.8)) rows.push({ x, y: w.y, r: 0.5 });
  w.ops.forEach((o, i) => { if (closed || (w.chosen != null && i !== w.chosen)) for (const x of spread(o.x - w.hw, o.x + w.hw, 0.8)) rows.push({ x, y: w.y, r: 0.5 }); });   // a passage not chosen shuts
  return rows;
}
function seal(g) {   // what the hero and the creatures run into: the part's own rocks, its gate and the way back
  const p = g.part, n = g.next;
  g.rocks = [...p.rocks, ...p.heads, ...gateRow(p.gate, !p.gate.open), ...gateRow(p.back, p.back.sealed), ...(n ? [...n.rocks, ...n.heads] : [])];
  g.hi = p.bottom; g.lo = n ? n.top : p.top - (p.gate.open ? 3 : 0);
}
export function mesh(p, c, more = []) {   // the points of a 0.25 grid that are c away from the rocks and the side walls; `reach` — those the entrance gets to
  const s = 0.25, w = Math.round(W / s) + 1, h = Math.floor(p.len / s) + 1, ok = new Uint8Array(w * h), reach = new Uint8Array(w * h), rocks = [...p.rocks, ...(p.heads || []), ...gateRow(p.gate, false), ...more];
  for (let j = 0; j < h; j++) {
    const y = p.top + j * s;
    if (y > p.bottom - 0.5) continue;
    const near = rocks.filter((k) => Math.abs(k.y - y) < k.r + c);
    for (let i = 0; i < w; i++) { const x = i * s; if (x >= c - 1e-6 && x <= W - c + 1e-6 && near.every((k) => hyp(k.x - x, k.y - y) - k.r >= c - 1e-6)) ok[j * w + i] = 1; }
  }
  const at = (x, y) => clamp(Math.round((y - p.top) / s), 0, h - 1) * w + clamp(Math.round(x / s), 0, w - 1), todo = [];
  for (let j = 0; j < h; j++) if (p.top + j * s >= p.bottom - 3) for (let i = 0; i < w; i++) if (ok[j * w + i] && !reach[j * w + i]) { reach[j * w + i] = 1; todo.push(j * w + i); }
  while (todo.length) {
    const c0 = todo.pop(), i = c0 % w;
    for (const n of [i > 0 ? c0 - 1 : -1, i < w - 1 ? c0 + 1 : -1, c0 - w, c0 + w]) if (n >= 0 && n < w * h && ok[n] && !reach[n]) { reach[n] = 1; todo.push(n); }
  }
  return { s, w, h, top: p.top, ok, reach, at };
}

export function create(seed = 1, at = 0, sign = null, kit = {}) {   // at and sign: start in a later part, as if entered by that sign (for the checks); kit: { bow, act }
  const g = {
    rnd: random(seed), t: 0, room: -1, rest: 0, over: '', hits: 0, events: [], own: {}, rerolls: RULES.rerolls, pick: null, dealt: {}, clean: true,
    parts: [], part: null, next: null, prize: null, want: undefined, fork: null, picks: 0, rocks: [], lo: 0, hi: 0, layout: -1, springAt: -9, id: 0,
    talis: new Set(Array.isArray(kit.talis) ? kit.talis.filter((x) => x in TALIS) : []), vows: new Set(Array.isArray(kit.vows) ? kit.vows.filter((x) => VOWS.includes(x)) : []), log: { shoved: 0, trapKills: 0, dares: 0, streak: 0, best: 0, bossHp: [], maxStep: 0, maxWays: 0, links: [], hurts: {}, hurtAt: {} }, secondUsed: false, secondAt: -9, max: RULES.hearts,
    me: { x: W / 2, y: 0, r: 0.36, hp: RULES.hearts, safe: 0, moving: false, still: 0, shot: 0, charge: 0, queue: 0, gap: 0, dx: 0, dy: -1, vx: 0, vy: 0, knock: null },
    seed: seed >>> 0, traps: [], foes: [], bolts: [], shots: [], zones: [], cracks: [], bubble: null,
    puffs: [], puffT: 0, pets: [], twins: [], echoRays: [], push: null, how: '', bombs: [], gins: [], later: [], cnt: {}, vol: null, volN: 0, kills: 0,   // cnt: the counters of the cards by place (a swap clears them)
    bow: BOWS[kit.bow] ? kit.bow : '', part2: PARTS.includes(kit.part2) ? kit.part2 : '', owe: false, soleAt: -9, by: null, act: ACTS.includes(kit.act) ? kit.act : '', actReady: false, actFill: 0, actN: 0, snare: null,
  };
  g.me.spool = 0; g.me.sum = 0; g.me.dist = 0; g.me.over = 0; g.me.size = 0; g.me.brace = 0; g.me.cloak = 0;
  if (g.act) { g.actReady = true; g.actFill = 1; }
  if (tl(g, 'heart')) g.me.hp = g.max = RULES.hearts + POWER.heart;
  if (vw(g, 'narrow')) g.rerolls = 0;   // narrow: no rerolls of the usual kind, only what `look` gives
  if (tl(g, 'look')) g.rerolls += POWER.look;
  g.part = build(g, at, sign);
  g.wave = waveOf(g.part);
  seal(g);
  g.me.y = g.part.bottom - 2.2;
  springUp(g);
  g.pick = offer(g);
  return g;
}

function build(g, i, sign) {   // a part above the last one: its length, rocks, gate and waves; a boss hall has its creatures at once
  const prev = g.parts[g.parts.length - 1], bottom = prev ? prev.top : 0, R = ROOMS[i], last = i === ROOMS.length - 1, boss = i === 4 || last;
  const len = boss ? BOSS_LEN : ARENA, top = bottom - len, single = i + 1 === 4 || i + 1 === ROOMS.length - 1;
  const p = {
    i, bottom, top, len, kind: boss ? 'boss' : 'room', sign: sign || null, rocks: [], layout: -1, mirror: false, hp: R.hp * (sign && sign.k === 'danger' ? RULES.danger : 1) * (vw(g, 'tough') ? POWER.toughMul : 1), threats: R.threats, cleared: false,
    gate: { y: top, ops: last ? [] : single ? [{ x: W / 2 }] : [{ x: W / 2 - 3 }, { x: W / 2 + 3 }], hw: single ? 1.5 : 1.1, open: false },
    back: { y: bottom, ops: prev ? prev.gate.ops : [], hw: prev ? prev.gate.hw : 0, sealed: !prev },
    heads: [], waves: [], of: 1, n: 1, waveT: 0, mesh: null,   // waves: those still to come; of / n: how many in all and how many have come
  };
  if (boss) p.rocks = [{ x: 3.6, y: top + 5, r: 0.85 }, { x: W - 3.6, y: top + 8, r: 0.85 }, { x: W / 2, y: top + 10.5, r: 0.85 }];
  else {
    let k;
    do k = Math.floor(g.rnd() * LAYOUTS.length); while (k === g.layout);
    g.layout = p.layout = k; p.mirror = g.rnd() < 0.5;
    p.rocks = layoutRocks(k, p.mirror, bottom);
  }
  g.parts.push(p);
  g.traps.push(...placeTraps(g, p));
  const set = R.sets[Math.floor(g.rnd() * R.sets.length)].map((a) => [...a]);
  if (sign && sign.k === 'danger') set.push([...set.reduce((b, o) => (o.length > b.length ? o : b))]);   // a danger: one wave more, as big as the biggest
  if (boss) plate(g, p, set[0].map((kind) => stand(g, p, spawn(g, p, kind, 1))));
  else Object.assign(p, { waves: set, of: set.length, n: 0, waveT: RULES.waveIn });
  return p;
}
const waveOf = (p) => ({ n: p.n, of: p.of });
function plate(g, p, made) {   // one of a wave is plated: from part 6, and in a dangerous part from part 3
  const A = MOVES.armor, plated = made.filter((f) => f.kind !== 'boss' && f.kind !== 'bug');
  if (plated.length && (p.i + 1 >= A.from || (p.sign && p.sign.k === 'danger' && p.i + 1 >= A.dangerFrom))) { const f = plated[Math.floor(g.rnd() * plated.length)]; f.armor = f.armorMax = A.share * f.hp; }
}
function spawn(g, p, kind, grp) {   // a creature with no place yet: stand, appear or call put it somewhere
  const K = KINDS[kind], hp = K.hp * p.hp, f = { id: ++g.id, kind, grp, hp, max: hp, chill: 0, ice: 0, warm: 0, fire: 0, mark: 0, r: K.r, x: 0, y: 0, born: 0.8, bornMax: 0.8, halt: 0, act: '', t: 0, wait: 0.7 + g.rnd() * 1.4, stun: 0, shove: null, flash: 0, vx: 0, vy: 0, turn: g.rnd() < 0.5 ? 1 : -1, stuck: 0, n: 0, side: 0, daze: 0, armor: 0, armorMax: 0, move: '' };
  if (kind === 'boss') f.form = p.i === ROOMS.length - 1 ? 2 : 1;
  if (kind === 'turtle') Object.assign(f, { guard: 1, regrow: 0, a: Math.PI / 2 });
  g.foes.push(f);
  return f;
}
function stand(g, p, f) {   // the boss hall: the creatures stand far from the entrance and each other, the boss at the top
  const door = { x: W / 2, y: p.bottom - 1 };
  let best = -Infinity, at = null;
  for (let i = 0; i < 14; i++) {
    const x = f.kind === 'boss' ? W / 2 : 1 + g.rnd() * (W - 2), y = p.top + (f.kind === 'boss' ? 2.6 : 1.2 + g.rnd() * (BOSS_LEN * 0.6));
    let d = Math.min(5, hyp(x - door.x, y - door.y));
    for (const o of g.foes) if (o !== f && (o.x || o.y)) d = Math.min(d, hyp(x - o.x, y - o.y) * 1.4);
    for (const o of [...p.rocks, ...p.heads]) if (hyp(x - o.x, y - o.y) < o.r + f.r) d = -0.5;
    if (onTrap(g, p, x, y, f.r)) d = -1;
    if (d > best) { best = d; at = { x, y }; }
  }
  return Object.assign(f, at);
}
function appear(g, p, f, shown, near) {   // a place for a creature of a wave: on ground the entrance gets to, neither at her nor too far; `shown` — on the screen; a flower stands farther off
  const m = g.me, n = p.mesh || (p.mesh = mesh(p, 0.9)), far = f.kind === 'clam' || f.kind === 'hog' || f.kind === 'owl', from = near || (far ? RULES.waveNear + 2.5 : RULES.waveNear);
  const free = (x, y) => x >= 1 && x <= W - 1 && y >= p.top + 1.2 && y <= p.bottom - 1 && n.reach[n.at(x, y)] && !onTrap(g, p, x, y, f.r);
  let best = -Infinity, at = null;
  for (let i = 0; i < 60; i++) {
    const a = g.rnd() * TAU, l = from + g.rnd() * (RULES.waveFar - from), x = m.x + Math.cos(a) * l, y = m.y + Math.sin(a) * l;
    if (!free(x, y) || (shown && !(inFrame(g, x) && y > m.y - 8 && y < m.y + 5.5))) continue;
    let d = 3;
    for (const o of g.foes) if (o !== f) d = Math.min(d, hyp(x - o.x, y - o.y));
    const v = d + g.rnd() + (far ? l * 0.3 : 0);
    if (v > best) { best = v; at = { x, y }; }
  }
  if (!at && shown) return appear(g, p, f, from > RULES.waveNear, RULES.waveNear);   // no room on the screen that far: nearer, and only then off it
  if (!at) {   // no try fell on free ground: the free point nearest to her that is not at her
    let near = Infinity;
    for (let c = 0; c < n.reach.length; c++) {
      const x = (c % n.w) * n.s, y = p.top + Math.floor(c / n.w) * n.s, d = hyp(x - m.x, y - m.y);
      if (n.reach[c] && d >= RULES.waveNear && d < near && free(x, y)) { near = d; at = { x, y }; }
    }
  }
  return Object.assign(f, at || { x: W / 2, y: p.top + 3 });
}
function wave(g) {   // the next wave shows its marks on the ground
  const p = g.part, kinds = p.waves.shift().map((k) => (k === 'owl' && g.foes.some((o) => o.kind === 'owl') ? 'crab' : k));   // one owl at a time
  p.n++;
  const made = kinds.map((kind, i) => {
    const f = appear(g, p, spawn(g, p, kind, p.n), i < Math.ceil(kinds.length / 2));
    f.born = f.bornMax = RULES.born;
    return f;
  });
  plate(g, p, made);
  g.wave = waveOf(p); g.events.push({ k: 'wave', ...g.wave });
}

function out(g, o, r) {   // out of the walls and the rocks
  o.x = clamp(o.x, r, W - r); o.y = clamp(o.y, g.lo + r, g.hi - r);
  for (const k of g.rocks) {
    const dx = o.x - k.x, dy = o.y - k.y, d = hyp(dx, dy) || 0.01, m = k.r + r;
    if (d < m) { o.x = k.x + (dx / d) * m; o.y = k.y + (dy / d) * m; }
  }
}

// ---------- the traps of the places: g.traps [{id, i (the part), kind, x, y, r | w, h | a, len, half, state 'idle'|'warn'|'on'|'gone', t (seconds in the state), full (how long it lasts)}] ----------
const offPlate = (t, x, y) => {   // how far a point is off a plate; below zero — on it
  const dx = Math.abs(x - t.x) - t.w / 2, dy = Math.abs(y - t.y) - t.h / 2;
  return dx > 0 || dy > 0 ? hyp(Math.max(0, dx), Math.max(0, dy)) : Math.max(dx, dy);
};
const inStrip = (t, o, pad) => {   // o in the strip of a flame head, `pad` wider
  const dx = o.x - t.x, dy = o.y - t.y, u = dx * Math.cos(t.a) + dy * Math.sin(t.a);
  return u > 0.3 && u < t.len + 0.1 && Math.abs(dy * Math.cos(t.a) - dx * Math.sin(t.a)) < t.half + pad;
};
const onTrap = (g, p, x, y, r) => g.traps.some((t) => t.i === p.i && (t.kind === 'spikes' ? offPlate(t, x, y) < r : hyp(x - t.x, y - t.y) < (t.kind === 'puff' ? TRAPS.puff.body : t.r) + r));
const live = (g) => (g.part.cleared ? [] : g.traps.filter((t) => t.i === g.part.i && t.state !== 'gone'));
function turn(g, t, state, full) {
  t.state = state; t.t = 0; t.full = full;
  if (state === 'warn') g.events.push({ k: 'trapwarn', id: t.id, kind: t.kind, x: t.x, y: t.y });
  if (state === 'on') g.events.push({ k: 'trapgo', id: t.id, kind: t.kind, x: t.x, y: t.y });
}
const ignite = (g, t) => { if (t.kind === 'puff' && t.state === 'idle') turn(g, t, 'warn', TRAPS.puff.warn); };
function spark(g, x, y, r) { for (const t of live(g)) if (hyp(t.x - x, t.y - y) < r + TRAPS.puff.body) ignite(g, t); }   // a blast nearby
function graze(g, ax, ay, bx, by) { for (const t of live(g)) if (t.kind === 'puff' && t.state === 'idle' && segDist(t.x, t.y, ax, ay, bx, by) < TRAPS.puff.body + 0.12) ignite(g, t); }   // a bolt goes through it and flies on
function traps(g, dt) {
  const m = g.me, mult = g.part.hp, grounded = () => g.foes.filter((f) => f.born <= 0 && f.hp > 0 && !f.air);
  for (const t of live(g)) {
    const T = TRAPS[t.kind];
    t.t += dt;
    if (t.kind === 'puff') {
      if (t.state === 'idle') { if (hyp(m.x - t.x, m.y - t.y) < T.body + m.r || grounded().some((f) => hyp(f.x - t.x, f.y - t.y) < T.body + f.r)) ignite(g, t); }
      else if (t.state === 'warn') {
        if (t.t < t.full - 1e-9) continue;
        turn(g, t, 'on', T.on);
        if (hyp(m.x - t.x, m.y - t.y) < t.r) hurtMe(g, 'puff');
        for (const f of grounded()) if (hyp(f.x - t.x, f.y - t.y) < t.r + f.r) hit(g, f, T.dmg * mult, 'puff');
        spark(g, t.x, t.y, t.r);
      } else if (t.t >= t.full - 1e-9) turn(g, t, 'gone', 0);
    } else if (t.kind === 'spikes') {
      if (t.state === 'idle') {
        if (t.rest > 0) t.rest -= dt;
        else if (offPlate(t, m.x, m.y) < 0 || grounded().some((f) => offPlate(t, f.x, f.y) < 0)) turn(g, t, 'warn', T.warn);
      } else if (t.state === 'warn') { if (t.t >= t.full - 1e-9) { turn(g, t, 'on', T.on); t.bit = false; t.done = []; } }
      else {
        if (!t.bit && offPlate(t, m.x, m.y) < 0) t.bit = hurtMe(g, 'spikes');
        for (const f of grounded()) if (offPlate(t, f.x, f.y) < 0 && !t.done.includes(f.id)) { t.done.push(f.id); hit(g, f, T.dmg * mult, 'spikes'); }
        if (t.t >= t.full - 1e-9) { turn(g, t, 'idle', 0); t.rest = T.rest; }
      }
    } else {
      t.next -= dt;
      if (t.state === 'idle') { if (t.next <= 1e-9) { turn(g, t, 'warn', T.warn); t.next = T.every; } }
      else if (t.state === 'warn') { if (t.t >= t.full - 1e-9) { turn(g, t, 'on', T.on); t.bit = false; t.tick = T.tick / 2; } }
      else {
        if (!t.bit && inStrip(t, m, m.r * 0.6)) t.bit = hurtMe(g, 'flame');
        if ((t.tick -= dt) <= 0) { t.tick += T.tick; for (const f of grounded()) if (inStrip(t, f, f.r * 0.6)) hit(g, f, T.dps * T.tick * mult, 'flame'); }
        if (t.t >= t.full - 1e-9) turn(g, t, 'idle', 0);
      }
    }
  }
}
// Where they stand: from the seed and the part alone (the run's own dice are left be). On ground the entrance gets to, `far` from the entrance and the prize,
// not on each other, and with them all a way `way` wide still goes from the entrance to the passages and the prize.
function placeTraps(g, p) {
  const n = p.i + 1, kind = n <= 4 ? 'puff' : n <= 7 ? 'spikes' : 'flame', T = TRAPS[kind], rnd = random(Math.imul(g.seed + 1, 2654435761) + Math.imul(n, 40503));
  const count = kind === 'flame' ? 2 : 2 + Math.floor(rnd() * 2), made = [], ground = mesh(p, 0.5);
  const start = { x: W / 2, y: p.bottom - 2.2 }, prize = { x: W / 2, y: p.top + 2.2 }, goals = [prize, ...p.gate.ops.map((o) => ({ x: o.x, y: p.top + 2 }))];
  const foot = (t) => ({ x: t.x, y: t.y, r: kind === 'puff' ? T.body : kind === 'spikes' ? T.w * 0.6 : T.r });
  const reachAll = (list) => { const q = mesh(p, TRAPS.way / 2, list.map(foot)); return goals.every((o) => q.reach[q.at(o.x, o.y)]); };
  const stripLen = (t, a, others) => {   // to a rock, a head or the edge of the part, `len` at most
    let l = T.r;
    for (; l < T.len; l += 0.1) {
      const x = t.x + Math.cos(a) * (l + 0.1), y = t.y + Math.sin(a) * (l + 0.1);
      if (x < 0 || x > W || y < p.top + 0.3 || y > p.bottom - 0.3 || p.rocks.some((k) => hyp(k.x - x, k.y - y) < k.r) || others.some((k) => k !== t && hyp(k.x - x, k.y - y) < T.r)) break;
    }
    return Math.min(T.len, l);
  };
  const spares = (t, a, len) => [start, prize].every((o) => segDist(o.x, o.y, t.x, t.y, t.x + Math.cos(a) * len, t.y + Math.sin(a) * len) > T.half + 1.6);
  for (let tries = 0; tries < 1500 && made.length < count; tries++) {
    const t = { x: 1.2 + rnd() * (W - 2.4), y: p.top + 3 + rnd() * (p.len - 6) };
    if (kind === 'flame' && rnd() < 0.4) t.x = rnd() < 0.5 ? T.r : W - T.r;   // a head set into the side wall
    if (hyp(t.x - start.x, t.y - start.y) < TRAPS.far || hyp(t.x - prize.x, t.y - prize.y) < TRAPS.far) continue;
    if (kind === 'puff') {
      if (!ground.reach[ground.at(t.x, t.y)] || p.rocks.some((k) => hyp(k.x - t.x, k.y - t.y) < k.r + T.body + 0.3) || made.some((o) => hyp(o.x - t.x, o.y - t.y) < 2.2)) continue;
      t.r = T.r;
    } else if (kind === 'spikes') {
      Object.assign(t, { w: T.w, h: T.h });
      if (!ground.reach[ground.at(t.x, t.y)] || p.rocks.some((k) => offPlate(t, k.x, k.y) < k.r + 0.1) || made.some((o) => Math.abs(o.x - t.x) < T.w + 0.6 && Math.abs(o.y - t.y) < T.h + 0.6)) continue;
    } else {
      const gap = tries < 900 ? TRAPS.way : TRAPS.way - 1, wall = Math.min(t.x, W - t.x) - T.r;   // a crowded layout: the heads may stand a little closer to its rocks
      if ((wall > 0.01 && wall < gap) || p.rocks.some((k) => hyp(k.x - t.x, k.y - t.y) - k.r - T.r < gap) || made.some((o) => hyp(o.x - t.x, o.y - t.y) < 5)) continue;
      const aims = Array.from({ length: 16 }, (_, i) => i / 16 * TAU).filter((a) => { const len = stripLen(t, a, made); return len >= 4.5 && spares(t, a, len); });
      if (!aims.length) continue;
      Object.assign(t, { r: T.r, a: aims[Math.floor(rnd() * aims.length)], half: T.half });
    }
    if (!reachAll([...made, t])) continue;
    made.push(t);
  }
  if (kind === 'flame') {
    p.heads = made.map((t) => ({ x: t.x, y: t.y, r: T.r }));
    made.forEach((t, k) => { t.len = stripLen(t, t.a, made); t.next = T.first + k * T.shift; });
  }
  return made.map((t) => ({ id: ++g.id, i: p.i, kind, state: 'idle', t: 0, full: 0, rest: 0, ...t }));
}

// ---------- the end of a part: the prize, the reward, the gate and its signs ----------
function signs(g, n) {   // the two signs of a gate that leads to part n: different, one of them always a card (of a way)
  const can = READY.filter((w) => places(g).some((s) => card(g, w, s)));
  const mine = ways(g), kin = (w) => Object.values(LINKS).some((p) => p.includes(w) && !p.every((x) => mine.has(x)) && p.some((o) => o !== w && mine.has(o)));
  const draw = (list, w) => { let x = g.rnd() * list.reduce((a, o) => a + w(o), 0); return list.find((o) => (x -= w(o)) < 0) || list[0]; };
  const card1 = (list) => ({ k: 'card', way: draw(list, (w) => (mine.has(w) ? 3 : kin(w) ? 2 : 1)) });
  const one = can.length ? card1(can) : { k: 'card', way: 'breath' };
  const pool = [];
  if (can.length > 1) pool.push([card1(can.filter((w) => w !== one.way)), 2]);
  if (n >= 2 && n !== 4 && n !== ROOMS.length - 1) pool.push([{ k: 'danger' }, 2]);
  if (g.max - g.me.hp >= 2 && g.springAt !== n - 1) pool.push([{ k: 'spring' }, 3]);
  let two = pool.length ? draw(pool, (o) => o[1])[0] : one.way === 'breath' ? { k: 'danger' } : { k: 'card', way: 'breath' };
  if (tl(g, 'bold') && two.k !== 'danger') two = { k: 'danger' };   // the bold: a dangerous passage at every fork
  if (two.k === 'spring') g.springAt = n;
  return g.rnd() < 0.5 ? [one, two] : [two, one];
}
function open(g) {   // the gate opens: two passages (one before a boss), each with its sign
  const p = g.part, sg = p.gate.ops.length > 1 ? signs(g, p.i + 1) : [{ k: 'boss' }];
  p.gate.ops.forEach((o, i) => { o.sign = sg[i]; });
  p.gate.open = true; g.fork = p.gate.ops.map((o) => ({ x: o.x, sign: o.sign }));
  seal(g); g.events.push({ k: 'gate', fork: g.fork });
}
function reward(g) {   // the prize is taken: a card (two for a danger, with the promised way for a card sign) or hearts
  const s = g.part.sign || {};
  g.events.push({ k: 'taken', x: g.prize.x, y: g.prize.y }); g.prize = null;
  const due = g.part.i === (tl(g, 'early') ? 1 : 4) && !g.part2;   // the first boss: a second part of the crossbow first, then the reward the part gives
  if (s.k === 'spring') { heal(g, dry(g, RULES.spring)); if (due) { g.pick = partOffer(g); g.events.push({ k: 'pick' }); } else open(g); return; }
  g.picks = s.k === 'danger' ? 1 : 0;
  g.want = s.k === 'card' ? s.way : undefined;
  if (due) { g.owe = true; g.pick = partOffer(g); } else g.pick = offer(g, g.want);
  g.events.push({ k: 'pick' });
}
function enter(g) {   // the hero has gone into the next part: the way back is shut
  const p = g.next;
  g.part = p; g.next = null; p.back.sealed = true; g.room = p.i; g.clean = true;
  g.parts = g.parts.filter((o) => o.i >= p.i - 1); g.traps = g.traps.filter((t) => t.i >= p.i - 1);
  g.puffs = []; g.bombs = []; g.gins = []; g.pets = []; g.bolts = []; g.shots = []; g.later = []; g.snare = null; g.twins = []; g.echoRays = [];
  Object.assign(g.me, { charge: 0, queue: 0, still: 0, spool: 0, dist: 0, brace: 0, over: 0, knock: null });
  g.wave = waveOf(p);
  springUp(g);
  if (g.act) { g.actReady = true; g.actFill = 1; g.actN = 0; g.events.push({ k: 'actready' }); }   // the act is ready at the start of every part
  seal(g); g.events.push({ k: 'seal', y: p.bottom }, { k: 'room', n: p.i });
}
function progress(g, dt) {
  const p = g.part, m = g.me, last = p.i === ROOMS.length - 1;
  if (g.over) return;   // she fell in the same step as the last creature: the run is lost, the part is not cleared
  if (!p.cleared) {
    if (p.waves.length && g.foes.length <= 1 && (p.waveT -= dt) <= 0) wave(g);   // one or nobody left: the next wave
    if (g.foes.length || p.waves.length) return;
    p.cleared = true; g.shots = []; g.zones = []; g.cracks = []; g.bubble = null; g.events.push({ k: 'clear' });
    for (const t of g.traps) if (t.i === p.i) { t.state = 'gone'; t.t = 0; }   // the traps are off
    const L = g.log;
    if (p.kind === 'boss') L.bossHp.push(g.me.hp);
    L.best = Math.max(L.best, L.streak = g.clean ? L.streak + 1 : 0);
    if (p.sign && p.sign.k === 'danger') { L.dares++; if (tl(g, 'bold')) { heal(g, 1); g.events.push({ k: 'bonus', id: 'bold', x: g.me.x, y: g.me.y }); } }
    if (last) { g.rest = 1; return; }
    if (g.clean) heal(g, 1);   // a part without a hit gives a heart back
    if (p.kind === 'boss') heal(g, RULES.breath);   // a breath after the boss
    g.prize = { x: W / 2, y: p.top + 2.2 }; g.events.push({ k: 'prize', x: g.prize.x, y: g.prize.y });
    return;
  }
  if (last) { if ((g.rest -= dt) <= 0) { g.over = 'won'; g.events.push({ k: 'won' }); } return; }
  if (g.prize && hyp(m.x - g.prize.x, m.y - g.prize.y) < 0.8) reward(g);
  else if (g.fork && m.y < p.top) {   // she is in a passage: it is the one
    const i = g.fork.reduce((b, o, j) => (Math.abs(o.x - m.x) < Math.abs(g.fork[b].x - m.x) ? j : b), 0), sign = g.fork[i].sign;
    g.fork = null; p.gate.chosen = i;
    g.next = build(g, p.i + 1, sign); seal(g);
    g.events.push({ k: 'fork', i, x: p.gate.ops[i].x, sign }, { k: 'part', n: g.next.i });
  } else if (g.next && m.y < p.top - 1.05) enter(g);
}
function hurtMe(g, by) {   // true when a heart went
  const m = g.me;
  if (m.safe > 0 || g.over) return false;
  m.hp--; g.hits++; g.clean = false; m.safe = RULES.hurt;
  const L = g.log, at = (L.hurtAt[g.part.i] = L.hurtAt[g.part.i] || {});
  L.hurts[by] = (L.hurts[by] || 0) + 1; at[by] = (at[by] || 0) + 1;
  g.events.push({ k: 'hurt', x: m.x, y: m.y, by });
  if (m.hp <= 0) {
    if (tl(g, 'second') && !g.secondUsed) second(g);
    else { g.over = 'lost'; g.events.push({ k: 'lost' }); return true; }
  }
  if (tl(g, 'grit')) { if (fullUp(g)) g.events.push({ k: 'bonus', id: 'grit', x: m.x, y: m.y }); }
  lostHeart(g, 'hit');
  return true;
}
function fullUp(g) {   // a full charge at once; a part without a volley turns it into the act
  if (hasVolley(g.bow)) { if (g.me.charge >= 1) return false; g.me.charge = 1; return true; }
  if (!g.act || g.actReady) return false;
  g.actN = 0; g.actReady = true; g.actFill = 1; g.events.push({ k: 'actready' });
  return true;
}
function springUp(g) {   // the spring: every part starts with a full charge (a part without a volley: with the act ready)
  if (tl(g, 'spring') && fullUp(g)) g.events.push({ k: 'bonus', id: 'spring', x: g.me.x, y: g.me.y });
}
function second(g) {   // the second chance, once: two hearts, a moment of safety, and a push round her
  const m = g.me, R = POWER.push;
  g.secondUsed = true; g.secondAt = g.t;
  m.hp = Math.min(g.max, POWER.secondHearts); m.safe = Math.max(m.safe, POWER.secondSafe);
  for (const f of g.foes) {
    const d = hyp(f.x - m.x, f.y - m.y);
    if (f.hp <= 0 || f.born > 0 || f.kind === 'boss' || d >= R + f.r) continue;
    calm(g, f);
    f.shove = { ux: d > 0.01 ? (f.x - m.x) / d : 0, uy: d > 0.01 ? (f.y - m.y) / d : -1, left: POWER.pushDist, soft: true };
  }
  g.events.push({ k: 'second', x: m.x, y: m.y, r: R }, { k: 'bonus', id: 'second', x: m.x, y: m.y });
}
function lostHeart(g, how) {   // a heart is gone (a blow, or paid by the hero); blood listens, and the wrath link strikes every creature in reach
  emit(g, 'hurt', how);
  if (linked(g, 'wrath')) for (const f of [...g.foes]) if (f.hp > 0 && f.born <= 0 && seen(g, f)) zap(g, f, POWER.wrath, g.me);
}
function give(g) {   // the hero pays a heart (never the last one)
  const m = g.me;
  if (m.hp <= 1) return false;
  m.hp--; g.events.push({ k: 'give', x: m.x, y: m.y });
  lostHeart(g, 'give');
  return true;
}
const tally = (how) => (TRAPS[how] ? 'trap' : how);   // the end screen counts the traps as one
export function hit(g, f, dmg, how) {
  if (f.born > 0 || f.hp <= 0) return;
  if ((how === 'shot' || how === 'volley') && f.kind === 'turtle' && blocked(g, f, how)) return true;   // true: it bounced off the shield, nothing comes of the hit
  const open = f.stuck > 0 || f.daze > 0;
  if (f.kind === 'boss') dmg *= TRAPS[how] ? TRAPS.boss : open ? 1.6 : 0.6;   // the shell: strike while it is stuck in the wall; a trap does half to it
  else if (f.daze > 0) dmg *= MOVES.open;   // open: after a leap, a stomp, a blow on the wall
  if (f.ice > 0) dmg *= POWER.iceMore;
  if (f.mark > 0) dmg *= POWER.markMul;   // a mark: everything hurts more
  if (f.move === 'ward' && (f.sap += dmg) >= MOVES.owl.sap) { calm(g, f); f.wait = MOVES.rest.owl / 2; }   // enough pain breaks the owl's ward
  if (f.armor > 0) {   // the armour takes it first: a plain bolt at half, the rest in full; what is left over goes on to the health
    const k = how === 'shot' ? MOVES.armor.shot : 1, take = Math.min(f.armor, dmg * k);
    f.armor -= take; f.flash = 0.12; dmg -= take / k;
    g.dealt[tally(how)] = (g.dealt[tally(how)] || 0) + take;
    g.events.push({ k: 'hit', x: f.x, y: f.y, how, dmg: take, weak: open, armor: true });
    if (f.armor <= 1e-9) shatter(g, f);
    if (dmg <= 1e-9) return;
  }
  g.dealt[tally(how)] = (g.dealt[tally(how)] || 0) + Math.min(dmg, f.hp);
  f.hp -= dmg; f.flash = 0.12; g.how = how;
  g.events.push({ k: 'hit', x: f.x, y: f.y, how, dmg, weak: open });
  if (f.hp <= 0) die(g, f);
}
function calm(g, f) {   // a blow, a gin, a push: what it was doing is over (an idle one is let be); the boss is never calmed
  if (f.act || f.move) f.wait = Math.max(f.wait, 0.8);
  if (f.air) { f.air = false; f.fly = 0; }
  Object.assign(f, { act: '', left: 0, move: '', cast: null, hop: undefined, again: false });
}
function daze(g, f, len, why) {   // open for a while: stands still and takes more
  f.daze = Math.max(f.daze || 0, len);
  g.events.push({ k: 'daze', id: f.id, x: f.x, y: f.y, len, why });
}
function shatter(g, f) {   // the armour is gone: the creature is stunned
  f.armor = 0;
  g.events.push({ k: 'armorbreak', id: f.id, x: f.x, y: f.y, max: f.armorMax });
  if (f.hp > 0 && f.kind !== 'boss') { calm(g, f); daze(g, f, MOVES.armor.daze, 'armor'); }
}
function die(g, f) {
  g.kills++;
  if (TRAPS[g.how]) g.log.trapKills++;
  if (g.how === 'push') g.log.shoved++;
  if (g.push && g.how === 'push' && g.t - g.push.t <= POWER.pushWin) g.push.kills++;   // kills of one push, for blood
  if (linked(g, 'trophy') && (f.mark > 0 || f.slain) && (g.cnt.trophy = (g.cnt.trophy || 0) + 1) % POWER.trophy === 0) heal(g, 1);
  g.events.push({ k: 'dead', x: f.x, y: f.y, r: f.r, kind: f.kind });
  if (g.part2 === 'shard' && (g.how === 'shot' || g.how === 'volley') && g.by && !g.by.copy && f.kind !== 'boss') shards(g, f);
  onKill(g, f);
}
function shards(g, f) {   // a creature killed by a bolt or a volley throws shards at the nearest others; they are copies and kill without shards
  const to = near(g, f.x, f.y, POWER.shardR, f).slice(0, POWER.shardN);
  if (!to.length) return;
  g.events.push({ k: 'shard', x: f.x, y: f.y });
  for (const o of to) shoot(g, o, POWER.shardDmg, false, 0, { from: { x: f.x, y: f.y }, copy: true });
}
function slay(g, f, how = 'exec') {   // an execution: the creature dies; the boss is not executed, it takes a full plain volley instead
  if (f.hp <= 0 || f.born > 0) return;
  if (f.armor > 0) { g.events.push({ k: 'exec', id: f.id, x: f.x, y: f.y }); shatter(g, f); return; }   // the armour first, not through it
  g.events.push({ k: 'exec', id: f.id, x: f.x, y: f.y });
  if (f.kind === 'boss') { hit(g, f, RULES.volleyDmg * RULES.volley, how); return; }
  g.dealt[how] = (g.dealt[how] || 0) + f.hp; f.hp = 0; f.slain = true; g.how = how;
  die(g, f);
}
function mark(g, f, t) {
  if (f.hp <= 0 || f.born > 0) return;
  f.mark = Math.max(f.mark, t);
  g.events.push({ k: 'mark', id: f.id, x: f.x, y: f.y });
}
export const seen = (g, f) => hyp(f.x - g.me.x, f.y - g.me.y) <= RULES.reach && inFrame(g, f.x);   // nothing further than `reach`, or off the sides of the screen, is shot, struck or zapped
export const awake = (g) => g.foes.some((f) => f.born <= 0);   // a creature is out (a mark on the ground is not one yet)
export function targets(g) {
  const m = g.me;
  return g.foes.filter((f) => f.born <= 0 && f.hp > 0 && seen(g, f) && clear(g, m.x, m.y, f.x, f.y))
    .sort((a, b) => guards(a, m.x, m.y) - guards(b, m.x, m.y) || hyp(a.x - m.x, a.y - m.y) - a.r - hyp(b.x - m.x, b.y - m.y) + b.r);   // a turtle behind its shield comes last
}
const bloodDmg = (g) => { const c = g.own.shot; return c && c.way === 'blood' ? 1 + lv(POWER.bloodDmg, c.step) * Math.max(0, g.max - g.me.hp) : 1; };   // blood in the shot: more from each lost heart
const tempo = (g) => { const c = g.own.shot; return c && c.way === 'blood' && c.step >= 3 && g.me.hp <= POWER.bloodLow ? POWER.bloodTempo : 1; };   // and at the peak a faster hand when low
const later = (g, t, fn) => { if (g.later.length < POWER.laterCap) g.later.push({ t, fn }); };
// o: { from: {x,y} (a double shoots from where it stands), copy (a copy of a bolt: it makes no copies, leaves no bombs), vol (the volley it belongs to) }
function shoot(g, f, dmg, big, da, o = {}) {   // da: the turn off the line to the mark, when the bow sets it
  if (o.copy && g.bolts.length >= POWER.boltCap) return;
  const m = g.me, from = o.from || m, a = Math.atan2(f.y - from.y, f.x - from.x) + (da !== undefined ? da : big ? (g.rnd() - 0.5) * 0.5 : 0), bow = big ? g.bow : '';
  const ux = Math.cos(a), uy = Math.sin(a), vol = big ? o.vol || g.vol : null;
  if (g.part2 === 'eye' && hyp(f.x - from.x, f.y - from.y) > POWER.eyeR) dmg *= POWER.eyeMul;   // the far eye: a bolt at a creature further off hits harder
  if (!o.from) { m.dx = ux; m.dy = uy; }
  if (big && vol && vol.mul) dmg *= vol.mul;
  const b = { x: from.x + ux * 0.4, y: from.y + uy * 0.4, vx: ux * RULES.bolt, vy: uy * RULES.bolt, to: f, dmg: dmg * bloodDmg(g), big, how: big ? 'volley' : 'shot', vol, t: 0, go: 0 };
  if (o.copy) b.copy = true;
  if (bow === 'shuttle') Object.assign(b, { pierce: 1, shuttle: 1, back: false, seen: new Set(), range: RULES.reach, life: 3.5 });
  else if (bow === 'needle') Object.assign(b, { pierce: 1, seen: new Set(), range: POWER.needleLen, life: 2.5 });
  else if (bow === 'shot') Object.assign(b, { range: POWER.shotR, straight: 1 });
  if (!big && !o.copy) onShot(g, b);
  g.bolts.push(b);
  g.events.push({ k: big ? 'volley' : 'shot', x: from.x, y: from.y, copy: !!o.copy });
  return b;
}
// ---------- what the cards do ----------
const near = (g, x, y, r, skip) => g.foes.filter((f) => f !== skip && f.born <= 0 && f.hp > 0 && hyp(f.x - x, f.y - y) < r + f.r)
  .sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y));
function blast(g, x, y, r, dmg, how) {
  g.events.push({ k: 'blast', x, y, r, how });
  spark(g, x, y, r);
  for (const f of near(g, x, y, r)) if (!(f.air && (how === 'boom' || how === 'fire'))) hit(g, f, dmg, how);   // what is on the ground does not touch one in the air
}
// kept for storm (the next part of the work uses them): the lightning, the ice, the fire and the trail
function zap(g, f, dmg, from) {
  g.events.push({ k: 'zap', ax: from.x, ay: from.y, x: f.x, y: f.y });
  hit(g, f, dmg, 'spark');
}
function jump(g, f, n, r = POWER.jumpR, dmg = POWER.jump) { for (const o of near(g, f.x, f.y, r, f).filter((o) => seen(g, o)).slice(0, n)) zap(g, o, dmg, f); }
function freeze(g, f, len = POWER.ice) {
  if (f.ice > 0 || f.warm > 0 || f.act === 'go' || f.hp <= 0 || f.born > 0) return;
  f.ice = len * (f.kind === 'boss' ? 0.4 : 1); f.chill = 0;
  g.events.push({ k: 'freeze', x: f.x, y: f.y, r: f.r });
}
function chill(g, f, need, len) { if (f.ice <= 0 && f.warm <= 0 && ++f.chill >= need * (f.kind === 'boss' ? 5 : 1)) freeze(g, f, len); }
function burn(g, f, dps) { hit(g, f, dps * 0.25, 'burn'); }
function puff(g, x, y, r = POWER.puff, life = POWER.puffLife, dps = POWER.burn, src = '') { if (g.puffs.length >= POWER.puffCap) g.puffs.shift(); const q = { x, y, t: 0, r, life, dps, src }; g.puffs.push(q); return q; }
export const STORM = { zap, jump, freeze, chill, burn, puff, blast, near };

// every case has one place: the card of a place listens to the events it names (shot, shotHit, volley, volleyHit, run, act, shoved, kill, bite, hurt: a heart is lost — how is 'hit' or 'give')
function emit(g, ev, ...a) {
  for (const s of SLOTS) { const c = g.own[s], fn = c && CARDS[c.way] && CARDS[c.way][s] && CARDS[c.way][s][ev]; if (fn) fn(g, c.step, ...a); }
}
const onShot = (g, b) => emit(g, 'shot', b);   // an ordinary bolt leaves
const onShotHit = (g, b, f) => emit(g, 'shotHit', b, f);
const onVolley = (g, vol) => emit(g, 'volley', vol);   // a volley is let go, full or partial: vol {full}
const onVolleyHit = (g, f, vol) => emit(g, 'volleyHit', f, vol);   // a bolt of the volley, the ray of the snare, or (without a volley) everything within 3
const onRun = (g, ev, way) => emit(g, 'run', ev, way);   // ev: 'start' (from standing), 'go' (every step, `way` is its length), 'stop'
const onAct = (g, thrown, struck) => emit(g, 'act', thrown, struck);   // the push has gone off; thrown — those it threw, struck — all the ring touched (the boss too: it is struck, not thrown)
const onShoved = (g, f, how, rock) => emit(g, 'shoved', f, how, rock);   // a thrown creature stopped ('stop') or struck ('bump', `rock` — against a rock)
const onKill = (g, f) => emit(g, 'kill', f);
const onBite = (g, p, f) => emit(g, 'bite', p, f);
const tick = (g, slot) => (g.cnt[slot] = (g.cnt[slot] || 0) + 1);
const nearest = (g, f) => near(g, f.x, f.y, 99, f).find((o) => seen(g, o));

function summon(g, kind, src, x, y, life, to) {
  if (g.pets.length >= POWER.petCap) return null;
  if (linked(g, 'kennel')) life *= POWER.kennel;   // the beasts and the double stay longer
  const p = { id: ++g.id, kind, src, x, y, a: 0, t: 0, life, cd: 0.2, to: to || null };
  g.pets.push(p); g.events.push({ k: 'pet', kind, x, y });
  return p;
}
function plant(g, x, y, s, o = {}) {
  if (g.bombs.length >= POWER.bombCap) return;
  const b = { x, y, t: 0, fuse: POWER.fuse, r: lv(POWER.bombR, s), dmg: lv(POWER.bomb, s), ...o };
  g.bombs.push(b); g.events.push({ k: 'bomb', x, y, r: b.r });
}
function boom(g, x, y, r, dmg, copy) {   // a blast of the trap: with `scorch` it leaves burning ground; with `twice` it goes off again (a copy never does)
  blast(g, x, y, r, dmg, 'boom');
  if (linked(g, 'scorch')) puff(g, x, y, Math.min(r, POWER.scorchR), POWER.scorchLife, POWER.burn);
  if (!copy && linked(g, 'twice')) later(g, POWER.twiceGap, () => boom(g, x, y, r, dmg, true));
}
function lay(g, x, y, s) {
  if (g.gins.length >= POWER.ginMax) g.gins.shift();
  g.gins.push({ x, y, t: 0, boom: s >= 3, hold: lv(POWER.ginHold, s) });
  g.events.push({ k: 'ginset', x, y });
}
const CARDS = {   // way → place → events
  hunt: {
    shot: {   // a mark after bolts in a row into one creature
      shotHit(g, s, b, f) {
        const h = g.cnt.hunt || (g.cnt.hunt = { id: 0, n: 0 });
        h.n = h.id === f.id ? h.n + 1 : 1; h.id = f.id;
        if (h.n >= lv(POWER.hunt, s)) { h.n = 0; mark(g, f, POWER.markLen); }
      },
      kill(g, s, f) { if (s >= 3 && f.mark > 0) { const o = nearest(g, f); if (o) mark(g, o, POWER.markLen); } },   // the peak: the mark goes on
    },
    volley: {   // a full volley executes the wounded it touched
      volleyHit(g, s, f, vol) {
        if (!vol.full || f.hp <= 0 || vol.slain.has(f.id) || f.hp / f.max >= lv(POWER.exec, s)) return;
        vol.slain.add(f.id); slay(g, f);
        if (s >= 3) g.me.charge = Math.min(1, g.me.charge + POWER.execBack);
      },
    },
    run: {   // the first bolt after a run hits hard
      run(g, s, ev, way) { if (ev === 'go') g.me.dist += way; },
      shot(g, s, b) {
        if (g.me.dist >= POWER.rushDist) { b.dmg *= lv(POWER.rush, s); b.rush = true; g.events.push({ k: 'rush', x: g.me.x, y: g.me.y }); }
        g.me.dist = 0;
      },
      shotHit(g, s, b, f) { if (s >= 3 && b.rush) mark(g, f, POWER.markLen); },
    },
    act: {   // those thrown are marked; at the peak a blow on a rock executes the half-dead
      act(g, s, thrown, struck) { for (const f of struck) mark(g, f, lv(POWER.actMark, s)); },
      shoved(g, s, f, how, rock) { if (s >= 3 && how === 'bump' && rock && f.hp > 0 && f.hp < f.max * POWER.bumpKill) slay(g, f); },
    },
  },
  pack: {
    shot: {   // every n-th bolt calls a firefly
      shot(g, s) {
        if (tick(g, 'shot') % lv(POWER.flyEvery, s)) return;
        const mine = g.pets.filter((p) => p.src === 'shot');
        if (mine.length >= lv(POWER.flyCap, s)) { mine[0].t = 0; return; }
        summon(g, 'fly', 'shot', g.me.x, g.me.y, s >= 3 ? Infinity : POWER.flyLife);
      },
    },
    volley: {   // a full volley calls the wolf (two at the peak)
      volley(g, s, vol) { if (vol.full) for (let i = 0; i < (s >= 3 ? 2 : 1); i++) summon(g, 'wolf', 'volley', g.me.x + (i ? 0.5 : -0.5), g.me.y, lv(POWER.wolf, s)); },
    },
    run: {   // fireflies fly with the runner and sting those near; at the peak a sting charges the volley
      run(g, s, ev) {
        if (ev === 'stop') { g.pets = g.pets.filter((p) => p.src !== 'run'); return; }
        if (ev !== 'go') return;
        while (g.pets.filter((p) => p.src === 'run').length < lv(POWER.runFlies, s) && summon(g, 'fly', 'run', g.me.x, g.me.y, Infinity));   // a refusal (the pets are at the cap) ends the loop; every step of the run asks again
      },
      bite(g, s, p) { if (s >= 3 && p.src === 'run') g.me.charge = Math.min(1, g.me.charge + POWER.runCharge); },
    },
    act: {   // the push lets fireflies go on those thrown (and a wolf at the peak)
      act(g, s, thrown, struck) {
        if (!struck.length) return;
        for (let i = 0; i < lv(POWER.actFlies, s); i++) summon(g, 'fly', 'act', g.me.x, g.me.y, POWER.actFlyLife, struck[i % struck.length]);
        if (s >= 3) summon(g, 'wolf', 'act', g.me.x, g.me.y, POWER.actWolf, struck[0]);
      },
    },
  },
  trap: {
    shot: {   // a bomb under the creature that every n-th bolt hits; at the peak it pulls the others in
      shot(g, s, b) { if (tick(g, 'shot') % lv(POWER.bombEvery, s) === 0) b.bomb = 1; },
      shotHit(g, s, b, f) { if (b.bomb) plant(g, f.x, f.y, s, { pull: s >= 3 }); },
    },
    volley: {   // a full volley lays gins at her feet: who steps in stands and is wounded; the peak: it blows up
      volley(g, s, vol) {
        if (!vol.full) return;
        const m = g.me, n = lv(POWER.gins, s);
        for (let i = 0; i < n; i++) lay(g, m.x - m.dy * (n > 1 ? (i ? 0.8 : -0.8) : 0), m.y + m.dx * (n > 1 ? (i ? 0.8 : -0.8) : 0), s);
      },
    },
    run: {   // a bomb every few units of a run near creatures; the peak: shrapnel
      run(g, s, ev, way) {
        if (ev !== 'go' || !g.foes.some((f) => f.born <= 0 && hyp(f.x - g.me.x, f.y - g.me.y) < POWER.runNear)) return;
        g.cnt.runBomb = (g.cnt.runBomb || 0) + way;
        if (g.cnt.runBomb >= lv(POWER.runBomb, s)) { g.cnt.runBomb = 0; plant(g, g.me.x, g.me.y, s, { frag: s >= 3 }); }
      },
    },
    act: {   // the thrown blows up where it stopped; the peak: and stands; the boss is not thrown, it blows up where it is
      act(g, s, thrown, struck) { for (const f of struck) if (f.kind === 'boss') boom(g, f.x, f.y, POWER.shoveBoomR, lv(POWER.shoveBoom, s), false); },
      shoved(g, s, f) {
        boom(g, f.x, f.y, POWER.shoveBoomR, lv(POWER.shoveBoom, s), false);
        if (s >= 3 && f.hp > 0 && f.kind !== 'boss') f.stun = Math.max(f.stun, POWER.shoveHold);
      },
    },
  },
  echo: {
    shot: {   // every n-th bolt is doubled (tripled at the peak): the copies fly a little to the sides, with the same strength, and make nothing of their own
      shot(g, s, b) {
        if (b.copy || tick(g, 'shot') % lv(POWER.echoEvery, s)) return;
        for (const side of s >= 3 ? [-1, 1] : [1]) {
          if (g.bolts.length >= POWER.boltCap) return;
          const a = Math.atan2(b.vy, b.vx) + side * POWER.echoFan, c = { ...b, vx: Math.cos(a) * RULES.bolt, vy: Math.sin(a) * RULES.bolt, copy: true, bomb: 0, zap: 0, rush: false, t: 0 };
          g.bolts.push(c); g.events.push({ k: 'shot', x: b.x, y: b.y, copy: true });
        }
      },
    },
    volley: {   // a full volley comes again after a second at 50 / 80 % (and once more at the peak)
      volley(g, s, vol) {
        if (!vol.full || vol.copy) return;
        for (let i = 1; i <= (s >= 3 ? 2 : 1); i++) later(g, POWER.echoGap * i, () => replay(g, vol, lv(POWER.echoVol, s)));
      },
    },
    run: {   // set off after a stop: a double stays where she was and shoots at half strength; at the peak it repeats her volley
      run(g, s, ev) {
        if (ev !== 'start' || g.me.still < POWER.twinStill) return;
        if (g.twins.length >= POWER.twinCap) g.twins.shift();
        g.twins.push({ id: ++g.id, x: g.me.x, y: g.me.y, t: 0, life: lv(POWER.twinLife, s) * (linked(g, 'kennel') ? POWER.kennel : 1), cd: 0.3 });
        g.events.push({ k: 'twin', x: g.me.x, y: g.me.y });
      },
      volley(g, s, vol) { if (s >= 3 && vol.full && !vol.copy) for (const w of [...g.twins]) replay(g, vol, POWER.twinDmg, w); },
    },
    act: {   // the ring strikes again after 0.6 s; the peak: the second one is wider
      act(g, s) { later(g, POWER.echoActGap, () => echoRing(g, lv(POWER.echoAct, s), s >= 3 ? POWER.echoWide : 1)); },
    },
  },
  blood: {
    shot: {},   // passive: more damage for each lost heart, and at the peak a faster hand (see bloodDmg, tempo)
    volley: {   // a full charge and a second one on top of it: the volley takes a heart (never the last) and hits many times harder; the peak: two killed give the heart back
      volley(g, s, vol) {
        if (vol.full && !vol.copy && g.me.over >= 1) {
          vol.mul = lv(POWER.bloodMul, s);
          vol.paid = g.me.hp > 1 && give(g);
          g.events.push({ k: 'overkill', x: g.me.x, y: g.me.y });
        }
      },
      volleyHit(g, s, f, vol) { if (s >= 3 && vol.paid && vol.mul && !vol.copy && f.hp <= 0 && ++vol.kills === POWER.bloodKills) heal(g, 1); },
    },
    run: {   // running into a nearly dead creature finishes it; the peak: and charges the volley full
      run(g, s, ev) {
        if (ev !== 'go') return;
        const m = g.me, lim = lv(POWER.bloodKill, s);
        for (const f of [...g.foes]) {
          if (f.hp <= 0 || f.born > 0 || f.hp / f.max >= lim || hyp(f.x - m.x, f.y - m.y) - f.r >= POWER.bloodTouch) continue;
          if (f.kind === 'boss') { if (g.t - (g.cnt.bossCut === undefined ? -9 : g.cnt.bossCut) < 1.5) continue; g.cnt.bossCut = g.t; }
          slay(g, f, 'cut');
          if (s >= 3) m.charge = 1;
        }
      },
    },
    act: {   // three (two) killed by one push give a heart back, once; the peak: a blow taken at two hearts or fewer makes the push ready at once
      kill(g, s) { if (g.push && !g.push.paid && g.push.kills >= lv(POWER.bloodPush, s)) { g.push.paid = true; heal(g, 1); } },
      hurt(g, s, how) { if (s >= 3 && how === 'hit' && g.me.hp <= POWER.bloodLow && g.act && !g.actReady) { g.actReady = true; g.actFill = 1; g.actN = 0; g.events.push({ k: 'actready' }); } },
    },
  },
  storm: {
    shot: {   // every n-th bolt strikes more creatures with lightning; at the peak the struck freeze
      shot(g, s, b) { if (tick(g, 'shot') % lv(POWER.stormEvery, s) === 0) b.zap = 1; },
      shotHit(g, s, b, f) {
        if (!b.zap) return;
        const peak = s >= 3, list = near(g, f.x, f.y, POWER.stormR, f).filter((o) => seen(g, o)).slice(0, lv(POWER.stormJump, s));
        for (const o of list) { zap(g, o, POWER.zap, f); if (peak) freeze(g, o, POWER.stormFreeze); }
        if (peak) freeze(g, f, POWER.stormFreeze);
      },
    },
    volley: {   // bolts of the volley chill: 4 (2) hits are ice; the peak: one that dies in ice blows up in ice
      volleyHit(g, s, f) { if (f.hp > 0) chill(g, f, lv(POWER.chillNeed, s), POWER.ice); },
      kill(g, s, f) { if (s >= 3 && f.ice > 0) { g.events.push({ k: 'iceboom', x: f.x, y: f.y }); blast(g, f.x, f.y, POWER.iceBoomR, POWER.iceBoom, 'ice'); } },
    },
    run: {   // a fire behind her; the peak: a full volley blows it up
      run(g, s, ev, way) {
        if (ev !== 'go') return;
        g.cnt.trail = (g.cnt.trail || 0) + way;
        if (g.cnt.trail >= POWER.trailStep) { g.cnt.trail = 0; puff(g, g.me.x, g.me.y, POWER.trailR, POWER.puffLife, POWER.burn, 'run'); }
      },
      volley(g, s, vol) {
        if (s < 3 || !vol.full || vol.copy) return;
        const mine = g.puffs.filter((q) => q.src === 'run');
        g.puffs = g.puffs.filter((q) => q.src !== 'run');
        for (const q of mine) blast(g, q.x, q.y, POWER.trailBoomR, POWER.trailBoom, 'fire');
      },
    },
    act: {   // lightning on the thrown; the peak: the ring freezes them
      act(g, s, thrown, struck) {
        for (const f of struck) { zap(g, f, POWER.actZap, g.me); if (s >= 3) freeze(g, f, POWER.actFreeze); }
      },
    },
  },
};

function pack(g, dt) {   // the fireflies and the wolves: round the hero, off to a creature, a bite
  const m = g.me, hound = linked(g, 'houndmark');
  g.pets = g.pets.filter((p) => (p.t += dt) < p.life);
  g.pets.forEach((p, i) => {
    p.cd -= dt;
    const wolf = p.kind === 'wolf', run = p.src === 'run';
    let prey = p.to && p.to.hp > 0 && p.to.born <= 0 ? p.to : null;
    if (!prey || hound) {   // with `houndmark` the marked one comes first
      const c = near(g, run ? m.x : p.x, run ? m.y : p.y, run ? POWER.runFlyR : 99).filter((f) => seen(g, f));
      prey = (hound && c.find((f) => f.mark > 0)) || prey || c[0] || null;
    }
    const w = g.t * 2 + i / g.pets.length * TAU, o = wolf ? 1.6 : POWER.flyOrbit, to = prey || { x: m.x + Math.cos(w) * o, y: m.y + Math.sin(w) * o };
    const dx = to.x - p.x, dy = to.y - p.y, d = hyp(dx, dy), v = Math.min(d, (wolf ? POWER.wolfSpeed : POWER.flySpeed) * dt);
    if (d > 0.01) { p.x += dx / d * v; p.y += dy / d * v; p.a = Math.atan2(dy, dx); }
    if (!prey || p.cd > 0 || d > prey.r + 0.3) return;
    p.cd = (wolf ? POWER.wolfBite : POWER.flyBite) * (linked(g, 'kennel') ? POWER.kennelBite : 1);   // kennel: they also bite a little faster
    g.events.push({ k: 'bite', x: prey.x, y: prey.y });
    hit(g, prey, (wolf ? POWER.wolfDmg : run ? POWER.runFlyDmg : POWER.flyDmg) * (hound && prey.mark > 0 ? POWER.houndMul : 1), wolf ? 'wolf' : 'fly');
    if (hound) mark(g, prey, POWER.houndMark);
    onBite(g, p, prey);
  });
}
function bombs(g, dt) {
  for (const b of g.bombs) {
    b.t += dt;
    if (b.pull) for (const f of near(g, b.x, b.y, POWER.pullR)) if (f.kind !== 'boss' && f.act !== 'go') {
      const d = hyp(b.x - f.x, b.y - f.y) || 1, v = Math.min(d, POWER.pull * dt);
      f.x += (b.x - f.x) / d * v; f.y += (b.y - f.y) / d * v; out(g, f, f.r);
    }
    if (b.t < b.fuse) continue;
    b.done = true;
    boom(g, b.x, b.y, b.r, b.dmg, true);
    if (!b.copy && linked(g, 'twice')) plant(g, b.x, b.y, 1, { copy: true, fuse: POWER.twiceGap, r: b.r, dmg: b.dmg });
    if (b.frag) {
      const to = near(g, b.x, b.y, 5);
      for (let i = 0; i < POWER.frags && to.length; i++) { const a = i / POWER.frags * TAU; g.bolts.push({ x: b.x, y: b.y, vx: Math.cos(a) * RULES.bolt, vy: Math.sin(a) * RULES.bolt, to: to[i % to.length], dmg: POWER.frag, big: true, how: 'boom', t: 0, go: 0 }); }
    }
  }
  g.bombs = g.bombs.filter((b) => !b.done);
}
function gins(g, dt) {   // a gin: the first creature on it stands for a while and is wounded
  for (const k of g.gins) {
    if ((k.t += dt) >= POWER.ginLife) { k.done = true; continue; }
    const f = g.foes.find((o) => o.hp > 0 && o.born <= 0 && !o.air && hyp(o.x - k.x, o.y - k.y) < POWER.ginR + o.r);
    if (!f) continue;
    k.done = true; g.events.push({ k: 'ginsnap', x: k.x, y: k.y });
    const snap = () => {
      hit(g, f, POWER.ginDmg, 'gin');
      if (f.hp > 0 && f.kind !== 'boss') {
        calm(g, f);
        f.stun = Math.max(f.stun, k.hold);
      }
    };
    snap();
    if (linked(g, 'twice')) later(g, POWER.twiceGap, () => { if (f.hp > 0) snap(); });
    if (k.boom) boom(g, k.x, k.y, POWER.ginBoomR, POWER.ginBoom, false);
    else if (linked(g, 'scorch')) puff(g, k.x, k.y, POWER.scorchR, POWER.scorchLife, POWER.burn);
  }
  g.gins = g.gins.filter((k) => !k.done);
}
function powers(g, dt) {
  for (const l of g.later) if ((l.t -= dt) <= 0) l.fn(g);   // later: { t, fn(g) } — a thing that happens after a while
  g.later = g.later.filter((l) => l.t > 0);
  for (const f of g.foes) { f.warm = Math.max(0, f.warm - dt); f.fire = Math.max(0, f.fire - dt); f.mark = Math.max(0, f.mark - dt); }
  for (const p of g.puffs) p.t += dt;
  g.puffs = g.puffs.filter((p) => p.t < p.life);
  if ((g.puffT -= dt) <= 0) {   // the trail, and everything that burns: four times a second
    g.puffT = 0.25;
    for (const f of g.foes) {
      const p = f.born <= 0 && !f.air && g.puffs.find((q) => hyp(q.x - f.x, q.y - f.y) < q.r + f.r * 0.8);
      if (p) burn(g, f, p.dps);
      if (f.fire > 0) burn(g, f, POWER.burn);
    }
  }
  bombs(g, dt); gins(g, dt); pack(g, dt); twins(g, dt);
}
function twins(g, dt) {   // the double of echo's run: stands where she set off and shoots at half strength
  g.twins = g.twins.filter((w) => (w.t += dt) < w.life);
  for (const w of g.twins) {
    if ((w.cd -= dt) > 0) continue;
    const t = g.foes.filter((f) => f.born <= 0 && f.hp > 0 && inFrame(g, f.x) && hyp(f.x - w.x, f.y - w.y) <= RULES.reach && clear(g, w.x, w.y, f.x, f.y)).sort((a, b) => hyp(a.x - w.x, a.y - w.y) - hyp(b.x - w.x, b.y - w.y))[0];
    if (t) { w.cd = POWER.twinEvery; shoot(g, t, RULES.dmg * POWER.twinDmg, false, 0, { from: w, copy: true }); }
  }
}

// ---------- the volley, the act and the thrown ----------
function released(g, full) {   // the volley is let go; without a volley (stride, spool) a full charge is the volley itself, and what it touches is all within 3
  const m = g.me, vol = g.vol = { id: ++g.volN, full, slain: new Set(), n: m.size || 0, sum: m.sum || 0, kills: 0 };
  if (full) g.events.push({ k: 'release', x: m.x, y: m.y });
  onVolley(g, vol);
  m.over = 0;
  if (full && g.part2 === 'brace' && m.brace > 0) vol.mul = (vol.mul || 1) * (1 + POWER.braceMul * m.brace);   // the brace: the run past a full charge adds up to +60%
  m.brace = 0;
  if (full && g.part2 === 'weight') weight(g);
  if (full && g.part2 === 'double' && hasVolley(g.bow)) { vol.mul = (vol.mul || 1) * POWER.doubleMul; later(g, POWER.doubleGap, () => replay(g, vol, 1)); }   // two volleys of 65%: the second is a copy
  if (full && g.bow && !BOWS[g.bow].volley) for (const f of near(g, m.x, m.y, POWER.near)) { if (f.kind === 'turtle' && f.guard > 0) breakGuard(g, f); onVolleyHit(g, f, vol); }   // without a volley the full charge breaks a shield near her
}
function weight(g) {   // the counterweight: those close are thrown off a little (not the boss), whatever they were doing
  const m = g.me, R = POWER.weightR;
  g.events.push({ k: 'weight', x: m.x, y: m.y, r: R });
  for (const f of g.foes) {
    const d = hyp(f.x - m.x, f.y - m.y);
    if (f.hp <= 0 || f.born > 0 || f.kind === 'boss' || d >= R + f.r) continue;
    calm(g, f);
    f.shove = { ux: d > 0.01 ? (f.x - m.x) / d : 0, uy: d > 0.01 ? (f.y - m.y) / d : -1, left: POWER.weightDist, soft: true };
  }
}
function unit(g) {   // a full charge has been spent (let go as a volley, or, without a volley, turned in at once)
  if (!g.act || g.actReady) return;
  const need = g.part2 === 'grip' ? POWER.gripNeed : POWER.actNeed;   // the light grip: one full volley is enough
  if (++g.actN >= need) { g.actN = 0; g.actReady = true; g.actFill = 1; g.events.push({ k: 'actready' }); }
  else g.actFill = g.actN / need;
}
export function act(g) {   // the screen calls it; true when it went off
  if (!g.act || !g.actReady || g.over || g.pick) return false;
  g.actReady = false; g.actN = 0; g.actFill = 0;
  const m = g.me, R = POWER.push, thrown = [], struck = [];
  g.push = { t: g.t, kills: 0, paid: false };
  g.events.push({ k: 'act', id: g.act, x: m.x, y: m.y, r: R });
  for (const f of g.foes) {
    const d = hyp(f.x - m.x, f.y - m.y);
    if (f.hp <= 0 || f.born > 0 || d >= R + f.r) continue;
    hit(g, f, POWER.pushDmg, 'push');
    if (f.hp <= 0) continue;
    struck.push(f);
    if (f.kind === 'boss') continue;   // the boss is struck, not thrown, and keeps its wind
    const ux = d > 0.01 ? (f.x - m.x) / d : 0, uy = d > 0.01 ? (f.y - m.y) / d : -1;
    calm(g, f);
    f.shove = { ux, uy, left: POWER.pushDist };
    g.events.push({ k: 'shove', id: f.id, x: f.x, y: f.y, ax: ux, ay: uy });
    thrown.push(f);
  }
  for (const z of g.zones) if (!z.rev && !z.solid && hyp(z.x - m.x, z.y - m.y) < R + z.r) { z.rev = true; g.events.push({ k: 'reverse', x: z.x, y: z.y, r: z.r }); }   // what the creatures threw turns on them
  for (const q of g.shots) if (!q.rev && hyp(q.x - m.x, q.y - m.y) < R + q.r) { q.rev = true; q.a += Math.PI; q.go = 0; g.events.push({ k: 'reverse', x: q.x, y: q.y, r: q.r }); }   // and what they shot flies back
  onAct(g, thrown, struck);
  return true;
}
function shoves(g, dt) {   // the thrown creatures slide; a rock, a gate or the edge stops them with a blow
  for (const f of g.foes) {
    const s = f.shove;
    if (!s) continue;
    let go = Math.min(s.left, POWER.pushDist / POWER.pushTime * dt), hitWall = false, rock = false;
    while (go > 1e-9 && !hitWall) {
      const q = Math.min(go, 0.1), x = f.x + s.ux * q, y = f.y + s.uy * q;
      rock = g.rocks.some((k) => hyp(k.x - x, k.y - y) < k.r + f.r);
      if (x < f.r || x > W - f.r || y < g.lo + f.r || y > g.hi - f.r || rock) hitWall = true;
      else { f.x = x; f.y = y; go -= q; s.left -= q; }
    }
    if (!hitWall) { if (s.left < 1e-6) { f.shove = null; onShoved(g, f, 'stop', false); } continue; }
    if (s.soft) { f.shove = null; onShoved(g, f, 'stop', false); continue; }   // the weight's throw: no blow at the end
    f.shove = null; f.stun = POWER.pushStun;
    g.events.push({ k: 'bump', id: f.id, x: f.x, y: f.y });
    hit(g, f, POWER.pushBump, 'push');
    onShoved(g, f, 'bump', rock);
  }
}
function trap(g, dt) {   // the snare: the ray is drawn for a moment; then the first creature to touch it (or already standing in it) springs it and the volley hits all on the ray; the echo's ray is the same
  if (g.snare && sprung(g, g.snare, dt)) { g.snare = null; }
  g.echoRays = g.echoRays.filter((r) => !sprung(g, r, dt));
}
function sprung(g, s, dt) {   // true when the ray is gone
  if ((s.t += dt) >= POWER.snareLife) { if (!s.copy) g.events.push({ k: 'snareend' }); return true; }
  if (!s.armed) { if (s.t < POWER.snareArm) return false; s.armed = true; g.events.push({ k: 'snarearm', copy: !!s.copy }); }
  const on = g.foes.filter((f) => f.hp > 0 && f.born <= 0 && !f.air && segDist(f.x, f.y, s.ax, s.ay, s.bx, s.by) < f.r + POWER.snareWide)
    .sort((a, b) => hyp(a.x - s.ax, a.y - s.ay) - hyp(b.x - s.ax, b.y - s.ay));
  if (!on.length) return false;
  g.events.push({ k: 'trip', x: on[0].x, y: on[0].y, ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, copy: !!s.copy });
  for (const f of on) { g.by = s; const off = hit(g, f, s.dmg, 'volley'); g.by = null; if (!off) onVolleyHit(g, f, s.vol); }
  return true;
}
function fan(g, t, n, k = 1, o = {}) {   // the shot: the whole volley at once, in a fan, close in
  if (!t) return;
  for (let i = 0; i < n; i++) shoot(g, t, RULES.volleyDmg * POWER.shot * k, true, n > 1 ? (i / (n - 1) - 0.5) * POWER.shotFan + (g.rnd() - 0.5) * 0.06 : 0, o);
}
function ray(g, o, t, vol, k, copy) {   // the snare's ray from a point to a creature; it arms for a moment, and a creature already standing in it trips it too
  const a = Math.atan2(t.y - o.y, t.x - o.x), d = hyp(t.x - o.x, t.y - o.y) + POWER.snareLen;
  const r = { ax: o.x - Math.cos(a) * POWER.snareBack, ay: o.y - Math.sin(a) * POWER.snareBack, bx: o.x + Math.cos(a) * d, by: o.y + Math.sin(a) * d, t: 0, armed: false, dmg: RULES.volleyDmg * vol.sum * POWER.snare * k * (vol.mul || 1), vol, copy };
  if (copy) { if (g.echoRays.length >= POWER.rayCap) g.echoRays.shift(); g.echoRays.push(r); }
  g.events.push({ k: 'snare', ax: r.ax, ay: r.ay, bx: r.bx, by: r.by, copy });
  return r;
}
function replay(g, vol, k, from) {   // the echo of a volley: the same shape from a point at a share of the strength; what it makes is a copy
  const m = g.me, o = from || m, cv = { id: ++g.volN, full: true, copy: true, slain: new Set(), mul: vol.mul, n: vol.n, sum: vol.sum, kills: 0 };
  const live = g.foes.filter((f) => f.born <= 0 && f.hp > 0 && inFrame(g, f.x) && hyp(f.x - o.x, f.y - o.y) <= RULES.reach && clear(g, o.x, o.y, f.x, f.y))
    .sort((a, b) => hyp(a.x - o.x, a.y - o.y) - hyp(b.x - o.x, b.y - o.y));
  const opt = { vol: cv, copy: true, from: o === m ? undefined : o };
  g.events.push({ k: 'echo', x: o.x, y: o.y });
  if (g.bow && !BOWS[g.bow].volley) {   // no volley: everything within 3 takes it again
    for (const f of live.filter((f) => hyp(f.x - o.x, f.y - o.y) < POWER.near + f.r)) { hit(g, f, RULES.volleyDmg * RULES.volley * POWER.echoNear * k, 'echo'); onVolleyHit(g, f, cv); }
    return;
  }
  if (!live.length) return;
  if (g.bow === 'snare') ray(g, o, live[0], cv, k, true);
  else if (g.bow === 'shot') fan(g, live[0], cv.n, k, opt);
  else if (g.bow === 'needle') shoot(g, live[0], RULES.volleyDmg * cv.sum * POWER.needle * k, true, 0, opt);
  else for (let i = 0; i < cv.n; i++) shoot(g, live[i % Math.min(3, live.length)], RULES.volleyDmg * (g.bow === 'shuttle' ? POWER.shuttle : 1) * k, true, undefined, opt);
}
function echoRing(g, k, wide) {   // the echo of the push: a ring that only strikes
  const m = g.me, R = POWER.push * wide;
  g.events.push({ k: 'act', id: g.act, x: m.x, y: m.y, r: R, copy: true });
  for (const f of [...g.foes]) if (f.hp > 0 && f.born <= 0 && hyp(f.x - m.x, f.y - m.y) < R + f.r) hit(g, f, POWER.pushDmg * k, 'push');
}
function flight(g, b, dt) {   // a bolt that goes through: the needle's, and the shuttle's out and back
  const m = g.me, x = b.x, y = b.y;
  if (b.back) {
    const d = hyp(m.x - b.x, m.y - b.y);
    if (d < 0.45) { b.done = true; return; }
    b.vx = (m.x - b.x) / d * RULES.bolt; b.vy = (m.y - b.y) / d * RULES.bolt;
  }
  const step = Math.min(RULES.bolt * dt, b.back ? Infinity : b.range - b.go);
  const l = hyp(b.vx, b.vy) || 1;
  b.x += b.vx / l * step; b.y += b.vy / l * step; b.go += step;
  for (const f of g.foes) if (f.hp > 0 && f.born <= 0 && !b.seen.has(f.id) && segDist(f.x, f.y, x, y, b.x, b.y) < f.r + 0.12) {
    b.seen.add(f.id);
    g.by = b; const off = hit(g, f, b.dmg, b.how); g.by = null; if (!off) onVolleyHit(g, f, b.vol);
  }
  if (b.back) { if (b.t > b.life) b.done = true; return; }
  const stop = b.x < 0 || b.x > W || b.y < g.lo || b.y > g.hi || !clear(g, x, y, b.x, b.y) || b.go >= b.range - 1e-9;
  if (!stop) return;
  if (b.shuttle) { b.back = true; b.seen = new Set(); g.events.push({ k: 'back', x: b.x, y: b.y }); } else b.done = true;
}

// ---------- the touch: a creature's body costs a heart ----------
export const solid = (f) => f.hp > 0 && f.born <= 0 && !f.air && !(f.daze > 0) && !(f.stun > 0) && !(f.ice > 0) && !(f.stuck > 0) && !f.shove;   // one that can be bumped into: out, on the ground, on its feet
function touch(g) {
  const m = g.me;
  const f = g.foes.find((o) => solid(o) && !(o.groggy > 0) && o.act !== 'go' && hyp(o.x - m.x, o.y - m.y) < o.r + m.r - RULES.touch);   // a dash has its own blow
  if (!f || !hurtMe(g, 'touch')) return;   // still safe after a blow: she runs through, so as not to be stuck
  const d = hyp(m.x - f.x, m.y - f.y);
  m.knock = { ux: d > 0.01 ? (m.x - f.x) / d : -m.dx, uy: d > 0.01 ? (m.y - f.y) / d : -m.dy, left: RULES.knock };
  f.halt = RULES.halt;
}
function slide(g, dt) {   // the throw: a rock, a wall or a gate stops it
  const m = g.me, s = m.knock;
  let go = Math.min(s.left, RULES.knock / RULES.knockTime * dt);
  while (go > 1e-9) {
    const q = Math.min(go, 0.1), x = m.x + s.ux * q, y = m.y + s.uy * q;
    if (x < m.r || x > W - m.r || y < g.lo + m.r || y > g.hi - m.r || g.rocks.some((k) => hyp(k.x - x, k.y - y) < k.r + m.r)) { s.left = 0; break; }
    m.x = x; m.y = y; go -= q; s.left -= q;
  }
  if (s.left <= 1e-6) m.knock = null;
}

// ---------- the diver ----------
function diver(g, dx, dy, dt) {
  const m = g.me, l = hyp(dx, dy);
  const v = RULES.speed, k = Math.min(1, dt * 6);   // k: the running speed, smoothed
  m.vx += ((l ? dx / l * v : 0) - m.vx) * k; m.vy += ((l ? dy / l * v : 0) - m.vy) * k;
  m.safe = Math.max(0, m.safe - dt); m.cloak = Math.max(0, m.cloak - dt);
  if (m.knock) { slide(g, dt); return; }   // thrown off a creature: for that moment the finger does nothing
  if (l > 0) {
    const x = m.x, y = m.y;
    if (!m.moving) {
      m.queue = 0; onRun(g, 'start', 0);
      if (g.part2 === 'sole' && g.t - g.soleAt >= POWER.soleGap) { g.soleAt = g.t; m.safe = Math.max(m.safe, POWER.soleLen); m.cloak = POWER.soleLen; g.events.push({ k: 'sole', x: m.x, y: m.y }); }   // soft soles: a start from standing is not to be hit
    }
    m.moving = true; m.still = 0; m.dx = dx / l; m.dy = dy / l;
    m.x += m.dx * v * dt; m.y += m.dy * v * dt;
    out(g, m, m.r);
    const was = m.charge, way = hyp(m.x - x, m.y - y);   // rubbing against a wall charges nothing
    const pace = awake(g) ? 1 : 0;   // while a creature is out, near or far; with none, nothing
    m.charge = Math.min(1, m.charge + (way / RULES.chargeRun) * pace * (g.part2 === 'crank' ? POWER.crankMul : 1) * (g.bow && !BOWS[g.bow].volley ? POWER.bareRun : 1));   // a bow without a volley turns every full charge into the act: its charge is slower
    if (m.charge >= 1 && pace && has(g, 'volley', 'blood')) m.over = Math.min(1, m.over + way / RULES.chargeRun * pace);   // blood: a second charge on top of the full one
    if (was >= 1 && pace && g.part2 === 'brace' && hasVolley(g.bow)) m.brace = Math.min(1, m.brace + way / RULES.chargeRun * pace);   // brace: a run past a full charge keeps adding
    onRun(g, 'go', way);
    if (was < 1 && m.charge >= 1) {
      g.events.push({ k: 'full', x: m.x, y: m.y });
      if (g.bow && !BOWS[g.bow].volley) { m.charge = 0; released(g, true); unit(g); }   // no volley: the charge is turned in at once
    }
    m.spool = 0;
    if (g.bow === 'stride') {
      m.shot = Math.max(0, m.shot - dt);
      if (m.shot <= 0) { const t = targets(g); if (t.length) { shoot(g, t[0], RULES.dmg * POWER.stride, false); m.shot = POWER.strideEvery / tempo(g); } }
    }
  } else {
    if (m.moving) { m.moving = false; m.shot = RULES.aim; onRun(g, 'stop', 0); }
    m.still += dt;
    const seen = targets(g), volley = !g.bow || BOWS[g.bow].volley;
    if (seen.length) {
      if (volley && m.charge >= RULES.chargeMin && (g.bow !== 'shot' || hyp(seen[0].x - m.x, seen[0].y - m.y) - seen[0].r < POWER.shotR)) {
        const full = m.charge >= 1;
        m.sum = Math.round(m.charge * RULES.volley);
        m.queue = m.size = g.bow === 'needle' ? 1 : m.sum;
        m.charge = 0; m.gap = 0;
        released(g, full);
        if (full) unit(g);
        if (g.bow === 'shot') { m.queue = 0; g.events.push({ k: 'volley', x: m.x, y: m.y }); fan(g, seen[0], m.size); }
        else if (g.bow === 'snare') { m.queue = 0; g.snare = ray(g, m, seen[0], g.vol, 1, false); }
      }
      if (m.queue > 0) {
        m.gap -= dt;
        if (m.gap <= 0) {
          const dmg = RULES.volleyDmg * (g.bow === 'needle' ? m.sum * POWER.needle : g.bow === 'shuttle' ? POWER.shuttle : 1);
          shoot(g, seen[g.bow === 'needle' ? 0 : m.queue % Math.min(3, seen.length)], dmg, true, g.bow === 'needle' ? 0 : undefined); m.queue--; m.gap = 0.045; m.shot = RULES.every * 0.7 / tempo(g);
        }
      } else if (g.bow === 'stride') m.shot = Math.max(0.05, m.shot - dt);
      else if ((m.shot -= dt) <= 0) {
        shoot(g, seen[0], RULES.dmg * (g.bow === 'spool' ? POWER.spoolDmg : 1), false);
        if (g.bow === 'spool') { m.shot = Math.max(POWER.spoolMin, RULES.every / (1 + m.spool * POWER.spoolStep)) / tempo(g); m.spool = Math.min(POWER.spoolMax, m.spool + 1); } else m.shot = RULES.every / tempo(g);
      }
    } else m.shot = Math.max(0.05, m.shot - dt);
  }
  // no resting place: a bubble swells under a diver who stands still, and bursts
  if (!g.bubble && m.still > RULES.still && awake(g)) { g.bubble = { x: m.x, y: m.y, t: 0 }; g.events.push({ k: 'bubble' }); }
  if (g.bubble && (g.bubble.t += dt) >= RULES.bubble) {
    const b = g.bubble; g.bubble = null; m.still = 0;
    g.events.push({ k: 'pop', x: b.x, y: b.y, r: RULES.bubbleR });
    if (hyp(m.x - b.x, m.y - b.y) < RULES.bubbleR) hurtMe(g, 'bubble');
  }
}


// where a diver on the run will be in t seconds: the creatures strike there, so running round and round is no shelter
function ahead(g, t) {
  const m = g.me, o = { x: m.x + m.vx * t, y: m.y + m.vy * t };
  out(g, o, m.r);
  return o;
}
// ---------- the creatures: act is '' (moving), 'wind' (the attack is being shown), 'go' (it is on) ----------
export function busy(g) {   // threats now: a creature in a move, a circle (the circles, the strips of one attack are one threat; a move of a creature is it alone), the bubble
  const mine = new Set(), sets = new Set();
  for (const f of g.foes) if (f.kind !== 'bug' && f.move !== 'ward' && (f.act === 'wind' || f.act === 'go' || f.move)) mine.add(f.id);   // neither a bug nor a ward is a threat of the part
  for (const z of g.zones) sets.add(mine.has(z.own) ? z.own : z.set === undefined ? z : z.set);
  for (const c of g.cracks) sets.add(mine.has(c.own) ? c.own : c.set);
  const alone = [...sets].filter((x) => !mine.has(x)).length;
  return mine.size + alone + (g.bubble ? 1 : 0);
}
const CHASE = new WeakMap();
function chase(g, f) {   // a rock in the way: down the steps to the hero round the rocks; one field for all, made again every half second
  const n = navOf(g.part);
  let c = CHASE.get(g);
  if (!c || c.p !== g.part || g.t - c.t > 0.5) CHASE.set(g, c = { p: g.part, t: g.t, d: field(n, g.me.x, g.me.y) });
  const to = route(g, n, c.d, f);
  return to === f ? null : to;
}
function walk(g, f, x, y, dt, k = 1) {   // straight to the point; a rock in the way is gone round on the side the point lies on
  const ax = x - f.x, ay = y - f.y, al = ax * ax + ay * ay || 1;
  let b = null, bt = Infinity, tx = x, ty = y;
  for (const o of g.rocks) {
    const t = ((o.x - f.x) * ax + (o.y - f.y) * ay) / al;
    if (t > 0 && t < bt && segDist(o.x, o.y, f.x, f.y, x, y) < o.r + f.r + 0.1) { b = o; bt = t; }
  }
  const way = b && f.y > g.part.top && f.y < g.part.bottom && chase(g, f);
  if (way) { tx = way.x; ty = way.y; }
  else if (b) {
    const cx = b.x - f.x, cy = b.y - f.y, dc = hyp(cx, cy) || 1;
    if (!f.side) f.side = cx * ay - cy * ax > 0 ? 1 : -1;
    const a = Math.atan2(cy, cx) + f.side * (Math.asin(Math.min(1, (b.r + f.r + 0.15) / dc)) + 0.25);
    tx = f.x + Math.cos(a); ty = f.y + Math.sin(a);
  } else f.side = 0;
  const dx = tx - f.x, dy = ty - f.y, d = hyp(dx, dy) || 1, s = KINDS[f.kind].speed * k * dt;
  f.x += (dx / d) * s; f.y += (dy / d) * s;
}
export const SECTOR = { r: 2.1, half: 0.75 };   // the crab's claw
export const MOVES = {   // the new attacks, one number each so that the balance can turn them; `from`: the part (counted from one) they come in
  floor: 0.45, open: 1.5, club: 1.35, rest: { crab: 0.9, ray: 2.1, clam: 2.7, hog: 2.2, bug: 0.8, turtle: 1.4, owl: 4, orb: 2.6 },   // rest: the pause after an attack                                                                  // no new wind-up is shorter (with `fast` too); what an open creature takes more
  leap: { from: 3, near: 2.6, far: 5, chance: 0.4, wind: 0.8, aim: 0.45, r: 1.2, fly: 0.35, open: 0.9 },   // the mushroom: a try once an approach; the place is fixed `aim` seconds ahead of her at the start
  rush: { from: 4, daze: 1.0 }, again: { from: 6, wind: 0.5, aim: 0.5 },                      // the boar: a dash into a wall or a rock stuns it; from `again.from` a dash that met nothing is made once more
  trail: { from: 3, n: 3, step: 0.25, gap: 1.9, wind: 0.85, r: 1.15, aim: 0.7 },             // the flower: every other time three circles in a line to her, on her and behind her
  armor: { from: 6, dangerFrom: 3, share: 0.4, shot: 0.5, daze: 0.8 },                       // one of a group has armour (share of its health); a bolt does `shot` of itself to it; it breaks with a stun
  stomp: { near: 3, r: 2.9, wind: 0.95, open: 1.0, gap: 5 },                                  // the bosses: when she is nearer than `near`, not oftener than every `gap` seconds
  rocks: { half: 0.5, n: 4, gap: 1.6, step: 2.0, r: 1.15, wind: 0.95, aim: 0.9 },             // the first boss below `half` health: a row across her way with a gap between two circles
  chain: { winds: [0.9, 0.6, 0.6], rest: 0.25, stuck: 2.4 },                                  // the second boss: three rams in a row
  cracks: { n: 3, step: 0.5, half: 0.5, wind: 1.0, again: 0.55, aim: 0.5, min: 3 },           // three strips in a fan; below half a second fan in the gaps `again` seconds after the first strikes
  call: { at: [0.66, 0.33], n: 2, bugs: 3, cap: 4, wind: 0.9, grow: 0.5 },                             // the second boss calls mushrooms at these shares of health (in the last hall one mushroom and `bugs` bugs); no more than `cap` others
  // the hog: stands `keep` from her and backs off nearer than `near`; aims `aim` seconds, the line stops `lock` seconds before the needle; from `fanFrom` three needles; `lead` — how far ahead of her run it aims
  hog: { keep: [5, 6.5], near: 4, aim: 0.75, lock: 0.25, lead: 0.3, fanFrom: 6, fan: 0.26, v: 7, r: 0.16, far: 12 },
  // the bug: weaves to her; nearer than `near` sits and leaps `hop` in a straight line; no more than `cap` of them at once
  bug: { near: 2.2, ring: 1.7, sit: 0.45, hop: 1.8, fly: 0.3, cap: 2, weave: 2, beat: 4 },
  // the turtle: the shield covers `half` each way of f.a and turns `turn` rad/s; `bolts` of a volley break it; dazed `daze`, whole again in `regrow`
  turtle: { half: Math.PI / 3, turn: 1.6, bolts: 6, daze: 1.8, regrow: 6, near: 2, stop: 1.4, wind: 0.75 },
  // the owl: keeps `keep` off behind the others; a ward gives an ally armour (`share` of its health), `cap` warded at once; `sap` damage during the wind-up breaks it; alone it lobs orbs
  owl: { keep: 6, wind: 0.9, share: 0.35, cap: 2, sap: 2, orb: { v: 4, r: 0.3, far: 16 } },
};
export const BASH = { r: 2, half: 0.7 };   // the turtle's blow
export const inSector = (f, o, S = SECTOR) => {
  const d = hyp(o.x - f.x, o.y - f.y);
  if (d > S.r + o.r * 0.5) return false;
  const a = Math.atan2(o.y - f.y, o.x - f.x) - f.a;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < S.half;
};
export function dashEnd(g, f, len, stop = true) {   // where a dash along f.a ends: the wall, a rock (unless `stop` is off) or the length
  const c = Math.cos(f.a), s = Math.sin(f.a), r = f.r;
  let d = len;
  if (c > 0.001) d = Math.min(d, (W - r - f.x) / c); else if (c < -0.001) d = Math.min(d, (r - f.x) / c);
  if (s > 0.001) d = Math.min(d, (g.hi - r - f.y) / s); else if (s < -0.001) d = Math.min(d, (g.lo + r - f.y) / s);
  if (stop) for (const o of g.rocks) {
    const px = f.x - o.x, py = f.y - o.y, R = o.r + r, b = px * c + py * s, q = px * px + py * py - R * R, disc = b * b - q;
    if (q >= 0 && disc >= 0 && -b - Math.sqrt(disc) >= 0) d = Math.min(d, -b - Math.sqrt(disc));
  }
  return Math.max(0, d);
}
const rayLen = (g, x, y, a) => {   // from a point along an angle to the wall
  const c = Math.cos(a), s = Math.sin(a);
  let d = Infinity;
  if (c > 0.001) d = Math.min(d, (W - x) / c); else if (c < -0.001) d = Math.min(d, -x / c);
  if (s > 0.001) d = Math.min(d, (g.hi - y) / s); else if (s < -0.001) d = Math.min(d, (g.lo - y) / s);
  return Number.isFinite(d) ? Math.max(0, d) : 0;
};
const turnTo = (a, b, most) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -most, most);
// the turtle's shield is between it and the point
export const guards = (f, x, y) => f.kind === 'turtle' && f.guard > 0 && !(f.daze > 0) && Math.abs(turnTo(0, Math.atan2(y - f.y, x - f.x) - f.a, Math.PI)) < MOVES.turtle.half;
function breakGuard(g, f) {   // the shield is in pieces: the turtle is open for a while, the shield grows back later
  f.guard = 0; f.regrow = MOVES.turtle.regrow;
  g.events.push({ k: 'guardbreak', id: f.id, x: f.x, y: f.y });
  calm(g, f); daze(g, f, MOVES.turtle.daze, 'guard');
}
function blocked(g, f, how) {   // a bolt (or the snare's ray) comes at the shield: true when it bounces off
  const b = g.by, a = b && b.vx !== undefined ? { x: f.x - b.vx, y: f.y - b.vy } : b ? { x: b.ax, y: b.ay } : g.me;
  if (!guards(f, a.x, a.y)) return false;
  if (how === 'volley') {   // the bolts of a volley wear the shield; the needle and the ray are the whole volley at once
    const n = b && b.vol && (g.bow === 'needle' || g.bow === 'snare') ? b.vol.sum : 1;
    if ((f.guard -= n / MOVES.turtle.bolts) <= 1e-9) { breakGuard(g, f); return false; }
  }
  g.events.push({ k: 'block', id: f.id, x: f.x + Math.cos(f.a) * f.r, y: f.y + Math.sin(f.a) * f.r });
  return true;
}

// ---------- what the creatures shoot ----------
function loose(g, f, kind, a, S) {
  if (g.shots.length >= POWER.shotCap) return;
  const q = { id: ++g.id, kind, x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r, a, v: S.v, r: S.r, far: S.far, go: 0, rev: false };
  g.shots.push(q);
  g.events.push({ k: 'shoot', id: q.id, kind, x: q.x, y: q.y, a });
}
function missiles(g, dt) {   // a rock, a wall or her body stops a shot; a turned one wounds the creatures
  const m = g.me;
  for (const q of g.shots) {
    const x = q.x, y = q.y, l = Math.min(q.v * dt, q.far - q.go);
    q.x += Math.cos(q.a) * l; q.y += Math.sin(q.a) * l; q.go += l;
    const f = q.rev && g.foes.find((o) => o.hp > 0 && o.born <= 0 && segDist(o.x, o.y, x, y, q.x, q.y) < o.r + q.r);
    let why = '';
    if (f) { why = 'hit'; hit(g, f, POWER.shotBack * g.part.hp, 'push'); }
    else if (!q.rev && segDist(m.x, m.y, x, y, q.x, q.y) < q.r + m.r * 0.8) { why = 'hit'; hurtMe(g, q.kind); }
    else if (!clear(g, x, y, q.x, q.y, q.r * 0.5) || q.x < 0 || q.x > W || q.y < g.lo || q.y > g.hi) why = 'rock';
    else if (q.go >= q.far - 1e-9) why = 'far';
    if (why) { q.done = true; g.events.push({ k: 'shotend', x: q.x, y: q.y, kind: q.kind, why }); }
  }
  g.shots = g.shots.filter((q) => !q.done);
}
function station(g, f, dt, lo, hi, near) {   // where a creature that keeps off wants to be: lo..hi from her with her in sight; it stays put from `near` on; it does not back into a wall
  const m = g.me, d = hyp(f.x - m.x, f.y - m.y);
  if (d >= near && d <= hi && clear(g, f.x, f.y, m.x, m.y, 0.2)) { f.spot = null; return; }
  if (!f.spot || (f.spot.t -= dt) <= 0) {
    const base = Math.atan2(f.y - m.y, f.x - m.x);
    let best = -Infinity, at = null;
    for (let i = 0; i < 16; i++) {
      const a = base + i / 16 * TAU, q = { x: f.x + Math.cos(a) * 1.6, y: f.y + Math.sin(a) * 1.6 };
      out(g, q, f.r);
      const dq = hyp(q.x - m.x, q.y - m.y);
      const v = -Math.abs(clamp(dq, lo, hi) - dq) * 2 + (clear(g, q.x, q.y, m.x, m.y, 0.2) ? 1.5 : 0) + Math.min(q.x, W - q.x, 2.5) * 0.5 + (inFrame(g, q.x) ? 0.5 : 0) - (d > 1.5 && segDist(m.x, m.y, f.x, f.y, q.x, q.y) < 1.5 ? 3 : 0);
      if (v > best) { best = v; at = q; }
    }
    f.spot = { x: at.x, y: at.y, t: 0.35 };
  }
  if (hyp(f.spot.x - f.x, f.spot.y - f.y) > 0.15) walk(g, f, f.spot.x, f.spot.y, dt);
}
const wardable = (o) => o.hp > 0 && o.born <= 0 && !(o.armor > 0) && o.kind !== 'bug' && o.kind !== 'boss' && o.kind !== 'owl';
function newFoe(g, f, dt, c) {   // the hog, the bug, the turtle, the owl
  const m = g.me, { d, part, ready, inView, wind, start, end } = c;
  if (f.kind === 'hog') {
    const H = MOVES.hog;
    if (f.act === 'wind') {
      if (f.t > H.lock) { const to = ahead(g, H.lead); f.a = Math.atan2(to.y - f.y, to.x - f.x); }
      f.aimLen = dashEnd(g, { x: f.x, y: f.y, r: H.r, a: f.a }, H.far);
      if (f.t > 0) return;
      f.act = ''; f.move = ''; f.wait = MOVES.rest.hog + g.rnd();
      if (inView) for (const da of f.fan === 3 ? [-H.fan, 0, H.fan] : [0]) loose(g, f, 'needle', f.a + da, H);   // nothing is shot from off the screen
      end('aim');
      return;
    }
    if (ready && d <= RULES.reach && clear(g, f.x, f.y, m.x, m.y, H.r)) {
      f.fan = part >= H.fanFrom ? 3 : 1; f.a = Math.atan2(m.y - f.y, m.x - f.x); f.aimLen = dashEnd(g, { x: f.x, y: f.y, r: H.r, a: f.a }, H.far);
      wind(H.aim, 'aim'); start('aim');
      return;
    }
    station(g, f, dt, H.keep[0], H.keep[1], H.near);
  } else if (f.kind === 'bug') {
    const B = MOVES.bug;
    if (f.act === 'wind') {
      if (f.t > 0) return;
      f.act = 'go'; f.air = true; f.t = f.full = B.fly; f.left = dashEnd(g, f, B.hop); f.bit = false;
      return;
    }
    if (f.act === 'go') {
      const s = Math.min(f.left, B.hop / B.fly * dt);
      f.x += Math.cos(f.a) * s; f.y += Math.sin(f.a) * s; f.left -= s; f.t -= dt;
      if (!f.bit && hyp(f.x - m.x, f.y - m.y) < f.r + m.r && hurtMe(g, 'hop')) f.bit = true;
      if (f.t > 0) return;
      f.act = ''; f.move = ''; f.air = false; f.wait = MOVES.rest.bug + g.rnd() * 0.6; if (f.bit) f.halt = RULES.halt; end('hop');
      return;
    }
    const leaping = g.foes.filter((o) => o.kind === 'bug' && o.act).length;   // bugs are no threat of the part: they have a limit of their own
    if (f.wait <= 0 && inView && leaping < B.cap && d < B.near && clear(g, f.x, f.y, m.x, m.y)) { f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(B.sit, 'hop'); start('hop'); return; }
    if (d < B.near) {   // it waits for its leap round her, not in her
      const a = Math.atan2(f.y - m.y, f.x - m.x) + 0.6 * f.turn;
      walk(g, f, m.x + Math.cos(a) * B.ring, m.y + Math.sin(a) * B.ring, dt);
    } else {
      const a = Math.atan2(m.y - f.y, m.x - f.x), o = Math.sin(g.t * B.beat + f.id * 2.4) * Math.min(B.weave, d * 0.4);
      walk(g, f, m.x - Math.sin(a) * o, m.y + Math.cos(a) * o, dt);
    }
  } else if (f.kind === 'turtle') {
    const T = MOVES.turtle;
    if (f.act === 'wind') {   // the blow goes where the shield looked when it began
      if (f.t > 0) return;
      g.events.push({ k: 'snap', x: f.x, y: f.y, a: f.a });
      if (inSector(f, m, BASH)) hurtMe(g, 'bash');
      f.act = ''; f.move = ''; f.wait = MOVES.rest.turtle; end('bash');
      return;
    }
    f.a = turnTo(f.a, Math.atan2(m.y - f.y, m.x - f.x), T.turn * dt);
    if (ready && d < T.near && inSector(f, m, BASH)) { wind(T.wind, 'bash'); start('bash'); return; }
    if (d > T.stop) walk(g, f, m.x, m.y, dt);
  } else {   // the owl
    const O = MOVES.owl, allies = g.foes.filter((o) => o !== f && o.hp > 0 && o.kind !== 'owl');
    if (f.act === 'wind') {
      if (f.t > 0) return;
      const move = f.move;
      f.act = ''; f.move = ''; f.wait = MOVES.rest[move === 'orb' ? 'orb' : 'owl'];
      if (move === 'orb') { if (inView) loose(g, f, 'orb', Math.atan2(m.y - f.y, m.x - f.x), O.orb); }
      else {
        const o = g.foes.find((q) => q.id === f.to);
        if (o && wardable(o)) { o.armor = o.armorMax = O.share * o.max; o.warded = f.id; g.events.push({ k: 'ward', id: f.id, to: o.id, x: o.x, y: o.y }); }
      }
      end(move);
      return;
    }
    if (f.wait <= 0 && inView) {
      if (!allies.length) { if (ready && d <= RULES.reach && clear(g, f.x, f.y, m.x, m.y, O.orb.r)) { wind(O.wind, 'orb'); start('orb'); return; } }
      else if (g.foes.filter((o) => o.warded === f.id && o.armor > 0).length < O.cap) {
        const o = allies.filter((q) => wardable(q) && inFrame(g, q.x)).sort((a, b) => b.max - a.max)[0];
        if (o) { f.to = o.id; f.sap = 0; wind(O.wind, 'ward'); start('ward', { to: o.id }); return; }
      }
    }
    if (d < O.keep || !allies.length) station(g, f, dt, O.keep, O.keep + 1.5, O.keep);
    else {   // behind the nearest of the others, as she sees it
      const a = allies.reduce((b, o) => (hyp(o.x - f.x, o.y - f.y) < hyp(b.x - f.x, b.y - f.y) ? o : b)), l = hyp(a.x - m.x, a.y - m.y) || 1, far = Math.max(O.keep + 0.3, l + 1.4);
      const q = free(g, { x: m.x + (a.x - m.x) / l * far, y: m.y + (a.y - m.y) / l * far }, f.r);
      if (hyp(q.x - f.x, q.y - f.y) > 0.3) walk(g, f, q.x, q.y, dt);
    }
  }
}
const free = (g, o, r) => { out(g, o, r); out(g, o, r); return o; };   // a point off the rocks and the walls
function creature(g, f, dt) {
  const m = g.me, d = hyp(m.x - f.x, m.y - f.y), K = KINDS[f.kind], part = g.part.i + 1;
  f.flash = Math.max(0, f.flash - dt);
  if (f.groggy > 0) f.groggy -= dt;
  if (f.born > 0) { f.born -= dt; if (f.kind === 'turtle') f.a = Math.atan2(m.y - f.y, m.x - f.x); return; }   // it comes out facing her
  if (f.regrow > 0 && (f.regrow -= dt) <= 0) { f.regrow = 0; f.guard = 1; }
  if (f.stun > 0) { if ((f.stun -= dt) <= 0) f.groggy = RULES.groggy; return; }
  if (f.daze > 0) { if ((f.daze -= dt) <= 0) { f.daze = 0; f.groggy = RULES.groggy; g.events.push({ k: 'dazeend', id: f.id, x: f.x, y: f.y }); } return; }
  if (f.shove) return;
  if (f.ice > 0) { if ((f.ice -= dt) <= 0) { f.warm = 1.2; f.groggy = RULES.groggy; } return; }
  if (f.halt > 0) { f.halt -= dt; return; }   // it has just been bumped into
  f.wait -= dt;
  const inView = Math.abs(f.y - m.y) <= RULES.reach && (f.kind === 'boss' || inFrame(g, f.x)), ready = f.wait <= 0 && inView && busy(g) < g.part.threats + (vw(g, 'crowd') ? POWER.crowd : 0);   // no attack begins from beyond the screen (up or down by `reach`, to the side by half the view; the boss only up and down)
  const fast = vw(g, 'fast') ? POWER.fastMul : 1;
  const wind = (t, move = '') => { f.act = 'wind'; f.move = move; f.t = f.full = move ? Math.max(MOVES.floor, t * fast) : t * fast; g.events.push({ k: 'wind', kind: f.kind, x: f.x }); };   // a new move never winds shorter than MOVES.floor
  const start = (move, o = {}) => g.events.push({ k: 'mstart', id: f.id, kind: f.kind, move, x: f.x, y: f.y, t: f.full, ...o });
  const end = (move) => g.events.push({ k: 'mend', id: f.id, kind: f.kind, move, x: f.x, y: f.y });
  if (f.act === 'wind') f.t -= dt;

  if (f.kind === 'crab') {
    if (f.act === 'wind') {
      if (f.t > 0) return;
      if (f.move === 'leap') { f.act = 'go'; f.air = true; f.fly = MOVES.leap.fly; f.sx = f.x; f.sy = f.y; g.events.push({ k: 'leap', id: f.id, x: f.x, y: f.y, tx: f.tx, ty: f.ty, t: f.fly }); return; }
      g.events.push({ k: 'snap', x: f.x, y: f.y, a: f.a }); if (inSector(f, m)) hurtMe(g, 'crab'); f.act = ''; f.wait = MOVES.rest.crab; f.hop = undefined;
      return;
    }
    if (f.act === 'go') {   // in the air: straight to the place, over the rocks
      f.fly -= dt;
      const k = clamp(1 - f.fly / MOVES.leap.fly, 0, 1);
      f.x = f.sx + (f.tx - f.sx) * k; f.y = f.sy + (f.ty - f.sy) * k;
      if (f.fly > 0) return;
      f.x = f.tx; f.y = f.ty; f.air = false; f.act = ''; f.move = ''; f.wait = MOVES.rest.crab; f.hop = undefined;
      if (hyp(m.x - f.x, m.y - f.y) < MOVES.leap.r) hurtMe(g, 'leap');
      daze(g, f, MOVES.leap.open, 'leap'); end('leap');
      return;
    }
    if (part >= MOVES.leap.from && ready && d >= MOVES.leap.near && d <= MOVES.leap.far) {
      if (f.hop === undefined) f.hop = g.rnd() < MOVES.leap.chance;   // one try for each approach
      if (f.hop) {
        const o = free(g, ahead(g, MOVES.leap.aim), f.r + 0.05);   // the place is fixed now: a free point where she will be
        f.tx = o.x; f.ty = o.y; f.a = Math.atan2(o.y - f.y, o.x - f.x);
        wind(MOVES.leap.wind, 'leap'); start('leap', { tx: f.tx, ty: f.ty, r: MOVES.leap.r });
        return;
      }
    }
    if (d < 1.7 && ready) { f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(0.6); return; }
    if (d > MOVES.club) { const to = ahead(g, Math.min(0.9, d / 5)); walk(g, f, to.x, to.y, dt); }   // the mushroom comes to the length of its club, not into her
  } else if (f.kind === 'ray') {
    if (f.act === 'wind') { if (f.t <= 0) { f.act = 'go'; f.left = dashEnd(g, f, 7.5); f.blocked = f.left < 7.5 - 1e-6; g.events.push({ k: 'dash', x: f.x }); } return; }
    if (f.act === 'go') {
      dash(g, f, 15, dt, 0.45);
      if (f.left > 0) return;
      f.act = '';
      const again = f.move === 'redash';
      if (f.blocked && part >= MOVES.rush.from) { f.move = ''; f.wait = MOVES.rest.ray + g.rnd(); daze(g, f, MOVES.rush.daze, 'wall'); if (again) end('redash'); return; }   // it ran into a wall or a rock: stunned
      if (!f.blocked && !again && part >= MOVES.again.from && inView) {   // it met nothing: once more, aimed anew
        const to = ahead(g, MOVES.again.aim); f.a = Math.atan2(to.y - f.y, to.x - f.x);
        wind(MOVES.again.wind, 'redash'); start('redash');
        return;
      }
      f.move = ''; f.wait = MOVES.rest.ray + g.rnd();
      if (again) end('redash');
      return;
    }
    if (ready && d < 7.5) { const to = ahead(g, 0.8); f.a = Math.atan2(to.y - f.y, to.x - f.x); wind(0.75); return; }
    const a = Math.atan2(f.y - m.y, f.x - m.x) + 0.5 * f.turn;   // circles at a distance
    walk(g, f, m.x + Math.cos(a) * 4, m.y + Math.sin(a) * 4, dt);
    if (f.x < f.r + 0.1 || f.x > W - f.r - 0.1) f.turn = -f.turn;
  } else if (f.kind === 'clam') {
    if (f.cast) { f.t += dt; trail(g, f); return; }   // the trail: the circles come one after another
    if (ready) {
      if (part >= MOVES.trail.from && f.n++ % 2 === 1) {   // every other time: three circles in a line to her
        const T = MOVES.trail, to = ahead(g, T.aim), dd = hyp(to.x - f.x, to.y - f.y), a = Math.atan2(to.y - f.y, to.x - f.x);
        f.cast = [Math.max(0.9, dd - T.gap), dd, dd + T.gap].slice(0, T.n).map((l, i) => ({ at: i * T.step, x: clamp(f.x + Math.cos(a) * l, 0.3, W - 0.3), y: clamp(f.y + Math.sin(a) * l, g.lo + 0.3, g.hi - 0.3) }));
        f.move = 'trail'; f.t = 0; f.wait = MOVES.rest.clam + g.rnd(); f.flash = 0.08; f.full = Math.max(MOVES.floor, T.wind * fast); f.set = ++g.id;
        g.events.push({ k: 'wind', kind: 'clam', x: f.x }); start('trail', { tx: f.cast[1].x, ty: f.cast[1].y, r: T.r });
        trail(g, f);
        return;
      }
      for (const t of g.part.i > 4 ? [0.35, 0.95] : [0.7]) g.zones.push({ ...ahead(g, t), r: 1.15, t: 0, full: (0.75 + t * 0.3) * fast }); f.wait = MOVES.rest.clam + g.rnd(); f.flash = 0.08; g.events.push({ k: 'wind', kind: 'clam', x: f.x });
    }
  } else if (f.kind === 'boss') boss(g, f, dt, { d, part, ready, inView, fast, wind, start, end });
  else newFoe(g, f, dt, { d, part, ready, inView, wind, start, end });
}
function trail(g, f) {   // the circles of the flower's trail that are due; the last one ends the move
  while (f.cast.length && f.t >= f.cast[0].at) {
    const c = f.cast.shift();
    g.zones.push({ x: c.x, y: c.y, r: MOVES.trail.r, t: 0, full: f.full, own: f.id, set: f.set, by: 'trail', last: f.cast.length ? null : { id: f.id, kind: f.kind, move: 'trail' } });
  }
  if (!f.cast.length) { f.cast = null; f.move = ''; }
}
function boss(g, f, dt, c) {   // the boss rams; out of its way it sticks in the wall and is open to blows. Below half the first drops circles and rocks; the second rams three times, cracks the floor and calls mushrooms.
  const m = g.me, { d, ready, wind, start, end } = c, two = f.form === 2, S = MOVES.stomp;
  const aim = () => { const to = ahead(g, 0.45); f.a = Math.atan2(to.y - f.y, to.x - f.x); };
  if (f.stuck > 0) { f.stuck -= dt; return; }
  if (f.act === 'wind') {
    const mv = f.move;
    if (!mv || mv === 'ram' || mv === 'chain') {
      if (f.t > 0.4) aim();   // follows the diver, then holds the line
      if (f.t <= 0) { f.act = 'go'; f.left = dashEnd(g, f, 99, false); g.events.push({ k: 'ram', x: f.x }); }
      return;
    }
    if (f.t > 0) return;
    f.act = '';
    if (mv === 'cracks' && f.fan === 1 && f.hp < f.max / 2) { f.pause = MOVES.cracks.again; return; }   // below half: the second fan comes a moment after the first strikes (the move goes on)
    f.move = ''; f.wait = mv === 'rocks' ? 1.2 : 1; f.fan = 0;
    if (mv === 'stomp') daze(g, f, S.open, 'stomp');
    end(mv);
    return;
  }
  if (f.act === 'go') {
    dash(g, f, 13, dt, 0.85);
    if (f.left > 0) return;
    f.act = '';
    if (two) {
      f.chain = (f.chain || 0) + 1;
      if (f.chain < MOVES.chain.winds.length) { f.pause = MOVES.chain.rest; return; }   // at the wall: only a pause
      f.chain = 0; end('chain');
    }
    f.move = ''; f.stuck = two ? MOVES.chain.stuck : 2.2; f.wait = 1; f.n++; g.events.push({ k: 'stuck', x: f.x, y: f.y });
    return;
  }
  if (f.pause > 0) {
    if ((f.pause -= dt) > 0) return;
    f.pause = 0;
    if (f.move === 'chain') { f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(MOVES.chain.winds[f.chain], 'chain'); }
    else if (f.move === 'cracks') { cracks(g, f, 2, wind); start('cracks', { fan: 2 }); }
    return;
  }
  if (!two && f.hp < f.max / 2 && f.drops > 0) {
    if (f.wait <= 0) { g.zones.push({ ...ahead(g, f.drops % 2 * 0.6), r: 1.15, t: 0, full: 0.95 * c.fast, by: 'rocks' }); f.drops--; f.wait = f.drops ? 0.45 : 1.1; g.events.push({ k: 'wind', kind: 'clam', x: f.x }); }
    return;
  }
  if (ready) {
    if (d < S.near && g.t - (f.stompT === undefined ? -99 : f.stompT) >= S.gap) {   // she is close: a stomp all round
      f.stompT = g.t; wind(S.wind, 'stomp');
      g.zones.push({ x: f.x, y: f.y, r: S.r, t: 0, full: f.full, own: f.id, set: ++g.id, by: 'stomp', solid: true });
      start('stomp', { tx: f.x, ty: f.y, r: S.r });
      return;
    }
    if (two) {
      const C = MOVES.call, n = f.calls || 0;
      if (n < C.at.length && f.hp <= f.max * C.at[n]) { f.calls = n + 1; call(g, f, wind, start); return; }
      if ((f.alt = !f.alt)) { f.chain = 0; f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(MOVES.chain.winds[0], 'chain'); start('chain'); return; }
      if (d >= MOVES.cracks.min) { cracks(g, f, 1, wind); start('cracks', { fan: 1 }); return; }
      return;
    }
    if (f.hp < f.max * MOVES.rocks.half && (f.alt = !f.alt)) { rocks(g, f, wind); start('rocks'); return; }
    f.drops = 3; f.a = Math.atan2(m.y - f.y, m.x - f.x); wind(f.hp < f.max / 2 ? 0.85 : 1.05); return;
  }
  if (d > 2) walk(g, f, m.x, m.y, dt);
}
function cracks(g, f, fan, wind) {   // three strips in a fan from the boss, the middle one on her; the second fan: two in the gaps of the first
  const C = MOVES.cracks, to = ahead(g, C.aim);
  if (fan === 1) f.base = Math.atan2(to.y - f.y, to.x - f.x);
  f.fan = fan; wind(C.wind, 'cracks');
  const set = ++g.id, offs = fan === 1 ? Array.from({ length: C.n }, (_, i) => (i - (C.n - 1) / 2) * C.step) : Array.from({ length: C.n - 1 }, (_, i) => (i - (C.n - 2) / 2) * C.step);
  for (const o of offs) {
    const a = f.base + o, len = rayLen(g, f.x, f.y, a);
    g.cracks.push({ x: f.x, y: f.y, a, ex: f.x + Math.cos(a) * len, ey: f.y + Math.sin(a) * len, half: C.half, t: 0, full: f.full, set, own: f.id, fan });
  }
}
function rocks(g, f, wind) {   // a row of circles across her way, with a gap between two of them
  const R = MOVES.rocks, m = g.me, to = ahead(g, R.aim), v = hyp(m.vx, m.vy), l = hyp(m.x - f.x, m.y - f.y) || 1;
  const ux = v > 0.5 ? m.vx / v : (m.x - f.x) / l, uy = v > 0.5 ? m.vy / v : (m.y - f.y) / l, px = -uy, py = ux;   // her way, and across it
  const gp = 2 * R.r + R.gap, before = 1 + Math.floor(g.rnd() * (R.n - 1)), us = [];
  for (let i = 0; i < R.n; i++) us.push(i < before ? -gp / 2 - R.step * (before - 1 - i) : gp / 2 + R.step * (i - before));
  const on = Math.floor(g.rnd() * R.n);   // the circle that falls where she is going to be
  wind(R.wind, 'rocks');
  const set = ++g.id;
  us.forEach((u, i) => {
    const x = to.x + px * (u - us[on]), y = to.y + py * (u - us[on]);
    if (i !== on && (x < 0 || x > W || y < g.lo || y > g.hi)) return;   // off the world: gone
    g.zones.push({ x, y, r: R.r, t: 0, full: f.full, own: f.id, set, by: 'rocks', solid: true });
  });
}
function call(g, f, wind, start) {   // the mushrooms are called: they grow near it, no more than `cap` others
  const C = MOVES.call, m = g.me, others = g.foes.filter((o) => o !== f && o.hp > 0 && o.kind !== 'boss').length, last = g.part.i === ROOMS.length - 1, kinds = (last ? ['crab', ...Array(C.bugs).fill('bug')] : Array(C.n).fill('crab')).slice(0, Math.max(0, C.cap - others)), ids = [];
  wind(C.wind, 'call');
  const base = Math.atan2(m.y - f.y, m.x - f.x);
  for (let i = 0; i < kinds.length; i++) {
    const c = spawn(g, g.part, kinds[i], f.grp), a = base + (i ? -1 : 1) * (1.6 + Math.max(0, i - 1) * 0.3);
    c.x = f.x + Math.cos(a) * 2.4; c.y = f.y + Math.sin(a) * 2.4; free(g, c, c.r);
    c.born = c.bornMax = f.full + C.grow; c.wait = 0.7 + g.rnd() * 0.7; ids.push(c.id);
  }
  g.events.push({ k: 'call', id: f.id, ids }); start('call', { ids });
}
function dash(g, f, v, dt, wide) {
  const s = Math.min(f.left, v * dt), x = f.x, y = f.y;
  f.x += Math.cos(f.a) * s; f.y += Math.sin(f.a) * s; f.left -= s;
  if (f.left < 0.001) f.left = 0;
  if (segDist(g.me.x, g.me.y, x, y, f.x, f.y) < wide + g.me.r * 0.8) hurtMe(g, f.kind === 'boss' ? 'ram' : f.kind);
}

// ---------- a step ----------
export function step(g, dx, dy, dt) {
  if (g.over || g.pick) return;
  g.t += dt;
  diver(g, dx, dy, dt);
  powers(g, dt);
  shoves(g, dt);
  if (!g.next) for (const f of g.foes) if (f.hp > 0) creature(g, f, dt);   // the hall ahead stands still, its marks too, until she has entered (its traps are not of her part yet)
  missiles(g, dt);
  for (const f of g.foes) if (f.act !== 'go') {
    for (const o of g.foes) if (o.id > f.id && o.act !== 'go' && f.born <= 0 && o.born <= 0) {   // a mark on the ground is not a body yet
      const ex = o.x - f.x, ey = o.y - f.y, e = hyp(ex, ey) || 0.01, w = f.r + o.r;
      if (e < w) { const p = (w - e) / 2; f.x -= (ex / e) * p; f.y -= (ey / e) * p; o.x += (ex / e) * p; o.y += (ey / e) * p; }
    }
    out(g, f, f.r);
  }
  touch(g);
  for (const z of g.zones) if ((z.t += dt) >= z.full) {
    z.done = true; g.events.push({ k: 'pop', x: z.x, y: z.y, r: z.r });
    spark(g, z.x, z.y, z.r);
    if (z.rev) blast(g, z.x, z.y, z.r, POWER.pushTurn, 'push');   // turned by the push: it bursts on the creatures
    else if (hyp(g.me.x - z.x, g.me.y - z.y) < z.r) hurtMe(g, z.by || 'clam');
    if (z.last) g.events.push({ k: 'mend', ...z.last, x: z.x, y: z.y });
  }
  for (const c of g.cracks) if ((c.t += dt) >= c.full) {   // the strips strike
    c.done = true; g.events.push({ k: 'crack', x: c.x, y: c.y, ex: c.ex, ey: c.ey, half: c.half, fan: c.fan });
    if (segDist(g.me.x, g.me.y, c.x, c.y, c.ex, c.ey) < c.half + g.me.r * 0.8) hurtMe(g, 'cracks');
  }
  for (const b of g.bolts) {
    b.t += dt;
    if (b.pierce) { const x = b.x, y = b.y; flight(g, b, dt); graze(g, x, y, b.x, b.y); if (!b.back && b.t > b.life) b.done = true; continue; }
    if (b.to.hp > 0 && !b.straight) {   // bends a little towards its mark
      const a = Math.atan2(b.to.y - b.y, b.to.x - b.x), c = Math.atan2(b.vy, b.vx), e = Math.atan2(Math.sin(a - c), Math.cos(a - c)), n = c + clamp(e, -7 * dt, 7 * dt);
      b.vx = Math.cos(n) * RULES.bolt; b.vy = Math.sin(n) * RULES.bolt;
    }
    const x = b.x, y = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt; b.go += RULES.bolt * dt;
    graze(g, x, y, b.x, b.y);
    const f = g.foes.find((o) => o.hp > 0 && o.born <= 0 && segDist(o.x, o.y, x, y, b.x, b.y) < o.r + 0.12);
    if (f) {
      g.by = b; const off = hit(g, f, b.dmg, b.how); g.by = null;
      if (off) { /* the shield took it */ } else if (b.how === 'volley') onVolleyHit(g, f, b.vol); else if (b.how === 'shot') onShotHit(g, b, f);
      b.done = true;
    }
    else if (b.t > 2 || (b.range && b.go >= b.range) || b.x < 0 || b.x > W || b.y < g.lo || b.y > g.hi || !clear(g, x, y, b.x, b.y)) b.done = true;
  }
  trap(g, dt);
  traps(g, dt);
  g.foes = g.foes.filter((f) => f.hp > 0); g.bolts = g.bolts.filter((b) => !b.done); g.zones = g.zones.filter((z) => !z.done); g.cracks = g.cracks.filter((c) => !c.done);
  progress(g, dt);
}

// ---------- players for the checks: stand, circle (runs round and stops on a clock), flee (runs back to the entrance on a clock),
// play (looks at the attacks, keeps off the bodies, waits for the waves, goes to the prize and the passage it likes) ----------
export function danger(g, x, y) {
  const o = { x, y, r: g.me.r };
  let d = 0;
  for (const z of g.zones) d += Math.max(0, z.r + 0.3 - hyp(x - z.x, y - z.y)) * 3;
  for (const c of g.cracks) d += Math.max(0, c.half + 0.65 - segDist(x, y, c.x, c.y, c.ex, c.ey)) * 3;
  if (g.bubble) d += Math.max(0, RULES.bubbleR + 0.3 - hyp(x - g.bubble.x, y - g.bubble.y)) * 3;
  d += peril(g, x, y);
  for (const f of g.foes) {
    if (f.born > 0) { d += Math.max(0, f.r + o.r + 0.2 - hyp(x - f.x, y - f.y)) * 2; continue; }   // a mark: she is not to stand on it
    if (g.me.safe <= 0.2 && solid(f)) d += Math.max(0, f.r + o.r + 0.4 - hyp(x - f.x, y - f.y)) * 3;   // the body
    if (f.ice > 0.4) continue;
    if (f.move === 'aim') { for (const da of f.fan === 3 ? [-MOVES.hog.fan, 0, MOVES.hog.fan] : [0]) d += Math.max(0, MOVES.hog.r + o.r + 0.35 - segDist(x, y, f.x, f.y, f.x + Math.cos(f.a + da) * f.aimLen, f.y + Math.sin(f.a + da) * f.aimLen)) * 2.5; continue; }
    if (f.move === 'hop') { const l = f.act === 'go' ? f.left : MOVES.bug.hop; d += Math.max(0, f.r + o.r + 0.3 - segDist(x, y, f.x, f.y, f.x + Math.cos(f.a) * l, f.y + Math.sin(f.a) * l)) * 3; continue; }
    if (f.move === 'bash') { if (inSector(f, { ...o, r: 0.8 }, BASH)) d += 3 - hyp(x - f.x, y - f.y) * 0.8; continue; }
    if (f.move === 'leap') { if (f.act) d += Math.max(0, MOVES.leap.r + 0.3 - hyp(x - f.tx, y - f.ty)) * 3; continue; }   // the place she is shown
    if (f.move && f.move !== 'ram' && f.move !== 'chain' && f.move !== 'redash') continue;   // the rest are circles and strips: counted above
    if (f.kind === 'crab' && f.act === 'wind' && inSector(f, { ...o, r: 0.8 })) d += 3 - hyp(x - f.x, y - f.y);
    if ((f.kind === 'ray' || f.kind === 'boss') && (f.act === 'wind' || f.act === 'go')) {
      const l = dashEnd(g, f, f.kind === 'ray' ? 7.5 : 99, f.kind === 'ray'), w = (f.kind === 'ray' ? 0.45 : 0.85) + 0.65;
      d += Math.max(0, w - segDist(x, y, f.x, f.y, f.x + Math.cos(f.a) * l, f.y + Math.sin(f.a) * l)) * 3;
    }
  }
  for (const q of g.shots) if (!q.rev) { const l = Math.min(q.v * 0.6, q.far - q.go); d += Math.max(0, q.r + o.r + 0.35 - segDist(x, y, q.x, q.y, q.x + Math.cos(q.a) * l, q.y + Math.sin(q.a) * l)) * 3; }
  return d;
}
// what of the traps is about to strike or striking at a place
export function peril(g, x, y) {
  const o = { x, y, r: g.me.r };
  let d = 0;
  for (const t of live(g)) {
    if (t.state === 'idle') continue;
    if (t.kind === 'puff') { if (t.state === 'warn') d += Math.max(0, t.r + 0.35 - hyp(x - t.x, y - t.y)) * 3; }
    else if (t.kind === 'spikes') d += Math.max(0, 0.35 - offPlate(t, x, y)) * 3;
    else if (inStrip(t, o, o.r + 0.3)) d += (t.half + o.r + 0.3 - Math.abs((y - t.y) * Math.cos(t.a) - (x - t.x) * Math.sin(t.a))) * 3;
  }
  return d;
}
// a place not to stop on: a puffball, a spike plate, the strip of a flame head that is about to go
export function footing(g, x, y) {
  return live(g).reduce((d, t) => d + (t.kind === 'puff' ? (t.state === 'idle' ? Math.max(0, TRAPS.puff.body + g.me.r + 0.3 - hyp(x - t.x, y - t.y)) * 3 : 0)
    : t.kind === 'spikes' ? Math.max(0, 0.25 - offPlate(t, x, y)) * 2 : t.state === 'idle' && t.next < 1.2 && inStrip(t, { x, y }, g.me.r + 0.2) ? 1.5 : 0), 0);
}
// the bodies a straight run from her to q would go through (none while she is safe; running away from one is free)
export function through(g, q) {
  const m = g.me;
  if (m.safe > 0.3) return 0;
  return g.foes.reduce((n, f) => {
    if (!solid(f)) return n;
    const d = segDist(f.x, f.y, m.x, m.y, q.x, q.y);
    return n + (d < f.r + m.r + 0.2 && d < hyp(f.x - m.x, f.y - m.y) - 0.05 ? 1 : 0);
  }, 0);
}
// the way round the rocks: a grid of the part, the steps to a goal from each point of it, and a walk down them
const NAV = new WeakMap();
const navOf = (p) => { let n = NAV.get(p); if (!n) NAV.set(p, n = mesh(p, 0.5)); return n; };
function snap(n, x, y) {   // the free point nearest to (x, y)
  const c = n.at(x, y);
  if (n.reach[c]) return c;
  const ci = c % n.w, cj = Math.floor(c / n.w);
  for (let r = 1; r <= 6; r++) {   // rings round the point first: the full scan is for the rare lost one
    let hit = -1, hd = Infinity;
    for (let j = Math.max(0, cj - r); j <= Math.min(n.h - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(n.w - 1, ci + r); i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !n.reach[j * n.w + i]) continue;
      const d = hyp(i - ci, j - cj);
      if (d < hd) { hd = d; hit = j * n.w + i; }
    }
    if (hit >= 0) return hit;
  }
  let best = c, near = Infinity;
  for (let i = 0; i < n.reach.length; i++) if (n.reach[i]) { const d = hyp((i % n.w) * n.s - x, n.top + Math.floor(i / n.w) * n.s - y); if (d < near) { near = d; best = i; } }
  return best;
}
function field(n, x, y) {
  const { w, h, reach } = n, d = new Float64Array(w * h).fill(Infinity), heap = [];
  const push = (c, v) => { heap.push([v, c]); for (let i = heap.length - 1; i > 0;) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => {
    const top = heap[0], end = heap.pop();
    if (heap.length) { heap[0] = end; for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top;
  };
  const s0 = snap(n, x, y);
  d[s0] = 0; push(s0, 0);
  while (heap.length) {
    const [v, c] = pop();
    if (v > d[c]) continue;
    const ci = c % w, cj = (c / w) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ni = ci + di, nj = cj + dj, nc = nj * w + ni;
      if ((!di && !dj) || ni < 0 || nj < 0 || ni >= w || nj >= h || !reach[nc] || (di && dj && !(reach[cj * w + ni] && reach[nj * w + ci]))) continue;
      const nv = v + (di && dj ? 1.414 : 1);
      if (nv < d[nc]) { d[nc] = nv; push(nc, nv); }
    }
  }
  return d;
}
function route(g, n, d, m) {   // the farthest point of the way down the field that a straight line reaches clear of the rocks
  let c = snap(n, m.x, m.y), best = null, first = null;
  for (let k = 0; k < 16; k++) {
    let nb = c;
    const ci = c % n.w, cj = (c / n.w) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ni = ci + di, nj = cj + dj;
      if (ni >= 0 && nj >= 0 && ni < n.w && nj < n.h && d[nj * n.w + ni] < d[nb]) nb = nj * n.w + ni;
    }
    if (nb === c) break;
    c = nb;
    const pt = { x: (c % n.w) * n.s, y: n.top + Math.floor(c / n.w) * n.s };
    first = first || pt;
    if (clear(g, m.x, m.y, pt.x, pt.y, m.r + 0.1)) best = pt; else if (best) break;
  }
  return best || first || m;
}
// what each bow wants from the next place to stop at: the needle a line of two, the shuttle the far side of the pack, the shot a creature at arm's length
function taste(g, bow, q) {
  const m = g.me, live = g.foes.filter((o) => o.born <= 0).sort((a, b) => hyp(a.x - q.x, a.y - q.y) - hyp(b.x - q.x, b.y - q.y));
  if (!live.length) return 0;
  const t = live[0], d = hyp(t.x - q.x, t.y - q.y) || 1;
  if (bow === 'needle') {
    const bx = q.x + (t.x - q.x) / d * 12, by = q.y + (t.y - q.y) / d * 12;
    return Math.min(2, live.slice(1).filter((o) => segDist(o.x, o.y, q.x, q.y, bx, by) < o.r + 0.1 && hyp(o.x - q.x, o.y - q.y) < RULES.reach).length) * 2.5;
  }
  if (bow === 'shuttle') {
    const cx = live.reduce((a, o) => a + o.x, 0) / live.length, cy = live.reduce((a, o) => a + o.y, 0) / live.length, ux = cx - m.x, uy = cy - m.y, l = hyp(ux, uy) || 1;
    return hyp(q.x - cx, q.y - cy) < 4.5 && ((q.x - cx) * ux + (q.y - cy) * uy) / l > 0.5 ? 2.5 : 0;
  }
  if (bow === 'shot') return Math.max(0, 1 - Math.abs(d - t.r - 2) / 1.2) * 2.5;
  return 0;
}
// the act, pressed the way a player does: when two creatures are at her or a boss, a pop is about to burst, or she is nearly down
export function reflex(g) {
  if (!g.actReady) return;
  const m = g.me, R = POWER.push, n = g.foes.filter((f) => f.born <= 0 && hyp(f.x - m.x, f.y - m.y) < R - 0.3).length;
  const pop = g.zones.some((z) => !z.rev && z.full - z.t < 0.6 && hyp(z.x - m.x, z.y - m.y) < R);
  if (n >= 2 || (n >= 1 && m.hp <= 2) || pop || (m.hp <= 3 && g.shots.some((q) => !q.rev && hyp(q.x - m.x, q.y - m.y) < 2)) || g.foes.some((f) => f.kind === 'boss' && hyp(f.x - m.x, f.y - m.y) < 3.2)) act(g);
}
// what the bots add for a place q: a side of a turtle that its shield does not cover
const flank = (g, q) => g.foes.reduce((v, o) => v + (o.kind === 'turtle' && o.born <= 0 && o.guard > 0 && !(o.daze > 0) && hyp(o.x - q.x, o.y - q.y) < 6 && !guards(o, q.x, q.y) ? 1.5 : 0), 0);
export function bot(name, cards = 'focus', bow = '') {
  let goal = null, react = 0, hold = 0, fld = null, mark = { x: 0, y: 0, t: 0 }, shake = 0, sa = 0;
  const go = (g, key, x, y, stop) => {   // a step along the way to a point; null when it is reached
    const m = g.me, n = navOf(g.part);
    if (hyp(m.x - x, m.y - y) < stop) return null;
    if (!fld || fld.key !== key || fld.p !== g.part) fld = { key, p: g.part, d: field(n, x, y) };
    const to = route(g, n, fld.d, m);
    return [to.x - m.x, to.y - m.y];
  };
  const fork = (g) => {   // the passage with the sign she likes: her own ability, hearts when low, a danger when strong
    const hp = g.me.hp, want = cards.split(',');
    const worth = (s) => (s.k === 'spring' ? (hp <= 2 ? 12 : hp <= 3 ? 8 : hp <= 4 ? 3 : 0)
      : s.k === 'danger' ? (cards !== 'none' && hp >= 5 ? 5 : -1)
        : s.k === 'card' && s.way !== 'breath' ? (cards === 'focus' ? (ways(g).has(s.way) ? 10 : 2) : want.includes(s.way) ? 10 : ways(g).has(s.way) ? 2 : 1) : 0);
    return g.fork.reduce((b, o, i) => (worth(o.sign) > worth(g.fork[b].sign) ? i : b), 0);
  };
  const onward = (g) => {   // a cleared part: to the prize, to the passage, through it
    const m = g.me, p = g.part;
    if (g.prize) return go(g, 'prize', g.prize.x, g.prize.y, 0.3) || [0, 0];
    if (g.fork) { const o = g.fork[fork(g)]; return (m.y > p.top + 1.6 && go(g, 'gate' + o.x, o.x, p.top + 1.2, 0.3)) || [o.x - m.x, -1]; }
    if (g.next) return [p.gate.ops[p.gate.chosen].x - m.x, -1];
    return [0, 0];
  };
  // kite: plays from a distance, the way the wide field is for: keeps 4 to 6 from the nearest creature, runs round it to charge, stops for the volley, runs on
  let kg = null, kd = [0, 0];
  const kite = (g, dt) => {
    const m = g.me, p = g.part;
    if (m.queue > 0 || (m.charge >= 1 && targets(g).length)) { kg = null; return [0, 0]; }   // the volley: stand until it is let go and shot out
    const live = g.foes.filter((o) => o.born <= 0);
    if (!live.length) return [0, 0];
    if (kg && (kg.t -= dt) > 0 && hyp(kg.x - m.x, kg.y - m.y) > 0.3) return [kg.x - m.x, kg.y - m.y];
    const want = (o) => hyp(o.x - m.x, o.y - m.y) - o.r - (o.kind === 'owl' ? 1.5 : 0) + (guards(o, m.x, m.y) ? 2 : 0), t = live.reduce((b, o) => (want(o) < want(b) ? o : b), live[0]);   // the owl first among equals, a shield last
    let top = null, n = -Infinity;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU, l = 1.6 + (i % 3) * 0.9, q = { x: m.x + Math.cos(a) * l, y: m.y + Math.sin(a) * l };
      out(g, q, m.r);
      const way = hyp(q.x - m.x, q.y - m.y);
      if (way < 1.2 || !clear(g, m.x, m.y, q.x, q.y, m.r + 0.1)) continue;
      let near = Infinity;
      for (const o of live) near = Math.min(near, hyp(o.x - q.x, o.y - q.y) - o.r);
      const nd = hyp(t.x - q.x, t.y - q.y) - t.r, band = nd < 4 ? (4 - nd) * (nd < 2.5 ? 2.5 : 1.3) : nd > 6 ? nd - 6 : 0;
      const ux = (q.x - m.x) / way, uy = (q.y - m.y) / way, tx = t.x - m.x, ty = t.y - m.y, tl = hyp(tx, ty) || 1;
      let v = -band - danger(g, q.x, q.y) * 2 - footing(g, q.x, q.y) * 2 - through(g, q) * 6 - Math.max(0, 2.4 - near) * 1.5 + (ux * kd[0] + uy * kd[1]) * 0.5 + Math.abs(ux * ty - uy * tx) / tl * 0.6;   // not too near, not too far, on the move and round it
      if (Math.abs(t.x - q.x) <= RULES.reach / 2 + 2 && hyp(t.x - q.x, t.y - q.y) <= RULES.reach && clear(g, q.x, q.y, t.x, t.y)) v += 1.5;   // where the creature is still to be seen and hit
      v += flank(g, q);
      if (v > n) { n = v; top = { x: q.x, y: q.y, ux, uy }; }
    }
    if (!top) { kg = null; return [0, 0]; }
    kd = [top.ux, top.uy]; kg = { x: top.x, y: top.y, t: 0.45 };
    return [top.x - m.x, top.y - m.y];
  };
  const move = (g, dt) => {
    const m = g.me, p = g.part;
    if (name === 'stand') return p.cleared ? onward(g) : [0, 0];
    if (name === 'circle') {   // round the start of the part: 0.9 s of running, 0.5 s of standing, whatever happens
      if (p.cleared) return onward(g);
      if (g.t % 1.4 > 0.9) return [0, 0];
      const cy = p.bottom - BOSS_LEN / 2, a = Math.atan2(m.y - cy, m.x - W / 2) + 0.5, x = W / 2 + Math.cos(a) * 3.6, y = cy + Math.sin(a) * 4.8;
      return [x - m.x, y - m.y];
    }
    if (name === 'flee') {   // back to the entrance, with a stop to shoot on a clock
      if (p.cleared) return onward(g);
      if (!awake(g) || g.t % 1.4 > 0.9) return [0, 0];
      return [(W / 2 - m.x) * 0.3, 1];
    }
    react -= dt; hold -= dt;
    const here = danger(g, m.x, m.y);
    if (here > 0 && react <= -0.22) {   // a person needs about a fifth of a second
      let best = Infinity, run = [0, 0];
      for (let i = 0; i < 48; i++) {
        const a = (i / 16) * TAU, l = 1.1 + (i >> 4) * 0.8, q = { x: m.x + Math.cos(a) * l, y: m.y + Math.sin(a) * l };
        out(g, q, m.r);
        const v = footing(g, q.x, q.y) * 2 + danger(g, q.x, q.y) * 3 + danger(g, (q.x + m.x) / 2, (q.y + m.y) / 2) + Math.abs(q.x - W / 2) * 0.05 + l * 0.15 + (clear(g, m.x, m.y, q.x, q.y, m.r) ? 0 : 3) + through(g, q) * 8 + g.foes.reduce((n, o) => n + (o.kind === 'crab' && o.ice <= 0 ? Math.max(0, 2 - hyp(o.x - q.x, o.y - q.y)) * 0.4 : 0), 0);
        if (v < best) { best = v; run = [q.x - m.x, q.y - m.y]; }
      }
      goal = null;
      return run;
    }
    if (here <= 0) react = 0;
    if (p.cleared) { goal = null; return onward(g); }
    if (!targets(g).length) {   // nothing to shoot: towards the nearest creature, round the rocks, but not up to it; between the waves, wait
      goal = null;
      const f = g.foes.reduce((b, o) => (o.born <= 0 && (!b || hyp(o.x - m.x, o.y - m.y) < hyp(b.x - m.x, b.y - m.y)) ? o : b), null);
      return (f && go(g, 'foe' + f.id + ':' + Math.round(f.x) + ':' + Math.round(f.y), f.x, f.y, hyp(f.x - m.x, f.y - m.y) > 4 ? 3.5 : 1.5)) || [0, 0];
    }
    if (name === 'kite') return kite(g, dt);
    if (goal) {
      const l = hyp(goal.x - m.x, goal.y - m.y) || 1, k = Math.min(l, 1.8) / l;
      if (peril(g, m.x + (goal.x - m.x) * k, m.y + (goal.y - m.y) * k) > peril(g, m.x, m.y)) goal = null;   // a trap has lit up ahead of her
    }
    if (goal) {
      const l = hyp(goal.x - m.x, goal.y - m.y) || 1, k = Math.min(l, 1.8) / l;
      if (through(g, { x: m.x + (goal.x - m.x) * k, y: m.y + (goal.y - m.y) * k })) goal = null;   // one has stepped into her way: a body is seen at once
    }
    if (goal) {
      const dx = goal.x - m.x, dy = goal.y - m.y;
      if (hyp(dx, dy) > 0.2 && (goal.t -= dt) > 0) return [dx, dy];
      goal = null; hold = bow === 'stride' ? 0 : bow === 'spool' ? 2.2 : 0.5;
      return [0, 0];
    }
    if (hold > 0 && !targets(g).every((o) => guards(o, m.x, m.y)) && !g.foes.some((o) => solid(o) && hyp(o.x - m.x, o.y - m.y) < 2.4)) return [0, 0];   // one comes up to her: she does not wait for it
    let top = null, n = -Infinity;
    for (let i = 0; i < 30; i++) {
      const q = { x: m.r + g.rnd() * (W - 2 * m.r), y: clamp(m.y + (g.rnd() - 0.5) * 12, p.top + 1.5, p.bottom - 1.5) };
      out(g, q, m.r);
      const way = hyp(q.x - m.x, q.y - m.y);
      if (way < 1.2 || way > 6 || !clear(g, m.x, m.y, q.x, q.y, m.r + 0.1)) continue;
      let v = -danger(g, q.x, q.y) * 2 - footing(g, q.x, q.y) * 2 - way * 0.25;
      for (const o of g.foes) v -= Math.max(0, (o.kind === 'crab' || o.kind === 'boss' ? 4 : o.kind === 'bug' ? 2 : 3) - hyp(o.x - q.x, o.y - q.y)) * (o.kind === 'bug' ? 0.6 : 1.3);
      v += flank(g, q) + (g.foes.some((o) => o.kind === 'owl' && o.born <= 0 && hyp(o.x - q.x, o.y - q.y) <= RULES.reach - 0.5 && clear(g, q.x, q.y, o.x, o.y)) ? 0.4 : 0);
      v -= through(g, q) * 6 + peril(g, (q.x + m.x) / 2, (q.y + m.y) / 2);
      if (g.foes.some((o) => hyp(o.x - q.x, o.y - q.y) <= RULES.reach && clear(g, q.x, q.y, o.x, o.y))) v += 2;
      v += Math.min(1, way / RULES.chargeRun) * 2.5;
      if (bow) v += taste(g, bow, q);
      if (v > n) { n = v; top = q; }
    }
    goal = top && { ...top, t: 1.6 };
    return goal ? [goal.x - m.x, goal.y - m.y] : [0, 0];
  };
  return (g, dt) => {
    const m = g.me, v = move(g, dt);
    if (name !== 'play' && name !== 'kite') return v;
    // a watchdog: running for a while and getting nowhere means a shake in a random direction
    if (shake > 0) { shake -= dt; return [Math.cos(sa), Math.sin(sa)]; }
    mark.t += dt;
    if (mark.t > 1.5) {
      if (hyp(v[0], v[1]) > 0.2 && hyp(m.x - mark.x, m.y - mark.y) < 0.25 && !g.pick) { shake = 0.5; sa = g.rnd() * TAU; goal = null; fld = null; }
      mark = { x: m.x, y: m.y, t: 0 };
    }
    return v;
  };
}
// who picks the cards: `none` leaves them, `any` takes the first that comes, `focus` goes for the ways it has and for links, a way or a list of ways ("hunt,pack") goes for those
export const LIKE = {   // `focus` takes a second part in this order, by the first part of the crossbow ('' — the plain one)
  '': ['double', 'brace', 'sole', 'weight', 'crank', 'shard', 'eye', 'grip'], shuttle: ['double', 'sole', 'brace', 'weight', 'crank', 'shard', 'eye', 'grip'],
  needle: ['brace', 'sole', 'double', 'eye', 'weight', 'crank', 'shard', 'grip'], snare: ['double', 'sole', 'brace', 'weight', 'crank', 'shard', 'eye', 'grip'],
  shot: ['double', 'sole', 'brace', 'weight', 'crank', 'shard', 'grip'], stride: ['sole', 'eye', 'weight', 'shard', 'crank', 'grip'], spool: ['sole', 'eye', 'weight', 'shard', 'crank', 'grip'],
};
export function picker(how) {
  const want = how.split(',');
  return (g) => {
    if (how === 'none') { g.pick = [{ id: 'breath' }]; return 0; }
    if (how === 'any') return Math.floor(g.rnd() * g.pick.length);
    if (g.pick.some((c) => c.part)) { const like = LIKE[g.bow] || LIKE['']; return g.pick.reduce((b, c, i) => (like.indexOf(c.part) < like.indexOf(g.pick[b].part) ? i : b), 0); }   // a second part (a card of a way is not asked for it)
    const mine = ways(g);
    const worth = (c) => (c.id === 'breath' ? (g.me.hp <= 2 ? 6 : -1)
      : (how === 'focus' ? (mine.has(c.way) ? 8 : 0) + (c.now ? 6 : 0) : want.includes(c.way) ? 12 : 0) + c.step * 2 - (c.swap && (how === 'focus' || want.includes(c.swap)) ? 5 : 0));
    if (how !== 'focus' && g.rerolls && !g.pick.some((c) => worth(c) >= 12)) reroll(g);
    if (how === 'focus' && g.rerolls && mine.size && !g.pick.some((c) => mine.has(c.way) || c.now)) reroll(g);   // nothing of her ways: one more look
    return g.pick.reduce((b, c, i) => (worth(c) > worth(g.pick[b]) ? i : b), 0);
  };
}
export function play(name, cards, seed, limit = 1200, kit = {}, at = 0) {   // at: the part to start from; kit.take: the second part to take at the first boss whatever is offered (for the checks)
  const g = create(seed, at, null, kit), b = bot(name, cards, g.bow), p = picker(cards), dt = 1 / 60;
  while (!g.over && g.t < limit) {
    if (g.pick && kit.take && g.pick.some((c) => c.part)) g.pick = [{ part: kit.take }];
    if (g.pick) choose(g, p(g));
    if (g.act) reflex(g);
    const [x, y] = b(g, dt); step(g, x, y, dt); g.events.length = 0;
  }
  return g;
}
