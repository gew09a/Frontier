import { PLACES, type PlaceId } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { calls, crewOf, extra, extrasOf, lift, next, says, stepTo, type Piece } from '../../vale/pieces.ts';
import { dist, face, freeNear, leave, meantFor, nearestOf, payTo } from './hands.ts';
import { onGround, once, openGround } from './ground.ts';
import { across } from './passing.ts';
import { squareOf, type P } from './road.ts';

/**
 * What one can lend a hand with in Dawnreach, told like the events of the Sallowfen (fenplay.ts): a post bag bursts in the wind, the garrison
 * is looked at from a coach, a pot has to be carried without spilling, a lamplighter is a step ahead of somebody who puts them out, and
 * somebody is knocking. Nobody fights in any of them. The board says what to do in one line, and `aim` is where.
 */
const town = (hub: string): P => squareOf('dawnreach', hub), place = (id: string): P => { const { x, z } = PLACES[`dawnreach:${id}` as PlaceId]; return { x, z }; };
const meant = (from: number) => meantFor(from, 25), pay = payTo(24);
const every = 15 * 60_000;

// ── Fairlode: the bag has burst ─────────────────────────────────────────────────

/** What stands on the ones one catches, where they have come open. */
const LINES = ['"I am well."', '"Weather as before."', '"The men are in excellent spirits."', '"Thank you for the socks."', '"You are not to worry."', '"I am quite well."', '"It is not as cold as you think."', '"Do not send any more pears."', '"I am well."'] as const;
const bagAt = (): P => across(town('fairlode'), place('letter_elm'), 330);
/** So far they go before nobody will ever read them. */
const LOST_M = 46;
const BAG: Piece = {
  id: 'piece:bag', title: 'The Bag Has Burst', get at() { return bagAt(); }, r: 62, hush: 66, everyMs: every, meant: meant(18),
  begin(zone, run) { const m = bagAt(), at = freeNear(zone, m); extra(zone, run, 'folk_carter', 'A Post Rider\'s Boy', at.x, at.z, 0, 'boy'); run.text = 'Somebody has let go of something, and is saying so'; run.part.set(-1, String(zone.rng() * Math.PI * 2)); },
  tick(zone, run) {
    const age = zone.now - run.stepAt, m = bagAt(), boy = extrasOf(zone, run, 'boy')[0], people = crewOf(zone, run), lying = extrasOf(zone, run, 'letter'), wind = Number(run.part.get(-1));
    if (!boy) return 'bad';
    if (run.step === 0) {
      if (age < 3000) return null;
      says(zone, boy, 'It\'s the STRAP! It\'s only ever the strap! Get them before the brook does!'); run.of = LINES.length;
      LINES.forEach((_, i) => { const a = wind + (i - 4) * 0.5, d = 5 + (i % 3) * 5, at = freeNear(zone, { x: m.x + Math.sin(a) * d, z: m.z + Math.cos(a) * d }, 0.4); extra(zone, run, 'loose_letter', 'A Letter', at.x, at.z, a * 3, 'letter'); });
      next(zone, run, 'Get to the letters before the wind does'); return null;
    }
    if (run.step === 1) {
      // They lie still for a while, and then they all go at once, a good way, and never back.
      const gust = age % 5200 > 3600;
      for (const e of lying) {
        if (people.some((p) => dist(p.move, e.move) < 1.8)) { says(zone, people[0] ? boy : e, `${LINES[run.done % LINES.length]!}${run.done === 4 ? ' They all say that.' : ''}`); run.done++; leave(zone, run, e); continue; }
        if (gust) { const a = wind + Math.sin(e.id * 1.7 + age / 1900) * 0.7; stepTo(zone, e, { x: e.move.x + Math.sin(a) * 4, z: e.move.z + Math.cos(a) * 4 }, 3.6 + (e.id % 3) * 0.5); } else e.spd = 0;
        // While they go they go through the air, one higher and one lower; and then they hang in the grass again.
        lift(zone, e, zone.collision.height(e.move.x, e.move.z) + (gust ? Math.sin(Math.min(1, (age % 5200 - 3600) / 1600) * Math.PI) * (0.5 + (e.id % 3) * 0.35) : 0));
        if (dist(e.move, m) > LOST_M) { run.part.set(-3, String(Number(run.part.get(-3) ?? 0) + 1)); leave(zone, run, e); }
      }
      const p = people[0]; run.aim = null;
      if (p) { const to = extrasOf(zone, run, 'letter').sort((a, b) => dist(a.move, p.move) - dist(b.move, p.move))[0]; if (to) run.aim = { x: to.move.x, z: to.move.z }; face(boy, p.move); }
      run.text = gust ? 'There they go' : 'Get to the letters before the wind does';
      if (extrasOf(zone, run, 'letter').length === 0 || age > 75_000) {
        for (const e of extrasOf(zone, run, 'letter')) leave(zone, run, e);
        const good = run.done >= 6; run.aim = null; run.part.set(-2, good ? 'good' : 'bad');
        says(zone, boy, good ? `${run.done} of nine! I only ever get four! I\'ll say that the rest were rained on.` : 'Well. That\'s them delivered, I suppose. To the brook.');
        next(zone, run, good ? 'He is putting them back in order. They are all in one hand' : 'The brook is taking them north'); return null;
      }
      return null;
    }
    stepTo(zone, boy, town('fairlode'), 3.2);
    return age > 5500 ? (run.part.get(-2) === 'good' ? 'good' : 'bad') : null;
  },
  end: { good: 'One of them had come open. You have not read it. It said that he was well.', bad: 'For a good while there is something white going down the brook, and then round the bend.' },
  pay: pay(0.7, 0.6, { potion: 1 }),
};

