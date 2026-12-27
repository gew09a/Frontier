import { PLACES, taleXp, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Meeting, type P } from '../../vale/meeting.ts';
import { says, type Piece } from '../../vale/pieces.ts';
import { DEEPWOOD } from './deepwood.ts';
import { across, carries, passing } from './passing.ts';
import { squareOf, wayFrom } from './road.ts';

/**
 * Who one meets between the villages of the Elderwood, told like those of Hollowdown (roadside.ts). It is a wood in which
 * somebody has been taking without asking, and all of them have had something to do with it. None of them thinks it strange.
 */
const meeting = (d: Omit<Meeting, 'at' | 'r'>, at: () => P): Piece => told({ ...d, get at() { return at(); }, r: 70 } as Meeting, (level) => taleXp(Math.min(level, 20)));
const here = (p: PlayerEntity): boolean => p.level >= 13 && p.level <= 23;
const did = (p: PlayerEntity, ...ids: readonly string[]): boolean => ids.some((id) => p.tales.done.includes(`tale:elderwood:${id}`) || p.tales.active.some((t) => t.id === `tale:elderwood:${id}`));
const wood = (hub: string): P => squareOf('elderwood', hub);

// ── From Five Nights down to the Burning Ground ─────────────────────────────────

/** The post cart was under Old Stagger on Thursday. The post was not. */
const LETTER: Piece = meeting({
  roams: true, id: 'letter', title: 'Not at Home', body: 'folk_carter', name: 'A Postman Without a Cart', comes: 'A man with a sack on each shoulder is trying to catch up with you',
  meant: here,
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Ho! Are you Lisle? Lisle of the Low Elm?', 3000], ['The cart\'s under a tree. The horse went home. I\'ve still got the post.', 3800], ['I\'ve brought him one a week for two years, and he\'s never in.', 3400]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'I\'ll put that you\'ve moved!'); run.last = 'He is writing "moved" on it.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'He is opening it') : null;
      case 3: look(e, p.move); if (speak(m, [['You\'ll do. I only want somebody to have HAD it.', 3200], ['"Are you eating. It has rained. The dog asks after you."', 3800], ['That\'s all. It\'s always that. I read them, so that they\'ve been read.', 3800], ['There was this in it. It\'d only go back.', 2800]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'You have been written to. It has rained there, too.', bad: 'Behind you somebody is calling a name into the wood, and waiting.' },
  share: 0.3, coins: 20, goods: { stew: 1 },
}, () => across(wood('five_nights'), PLACES['elderwood:burning_ground' as PlaceId], 152));

// ── From Thornglade over to the Ringed Acre ─────────────────────────────────────

