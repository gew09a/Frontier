import { PLACES, planOf, PEOPLE, type PersonId, type PlaceId } from '@frontier/shared';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { look } from '../../vale/meeting.ts';
import { extra, extrasOf, stepTo, type Piece, type Run } from '../../vale/pieces.ts';
import { across, passing } from './passing.ts';
import { squareOf, type P } from './road.ts';

/**
 * Those who go about Hollowdown and look for people: each has somewhere he is met by whoever comes by there, and what he has to say is as good
 * anywhere between the milestone and the abbey. So nobody walks for long without one of them (`roams`, vale/pieces.ts).
 */
const about = passing((p: PlayerEntity): boolean => p.level >= 9 && p.level <= 20, 15);
const place = (id: string): P => { const { x, z } = PLACES[`hollowdown:${id}` as PlaceId]; return { x, z }; };
const person = (id: string): P => planOf('hollowdown')!.people.get(`hollowdown:${id}` as PersonId) ?? PEOPLE[`hollowdown:${id}` as PersonId];
const town = (hub: string): P => squareOf('hollowdown', hub);
const part = (a: P, b: P, k: number): P => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });

/** The bellwether has died, and sheep do not go into that. */
const FLOCK = 4;
function follow(zone: Zone, run: Run): void {
  const [man, ...rest] = extrasOf(zone, run).sort((a, b) => Number(run.part.get(b.id) === 'comes') - Number(run.part.get(a.id) === 'comes') || a.id - b.id);
  if (!man) return;
  if (rest.length === 0) for (let i = 1; i <= FLOCK; i++) extra(zone, run, 'sheep', '', man.move.x - Math.sin(man.move.yaw) * i * 1.7 + (i % 2 ? 0.6 : -0.6), man.move.z - Math.cos(man.move.yaw) * i * 1.7, man.move.yaw, 'flock');
  // One behind the other, and all of them behind the bell.
  let before = man; for (const e of rest) { const d = Math.hypot(before.move.x - e.move.x, before.move.z - e.move.z); if (d > 1.7) stepTo(zone, e, before.move, Math.max(1.6, Math.min(8.5, d * 1.5))); else look(e, before.move); before = e; }
}
const BELL = about({
  roams: true, id: 'wether', title: 'Sixty-Three Outside the Window', body: 'folk_farmer', name: 'A Man With a Bell On', comes: 'Something is clonking towards you, and there are sheep behind it',
  opens: [['Don\'t run. If you run, I run, and then they ALL run.', 3400], ['The bellwether died. They won\'t walk behind anybody else, so I put it on. For the one evening.', 4600], ['That was in March.', 2200]],
  goes: 'Slowly! SLOWLY! Oh, now look!', left: 'He is trotting after nobody, and they are all trotting after him.',
  stands: 'They have stopped, because he has',
  stays: [['They stand outside the window at night. Breathing.', 3200], ['My wife\'s got used to it. "Come to bed, all of you," she says.', 3800], ['I could take it off. But then who\'d they have?', 3200]],
  end: { good: 'He goes on, clonk, clonk, and they go on behind him, in no hurry at all.', bad: 'A long way behind you something is still clonking.' }, share: 0.3, coins: 14, goods: { bread: 1 },
}, () => part(person('perkin'), town('wethercross'), 0.55));
/** The same, with those who walk behind him. The middle of it stays a question that is asked when it is needed. */
const WETHER: Piece = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(BELL), tick: { enumerable: true, value: (zone: Zone, run: Run) => { follow(zone, run); return BELL.tick(zone, run); } } }) as Piece;

/** He has walked out of the Host, and would rather that it was not talked about. */
const HEDGE: Piece = about({
  roams: true, id: 'hedge', title: 'Good Morning, Hedge', body: 'host_levy', name: 'A Hedge', comes: 'A hedge is coming towards you. Whenever you look at it, it stops',
  with: { body: 'damp_bracken', ahead: 0.55, up: 0.75 },
  opens: [['You can\'t see me.', 2200], ['I walked out of the Host, Thursday week. I\'ve been a hedge since.', 3600], ['Everybody\'s been very good about it.', 2800]],
  goes: 'Mind how you go, then! I mean, RUSTLE!', left: 'In the middle of the field behind you a hedge is standing very still.',
  stands: 'It is a hedge with boots on',
  stays: [['My mum came by on Sunday, with the washing. Right past.', 3400], ['"Good morning, hedge," she says. She\'s never said good morning to a hedge in her life.', 4400], ['And after that there was a pie. On the ground. Still hot.', 3400], ['You have the other half. It spoils the line.', 2800]],
  end: { good: 'You have half a pie, from a hedge.', bad: 'He has moved up two fields since the morning. In the village they have seen it, and nobody has said a word.' }, share: 0.3, coins: 4, goods: { stew: 1 },
}, () => part(person('tully'), place('nine_aunts'), 0.5));

