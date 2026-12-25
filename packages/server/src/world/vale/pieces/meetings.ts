import { VALE_PEOPLE, valeWork } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Line, type Meeting, type P } from '../meeting.ts';
import { calls, liesDown, says, stepTo, type Piece } from '../pieces.ts';

/** Those of the vale. How a meeting goes is told in ../meeting.ts. */
const meeting = (d: Meeting): Piece => told(d, (level) => valeWork(Math.min(level, 9)));
const has = (p: PlayerEntity, id: string): boolean => p.tales.done.includes(`tale:${id}`) || p.tales.active.some((t) => t.id === `tale:${id}`);

// ── A plank across the road ─────────────────────────────────────────────────────

const PASSES_M = 5.5, STOPS_MS = 4200;
const OTHER_TOLLS: readonly string[] = ['That was the toll. THIS is the other toll.', 'It\'s dearer the further you get!'];
/** He has put up a toll. Everybody walks past it, so he runs ahead and puts it up again. */
export const TOLL: Piece = meeting({
  id: 'toll', title: 'Toll', at: { x: -98, z: 98 }, r: 42, body: 'burrowkin', name: 'Somebody Small', comes: 'Something small is running after you',
  meant: (p) => p.level >= 5 && has(p, 'quarry'),
  tick(m) {
    const { zone, run, e, p, mem, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['TOLL!', 2200], ['One candle. That\'s what it costs.', 1200]])) { mem.to = { x: p.move.x, z: p.move.z }; return on(m, 2, 'Stand still, or walk on'); } return null;
      // One pays by stopping. That has not happened before.
      case 2: {
        look(e, p.move);
        if (far(e, p) > PASSES_M) { mem.tries++; if (mem.tries > OTHER_TOLLS.length) { says(zone, e, 'Nobody ever STOPS!'); run.last = 'He has gone back to the beginning, to see whether anybody else is coming.'; return on(m, 5); } return on(m, 3); }
        return p.spd < 0.5 ? (age > STOPS_MS ? on(m, 4, 'You have stopped') : null) : (run.stepAt = zone.now, null);
      }
      // Ahead of him, and there it is again.
      case 3: {
        const d = { x: p.move.x + Math.sin(p.move.yaw) * 5, z: p.move.z + Math.cos(p.move.yaw) * 5 };
        if ((stepTo(zone, e, d, 8.5) || far(e, p) < 2.5) || age > 6000) { look(e, p.move); says(zone, e, OTHER_TOLLS[mem.tries - 1]!); return on(m, 2, 'Stand still, or walk on'); }
        return null;
      }
      case 4: look(e, p.move); if (speak(m, [['You\'ve stopped.', 2600], ['Nobody\'s ever stopped. I don\'t know what comes after that.', 3800], ['Go on, then. Go ON. Before it gets about.', 2600]])) { mem.to = null; return on(m, 5); } return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'He has let you through. Out of sheer surprise he has paid you.', bad: 'Somewhere behind you somebody is putting a plank down.' },
  share: 0.3, coins: 14, goods: { might: 1 },
});

// ── Somebody in a web ───────────────────────────────────────────────────────────