// ── The Muster Fields: somebody is looking ──────────────────────────────────────

/** The front rank, two paces from man to man; and where the coach stops, from which one may look at them. */
const rankAt = (k: number, back = 0): P => { const m = place('muster_fields'), to = town('fairlode'), l = dist(m, to), dx = (to.x - m.x) / l, dz = (to.z - m.z) / l; const o = { x: m.x + dx * 70, z: m.z + dz * 70 }; return { x: o.x - dz * k * 2.6 - dx * back, z: o.z + dx * k * 2.6 - dz * back }; };
const RANK = 7, SLOUCH = 2.2;
const DRESS: Piece = {
  id: 'piece:dress', title: 'Dress by the Right', get at() { return rankAt(0); }, r: 46, hush: 60, everyMs: every, meant: meant(18), get stand() { return rankAt(0, -8); },
  begin(zone, run) {
    run.text = 'Corporal Tarrant is running up and down, and holding on to his hat';
    const c = freeNear(zone, rankAt(-RANK / 2 - 1.5)); extra(zone, run, 'folk_corporal', 'Corporal Tarrant\'s Lance Corporal', c.x, c.z, 0, 'corporal');
    const { x, z } = rankAt(0, -30), yaw = Math.atan2(x - rankAt(0).x, z - rankAt(0).z);
    for (let i = 0; i < RANK; i++) { const at = rankAt(i - (RANK - 1) / 2, i % 2 ? SLOUCH : -SLOUCH * 0.8), e = extra(zone, run, 'hedge_strawman', 'Private, Straw', at.x, at.z, yaw + (i % 3 - 1) * 0.9, 'man'); run.part.set(-100 - e.id, String(i)); }
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, corporal = extrasOf(zone, run, 'corporal')[0], men = extrasOf(zone, run, 'man'), people = crewOf(zone, run), { x, z } = rankAt(0, -30), yaw = Math.atan2(x - rankAt(0).x, z - rankAt(0).z);
    if (!corporal) return 'bad';
    const home = (e: NpcEntity): P => rankAt(Number(run.part.get(-100 - e.id)) - (RANK - 1) / 2), straight = (e: NpcEntity): boolean => dist(e.move, home(e)) < 0.3;
    if (run.step === 0) { if (age > 3200) { says(zone, corporal, 'There\'s a coach! There\'s a lady in it with a glass! Get them STRAIGHT!'); run.of = RANK; next(zone, run, 'Stand beside whoever is out of line, until he is back in it'); } return null; }
    if (run.step === 1) {
      // Beside him, he lets himself be put back. Nobody beside him, and one who was straight thinks of something else, now and then.
      for (const e of men) if (!straight(e) && people.some((p) => dist(p.move, e.move) < 2.1)) { if (stepTo(zone, e, home(e), 2.2)) says(zone, e, ['Hhh.', 'Hup.', 'Hhh, Corporal.'][e.id % 3]!); e.move.yaw = yaw; } else e.spd = 0;
      run.done = men.filter(straight).length;
      if (age > 12_000 && Number(run.part.get(-4) ?? 0) < Math.floor(age / 14_000)) { run.part.set(-4, String(Math.floor(age / 14_000))); const idle = men.filter((e) => straight(e) && !people.some((p) => dist(p.move, e.move) < 7))[0]; if (idle && run.done < RANK) { const h = home(idle); idle.move.x = h.x + Math.sin(yaw) * 1.6; idle.move.z = h.z + Math.cos(yaw) * 1.6; idle.move.yaw = yaw + 1.2; zone.grid.update(idle); calls(zone, 'dawnreach:tarrant', 'Third man! What are you LOOKING at?'); } }
      const p = people[0]; run.aim = null; if (p) { const to = men.filter((e) => !straight(e)).sort((a, b) => dist(a.move, p.move) - dist(b.move, p.move))[0]; if (to) run.aim = { x: to.move.x, z: to.move.z }; face(corporal, p.move); }
      const good = run.done === RANK;
      if (good || age > 62_000) { run.aim = null; run.part.set(-2, good || run.done >= RANK - 1 ? 'good' : 'bad'); says(zone, corporal, good ? 'She\'s got the glass up. Nobody breathe. Well, YOU nobody breathe.' : 'She\'s got the glass up. Stand in front of that one!'); next(zone, run, 'She is looking'); }
      return null;
    }
    if (run.step === 2 && age > 5000) { const good = run.part.get(-2) === 'good'; says(zone, corporal, good ? 'She waved! She WAVED at them! And I could swear that one of them, no. No.' : 'She\'s put it down. She\'s pulled the blind.'); next(zone, run); }
    return run.step === 3 && age > 4500 ? (run.part.get(-2) === 'good' ? 'good' : 'bad') : null;
  },
  end: { good: 'In the city it will be said tonight that they look splendid, and so patient.', bad: 'In the city it will be said tonight that one of them was lying down. It will be put down to the heat.' },
  pay: pay(0.7, 0.6, { potion: 1 }),
};