/** Here the dead pay for the ferry, and he would like to do it properly. */
const TWOPENCE: Piece = about({
  roams: true, id: 'twopence', title: 'One for Each', body: 'folk_farmer', name: 'An Old Man, Quite Well', comes: 'An old man has seen you from a long way off, and is coming over. He is feeling in both pockets',
  opens: [['You\'ve an honest sort of face. Would you mind two pennies for me?', 3600], ['They\'re for my eyes. Friday, I should think.', 3000], ['My brother had ha\'pennies. One slid off, and he winked at the vicar.', 4000]],
  goes: 'I\'ll keep them in my shoe, then! Somebody\'s bound to look there!', left: 'He is trying them on, with his head back.',
  stands: 'He is holding them out to you',
  stays: [['That\'s right. One for each.', 2600], ['If I come and ask for them back, you\'ll know that I\'m better.', 3400], ['And if I come at night, and I\'m wet, you\'re to say you\'ve spent them.', 4000]],
  end: { good: 'You have two pennies that are not yours. You hope he will want them back.', bad: 'He has asked the next one as well. He is very particular whom he asks.' }, share: 0.3, coins: 2, goods: { potion: 1 },
}, () => part(place('barge_graves'), town('staithe'), 0.4));

/** They come home, two winters after. Not everybody has told the sexton. */
const HUSBAND: Piece = about({
  roams: true, id: 'husband', title: 'He Was Never Quiet', body: 'folk_farmwife', name: 'A Woman With a Towel', comes: 'A woman is coming towards you with a towel over her arm, and keeps looking behind her', meant: (p) => p.level >= 11 && p.level <= 20,
  opens: [['Have you a minute? It\'s about my husband. He\'s back.', 3200], ['The river had him two winters ago. And on Tuesday he was in his chair.', 3800], ['He\'s ever so quiet. He was never quiet.', 3000]],
  goes: 'It\'s nothing! I only wanted to ask somebody! He\'s no trouble!', left: 'She has gone in to put another towel down.',
  stands: 'She is folding the towel, and then she folds it again',
  stays: [['He holds my hand of an evening. He never used to. It\'s very cold.', 3800], ['The sexton says that I\'m to send him back. I said, you send YOURS back.', 4000], ['Is it wicked, that I like him better? No. Don\'t say. This is his tobacco. He can\'t keep it lit.', 5200]],
  end: { good: 'You did not say whether it was wicked. She has thanked you for that.', bad: 'She has not asked anybody else.' }, share: 0.35, coins: 6, goods: { might: 1 },
}, () => part(town('staithe'), town('oxcombe'), 0.55));

/** There have been wolves here once or twice when he said that there were none, too. */
const DOG: Piece = about({
  roams: true, id: 'dog', title: 'A Large Dog', body: 'folk_child', name: 'A Boy Who Has Been Told', comes: 'A boy is running towards you, and is trying very hard not to shout',
  opens: [['I\'m not allowed to say it any more. I said it four times, and there wasn\'t one.', 4000], ['So I\'ve to say something else.', 2400], ['There\'s a LARGE DOG.', 2600]],
  goes: 'It\'s a VERY large dog! It\'s eaten Marjorie!', left: 'Nobody is coming. He had not thought that they would.',
  stands: 'He is pointing at something behind you',
  stays: [['Don\'t turn round. No. It\'s gone. It saw you.', 3200], ['You came when I ran. They don\'t come any more.', 3400], ['This was for the next time that they did. It\'s only cheese.', 3200]],
  end: { good: 'He is telling the sheep that somebody came.', bad: 'Behind you somebody small is shouting "DOG!" as loud as he can.' }, share: 0.3, coins: 3, goods: { bread: 2 },
}, () => part(town('wethercross'), place('home_farms'), 0.5));

/** One marks them blue, the other marks them red, and there is a wall in between. */
const PURPLE: Piece = about({
  roams: true, id: 'purple', title: 'Purple', body: 'folk_farmwife', name: 'A Woman With a Blue Thumb', comes: 'A woman is coming towards you, looking behind every bush on the way',
  opens: [['Have you seen a purple sheep?', 2600], ['I mark mine blue. Him over the wall, he marks his red.', 3400], ['And in the spring we took the wall down. For the one night. For the SHEEP.', 4000]],
  goes: 'If you do see one, it\'s nobody\'s business!', left: 'She is looking behind the next bush. There is somebody there already, with a red thumb.',
  stands: 'She is looking at your hands',
  stays: [['No. You\'re not any colour.', 2600], ['It isn\'t that we want it back. It\'s that we have to go and look for it. The two of us.', 4600], ['So if you do see it, you needn\'t find it at once.', 3400]],
  end: { good: 'There is blue on your sleeve. By this evening somebody will have noticed.', bad: 'Two people are looking behind the same bush.' }, share: 0.3, coins: 9, goods: { stew: 1 },
}, () => across(place('wether_tor'), person('frye'), 170));

export const DOWNSIDE: readonly Piece[] = [WETHER, HEDGE, TWOPENCE, HUSBAND, DOG, PURPLE];
