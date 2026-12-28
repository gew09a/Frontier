import { CONTINENT, SANDBOX, contRoadDistance, planOf, resolveCollisions, type ServerMsg, type TaleId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../../tests/bots/client.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { die } from '../src/sim/combat/death.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { castOf, extrasOf, runningPieces, startPiece, tryPiece, type Run } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';
import { DOWNSIDE } from '../src/world/realm/pieces/downside.ts';
import { RIVERSIDE } from '../src/world/realm/pieces/riverside.ts';
import { ROADSIDE } from '../src/world/realm/pieces/roadside.ts';
import { DAWNSIDE } from '../src/world/realm/pieces/dawnside.ts';
import { AMBERSIDE } from '../src/world/realm/pieces/amberside.ts';
import { FENSIDE } from '../src/world/realm/pieces/fenside.ts';
import { WOODSIDE } from '../src/world/realm/pieces/woodside.ts';
import { postAt, ramOf } from '../src/world/realm/pieces/tuesday.ts';
import { bootServer } from './helpers.ts';

type Scene = Extract<ServerMsg, { t: 'scene' }>;
const last = (s: SimPlayer): Scene | undefined => s.messages.filter((m): m is Scene => m.t === 'scene').at(-1);
installRealLand();
function called(name: string, level = 8): { a: Arena; s: SimPlayer; run: Run } {
  const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), fold = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square;
  // At level one nobody means them yet, and nothing begins by itself.
  s.p.god = true; teleportPlayer(a.zone, s.p, fold.x, fold.z + 4); a.run(1500);
  expect(runningPieces(a.zone)).toHaveLength(0);
  s.p.level = level;
  expect(tryPiece(a.zone, s.p, name)).toMatch(/begins/);
  return { a, s, run: runningPieces(a.zone).find((r) => r.piece.id === `piece:${name}`)! };
}
const put = (s: SimPlayer, a: Arena, x: number, z: number): void => { s.p.move.x = x; s.p.move.z = z; s.p.move.y = a.zone.collision.height(x, z); a.zone.grid.update(s.p); };