const ELSBETH: P = VALE_PEOPLE.elsbeth;
const ON_THE_WAY: readonly Line[] = [['Walk on. I\'ll follow the noise.', 5200], ['I\'ve been saying goodnight to a tree. It seemed rude to stop.', 6500], ['There\'s one on me, isn\'t there. Is it big? No. Don\'t tell me.', 6500], ['It\'s got its foot in my ear. It\'s listening.', 7000]];
/** He has a web over his head, and thinks that it is night. One leads him home by being heard. */
export const WEBBED: Piece = meeting({
  id: 'webbed', title: 'A Long Night', at: { x: -192, z: -104 }, r: 46, body: 'folk_webbed', name: 'Somebody in a Web', comes: 'Somebody is feeling his way towards you',
  meant: (p) => has(p, 'spinners') || has(p, 'moonpetal'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Is that a person? Is it morning yet?', 3200], ['I\'ve had this web on since Tuesday.', 2600]])) return on(m, 2, 'He follows your steps. Elsbeth could cut him out'); return null;
      case 2: {
        // Behind him who leads, by ear: he is never quite straight.
        if (far(e, p) > 2.6) stepTo(zone, e, { x: p.move.x + Math.sin(zone.now / 900) * 1.2, z: p.move.z + Math.cos(zone.now / 900) * 1.2 }, far(e, p) > 7 ? Math.max(7, p.spd + 1.5) : 4.6); else look(e, p.move);
        if (p.spd > 0.5) speak(m, ON_THE_WAY);
        run.aim = ELSBETH;
        if (Math.hypot(e.move.x - ELSBETH.x, e.move.z - ELSBETH.z) < 7) { calls(zone, 'elsbeth', 'Martin? You\'ve been gone since Tuesday.'); return on(m, 3, 'Elsbeth has a knife for that'); }
        if (age > 110_000) { says(zone, e, 'Wrong noise. That\'s a bear. Sorry!'); return 'bad'; }
        return null;
      }
      default: if (!stepTo(zone, e, { x: ELSBETH.x + 1.8, z: ELSBETH.z + 1.8 }, 3)) return null; look(e, ELSBETH); return age > 2600 && speak(m, [['WHICH Tuesday?', 3200]]) ? 'good' : null;
    }
  },
  end: { good: 'She has cut him out. He would like to know who has been holding his hand.', bad: 'He is following somebody else\'s noise now.' },
  share: 0.45, coins: 20, goods: { potion: 1 },
});

// ── His first day ───────────────────────────────────────────────────────────────

/** A highwayman, since this morning. They have given him a card with the words on it. */
export const FIRST_DAY: Piece = meeting({
  id: 'firstday', title: 'His First Day', at: { x: -3, z: 4 }, r: 44, body: 'cutthroat', name: 'A Highwayman', comes: 'Somebody steps out from behind a tree',
  meant: (p) => p.level >= 6 && has(p, 'north'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Stand and deliver!', 2600], ['Sorry. Was that too loud? It\'s my first day.', 3600], ['It\'s all on the card. "Your money or your life." Then there\'s a gap.', 4200], ['What do I do in the gap?', 1500]])) return on(m, 2, 'Stand before him, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { run.last = 'Behind you somebody is reading the card again, from the top.'; return on(m, 4); }
        return far(e, p) < 4 && age > 3500 ? on(m, 3, 'You are in the gap') : age > 20_000 ? on(m, 4) : null;
      case 3: look(e, p.move); if (speak(m, [['You\'re meant to be frightened. It says so here.', 3400], ['"Your money or your life." No. I can hear it myself.', 3600], ['Is Posy still looking for somebody to sweep?', 2600], ['Here. That\'s what I took yesterday. It was mine, I was practising.', 3000]])) return on(m, 4); return null;
      default: return leaves(m, { x: -4, z: 44 }) ? 'good' : null;
    }
  },
  end: { good: 'He has given up crime. It lasted until just after lunch.', bad: 'He will have to start again with somebody else.' },
  share: 0.3, coins: 31,
});

// ── The relief ──────────────────────────────────────────────────────────────────

