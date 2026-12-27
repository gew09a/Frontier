import { FINDS, PLACES, resolveCollisions, standOf, taleCoins, taleXp, waterAt, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { removeEntity, type Zone } from '../../../sim/zone.ts';
import { calls, crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { across } from './passing.ts';
import { squareOf, wayFrom, type P } from './road.ts';

/**
 * What happens in the Sallowfen to whoever is there, and what one can lend a hand with: the tide goes out for a minute, a house goes up by a
 * plank, somebody is carried to his post, a man comes up out of the water alive, and the congregation does not like it when one moves.
 * One word on the board says what there is to do, and `aim` is where. Nobody fights in any of them.
 */
const HARRIET = 'sallowfen:harriet', HAL = 'sallowfen:hal', WENNA = 'sallowfen:wenna', INES = 'sallowfen:ines';
const fen = (hub: string): P => squareOf('sallowfen', hub), place = (id: string): P => { const { x, z } = PLACES[`sallowfen:${id}` as PlaceId]; return { x, z }; };
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const meant = (from: number) => (p: PlayerEntity): boolean => p.level >= from && p.level <= 20 && !p.self.combat;
const pay = (share: number, coins: number, goods: Record<string, number>) => (p: PlayerEntity, how: 'good' | 'bad') => { const level = Math.min(p.level, 18); return { xp: taleXp(level, how === 'good' ? share : share * 0.35), coins: how === 'good' ? taleCoins(level, coins) : 0, ...(how === 'good' ? { goods } : {}) }; };
/** Ground one can stand on: nothing in the way, and not in deep water. */
const isFree = (zone: Zone, p: P, r = 0.6): boolean => { const o = resolveCollisions(zone.collision, p.x, p.z, r); return dist(o, p) < 0.05 && (waterAt(p.x, p.z)?.depth ?? 0) < 0.5; };
/** The nearest such spot to this one, looked for in rings. */
function freeNear(zone: Zone, at: P, r = 0.6, most = 14): P {
  for (let d = 0; d <= most; d += 1) for (let i = 0; i < Math.max(1, d * 5); i++) { const a = (i / Math.max(1, d * 5)) * Math.PI * 2, p = { x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }; if (isFree(zone, p, r)) return p; }
  return at;
}
const nearestOf = (people: readonly PlayerEntity[], at: P): { p: PlayerEntity; d: number } | null => people.reduce<{ p: PlayerEntity; d: number } | null>((b, p) => { const d = dist(p.move, at); return !b || d < b.d ? { p, d } : b; }, null);
const face = (e: NpcEntity, at: P): void => { e.spd = 0; e.move.yaw = Math.atan2(at.x - e.move.x, at.z - e.move.z); };
const leave = (zone: Zone, run: Run, e: NpcEntity): void => { run.cast.delete(e.id); run.part.delete(e.id); removeEntity(zone, e.id); };

// ── The Give: the tide goes out for a minute ────────────────────────────────────

/** What lies there when it does: a body, what it is called, and what Bella has to say to it. */
const LEFT: readonly (readonly [body: string, name: string, says: string])[] = [
  ['carried_chair', 'A Chair', 'That\'s OUR chair!'], ['rolled_barrel', 'Something in a Barrel', 'Don\'t smell it! Roll it!'], ['carried_door', 'A Front Door', 'We\'ve got eleven! Take it anyway!'],
  ['seed_sack', 'A Wet Sack', 'It\'s moving! Never mind!'], ['carried_chair', 'Another Chair', 'That\'s the other half of it!'], ['supply_crate', 'A Crate', 'If it clinks, it\'s mine!'],
  ['lost_shutter', 'Somebody\'s Shutter', 'Green! Who has GREEN?'], ['rolled_barrel', 'A Barrel, Dry Inside', 'That\'s a bed, that is!'], ['storehouse_chest', 'A Chest With a Fish on It', 'Bring the fish!'],
];
const lowAt = (): P => across(place('give'), fen('mud'), 78);
const LOW_WATER: Piece = {
  id: 'piece:low', title: 'Low Water', get at() { return lowAt(); }, r: 58, hush: 60, everyMs: 15 * 60_000, meant: meant(12),
  begin(zone, run) {
    run.text = 'Somebody is running out over the mud with a bucket on her head';
    const m = lowAt(), from = across(m, fen('mud'), 24), at = freeNear(zone, from);
    extra(zone, run, 'folk_farmwife', 'Wrong Bella', at.x, at.z, 0, 'bella'); const boy = freeNear(zone, { x: at.x + 3, z: at.z - 2 }); extra(zone, run, 'folk_child', 'Never Mind Pell', boy.x, boy.z, 0, 'boy');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, m = lowAt(), bella = extrasOf(zone, run, 'bella')[0], boy = extrasOf(zone, run, 'boy')[0], people = crewOf(zone, run), lying = extrasOf(zone, run, 'lies');
    if (!bella || !boy) return 'bad';
    if (run.step === 0) {
      stepTo(zone, bella, across(m, fen('mud'), 7), 5.6); stepTo(zone, boy, { x: m.x + 5, z: m.z + 3 }, 5.2);
      if (age > 4200) {
        says(zone, bella, 'It\'s going OUT! All of it! You\'ve got one minute! TAKE things!'); run.of = LEFT.length;
        // In two rings round the middle, as the water has left them.
        LEFT.forEach(([body, name], i) => { const a = i * 2.4 + 0.5, d = 9 + (i % 3) * 7, at = freeNear(zone, { x: m.x + Math.sin(a) * d, z: m.z + Math.cos(a) * d }, 0.7); extra(zone, run, body, name, at.x, at.z, a * 3, 'lies'); });
        next(zone, run, 'Whatever the tide has left out there, get to it before the water does');
      }
      return null;
    }
    if (run.step === 1) {
      const by = nearestOf(people, m)?.p; run.aim = null;
      if (by) { const to = [...lying].sort((a, b) => dist(a.move, by.move) - dist(b.move, by.move))[0]; if (to) run.aim = { x: to.move.x, z: to.move.z }; }
      for (const e of lying) if (people.some((p) => dist(p.move, e.move) < 1.9)) { run.done++; const say = LEFT.find((l) => l[1] === e.name)?.[2]; leave(zone, run, e); if (say) says(zone, run.done % 2 ? bella : boy, say); }
      // The boy gets two of them by himself, if one lets him.
      const his = lying.find((e) => e.name === LEFT[(run.part.size + 2) % LEFT.length]![1]) ?? lying.at(-1); if (his && age > 20_000 && dist(boy.move, his.move) > 1.4) stepTo(zone, boy, his.move, 2.4); else boy.spd = 0;
      face(bella, people[0]?.move ?? m);
      if (age > 44_000 && run.part.get(-1) !== 'called') { run.part.set(-1, 'called'); says(zone, bella, 'It\'s coming back! Feet! FEET!'); run.text = 'It is coming back in'; }
      if (lying.length === 0 || age > 58_000) {
        for (const e of lying) leave(zone, run, e);
        run.aim = null; const good = run.done >= 5;
        says(zone, bella, good ? 'That\'s the best minute we\'ve had since March! You can have the one that smells!' : 'Well, you LOOKED at it all very nicely.');
        next(zone, run, good ? 'The water is back, and it looks as if there had never been anything there' : 'It has taken most of it back');
        run.part.set(-2, good ? 'good' : 'bad');
      }
      return null;
    }
    const home = fen('mud'); stepTo(zone, bella, home, 3.4); stepTo(zone, boy, home, 3.6);
    return age > 6500 ? (run.part.get(-2) === 'good' ? 'good' : 'bad') : null;
  },
  end: { good: 'In Mudhaven they are already quarrelling about which of it was whose.', bad: 'Bella has counted it, and then she has counted it again, looking at you.' },
  pay: pay(0.7, 0.7, { 'sallowfen:cockles': 2 }),
};

// ── Lantern Island: hush ────────────────────────────────────────────────────────

const lampOf = (): { at: P; yaw: number } => { const f = FINDS['find:sallowfen:heart_3' as keyof typeof FINDS]!; return { at: standOf(f), yaw: f.yaw }; };
const before = (d: number, side = 0): P => { const { at, yaw } = lampOf(); return { x: at.x + Math.sin(yaw) * d + Math.cos(yaw) * side, z: at.z + Math.cos(yaw) * d - Math.sin(yaw) * side }; };
/** From the last row to the lamp, and he looks round every so often: one runs it in under three seconds, and he does not look away for as long as that. Whoever is moving then goes back to the last row. */
const ROW_M = 19, LAMP_M = 4.2, MOVES = 0.7;
const HUSH: Piece = {
  id: 'piece:hush', title: 'There Is Room at the Front', get at() { return before(9); }, r: 34, hush: 50, everyMs: 15 * 60_000, meant: meant(12), get stand() { return before(ROW_M + 5); },
  begin(zone, run) {
    run.text = 'They have all stopped moving';
    const d = before(1.6); extra(zone, run, 'bogling_caller', 'The One Who Says Hush', d.x, d.z, lampOf().yaw + Math.PI, 'deacon');
    [-3.2, 3.4, -6].forEach((s, i) => { const at = freeNear(zone, before(12 + i * 3, s), 0.4, 4); extra(zone, run, 'bogling', 'Sits Very Well', at.x, at.z, lampOf().yaw + Math.PI, 'sits'); });
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, { at, yaw } = lampOf(), e = extrasOf(zone, run, 'deacon')[0], people = crewOf(zone, run), sent = (p: PlayerEntity): boolean => run.part.get(-p.id - 10) === 'sent';
    if (!e) return 'bad';
    const front = before(0);
    if (run.step === 0) { if (age > 3500) { says(zone, e, 'If you want to sit at the front, you come when I am not looking.'); next(zone, run, 'Walk up to the lamp while he looks away. When he turns round, stand still'); run.part.set(-1, 'away'); run.part.set(-2, String(zone.now + 1500)); } return null; }
    if (run.step === 1) {
      const looks = run.part.get(-1) === 'looks', until = Number(run.part.get(-2));
      e.move.yaw = looks ? yaw : yaw + Math.PI; e.spd = 0;
      if (zone.now >= until) {
        run.part.set(-1, looks ? 'away' : 'looks'); run.part.set(-2, String(zone.now + (looks ? 900 + zone.rng() * 1300 : 2300)));
        if (looks) run.text = 'He is looking at the lamp. Walk'; else { run.text = 'He is looking at you. Stand still'; run.part.set(-3, String(zone.now + 650)); }
      }
      // A moment to stop in: nobody stands from one tick to the next.
      if (looks && zone.now > Number(run.part.get(-3))) for (const p of people) if (p.spd > MOVES && !sent(p) && dist(p.move, at) < ROW_M + 4) { run.part.set(-p.id - 10, 'sent'); says(zone, e, 'Hush. The last row is over there.'); run.text = 'He has seen you. Back to the last row'; }
      for (const p of people) if (sent(p) && dist(p.move, at) > ROW_M - 2) run.part.delete(-p.id - 10);
      const p = people[0]; run.aim = p && sent(p) ? before(ROW_M + 1) : front;
      const there = people.find((q) => !sent(q) && dist(q.move, at) < LAMP_M);
      if (there) { face(e, there.move); says(zone, e, 'Oh.'); run.aim = null; next(zone, run, 'You are sitting at the front'); return null; }
      return zone.now - run.began > 110_000 ? 'bad' : null;
    }
    if (run.step === 2 && age > 2600) { says(zone, e, 'There is room. There was always room. We did not like to say.'); next(zone, run); }
    return run.step === 3 && age > 4200 ? 'good' : null;
  },
  end: { good: 'He has moved up. There is a warm place on the log, and it is yours, on Tuesdays.', bad: 'They have begun again at the beginning. One of them has saved you a place at the back.' },
  pay: pay(0.6, 0.5, { potion: 1 }),
};

// ── The Stilts: a plank a year ──────────────────────────────────────────────────

const CORNERS = [['The Wet One', -1, -1], ['Grandad', 1, -1], ['The Pig', 1, 1], ['The Good One', -1, 1]] as const, HALF = 3.1, RISE = 0.32;
const CALLED = [0, 2, 1, 3, 2, 0] as const, HEAVES = ['Up she comes!', 'Mind the cat!', 'Hold it! Pass me the, no, the other one!', 'That\'s it. Not a word to it now!', 'She\'s looking at you, that\'s good, that\'s good!', 'Down on the peg, and let go!'] as const;
/** Beside the road, outside the first houses, where there is room for a house and everybody who has come to hold it. */
const gateOf = (m = 0): P => wayFrom('sallowfen', fen('ladders'), fen('reedwick'), 104 + m);
let yard: P | null = null;
const yardAt = (zone?: Zone): P => {
  if (yard) return yard;
  const a = gateOf(-4), b = gateOf(4), l = dist(a, b) || 1, side = (k: number): P => ({ x: (a.x + b.x) / 2 - ((b.z - a.z) / l) * k, z: (a.z + b.z) / 2 + ((b.x - a.x) / l) * k });
  if (!zone) return side(11);
  const best = [side(11), side(-11)].map((p) => freeNear(zone, p, 6, 16)).sort((p, q) => dist(p, gateOf()) - dist(q, gateOf()))[0]!;
  return yard = best;
};
const PLANK_UP: Piece = {
  id: 'piece:plank', title: 'One Plank Up', get at() { return yardAt(); }, get stand() { return gateOf(); }, r: 48, hush: 40, everyMs: 15 * 60_000, meant: meant(14),
  begin(zone, run) {
    const m = yardAt(zone); run.text = 'They have a house on ropes';
    lift(zone, extra(zone, run, 'raised_floor', 'The Basins\' House', m.x, m.z, 0, 'floor'), zone.collision.height(m.x, m.z) + 0.5);
    for (const [name, sx, sz] of CORNERS) extra(zone, run, 'tally_post', name, m.x + sx * HALF, m.z + sz * HALF, 0, 'post');
    extra(zone, run, 'folk_smith', 'A Man on a Rope', m.x + HALF + 2.2, m.z, -Math.PI / 2, 'hand'); extra(zone, run, 'folk_farmwife', 'Mrs Basin', m.x - 1.4, m.z + HALF + 2.4, Math.PI, 'owner');
    calls(zone, HAL, 'House up! All hands! And nobody lets go!');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, m = yardAt(zone), floor = extrasOf(zone, run, 'floor')[0], owner = extrasOf(zone, run, 'owner')[0], hand = extrasOf(zone, run, 'hand')[0], people = crewOf(zone, run), base = zone.collision.height(m.x, m.z) + 0.5;
    if (!floor || !owner || !hand) return 'bad';
    // It comes up slowly and with a jerk, and stays where it has got to.
    const goal = base + run.done * RISE; if (floor.move.y < goal) lift(zone, floor, Math.min(goal, floor.move.y + 0.022));
    if (run.step === 0) { if (age > 2600 && run.part.get(-1) === undefined) { run.part.set(-1, 'said'); says(zone, owner, 'One plank a year. It\'s only the once. Hold whichever he shouts for!'); } if (age > 6400) { run.of = CALLED.length; next(zone, run, 'Take hold of the post he calls'); run.part.set(-2, '0'); run.part.set(-3, String(zone.now)); says(zone, hand, `${CORNERS[CALLED[0]]![0]}!`); } return null; }
    if (run.step === 1) {
      const k = Number(run.part.get(-2)), [name, sx, sz] = CORNERS[CALLED[k]!]!, at = { x: m.x + sx * (HALF + 0.9), z: m.z + sz * (HALF + 0.9) }, since = zone.now - Number(run.part.get(-3)), long = 9000 - k * 500;
      run.aim = at; run.text = `${name}! Take hold of it`;
      const held = people.some((p) => dist(p.move, at) < 1.8 && p.spd < 0.6);
      if (held) { const t = Number(run.part.get(-4) ?? zone.now); run.part.set(-4, String(t)); if (zone.now - t > 900) { run.done++; says(zone, hand, HEAVES[k]!); go(k + 1); } } else run.part.delete(-4);
      if (!held && since > long) { says(zone, hand, `Who's got ${name}? NOBODY'S got ${name}!`); go(k + 1); }
      return null;
    }
    run.aim = null;
    if (age > 1800 && run.part.get(-5) === undefined) { run.part.set(-5, 'said'); says(zone, owner, run.done >= 4 ? 'The cat never woke. That\'s how one tells.' : 'It\'s crooked. Well. So was my husband.'); }
    return age > 6000 ? (run.done >= 4 ? 'good' : 'bad') : null;
    function go(k: number): void {
      run.part.delete(-4); run.part.set(-3, String(zone.now)); run.part.set(-2, String(k));
      if (k >= CALLED.length) { next(zone, run, 'It is up. They are looking at the water, and nobody says anything'); calls(zone, WENNA, 'That\'s it for this year!'); return; }
      setCall(k);
    }
    function setCall(k: number): void { says(zone, k % 2 ? hand! : owner!, `${CORNERS[CALLED[k]!]![0]}!`); }
  },
  end: { good: 'Eleven rungs, and now it is twelve. They are putting the kettle back.', bad: 'It is up at one end. They will sleep with their feet against the wall until spring.' },
  pay: pay(0.7, 0.6, { stew: 2 }),
};

// ── On the way to the Posts: somebody is carried there ──────────────────────────

const START_M = 60;
let carry: readonly P[] | null = null;
/** From the road, forty metres of the way that leads to Ansel's fire. */
const bearers = (): readonly P[] => (carry ??= [wayFrom('sallowfen', place('posts'), fen('reedwick'), START_M + 44), wayFrom('sallowfen', place('posts'), fen('reedwick'), START_M + 22), wayFrom('sallowfen', place('posts'), fen('reedwick'), START_M)]);
const BEARERS = [['folk_farmer', 'Cousin With a Knee', -0.62, 0.95], ['folk_farmwife', 'His Sister', 0.62, 0.95], ['folk_fisher', 'Somebody From Work', -0.62, -0.95]] as const;
const CORNER: Piece = {
  id: 'piece:corner', title: 'Take a Corner', get at() { return bearers()[1]!; }, r: 44, hush: 55, everyMs: 15 * 60_000, meant: meant(13),
  begin(zone, run) {
    run.text = 'Three people have put down a door';
    const [a, b] = bearers() as [P, P, P], yaw = Math.atan2(b.x - a.x, b.z - a.z), at = freeNear(zone, a, 1.2);
    lift(zone, extra(zone, run, 'laid_door', 'Josiah, Laid Out', at.x, at.z, yaw, 'door'), zone.collision.height(at.x, at.z) + 0.25);
    for (const [body, name, dx, dz] of BEARERS) { const s = Math.sin(yaw), c = Math.cos(yaw); extra(zone, run, body, name, at.x + c * dx + s * dz, at.z - s * dx + c * dz, yaw, 'bears'); }
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, way = bearers(), door = extrasOf(zone, run, 'door')[0], all = extrasOf(zone, run, 'bears'), people = crewOf(zone, run);
    if (!door || all.length < 3) return 'bad';
    const [cousin, sister, work] = all as [NpcEntity, NpcEntity, NpcEntity], yaw = door.move.yaw, s = Math.sin(yaw), c = Math.cos(yaw), corner = { x: door.move.x + c * 0.85 - s * 1.1, z: door.move.z - s * 0.85 - c * 1.1 };
    const follow = (moving: boolean): void => all.forEach((e, i) => { const [, , dx, dz] = BEARERS[i]!; e.move.x = door.move.x + c * dx + s * dz; e.move.z = door.move.z - s * dx + c * dz; e.move.yaw = yaw; e.spd = moving ? 1.7 : 0; lift(zone, e, zone.collision.height(e.move.x, e.move.z)); zone.grid.update(e); });
    if (run.step === 0) {
      if (age > 1500 && run.part.get(-1) === undefined) { run.part.set(-1, 'a'); says(zone, sister, 'It wants four. We\'ve only got three, and one of those is a knee.'); }
      if (age > 5200) { says(zone, cousin, 'Would you take the corner? He\'s not heavy. He was never any trouble.'); next(zone, run, 'Take the fourth corner of the door'); }
      run.aim = corner; return null;
    }
    if (run.step === 1) {
      run.aim = corner; const near = nearestOf(people, corner), held = !!near && near.d < 2.3, to = way[Math.min(2, 1 + run.done)]!;
      if (!held) { follow(false); if (run.part.get(-2) === 'held') { run.part.delete(-2); says(zone, work, 'Whoa. Down. Mind his hat.'); } return zone.now - run.began > 150_000 ? 'bad' : null; }
      if (run.part.get(-2) !== 'held') { run.part.set(-2, 'held'); run.text = 'Keep to your corner. It goes slowly'; }
      if (stepTo(zone, door, to, 1.7)) { run.done++; if (run.done === 1) says(zone, sister, 'He always said that he\'d walk.'); if (run.done >= 2) { run.done = 0; next(zone, run, 'This is where he is going to be'); } }
      lift(zone, door, zone.collision.height(door.move.x, door.move.z) + 0.72); follow(true);
      return null;
    }
    follow(false); run.aim = null; lift(zone, door, zone.collision.height(door.move.x, door.move.z) + 0.25);
    if (age > 1200 && run.part.get(-3) === undefined) { run.part.set(-3, 'a'); says(zone, cousin, 'There. Facing the road. He liked to see who it was.'); }
    if (age > 5200 && run.part.get(-4) === undefined) { run.part.set(-4, 'a'); says(zone, sister, 'You\'ll have some of the pie. There was going to be four of us.'); }
    return age > 8800 ? 'good' : null;
  },
  end: { good: 'They have stopped talking about him in the present, all three, at the same moment.', bad: 'They are still standing there. Somebody has sat down next to the door, and is telling it something.' },
  pay: pay(0.65, 0.4, { 'sallowfen:eel_pie': 1 }),
};

// ── The Waiting: somebody comes, alive ──────────────────────────────────────────

const CHAIRS: readonly (readonly [body: string, name: string, says: string])[] = [
  ['folk_farmwife', 'A Woman With a Cap', 'No. Mine\'s got more hair. You go on, love.'], ['folk_farmer', 'A Man With Two Chairs', 'No. Thank you. No.'],
  ['folk_child', 'Somebody Small', 'He\'s NEARLY him.'], ['folk_grocer', 'A Woman Who Is Peeling', 'Edwin?'],
];
const lineAt = (): readonly P[] => { const a = fen('waiting'), out = across(a, place('hurry_bend'), 46), dx = (a.x - out.x) / 46, dz = (a.z - out.z) / 46; return [out, ...[12, 21, 30, 39].map((d) => ({ x: out.x + dx * d, z: out.z + dz * d }))]; };
const SOUP: Piece = {
  id: 'piece:soup', title: 'Soup at Six', get at() { return lineAt()[2]!; }, r: 46, hush: 40, everyMs: 15 * 60_000, meant: meant(14),
  begin(zone, run) {
    run.text = 'Somebody is beating on a pan. All along the river they have got up'; const [from, ...stops] = lineAt() as [P, ...P[]];
    CHAIRS.forEach(([body, name], i) => { const s = stops[i]!, side = i % 2 ? 2.6 : -2.6, dx = stops[1]!.x - stops[0]!.x, dz = stops[1]!.z - stops[0]!.z, l = Math.hypot(dx, dz) || 1, at = freeNear(zone, { x: s.x - (dz / l) * side, z: s.z + (dx / l) * side }, 0.5, 4); extra(zone, run, 'carried_chair', 'A Chair', at.x + 0.9, at.z, 0, `chair${i}`); extra(zone, run, body, name, at.x, at.z, Math.atan2(from.x - at.x, from.z - at.z), `waits${i}`); });
    const at = freeNear(zone, from); extra(zone, run, 'folk_fisher', 'A Man Off the Water', at.x, at.z, 0, 'comes'); calls(zone, INES, 'It\'s a live one! Stand still, all of you! Let him look!');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, stops = lineAt(), e = extrasOf(zone, run, 'comes')[0], people = crewOf(zone, run), k = run.done; if (!e) return 'bad';
    const who = extrasOf(zone, run, `waits${k}`)[0]; run.aim = { x: e.move.x, z: e.move.z };
    if (run.step === 0) { if (age > 3400 && run.part.get(-1) === undefined) { run.part.set(-1, 'a'); says(zone, e, 'I hit my head. I know there\'s somebody. I can\'t think who.'); } if (age > 7000) next(zone, run, 'Walk along the line with him. He does not like to do it alone'); return null; }
    if (run.step === 1) {
      const near = nearestOf(people, e.move);
      if (!near || near.d > 6.5) { e.spd = 0; if (near && zone.now % 9000 < 100) says(zone, e, 'Are you coming?'); return zone.now - run.began > 150_000 ? 'bad' : null; }
      if (stepTo(zone, e, stops[k + 1]!, 2.1)) { if (who) { face(e, who.move); face(who, e.move); says(zone, who, CHAIRS[k]![2]); } next(zone, run, k === CHAIRS.length - 1 ? 'She has put down the knife' : 'Not that one'); }
      return null;
    }
    if (run.step === 2) {
      if (k === CHAIRS.length - 1) { if (age > 2400 && run.part.get(-2) === undefined) { run.part.set(-2, 'a'); says(zone, e, 'Was I late?'); } if (age > 5200) { if (who) says(zone, who, 'It\'s six. It\'s only just six.'); for (const c of extrasOf(zone, run, `chair${k}`)) leave(zone, run, c); next(zone, run, 'She has folded up the chair'); } return null; }
      if (age > 2500) { run.done++; run.step = 0; next(zone, run, 'Walk along the line with him'); }
      return null;
    }
    if (who) face(e, who.move);
    return age > 5000 ? 'good' : null;
  },
  end: { good: 'There are forty-two tents. All the others have sat down again, and turned their chairs a little.', bad: 'He is sitting by the soup. They bring him one after the other, and he says how sorry he is.' },
  pay: pay(0.65, 0.4, { stew: 2 }),
};

export const FENPLAY: readonly Piece[] = [LOW_WATER, HUSH, PLANK_UP, CORNER, SOUP];