describe('the fourth milestone', () => {
  it('is stopped, pushed to Ilse, defended once more, and pays', () => {
    const { a, s, run } = called('fourth'), coins = s.p.inv.coins;
    const cart = () => extrasOf(a.zone, run, 'cart')[0]!, from = { x: cart().move.x, z: cart().move.z };
    a.run(9000);
    expect(Math.hypot(cart().move.x - from.x, cart().move.z - from.z), 'they draw it along').toBeGreaterThan(8);
    // One player: two of them, and none of them stronger than the player.
    expect(castOf(a.zone, run).map((e) => e.level)).toEqual([7, 7]);
    for (const e of castOf(a.zone, run)) die(a.zone, e, s.p.id);
    let second = 0;
    a.run(170_000, () => {
      if (!run.cast.size || run.step < 0) return true;
      const c = cart(); if (!c) return true;
      put(s, a, c.move.x + 1.6, c.move.z + 1);
      if (run.step === 2) for (const e of castOf(a.zone, run)) if (e.state !== 'dead' && Math.hypot(e.move.x - c.move.x, e.move.z - c.move.z) < 24) { second++; die(a.zone, e, s.p.id); }
      return false;
    });
    expect(second).toBe(2);
    expect(last(s)).toMatchObject({ title: 'The Fourth One', end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect(runningPieces(a.zone)).toHaveLength(0);
  }, 240_000);
  it('waits until whoever has just got off the coach can see, and has given Ilse the list', () => {
    const a = createArena(CONTINENT, 7, { start: 'continent' }), s = a.join('warrior'), { x, z } = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square;
    s.p.god = true; s.p.level = 10; teleportPlayer(a.zone, s.p, x, z + 4);
    a.run(9000); expect(runningPieces(a.zone)).toEqual([]);
    s.p.tales = { ...s.p.tales, active: [{ id: 'tale:nineteen' as TaleId, parts: [0] }] };
    a.run(20_000); expect(runningPieces(a.zone)).toEqual([]);
    s.p.tales = { ...s.p.tales, active: [] };
    a.run(3000); expect(runningPieces(a.zone).map((r) => r.piece.id)).toEqual(['piece:fourth']);
  }, 240_000);
  it('ends badly when nobody lifts a hand, and leaves nothing behind', () => {
    const { a, s } = called('fourth');
    a.run(285_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Fourth Milestone')).toEqual([]);
  }, 240_000);
});

describe('four dogs short', () => {
  it('goes in at the gate before somebody who walks behind the flock and sees to the wolves', () => {
    const { a, s, run } = called('drove', 9), h = planOf('hollowdown')!.places.get('hollowdown:high_fold')!.hub!, gate = [...h.gates].sort((p, q) => q.x + q.z - p.x - p.z)[0]!;
    let tick = 0, most = 0;
    a.run(262_000, () => {
      if (run.step < 0) return true;
      const flock = extrasOf(a.zone, run, 'out'), foes = castOf(a.zone, run).filter((e) => e.state !== 'dead' && run.part.get(e.id) === 'hunts');
      most = Math.max(most, run.done);
      for (const e of foes) if (flock.some((o) => Math.hypot(o.move.x - e.move.x, o.move.z - e.move.z) < 9)) die(a.zone, e, s.p.id);
      if (!flock.length) return false;
      // Behind whoever is furthest from the gate, at a walker's pace, now on the left and now on the right.
      const back = flock.reduce((b, e) => (Math.hypot(e.move.x - gate.x, e.move.z - gate.z) > Math.hypot(b.move.x - gate.x, b.move.z - gate.z) ? e : b)), dx = back.move.x - gate.x, dz = back.move.z - gate.z, d = Math.hypot(dx, dz) || 1, w = Math.sin(++tick / 60) * 3;
      const to = { x: back.move.x + (dx / d) * 5 - (dz / d) * w, z: back.move.z + (dz / d) * 5 + (dx / d) * w }, mx = to.x - s.p.move.x, mz = to.z - s.p.move.z, m = Math.hypot(mx, mz);
      if (m > 0.3) { const step = Math.min(m, 0.36); put(s, a, s.p.move.x + (mx / m) * step, s.p.move.z + (mz / m) * step); }
      return false;
    });
    expect(run.done, `${run.done} in, text ${run.text}`).toBeGreaterThanOrEqual(13);
    expect(last(s)).toMatchObject({ title: 'Four Dogs Short', end: 'good' });
  }, 240_000);
  it('graze where they are when nobody drives them', () => {
    const { a, run } = called('drove', 9);
    a.run(12_000);
    expect(run.done).toBeLessThan(3);
    expect(extrasOf(a.zone, run, 'out').length).toBeGreaterThan(16);
  }, 120_000);
});

describe('the prisoner of Wethercross', () => {
  it('can be caught by one person on foot, tears herself away twice, and walks back in by herself', () => {
    const { a, s, run } = called('goose'), coins = s.p.inv.coins, bird = () => extrasOf(a.zone, run)[0]!;
    let grabs = 0, before = 0, off = 0, was = { ...bird().move };
    a.run(170_000, () => {
      if (run.step < 0) return true;
      const e = bird(); if (!e) return true;
      // She never leaves the town, never jumps, and never runs through a wall.
      off = Math.max(off, Math.hypot(e.move.x - was.x, e.move.z - was.z)); was = { ...e.move };
      if (run.done > before) { before = run.done; grabs++; }
      const d = Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
      s.input.yaw = Math.atan2(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
      if (d > 1.1) s.walkTo(e.move.x, e.move.z); else s.halt();
      return false;
    });
    expect(grabs).toBe(3);
    expect(off).toBeLessThan(1.2);
    expect(last(s)).toMatchObject({ title: 'At Large', end: 'good' });
    expect(s.p.inv.coins).toBeGreaterThan(coins);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Prisoner')).toEqual([]);
  }, 240_000);
  it('is let go when nobody runs', () => {
    const { a, s } = called('goose');
    a.run(150_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'The Prisoner')).toEqual([]);
  }, 240_000);
});

describe('the man with one boot', () => {
  it('gets to Wethercross when somebody gets between them and him', () => {
    const { a, s, run } = called('hue', 9), man = () => extrasOf(a.zone, run)[0]!, from = { ...man().move };
    let struck = 0, held = false;
    a.run(210_000, () => {
      if (run.step < 0) return true;
      const m = man(); if (!m) return true;
      put(s, a, m.move.x + 1.4, m.move.z);
      held ||= run.text.startsWith('They have him');
      // Whoever lays hands on him gets something else to think about, and falls.
      for (const e of castOf(a.zone, run)) if (e.state !== 'dead' && Math.hypot(e.move.x - m.move.x, e.move.z - m.move.z) < 1.8) { struck++; die(a.zone, e, s.p.id); }
      return false;
    });
    expect(struck).toBeGreaterThanOrEqual(4);
    expect(held).toBe(true);
    expect(Math.hypot(s.p.move.x - from.x, s.p.move.z - from.z), 'he has come a long way').toBeGreaterThan(90);
    expect(last(s)).toMatchObject({ title: 'One Short', end: 'good' });
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man With One Boot')).toEqual([]);
  }, 240_000);
  it('is taken back when nobody does, and nobody is hit for standing aside', () => {
    const { a, s } = called('hue', 9);
    s.p.god = false; const hp = s.p.hp;
    a.run(150_000);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect(s.p.hp).toBeGreaterThanOrEqual(hp * 0.99);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man With One Boot')).toEqual([]);
  }, 240_000);
});

describe('since tuesday', () => {
  /** In front of the post, as he sees it; and out of the way as soon as he has made up his mind. */
  const play = (steps: boolean, from?: { x: number; z: number }): { s: SimPlayer; run: Run; a: Arena; slowed: number } => {
    const { a, s, run } = called('post', 9), at = postAt(a.zone); let slowed = 0;
    if (from) { const ram = extrasOf(a.zone, run, 'ram')[0]!; ram.move.x = from.x; ram.move.z = from.z; }
    put(s, a, at.x + 6, at.z);
    a.run(185_000, () => {
      if (run.step < 0) return true;
      if (s.p.auras.some((x) => x.id === 'brute_daze')) slowed++;
      const ram = extrasOf(a.zone, run, 'ram')[0], m = ramOf(run);
      if (!ram || !m || run.step !== 1) return false;
      const dx = ram.move.x - at.x, dz = ram.move.z - at.z, d = Math.hypot(dx, dz) || 1, aside = steps && (m.does === 'warns' || m.does === 'runs') ? 3 : 0;
      put(s, a, at.x + (dx / d) * 2.6 - (dz / d) * aside, at.z + (dz / d) * 2.6 + (dx / d) * aside);
      return false;
    });
    return { a, s, run, slowed };
  };
  it('is over when he has run into the post often enough, past somebody who steps aside', () => {
    const { a, s, slowed } = play(true);
    expect(last(s)).toMatchObject({ title: 'Since Tuesday', end: 'good' });
    expect(slowed).toBe(0);
    expect([...a.zone.npcs.values()].filter((e) => e.name === 'A Man Up a Post' || e.name === 'The Old Gentleman')).toEqual([]);
  }, 240_000);
  it('can be won from wherever he starts: he goes round a hurdle he has run into', () => {
    const { a } = called('post', 9), at = postAt(a.zone);
    const free = (p: { x: number; z: number }): boolean => { for (let k = 0; k <= 14; k++) { const x = p.x + (at.x - p.x) * (k / 18), z = p.z + (at.z - p.z) * (k / 18), q = resolveCollisions(a.zone.collision, x, z, 0.5); if (Math.hypot(q.x - x, q.z - z) > 0.2) return false; } return true; };
    // From one side in twenty-four he ran into the same thing until everybody had gone home.
    const shut = Array.from({ length: 48 }, (_, k) => (k / 48) * Math.PI * 2).map((w) => ({ x: at.x + Math.sin(w) * 9, z: at.z + Math.cos(w) * 9 })).find((p) => !free(p));
    if (shut) expect(last(play(true, shut).s)).toMatchObject({ title: 'Since Tuesday', end: 'good' });
  }, 240_000);
  it('does not get better for standing still, and nobody is hurt by it', () => {
    const { s, slowed } = play(false);
    expect(last(s)).toMatchObject({ end: 'bad' });
    expect(slowed).toBeGreaterThan(10);
    expect(s.p.hp).toBe(s.p.stats.maxHp);
  }, 240_000);
});

const HOLLOWDOWN_SAYS: Record<string, readonly [stays: string, goes: string]> = {
  'piece:ewe': ['Now I\'m going to run. Don\'t let on.', 'It\'s all right! She doesn\'t like him either!'], 'piece:tape': ['I\'ll have it back now. I said I\'d stand there.', 'No, no! It\'s only that my nose itches!'],
  'piece:men': ['They gave me this, for whoever\'s in charge. I should think that\'s you.', 'I\'ll put that the road was busy!'], 'piece:pew': ['HMMMMMMM.', 'Hm!'], 'piece:twenty': ['There\'s a day\'s pay in it. We\'re robbers, not cheats.', 'Nineteen and a BUSH, then!'],
  'piece:seven': ['Ten! I\'ve had TEN of them, all this time!', 'Sethera! No! I\'m awake! I was only resting them!'], 'piece:pairs': ['I\'ll put him with the brown one. It\'s nearly the same.', 'It\'s all right! You\'d have noticed, if it was yours!'],
  'piece:shift': ['They told me that it was a pig.', 'I\'ll go back down, then! It was only to look!'], 'piece:flour': ['If you do get them turning, would you do it quietly? I should like to be found at it.', 'It\'s sand! If anybody asks you, it\'s sand!'], 'piece:third': ['What do people do, of an evening?', 'I\'ll go on standing here, then! It\'s only habit!'],
  'piece:wether': ['I could take it off. But then who\'d they have?', 'Slowly! SLOWLY! Oh, now look!'], 'piece:hedge': ['You have the other half. It spoils the line.', 'Mind how you go, then! I mean, RUSTLE!'], 'piece:twopence': ['And if I come at night, and I\'m wet, you\'re to say you\'ve spent them.', 'I\'ll keep them in my shoe, then! Somebody\'s bound to look there!'],
  'piece:husband': ['Is it wicked, that I like him better? No. Don\'t say. This is his tobacco. He can\'t keep it lit.', 'It\'s nothing! I only wanted to ask somebody! He\'s no trouble!'], 'piece:dog': ['This was for the next time that they did. It\'s only cheese.', 'It\'s a VERY large dog! It\'s eaten Marjorie!'], 'piece:purple': ['So if you do see it, you needn\'t find it at once.', 'If you do see one, it\'s nobody\'s business!'],
  'piece:ticket': ['Well, I never. And nobody thought to say. What do I do with the ticket?', 'I\'ll keep you a seat!'], 'piece:verse': ['Would you stand behind me a moment? Then it\'ll look as though there were two of us.', 'Tell them I\'m coming! Tell them I\'ve got the candle!'],
};
const ELDERWOOD_SAYS: Record<string, readonly [stays: string, goes: string]> = {
  'piece:letter': ['There was this in it. It\'d only go back.', 'I\'ll put that you\'ve moved!'], 'piece:linen': ['Put this on it, then. So that it doesn\'t smell of anything.', 'They\'ll find you! They\'re very good like that!'],
  'piece:tick': ['There is a small sum for taking part. Kindly do not mention it.', 'Not at all! Thank you!'], 'piece:arrears': ['Tk, tk, tk, tk.', 'Tk! Tk! Tk!'], 'piece:door': ['There. That\'s all I wanted. One does miss it.', 'I\'ll say you called!'],
  'piece:blink': ['He\'s nearer, isn\'t he. No. Don\'t tell me.', 'Not BOTH of us! Somebody has to look!'], 'piece:beech': ['Drink this, if it gets near. I\'d sooner it had time to root.', 'Birch, then! They never hold still, either!'],
  'piece:spoon': ['You have this. I took it off somebody who won\'t want it back.', 'They can have my shoe, then! It\'s only the left!'], 'piece:hammer': ['You can have the nail that\'s over. It\'s lucky. Nobody\'s used it.', 'I\'ll put it on upside down, then! He won\'t mind!'],
  'piece:barrel': ['What\'s the name? No, don\'t. I\'ll put Smith. We\'re all Smith.', 'It\'ll roll back by itself! That counts twice!'], 'piece:dull': ['There. It\'s gone up. You were very dull. I\'m obliged to you.', 'Don\'t SMILE, whatever you do! They can see teeth!'],
  'piece:cough': ['Have a pastille. They send them by the crate. It\'s good work, if you\'ve the chest for it.', 'Kindly don\'t mention it! That\'s in the contract as well!'], 'piece:jar': ['You\'ve a drop on your thumb. No, keep it. I\'ve got till half past five.', 'It was only the one Tuesday! You\'ve missed it!'],
  'piece:echo': ['I\'ll ask it something easy next. You have this. I\'d brought it for the waiting.', 'It\'ll tell you as well! You\'ve only to wait till Thursday!'], 'piece:jury': ['No. I\'ll stand. You have my sandwiches. It doesn\'t seem right, to chew.', 'I\'ll put you down as undecided, then!'],
  'piece:beetroot': ['She always said that I couldn\'t fool a hen. Here. I\'d brought it for her, and it won\'t keep.', 'It\'s the LEFT leg! I keep forgetting which!'], 'piece:rope': ['We\'ll let him have it. It was a good rope. You take this, I\'d brought it to trade with.', 'I\'ll tie it to a tree, then! They\'ve more sense!'],
  'piece:axe': ['No, I\'ll go along with it. You have my dinner. It doesn\'t stop for dinner.', 'Not THAT way! That\'s where it lives!'], 'piece:hide': ['You have his apple. I was keeping it for him, but it\'s going soft.', 'If you see him, don\'t TELL me! That\'s cheating!'],
  'piece:please': ['I\'ll wait. You have my dinner. It doesn\'t seem right, to eat in front of it.', 'If it says yes, SHOUT!'], 'piece:it_hums': ['You have the oil. I shan\'t fill it again. I\'d like it to go out at home.', 'It\'s gone quite BRIGHT! Do you live near here?'], 'piece:name_sewn_in': ['You take it. It\'s clean. I\'ve boiled it three times, and one can still read it.', 'If you\'re hurt, don\'t SAY so! Not out loud!'],
  'piece:sorry': ['That\'s the wage from that week. I\'ve never known what to buy with it.', 'Mind that one! I haven\'t got to that one yet!'],
};
const SALLOWFEN_SAYS: Record<string, readonly [stays: string, goes: string]> = {
  'piece:name': ['Bootlace Cauldron. That\'s pretty, that is.', 'It\'ll have to be Puddle, then! That\'s YOUR fault!'], 'piece:chair': ['Here. The wife gave me that for Wednesday.', 'No, you\'re right! I\'d only have had to ask you for it back!'],
  'piece:acre': ['Nobody ever has. Thank you. One almost believes it oneself.', 'Through the WALL! Well! One can have that moved!'], 'piece:boards': ['Rub that on your knees, when they start to go cold.', 'That\'s it! That\'s the way! As if you owed it money!'],
  'piece:toes': ['There\'s mud on your knee. No, leave it. That\'s how they\'ll know you.', 'Not yet, then! I\'ll leave the line empty!'], 'piece:face': ['You have this. I shan\'t want it with that face.', 'Now you\'ve made me LAUGH! Now I can start again!'], 'piece:nearly': ['Which way is it? No, don\'t tell me. Point.', 'As late as THAT? Then she\'ll have eaten without me!'],
  'piece:ears': ['That\'s eleven now who\'d know him if he came by. That\'s nearly a street.', 'He\'s taller than that! I ran out of paper!'],
  'piece:map': ['I\'ll put you in. "Person, standing." That\'s the third dry bit this year.', 'That way\'s not ON it! Nobody\'s ever been THAT way!'],
  'piece:string': ['Here. He\'d want you to have half of it.', 'If you trip over anything, pull TWICE!'],
  'piece:piano': ['No, but that\'s closer than the priest.', 'If you hear it, WRITE IT DOWN!'],
  'piece:ham': ['I\'ve never told anybody that.', 'You haven\'t seen me! I haven\'t come yet!'],
  'piece:draw': ['You\'re doing it wrong. You\'re meant to say it\'s only luck.', 'You HAVE to! If nobody pulls, it\'s ME!'],
  'piece:glove': ['That would be me. Thank you. I will go and find it.', 'It does not matter. I can ask somebody dry.'],
  'piece:spoons': ['Right. I\'m going in there, and I\'m going to be ever so loud.', 'I\'ll say you\'d have come WITH me!'],
  'piece:loaf': ['You can have the other loaf. That one hasn\'t got a hole in.', 'If it stops by YOU, you\'ve got to shout!'],
  'piece:cow': ['You have the milk money. I shan\'t say what for.', 'Walk ROUND her!'],
  'piece:eleven': ['Here. That\'s his penny, then. Somebody\'s got to have it.', 'Then it\'s twelve! Now I\'ve got to do it all again!'],
  'piece:backwards': ['You\'d better have an egg. I can hear that you\'re thin.', 'You\'re looking at it! Don\'t LOOK at it!'],
  'piece:oar': ['Have that. I was going to buy a second one, and then where would we be?', 'If he asks, I\'ve got BOTH!'],
  'piece:tilltea': ['See? You can have half my apple. A post doesn\'t eat.', 'You didn\'t say good morning! You\'re meant to say good morning to them!'],
  'piece:saw': ['Have that. It\'s off the good leg.', 'Well, it IS a bit to the left! I can see that myself!'],
  'piece:pleasure': ['There. That\'s his hat. No. No, he\'s under it. He\'s under it!', 'If he asks you, there\'s HAM! Tell him there\'s ham!'],
  'piece:words': ['Keep it somewhere dry. No charge. They send me people, after.', 'It\'s mostly "Oh", you know! If one leaves it! It\'s mostly "OH"!'],
  'piece:fainting': ['Take the threepence. TAKE it. Oh, the poor thing!', 'THAT\'S not sad! That\'s only rude!'],
  'piece:steeple': ['Don\'t tap twice.', 'You\'re over the VESTRY! Wipe your feet!'],
  'piece:bucket': ['Mum said, if anybody helps, they\'re to have this.', 'Then I\'ll do it by MYSELF!'],
  'piece:small': ['I\'ll keep them shut a bit longer. It might not have noticed.', 'Don\'t make a WIND!'],
};
const DAWNREACH_SAYS: Record<string, readonly [stays: string, goes: string]> = {
  'piece:aloud': ['Fold it up again for me. Where it goes. And you\'ve not said anything, have you? No.', 'It\'s all right! I\'ll just look at it till Friday!'],
  'piece:noon': ['You can have one of these. They\'re for the throat. I don\'t think that it\'s my throat.', 'It DOES hold, doesn\'t it?'],
  'piece:onion': ['Here, you have it. I\'d got an onion all along.', 'Never mind! I\'ll wait for the victory! It can\'t be long!'],
  'piece:left': ['It goes so much further.', 'Left. Left. Left.'],
  'piece:nine': ['I\'ve gone off these. Here, that was for my dinner. I\'m not hungry.', 'He\'ll not be back for them, you know!'],
  'piece:clara': ['Would you hold this? I think that I\'m late for something.', 'It can\'t have been anything important!'],
  'piece:trace': ['Here. That\'s the reward. I don\'t think I ought to be the one who has it.', 'If you do see him, tell him that I went LEFT!'],
  'piece:laughs': ['You have my bread. I can\'t eat and carry.', 'You\'re making a WIND!'],
  'piece:poplars': ['Have a cutting. Put it in front of something.', 'You want to see it in five years! You won\'t see a thing!'],
  'piece:heel': ['You take these. I\'d like to think of them on somebody.', 'I\'ll do you a ten!'],
  'piece:chin': ['You have this. I do gravy boats now.', 'I\'d only the chin still to do! ONLY THE CHIN!'],
  'piece:queue': ['Here, I\'ve had this in my pocket since the one for candles. One doesn\'t like to come away with nothing.', 'It\'s MOVING! Keep together!'],
  'piece:skin': ['You have this, it was in the drum. There\'s all sorts gets in, now.', 'This one\'s the RETREAT! It\'s much faster!'],
  'piece:medal': ['You have one. You\'re conspicuous.', 'You\'re not one of them, are you? No. No.'],
  'piece:spade': ['I shan\'t say anything. I\'ve put a bench.', 'No hurry! There\'s NO hurry!'],
  'piece:sweeps': ['You\'ve been standing on the one spot, so that it stays clean. That\'s nice. Nobody\'s thought of that.', 'On the EDGE! Walk on the edge!'],
  'piece:excellent': ['You have the other chalk. When I know them all, he\'ll have nothing left to hide behind.', 'Has it got TWO Ls?'],
  'piece:coat': ['That\'s far enough. He\'s not got his boots on.', 'He\'d have lifted his HAT to you!'],
  'piece:gazette': ['You have that one. I don\'t like carrying it.', 'The line HOLDS! On Tuesday as WELL!'],
  'piece:sizes': ['You\'ve a good back. Go home with it.', 'I\'ll put you down as a FORTY!'],
  'piece:kettle': ['That\'s it. That\'s all of it, isn\'t it? She\'ll look at me, and I shan\'t have to say the rest.', 'You\'re right! It\'ll keep till tomorrow!'],
  'piece:twice': ['I\'ll do it again tomorrow. Slower.', 'THREE short! And nobody looked UP!'],
};
const AMBERVELDT_SAYS: Record<string, readonly [stays: string, goes: string]> = {
  'piece:anythingwarm': ['And that\'s for the inconvenience. Everybody gets it. It\'s only ever been the cow.', 'You\'re SMOKING! No! That\'s DUST! Carry on!'],
  'piece:bythestone': ['I pay a deposit on anything over five. If you go up in the spring, you\'ll come to me first?', 'THREE, from the back! It\'s how you WALK!'],
  'piece:coldcandles': ['You keep that. I\'ve had it nineteen years, and it\'s not gone down at all.', 'You\'ll be SORRY when it\'s dark! Everybody\'s sorry THEN!'],
  'piece:itsasleep': ['You\'ve got a nice face when it\'s lit. Here, that\'s my dinner. I couldn\'t eat it now.', 'It\'s only a POTATO! It\'s a hot POTATO!'],
  'piece:afteryou': ['Well, it\'s been a pleasure. I got to the front, didn\'t I? You\'re what it was. Here.', 'You\'ve moved UP! Wait! I\'m COMING!'],
  'piece:fourtwelve': ['Thank you. She says that you\'ve warm hands. That\'s for you, it\'s from my pocket.', 'You\'re not even IN it! You\'ve no NUMBER!'],
  'piece:hersister': ['I\'ve knitted it something. It won\'t get it, it\'s never the same arm. You have it.', 'And they\'ve all got the same HAT!'],
  'piece:heavypockets': ['I\'ll go and ask. I\'ll stand at the back, and I\'ll ask. You have that, it was for the drink after.', 'Don\'t tell them you SAW me! They\'d only wait!'],
  'piece:aftergoat': ['I can\'t send the pay home from here. You take that. When I\'m at the front I\'ll not want for anything.', 'If they ask at the CAMP, I\'m still taking it!'],
  'piece:gravy': ['He says that\'s for you. It was his. He\'s only had the one side of it.', 'He says it\'s the LEFT one!'],
  'piece:lostaperson': ['(He straightens up. Far off somebody is whistling, two notes, over and over.)', '(He stamps, once.)'],
  'piece:notanymore': ['I had this for the office. I never found out what it opens. You try.', 'You needn\'t stand ASIDE! I only do it from HABIT!'],
  'piece:seenthelake': ['I\'ve brought too much for the two of us. Take that. She\'d only say that I hadn\'t offered.', 'That was somebody in a HURRY, Mother! You\'d not have liked them!'],
  'piece:sincedrywell': ['Hungry! That\'s all it is! Take that, with my compliments. I feel ten years younger.', 'It\'s the WALK, isn\'t it! You can SAY!'],
  'piece:youhadapie': ['There. Now I can think of something else. That was in the grass beside it.', 'It will be with ME! Whenever you LIKE!'],
  'piece:ahatwentby': ['No, it isn\'t yours. It only fits. Take the band, it\'s come off. Whoever it is won\'t mind.', 'You\'ve got a HEAD like it! That\'s all I\'m SAYING!'],
  'piece:understoodit': ['Oh, my sides, and I have four. If you should meet him, tell him that it was good. And give him that. No, keep it, he will be dead.', 'It is not a DOOR! It is a JAR!'],
  'piece:thelark': ['You may give them that. No. A little one. You see? He is the rude one. Now you have some, too.', 'She has said something about your BOOTS!'],
  'piece:hedoesntknow': ['That\'s lovely. You\'ve spelt him wrong, but he\'ll like that. Have some of the icing, it\'s cold.', 'You\'ve not SEEN me! And it isn\'t BUNTING!'],
  'piece:somethinghot': ['You\'re a good soul. Have my cold ham, I\'ve gone off it. I\'ve gone off it since this morning.', 'Which way was it to HAYSEND? It can\'t wait! It gets COLD!'],
};
/** What one has to have heard of already for some of them. */
const HEARD = ['by_your_leave', 'fallen_twice', 'black_and_poor', 'to_rootholm', 'one_legged', 'bridge_graft', 'notice', 'signed', 'asked_late', 'eleven_short'].map((x) => `tale:elderwood:${x}` as TaleId);

describe.each([['Hollowdown', 'hollowdown', [...ROADSIDE, ...RIVERSIDE, ...DOWNSIDE], HOLLOWDOWN_SAYS, 11, []], ['the Elderwood', 'elderwood', WOODSIDE, ELDERWOOD_SAYS, 17, HEARD], ['the Sallowfen', 'sallowfen', FENSIDE, SALLOWFEN_SAYS, 17, []], ['Dawnreach', 'dawnreach', DAWNSIDE, DAWNREACH_SAYS, 23, []], ['the Amberveldt', 'amberveldt', AMBERSIDE, AMBERVELDT_SAYS, 31, []]] as const)('those one meets on the ways of %s', (_name, region, SIDE, LAST, meantAt, heard) => {
  function out(id: string, level: number = meantAt): { a: Arena; s: SimPlayer; at: { x: number; z: number }; said: () => string[]; end: () => Scene | undefined; run: () => Run | undefined } {
    const piece = SIDE.find((m) => m.id === id)!, a = createArena(CONTINENT, 5, { start: 'continent' }), s = a.join('warrior'), lines: string[] = [];
    s.p.god = true; s.p.level = level; s.p.tales = { active: [], done: [...heard] }; teleportPlayer(a.zone, s.p, piece.at.x, piece.at.z);
    return { a, s, at: piece.at, run: () => runningPieces(a.zone).find((r) => r.piece.id === id), end: () => s.messages.filter((m): m is Scene => m.t === 'scene' && m.tale === id && !!m.end).at(-1), said: () => { for (const e of a.log) if (e.e === 'say' && !lines.includes(e.text)) lines.push(e.text); return lines; } };
  }
  it('are on the way from one place to the next, each on its own, and none of them in a town', () => {
    const hubs = [...planOf(region)!.places.values()].flatMap((p) => (p.hub ? [p.hub.square] : []));
    expect(SIDE.map((m) => m.id).sort()).toEqual(Object.keys(LAST).sort());
    for (const m of SIDE) { if (m.id === 'piece:ewe') expect(contRoadDistance(m.at.x, m.at.z), m.id).toBeLessThan(6); if (m.id === 'piece:men') expect(Math.min(...planOf('hollowdown')!.lanes.flat().map((q) => Math.hypot(q.x - m.at.x, q.z - m.at.z))), 'on the cart track').toBeLessThan(5); for (const h of hubs) expect(Math.hypot(h.x - m.at.x, h.z - m.at.z), m.id).toBeGreaterThan(m.r * 1.5); for (const o of REALM_PIECES) if (o !== m) expect(Math.hypot(o.at.x - m.at.x, o.at.z - m.at.z), `${m.id} and ${o.id}`).toBeGreaterThan(m.r + o.r); }
  });
  it('stand where nothing bites, whichever of his haunts somebody with a name is at just now', () => {
    const bites = planOf(region)!.spawns.filter((b) => !b.mild).flatMap((b) => [{ x: b.x, z: b.z, who: b.enemy }, ...(b.haunts ?? []).map((h) => ({ x: h.x, z: h.z, who: b.enemy }))]);
    for (const m of SIDE) { const near = bites.map((b) => ({ d: Math.hypot(b.x - m.at.x, b.z - m.at.z), who: b.who })).sort((x, y) => x.d - y.d)[0]!; expect(near.d, `${m.id}: ${near.who}`).toBeGreaterThan(15); }
  });
  it('come to whoever stands still and say it all, or have an answer for whoever walks on; and nothing stays behind', () => {
    for (const [id, [stays, goes]] of Object.entries(LAST)) for (const walks of [false, true]) {
      const o = out(id), coins = o.s.p.inv.coins, cast = new Set<number>(); let n = 0;
      o.a.run(100_000, () => { o.said(); const r = o.run(); for (const c of r?.cast ?? []) cast.add(c); const e = r && extrasOf(o.a.zone, r)[0]; if (walks && r?.step === 2 && e && Math.hypot(e.move.x - o.s.p.move.x, e.move.z - o.s.p.move.z) < 5) teleportPlayer(o.a.zone, o.s.p, o.at.x + (++n % 2 ? 15 : 0), o.at.z); return o.end() !== undefined; });
      expect(o.end(), id).toMatchObject({ end: 'good' }); expect(o.said(), id).toContain(walks ? goes : stays); expect(o.said(), id).not.toContain(walks ? stays : goes);
      expect(o.s.p.inv.coins, id).toBeGreaterThan(coins); o.a.run(3000); expect(o.run(), id).toBeUndefined(); expect(cast.size, id).toBeGreaterThan(0); expect([...cast].filter((c) => o.a.zone.npcs.has(c)), id).toEqual([]);
    }
  }, 240_000);
  it('get to one wherever on the road one is', () => {
    for (const m of SIDE) { const o = out(m.id, 5); let late = 0;
      for (let k = 0; k < 8; k++) { const a = k * 2.4, r = (k / 8) * m.r * 0.6, p = resolveCollisions(o.a.zone.collision, m.at.x + Math.sin(a) * r, m.at.z + Math.cos(a) * r, 0.5); teleportPlayer(o.a.zone, o.s.p, p.x, p.z); o.a.run(200); const run = startPiece(o.a.zone, m); for (let i = 0; i < 80 && run.step === 0; i++) o.a.run(200); /* Out there something may be at one's throat: then he waits. */ if (run.step !== 1 && run.step !== 2 && !o.s.p.self.combat) late++; o.a.run(160_000, () => run.step < 0); }
      expect(late, `${m.id}: did not get there`).toBeLessThanOrEqual(1);
    }
  }, 480_000);
  it('leave alone whoever is not meant', () => { for (const l of meantAt > 24 ? [16, 40] : [5, 26]) for (const m of SIDE) { const o = out(m.id, l); o.a.run(3000); expect(o.run(), `${m.id} at ${l}`).toBeUndefined(); } }, 240_000);
});

describe('over a real connection', () => {
  // The simulation alone does not show it: what comes along has to be told to somebody, too.
  it.each([['fourth', 'stone_cart', 1], ['goose', 'goose', 1], ['hue', 'folk_miner', 1], ['drove', 'sheep', 6], ['post', 'ram', 1]] as const)('%s is seen by whoever is there, and throws nobody out', async (name, body, n) => {
    const s = await bootServer({ zones: [SANDBOX, CONTINENT], startZone: 'continent', devCommands: true });
    try {
      const b = await createBot({ url: s.url, joinTimeoutMs: 60_000 }), before = new Set(b.entities.keys());
      b.send({ t: 'dev', cmd: { k: 'god', on: true } });
      b.send({ t: 'dev', cmd: { k: 'event', name } });
      // The cart is half a minute away from the milestone: a few steps towards it.
      const { at } = REALM_PIECES.find((q) => q.id === `piece:${name}`)!; if (name === 'fourth') b.send({ t: 'dev', cmd: { k: 'teleport', x: at.x, z: at.z } });
      await b.waitFor(`somebody of the ${name}`, () => [...b.entities.values()].filter((e) => !before.has(e.id) && e.d === body).length >= n, 90_000);
      // What one is told is what one sees: a man up a post is up a post, not in it.
      if (name === 'post') { const man = [...b.entities.values()].find((e) => e.n === 'A Man Up a Post'); expect(man?.h).toBeGreaterThan(1.5); }
      expect(b.closed).toBeNull();
      await b.close();
    } finally { await s.close(); }
  }, 200_000);
});