/** Fourteen months at his post, and here comes somebody up the road. */
export const RELIEF: Piece = meeting({
  id: 'relief', title: 'The Relief', at: { x: 62, z: -133 }, r: 40, body: 'host_levy', name: 'Host Sentry', comes: 'A man of the Host is running towards you, waving',
  meant: (p) => p.level >= 7 && has(p, 'sashes'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['HALT! Who goes... You\'re the relief!', 3000], ['You\'re late. Fourteen months.', 2800], ['One lantern, one horn, and don\'t feed the horse.', 3000], ['There isn\'t a horse. I didn\'t feed it.', 2600]])) return on(m, 2, 'Stand your watch, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'That\'s what the LAST one did!'); run.last = 'He has gone back to his post. He is telling the horse about it.'; return on(m, 4); }
        return p.spd < 0.5 && far(e, p) < 5 && age > 3000 ? on(m, 3, 'You have the watch') : null;
      case 3: look(e, p.move); if (speak(m, [['That\'s it. It\'s all yours.', 2400], ['If anybody asks, you\'ve seen nobody. That\'s the whole job.', 3200], ['Oh, it\'s easy to WALK. I\'d forgotten.', 1800]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'You are on duty until somebody relieves you. Nobody will.', bad: 'He thought that you were somebody else.' },
  share: 0.35, coins: 12, goods: { stew: 2 },
});

// ── Late home ───────────────────────────────────────────────────────────────────

/** One of the forty rows, on his way back. He said that he would be there for supper. */
export const LATE: Piece = meeting({
  id: 'late', title: 'Late Home', at: { x: 150, z: -140 }, r: 42, body: 'skeleton', name: 'Somebody Late Home', comes: 'Somebody is coming up behind you. He sounds dry',
  meant: (p) => p.level >= 8 && (has(p, 'orders') || has(p, 'barrows')),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Excuse me. Which way\'s Larkwell?', 3400], ['Only I said that I\'d be back by supper.', 3400], ['Is there still a light on?', 1800]])) return on(m, 2, 'He is waiting for an answer'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'No. I\'ll ask at the next house.'); run.last = 'He has gone on, the wrong way, quite cheerfully.'; return on(m, 4); }
        return age > 4200 ? on(m, 3, 'He has seen your face') : null;
      case 3: look(e, p.move); if (speak(m, [['Ah. That long.', 3000], ['You\'ve got a kind face. You needn\'t say it.', 3400], ['I\'ve still got the key, look. You have it. Somebody ought to be able to get in.', 4200]])) { liesDown(run, e); return on(m, 5, 'He has lain down where he stood'); } return null;
      case 4: return leaves(m) ? 'good' : null;
      default: return age > 4000 ? 'good' : null;
    }
  },
  end: { good: 'An iron key, worn quite smooth. It is for a door in Larkwell, and there is no such door.', bad: 'He is still asking.' },
  share: 0.4, coins: 0, goods: { potion: 1, stew: 1 },
});

// ── One boot ────────────────────────────────────────────────────────────────────

/** The other one is on its owner, who is running through Hollowdown with it (realm/pieces/hue.ts). */
export const ONE_BOOT: Piece = meeting({
  id: 'boot', title: 'Half Price', at: { x: 122, z: 105 }, r: 44, body: 'folk_peddler', name: 'A Man With a Boot', comes: 'Somebody is hurrying after you, holding something up',
  meant: (p) => p.level >= 6 && p.tales.done.includes('tale:quarry'),
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); if (speak(m, [['Buy a boot?', 2400], ['Just the one. The fellow left in a hurry.', 3200], ['Half price! You only get half!', 1500]])) return on(m, 2, 'Think about it, or walk on'); return null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, 'It\'s a LEFT one!'); run.last = 'He is still holding it up. It is a left one.'; return on(m, 4); }
        return p.spd < 0.5 && age > 3200 ? on(m, 3, 'You are thinking about it') : null;
      case 3: look(e, p.move); if (speak(m, [['You\'re thinking about it. I can see you thinking.', 3200], ['No? No. Nobody\'s got one leg when you need them to.', 3400], ['Tell you what. Have this, and tell people that I\'ve got a boot.', 2800]])) return on(m, 4); return null;
      default: return leaves(m) ? 'good' : null;
    }
  },
  end: { good: 'If you should meet a man with one boot: half price.', bad: 'Somebody was holding something up. It is gone round the bend.' },
  share: 0.3, coins: 18, goods: { potion: 1 },
});

export const MEETINGS: readonly Piece[] = [TOLL, WEBBED, FIRST_DAY, RELIEF, ONE_BOOT, LATE];