// ── Long Quern: keep it level ───────────────────────────────────────────────────

const potFrom = (): P => across(town('long_quern'), place('long_leave'), 118), potTo = (): P => across(town('long_quern'), place('long_leave'), 172);
const BOWLS = 10, SLOPS = 2100, SETTLES = 1300;
const LEVEL: Piece = {
  id: 'piece:level', title: 'Keep It Level', get at() { return across(town('long_quern'), place('long_leave'), 145); }, r: 48, hush: 60, everyMs: every, meant: meant(19), get stand() { return potFrom(); },
  begin(zone, run) {
    const at = freeNear(zone, potFrom()), to = freeNear(zone, potTo());
    extra(zone, run, 'soup_pot', 'A Pot, With the Lid Tied Down', at.x, at.z, 0, 'pot'); const w = freeNear(zone, { x: at.x + 1.8, z: at.z }); extra(zone, run, 'folk_farmwife', 'The Turning Stone\'s Cook', w.x, w.z, 0, 'cook');
    extra(zone, run, 'folk_trapper', 'A Man Who Is Not There', to.x, to.z, 0, 'man'); run.text = 'Somebody has put down a large pot in the middle of the way, and is rubbing her back';
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, pot = extrasOf(zone, run, 'pot')[0], cook = extrasOf(zone, run, 'cook')[0], man = extrasOf(zone, run, 'man')[0], people = crewOf(zone, run);
    if (!pot || !cook || !man) return 'bad';
    if (run.step === 0) { if (age > 3000) { says(zone, cook, 'It\'s my back. It only wants to go as far as those willows. I haven\'t told you that there\'s anybody in them.'); run.of = BOWLS; run.done = BOWLS; next(zone, run, 'Take the pot'); } return null; }
    if (run.step === 1) {
      run.aim = { x: pot.move.x, z: pot.move.z }; const by = nearestOf(people, pot.move);
      if (by && by.d < 1.7) { run.part.set(-1, String(by.p.id)); run.part.set(-2, '0'); says(zone, cook, 'A few steps, and then let it settle! It\'s full to the brim!'); next(zone, run, 'A few steps, and then stand until it has settled'); }
      return zone.now - run.began > 60_000 ? 'bad' : null;
    }
    if (run.step === 2) {
      const p = people.find((q) => q.id === Number(run.part.get(-1))); if (!p) return 'bad';
      // It goes along before him, and slops higher with every step; standing still, it calms down.
      pot.move.x = p.move.x + Math.sin(p.move.yaw) * 0.75; pot.move.z = p.move.z + Math.cos(p.move.yaw) * 0.75; pot.move.y = zone.collision.height(pot.move.x, pot.move.z) + 0.55; pot.move.grounded = false; pot.move.yaw = p.move.yaw; zone.grid.update(pot);
      const moving = p.spd > 0.6; let slop = Number(run.part.get(-2)) + (moving ? 100 : -100 * (SLOPS / SETTLES)); run.aim = { x: man.move.x, z: man.move.z };
      if (slop >= SLOPS) { slop = SLOPS * 0.45; run.done--; says(zone, run.done % 3 ? man : cook, ['That was a carrot!', 'That\'s mine you\'re walking on!', 'It\'s all right! We\'ll eat it off the grass!'][run.done % 3]!); }
      slop = Math.max(0, slop); run.part.set(-2, String(slop));
      run.text = slop > SLOPS * 0.6 ? 'It is slopping. Stand still' : moving ? 'A few steps, and then let it settle' : slop > 0 ? 'It is settling' : 'It is quite still. Go on';
      face(man, p.move);
      if (dist(p.move, man.move) < 2.4) { pot.move.y = zone.collision.height(pot.move.x, pot.move.z); pot.move.grounded = true; run.aim = null; const good = run.done >= 7; run.part.set(-3, good ? 'good' : 'bad'); says(zone, man, good ? `${run.done} bowls. That\'s with nobody having the bit from the bottom.` : 'It smells wonderful. All the way along.'); next(zone, run, 'He has lifted the lid'); return null; }
      if (run.done <= 0) { says(zone, cook, 'Well, that\'s the grass fed.'); return 'bad'; }
      return age > 100_000 ? 'bad' : null;
    }
    if (run.step === 3 && age > 3000) { says(zone, man, 'We\'re not here. You\'ve been very kind to nobody.'); next(zone, run); }
    return run.step === 4 && age > 4000 ? (run.part.get(-3) === 'good' ? 'good' : 'bad') : null;
  },
  end: { good: 'Somebody in the willows has begun to whistle. It is four notes, and one of them is wrong.', bad: 'The pot will come back tonight, washed. They have nothing against grass in it.' },
  pay: pay(0.7, 0.6, { 'dawnreach:victory_pie': 2 }),
};