/** Silkfall, long before one is sent there: somebody they have let go. */
const LINEN: Piece = meeting({
  roams: true, id: 'linen', title: 'Much Better, Thank You', body: 'folk_smith', name: 'A Man With a Clean Thumb', comes: 'Somebody is walking towards you, very upright. One of his thumbs is wrapped up in white',
  meant: (p) => here(p) && did(p, 'bridge_graft', 'eleven_short', 'to_rootholm'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['I feel much better, thank you.', 2800], ['They had me for a fortnight. I\'d only cut my thumb.', 3200], ['It\'s very clean up there. One hangs quite still, and somebody hums.', 3800]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'They\'ll find you! They\'re very good like that!'); run.last = 'He is holding his thumb up to the light.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'He has seen the cut on your hand') : null;
      case 3: look(e, p.move); if (speak(m, [['Oh. You want to have that looked at.', 3000], ['I could show you where. No? It\'s no trouble. They\'d come to YOU.', 3800], ['Put this on it, then. So that it doesn\'t smell of anything.', 3400]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'You have a salve, and you have looked up into the branches twice.', bad: 'He feels much better, and is saying so to a tree.' },
  share: 0.3, coins: 6, goods: { potion: 2 },
}, () => { const a = wood('thornglade'), b = PLACES['elderwood:ringed_acre' as PlaceId], k = 175 / Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; });

/** The Company is polite. It would like to have that in writing. */
const TICK: Piece = meeting({
  roams: true, id: 'tick', title: 'Kindly Tick One', body: 'folk_magister', name: 'A Gentleman From the Company', comes: 'Somebody with a board and a pencil is picking his way towards you',
  meant: (p) => here(p) && did(p, 'fallen_twice', 'oak_tongue', 'old_stagger'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['The Fairlight Company thanks you for your patience.', 3000], ['Have you been inconvenienced by the felling? One, not at all. Two, hardly.', 4200], ['There is no three.', 2000]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'Not at all! Thank you!'); run.last = 'He has ticked it for you.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'A long way off something comes down') : null;
      case 3: look(e, p.move); if (speak(m, [['That was the wind.', 2600], ['We are to say that it was the wind.', 2800], ['Hardly, then? You have a very honest face. It does me good when they say hardly.', 4200], ['There is a small sum for taking part. Kindly do not mention it.', 3200]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'In the opinion of those asked, it was hardly.', bad: 'In the opinion of those asked, it was not at all.' },
  share: 0.3, coins: 34,
}, () => { const a = wood('thornglade'), b = PLACES['elderwood:windfalls' as PlaceId]; return wayFrom('elderwood', a, { x: b.x, z: b.z }, 170); });

// ── From Thornglade to Five Nights ──────────────────────────────────────────────

/** One of those to whom rent is due. They do not speak, they collect. */
const ARREARS: Piece = meeting({
  roams: true, id: 'arrears', title: 'In Arrears', body: 'osier', name: 'Something With a Light in It', comes: 'Something made of twigs has stepped out of the fern, and is keeping up',
  meant: (p) => here(p) && did(p, 'black_and_poor', 'to_rootholm'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Tk.', 1800], ['Tk. Tk.', 2000]])) return on(m, 2, 'It is counting your buttons. Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'Tk! Tk! Tk!'); run.last = 'It has written that down.'; return on(m, 4); }
        return p.spd < 0.5 && age > 4000 ? on(m, 3, 'It has taken one of them. The second from the top') : null;
      case 3: look(e, p.move); if (speak(m, [['Tk.', 3200], ['Tk, tk, tk, tk.', 3600]])) return on(m, 5, 'It is writing you a receipt'); return null;
      case 5: look(e, p.move); return age > 3800 ? on(m, 4) : null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'You are one button short. You have a receipt for it, and change.', bad: 'There is another twig in your hood. This one has a number on it.' },
  share: 0.35, coins: 9,
}, () => wayFrom('elderwood', wood('thornglade'), wood('five_nights'), 215));

// ── From Five Nights on ─────────────────────────────────────────────────────────

/** The ridge beam is its arm. Sooner or later it wants that back, and takes the house along. */
const DOOR: Piece = meeting({
  roams: true, id: 'door', title: 'Mind the Step', body: 'folk_farmwife', name: 'A Woman Carrying a Door', beside: (zone, run, e) => carries(zone, run, e, run.step === 3 ? { body: 'carried_door', ahead: 0.7 } : { body: 'carried_door', ahead: -0.42, up: 0.12 }), comes: 'A woman is coming along the way with a front door on her back',
  meant: (p) => here(p) && did(p, 'to_rootholm'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['It\'s only the door. The rest of it got up on Monday, and went.', 3600], ['I was in the garden. It\'s the one day in the year I weed.', 3400], ['Would you stand there? No. On the outside.', 2800]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'I\'ll say you called!'); run.last = 'She has leant it against a tree. It is not one that she knows.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'She has put the door up between you') : null;
      case 3: look(e, p.move); if (speak(m, [['Now you knock.', 2400], ['Who is it?', 2400], ['Oh! It\'s YOU. Come in, come in. Mind the step.', 3400], ['There. That\'s all I wanted. One does miss it.', 3200]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'You have been inside. It was nice. There was a draught.', bad: 'Behind you somebody is knocking, and nobody is in.' },
  share: 0.3, coins: 14, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('five_nights'), wood('rootholm'), 350));

/** The Host has been told to hold the wood. Nobody has told the wood. */
const BLINK: Piece = meeting({
  roams: true, id: 'blink', title: 'While I Blink', body: 'host_levy', name: 'A Levyman Walking Backwards', comes: 'A soldier of the Host is coming along the way, the wrong way round',
  meant: (p) => here(p) && p.level >= 14 && did(p, 'fallen_twice'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Don\'t turn round! I\'ve got this side.', 2800], ['They don\'t do it while you look at them. On Sunday we were eleven.', 3800], ['Could you take the big one? Only while I blink.', 3000]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'Not BOTH of us! Somebody has to look!'); run.last = 'He is looking at all of them, one after the other, very quickly.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'You are looking at a tree') : null;
      case 3: look(e, p.move); if (speak(m, [['Have you got him? Have you GOT him?', 2800], ['Oh, that\'s good. Oh, that\'s lovely. One more.', 3200], ['Right. I\'ve got him again. Did he do anything?', 3200], ['He\'s nearer, isn\'t he. No. Don\'t tell me.', 3200]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'He has blinked twice. That has to last him until tomorrow.', bad: 'There are a great many trees.' },
  share: 0.35, coins: 12, goods: { might: 1 },
}, () => { const { x, z } = PLACES['elderwood:greenfall' as PlaceId]; return { x: x - 86, z: z - 190 }; });

// ── From Rootholm out to the Leaffall ───────────────────────────────────────────

/** In Rootholm one is planted under a tree. It is well to have chosen it. */
const BEECH: Piece = meeting({
  roams: true, id: 'beech', title: 'About a Beech', body: 'folk_farmer', name: 'A Man With a Young Tree', comes: 'A man with a small tree under his arm is looking you up and down',
  meant: (p) => here(p) && did(p, 'notice'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Don\'t tell me. I like to guess.', 2600], ['You stoop a bit, and you\'ve slept badly. About a beech.', 3400], ['It isn\'t for NOW! One likes to have them in the ground in good time.', 3600]])) return on(m, 2, 'Stand still, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'Birch, then! They never hold still, either!'); run.last = 'He has crossed out the beech.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, 'He is measuring you with his eyes shut') : null;
      case 3: look(e, p.move); if (speak(m, [['Shoulders of an oak. But an oak takes ninety years, and people can\'t always wait.', 4200], ['I\'ve a place by the stream. You\'d hear the water. Well. You wouldn\'t.', 3800], ['Drink this, if it gets near. I\'d sooner it had time to root.', 3400]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'Somewhere in the Named Wood there is a small tree with your name on it.', bad: 'He has put you down for a birch.' },
  share: 0.3, coins: 10, goods: { potion: 1 },
}, () => { const a = wood('rootholm'), b = PLACES['elderwood:greenfall' as PlaceId], k = 200 / Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; });

// ── The second half: round the Rent Table, over to the harbour, and out to the stones ───────────────────────

const later = passing((p) => p.level >= 16 && p.level <= 23, 20), at = (id: string): P => { const { x, z } = PLACES[`elderwood:${id}` as PlaceId]; return { x, z }; };

/** The landlords are quite fair: one can have a thing back if one leaves a thing. */
const SPOON: Piece = later({
  id: 'spoon', title: 'Third From the End', body: 'folk_farmwife', name: 'A Woman Who Wants Her Spoon', comes: 'A woman is coming up behind you on the tips of her toes',
  opens: [['It\'s on that table. Third from the end.', 3000], ['Forty years we\'ve paid in spoons. But that one wasn\'t rent. I\'d only put it down to count.', 4400], ['They\'re quite fair. You can have a thing back, if you leave a thing.', 3600]],
  goes: 'They can have my shoe, then! It\'s only the left!', left: 'She is going home on one shoe.',
  stands: 'She has put something into your hand',
  stays: [['That\'s a nail. It\'s a good nail. Lay it down there, and don\'t look while you do it.', 4200], ['Did it count? Did you hear it count?', 3000], ['That\'s mine! It\'s got my teeth in it. I was two.', 3400], ['You have this. I took it off somebody who won\'t want it back.', 3400]],
  end: { good: 'There is a nail on the Rent Table, between two spoons. Somebody has straightened it.', bad: 'Behind you somebody is counting under her breath, and stops at three.' },
  share: 0.3, coins: 14, goods: { potion: 1 },
}, () => across(at('rent_table'), at('heart_ground'), 75));

/** In the Named Wood there is a disc of tin on every tree. */
const HAMMER: Piece = later({
  id: 'hammer', title: 'Four Names and a Nail Over', body: 'folk_child', name: 'A Girl With a Hammer', comes: 'A girl with a hammer in her belt has been waiting for somebody who can read',
  opens: [['I do the knocking. Gran did the reading, only now she\'s on one.', 3600], ['What\'s it say, that top one?', 2600]],
  goes: 'I\'ll put it on upside down, then! He won\'t mind!', left: 'It is on upside down.',
  stands: 'You are reading it out',
  stays: [['"Corm. Was Loud." Is that all of it? Well. He was.', 3600], ['That\'s four. This one\'s got nothing on it yet. He\'s only coughing.', 3800], ['You can have the nail that\'s over. It\'s lucky. Nobody\'s used it.', 3600]],
  end: { good: 'You have read out four names, and somebody has knocked them in.', bad: 'From the wood comes a hammer, four times, and a small voice that says "Sorry".' },
  share: 0.3, coins: 5, goods: { might: 1 },
}, () => across(at('rent_table'), at('moss_gate'), 215));

/** The Company pays by the barrel. It does not say what is to be in it. */
const BARREL: Piece = later({
  roams: true, id: 'barrel', title: 'Paid by the Barrel', body: 'folk_carter', name: 'A Man Who Rolls a Barrel', with: { body: 'rolled_barrel', ahead: 1.05 }, comes: 'A man is coming down the way behind a barrel, and it sounds hollow',
  opens: [['Don\'t mind me. It\'s empty. They pay by the barrel, and they don\'t say full.', 4000], ['Up in the morning, down in the evening. It\'s eleven on the books.', 3600], ['There\'s a man at the top who signs. He\'s never lifted it. I don\'t think that he wants to.', 4200]],
  goes: 'It\'ll roll back by itself! That counts twice!', left: 'It has rolled back by itself. He has written it down.',
  stands: 'He is looking at your hands',
  stays: [['Put one on it. Only the one. There.', 3000], ['That\'s two men. That\'s double, that is.', 3000], ['What\'s the name? No, don\'t. I\'ll put Smith. We\'re all Smith.', 3800]],
  end: { good: 'The Fairlight Company has paid you for half of an empty barrel.', bad: 'Somewhere a hollow barrel is going downhill, and somebody after it.' },
  share: 0.3, coins: 44,
}, () => across(at('mossmouth'), at('spill'), 150));

/** The lamp moths drink whatever shines. */
const DULL: Piece = later({
  roams: true, id: 'dull', title: 'Very Dull', body: 'folk_farmer', name: 'A Man With His Lamp Out', comes: 'A man with a black cloth round his lantern is feeling his way towards you, by daylight',
  opens: [['Is yours lit? Put it out. No, you haven\'t got one. Good.', 3600], ['First it was the wicks. Then the candles. Then my aunt had her reading glasses on.', 4200], ['We sit in the dark now. One hears people ever so much better.', 3600]],
  goes: 'Don\'t SMILE, whatever you do! They can see teeth!', left: 'He has pulled his hat down over his own.',
  stands: 'Something has settled on your shoulder',
  stays: [['Keep still. It likes the buckle.', 3000], ['Think of something grey.', 3400], ['There. It\'s gone up. You were very dull. I\'m obliged to you.', 3800]],
  end: { good: 'You have been so dull that something went away again.', bad: 'He is feeling his way home. The sun is shining.' },
  share: 0.3, coins: 12, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('rootholm'), wood('last_sill'), 390));

// ── Two whom one meets anywhere, from the first tree that has got up again ──────────────────────

const early = passing((p) => here(p) && p.level <= 20 && did(p, 'fallen_twice'), 20);

/** Whoever buys an axe in Thornglade ought to ask where the handle is from. */
const AXE: Piece = early({
  roams: true, id: 'axe', title: 'It Pulls to the Left', body: 'folk_trapper', name: 'A Man Behind an Axe', comes: 'A man is coming towards you behind an axe. It looks as if the axe had set out first',
  opens: [['Mind. It pulls to the left.', 2600], ['The handle\'s ash. It\'s from round here, and it wants to go home.', 3600], ['I only bought it for kindling. I haven\'t slept in my own bed since Friday.', 3800]],
  goes: 'Not THAT way! That\'s where it lives!', left: 'It has let him sit down for a moment.',
  stands: 'He is holding it out to you, by the wrong end',
  stays: [['You feel that? Like a dog that\'s heard something.', 3200], ['It\'s never hurt me. It only looks at my leg.', 3000], ['No, I\'ll go along with it. You have my dinner. It doesn\'t stop for dinner.', 3800]],
  end: { good: 'You have held an axe that would sooner have been a tree.', bad: 'Behind you somebody says "All right, all right," and is led away between the trees.' },
  share: 0.3, coins: 11, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('thornglade'), wood('rootholm'), 330));

/** They do not do it while one looks at them. She has had her hands over her eyes. */
const HIDE: Piece = early({
  roams: true, id: 'hide', title: 'A Hundred', body: 'folk_child', name: 'A Girl Who Is Counting', comes: 'Somebody small is counting out loud, and is coming your way with her hands over her eyes',
  opens: [['Ninety-nine. A hundred. Are you Hob?', 2800], ['There were nine trees when I shut my eyes. Now there\'s ten.', 3600], ['He\'s ever so good at it. He\'s been good at it since Tuesday.', 3600]],
  goes: 'If you see him, don\'t TELL me! That\'s cheating!', left: 'She has put her hands over her eyes again. One, two, three.',
  stands: 'She is looking behind you, in case',
  stays: [['The new one\'s got his scarf on. He\'ll have lent it.', 3400], ['I\'ve said come out, you\'ve won. It did lean a bit.', 3400], ['You have his apple. I was keeping it for him, but it\'s going soft.', 3600]],
  end: { good: 'There are ten trees. One of them has a scarf on, tied with some care.', bad: 'Behind you somebody small has got as far as sixty.' },
  share: 0.3, coins: 3, goods: { stew: 1 },
}, () => wayFrom('elderwood', wood('five_nights'), wood('rootholm'), 120));

export const WOODSIDE: readonly Piece[] = [LETTER, LINEN, TICK, ARREARS, DOOR, BLINK, BEECH, AXE, HIDE, SPOON, HAMMER, BARREL, DULL, ...DEEPWOOD];