// ── Dawnhold: a step ahead ──────────────────────────────────────────────────────

const WICKS = 6, LAMP_M = 9;
/** A straight stretch on the way to the old priory without a fence across it, with room for the two who are at the ends of the row. */
const rowOf = once(() => openGround('dawnreach', across(town('dawnhold'), place('cloister'), 262 + ((WICKS - 1) / 2) * LAMP_M), place('cloister'), (g) => Array.from({ length: 66 }, (_, i) => onGround(g, (Math.floor(i / 3) - 10.5) * 3, ((i % 3) - 1) * 3))));
const lampAt = (i: number): P => onGround(rowOf(), (i - (WICKS - 1) / 2) * LAMP_M), WICKS_AT = (): P => rowOf().mid;
const WICK: Piece = {
  id: 'piece:wicks', title: 'A Step Ahead', get at() { return WICKS_AT(); }, r: 46, hush: 60, everyMs: every, meant: meant(20), get stand() { return lampAt(-1); },
  begin(zone, run) {
    run.text = 'Six lamps stand along the way. A man with a taper has just lit the last of them';
    for (let i = 0; i < WICKS; i++) { const at = freeNear(zone, lampAt(i), 0.5, 5); run.part.set(-200 - extra(zone, run, 'grave_lamp', 'A Lamp Somebody Left Here', at.x, at.z, i, 'lamp').id, String(i)); }
    const a = freeNear(zone, lampAt(-1.4)), b = freeNear(zone, lampAt(WICKS + 1.6)); extra(zone, run, 'folk_smith', 'The Lamplighter\'s Boy', a.x, a.z, 0, 'boy'); extra(zone, run, 'folk_magister', 'Somebody With Beautiful Manners', b.x, b.z, 0, 'usher');
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, boy = extrasOf(zone, run, 'boy')[0], usher = extrasOf(zone, run, 'usher')[0], lamps = extrasOf(zone, run, 'lamp'), people = crewOf(zone, run), dark = (e: NpcEntity): boolean => e.state === 'dead';
    if (!boy || !usher) return 'bad';
    if (run.step === 0) { if (age > 3400) { says(zone, usher, 'Good evening. I hope one doesn\'t mind. It is only that they are so bright.'); run.of = WICKS; run.done = WICKS; next(zone, run, 'He is putting them out. Light them again. And he never pushes past anybody'); } return null; }
    if (run.step === 1) {
      // Whoever stands in his way is wished a good evening, and gone round only after that.
      const inWay = nearestOf(people, usher.move), polite = inWay && inWay.d < 2.6, held = Number(run.part.get(-5) ?? 0);
      const to = lamps.filter((e) => !dark(e)).sort((a, b) => dist(a.move, usher.move) - dist(b.move, usher.move))[0];
      if (polite && held < 5000) { face(usher, inWay.p.move); if (held === 0) says(zone, usher, ['After you.', 'No, I must insist. After you.', 'How kind. After you.'][Math.floor(age / 1000) % 3]!); run.part.set(-5, String(held + 100)); }
      else { if (!polite) run.part.set(-5, String(Math.max(0, held - 50))); if (to && stepTo(zone, usher, to.move, dist(usher.move, to.move) < 1.5 ? 0.8 : 2.7) || (to && dist(usher.move, to.move) < 1)) { to!.state = 'dead'; says(zone, usher, 'There. Isn\'t that restful?'); } }
      for (const e of lamps) if (dark(e) && people.some((p) => dist(p.move, e.move) < 1.8)) { e.state = 'idle'; says(zone, boy, ['That\'s it!', 'And that one!', 'She\'s caught!'][e.id % 3]!); }
      run.done = lamps.filter((e) => !dark(e)).length;
      const p = people[0]; run.aim = null; if (p) { const next_ = lamps.filter(dark).sort((a, b) => dist(a.move, p.move) - dist(b.move, p.move))[0]; run.aim = next_ ? { x: next_.move.x, z: next_.move.z } : { x: usher.move.x, z: usher.move.z }; }
      if (age > 48_000) { run.aim = null; const good = run.done >= 4; run.part.set(-2, good ? 'good' : 'bad'); says(zone, usher, good ? 'It has got quite dark round them. One can see it from here. How very unpleasant. Good night.' : 'There. Now nobody has to look at anything. Good night.'); next(zone, run, good ? `${run.done} of them are burning` : 'It is dark along the way'); }
      return null;
    }
    stepTo(zone, usher, across(WICKS_AT(), place('cloister'), 60), 2.6); if (run.step === 2 && age > 2600) { says(zone, boy, run.part.get(-2) === 'good' ? 'He said good NIGHT! He never says good night! He only ever says good evening!' : 'I\'ll do them again. I do them every night. He does them every night.'); next(zone, run); }
    return run.step === 3 && age > 4200 ? (run.part.get(-2) === 'good' ? 'good' : 'bad') : null;
  },
  end: { good: 'There is a row of lights along the way to the old priory. Somebody on the road has stopped, and is trying to remember something.', bad: 'He has left everything very tidy. It is hard to say what is missing.' },
  pay: pay(0.8, 0.8, { potion: 1 }),
};

// ── The north gate: somebody is knocking ────────────────────────────────────────

/** What each of them says who goes by, and what he says when somebody is standing there already. */
const PASSERS: readonly (readonly [body: string, name: string, by: string, stops: string])[] = [
  ['folk_farmwife', 'A Woman With Two Pails', 'That\'ll be the wind.', 'It isn\'t the wind, is it? I always say that it\'s the wind.'],
  ['folk_carter', 'A Man Pulling a Handcart', 'I didn\'t hear anything. Did you hear anything?', 'I heard it that night as well. I turned over.'],
  ['merchant', 'A Gentleman With a Stick', 'Somebody ought to see to that.', 'I had thought that somebody would.'],
];
const doorAt = (): P => across(town('dawnhold'), place('landings'), 236), roadBy = (k: number): P => { const o = doorAt(), t = town('dawnhold'), l = dist(o, t); return { x: o.x - ((o.z - t.z) / l) * k, z: o.z + ((o.x - t.x) / l) * k }; };
const KNOCK: Piece = {
  id: 'piece:onlywind', title: 'It Is Only the Wind', get at() { return doorAt(); }, r: 44, hush: 60, everyMs: every, meant: meant(20), get stand() { return across(doorAt(), town('dawnhold'), 13); },
  begin(zone, run) {
    run.text = 'There is a door here without a house. Somebody is standing in front of it with his hat in his hand';
    const d = freeNear(zone, doorAt()); extra(zone, run, 'carried_door', 'A Door', d.x, d.z, 0, 'door'); const m = freeNear(zone, { x: d.x + 1.1, z: d.z + 1.1 }, 0.4); const e = extra(zone, run, 'skeleton', 'Somebody With a Hole in His Hat', m.x, m.z, 0, 'man'); face(e, d);
  },
  tick(zone, run) {
    const age = zone.now - run.stepAt, man = extrasOf(zone, run, 'man')[0], door = extrasOf(zone, run, 'door')[0], people = crewOf(zone, run), near = (p: PlayerEntity): boolean => dist(p.move, man!.move) < 3.2;
    if (!man || !door) return 'bad';
    face(man, door.move);
    if (run.step === 0) { if (age > 3600) { says(zone, man, 'Knock. Knock. Knock.'); run.of = PASSERS.length; next(zone, run, 'Everybody walks past him. Go and stand beside him'); } return null; }
    if (run.step === 1) {
      run.aim = { x: man.move.x, z: man.move.z }; const walker = extrasOf(zone, run, 'walks')[0], stand = extrasOf(zone, run, 'stands'), k = Number(run.part.get(-1) ?? 0), beside = people.some((p) => near(p) && p.spd < 0.6);
      run.text = beside ? 'You are standing beside him. Stay' : 'Everybody walks past him. Go and stand beside him';
      if (!walker && age > 1500 + k * 1200) {
        if (k >= PASSERS.length) { run.aim = null; const good = run.done >= 2; run.part.set(-2, good ? 'good' : 'bad'); for (const e of stand) face(e, door.move); next(zone, run, good ? 'Now there are several of you' : 'He has put his hat on again'); return null; }
        const [body, name] = PASSERS[k]!, from = freeNear(zone, roadBy(k % 2 ? 24 : -24)); extra(zone, run, body, name, from.x, from.z, 0, 'walks'); run.part.set(-1, String(k + 1)); run.part.set(-6, ''); says(zone, man, 'Knock. Knock.'); return null;
      }
      if (walker) {
        const [, , by, stops] = PASSERS[k - 1]!, side = (k - 1) % 2 ? -24 : 24;
        if (dist(walker.move, man.move) < 5.5 && run.part.get(-6) === '') { run.part.set(-6, beside ? 'stops' : 'goes'); says(zone, walker, beside ? stops : by); if (beside) { run.done++; const s = freeNear(zone, { x: man.move.x + (run.done - 2) * 1.3, z: man.move.z + 1.6 }, 0.3, 4); run.part.set(-300, String(s.x)); run.part.set(-301, String(s.z)); } }
        if (run.part.get(-6) === 'stops') { if (stepTo(zone, walker, { x: Number(run.part.get(-300)), z: Number(run.part.get(-301)) }, 2.4)) { face(walker, door.move); run.part.set(walker.id, 'stands'); } }
        else if (stepTo(zone, walker, roadBy(side), 3.1)) leave(zone, run, walker);
      }
      for (const e of stand) face(e, door.move);
      return zone.now - run.began > 110_000 ? 'bad' : null;
    }
    const good = run.part.get(-2) === 'good', first = extrasOf(zone, run, 'stands')[0];
    if (run.step === 2 && age > 2400) { if (good && first) says(zone, first, 'It\'s open. It was open, you know. It only sticks a bit.'); else says(zone, man, 'I beg your pardon. I must have the wrong house.'); next(zone, run); return null; }
    if (run.step === 3 && age > 3600) { says(zone, man, good ? 'I have the honour to. Oh. Thank you. Is there a fire?' : 'I will try again tomorrow.'); next(zone, run); return null; }
    return run.step === 4 && age > 4800 ? (good ? 'good' : 'bad') : null;
  },
  end: { good: 'He has gone in. There is no house behind it, but he has gone in, and they have shut it after him, softly.', bad: 'He stands there every evening. Everybody here will tell you that it is the wind.' },
  pay: pay(0.7, 0.6, { potion: 1 }),
};

export const DAWNPLAY: readonly Piece[] = [BAG, DRESS, LEVEL, WICK, KNOCK];
