import { atan2, cos, sin } from '../../../exact.ts';
import { FRONT_HOME, FRONT_PLAN } from '../../plan.ts';
import type { Spot } from '../../types.ts';
import type { Moods } from '../mood.ts';
import type { PersonRow } from '../people.ts';
import { THRESHOLD } from './nodes.ts';

/**
 * The camp at the portal, as it lives: people who want nothing, or hardly anything, and have something to say about how the war goes (mood.ts). The seven who
 * were there first stand in ../../camp.ts. Whoever comes back here after something has happened hears of it from everybody he asks, and from everybody something else.
 */
const { banner: B } = FRONT_HOME, { portal: P } = FRONT_PLAN;
/** So far right of the banner and ahead of it, looking at the banner or at the portal. Free ground whatever has been built there by then (server/test/frontTales.test.ts). */
const spot = (right: number, ahead: number, looks: { x: number; z: number } = B): Spot => { const c = cos(B.yaw), s = sin(B.yaw), x = B.x + right * c + ahead * s, z = B.z - right * s + ahead * c; return { x, z, yaw: atan2(looks.x - x, looks.z - z) }; };
const soul = (id: string, name: string, title: string, look: string, at: Spot, lines: readonly string[], says: Moods): PersonRow => ({ id: `shore:${id}`, name, title, look, node: THRESHOLD, at, lines, says });

export const CAMP_LIFE: readonly PersonRow[] = [
  soul('hollis', 'Hollis Wray', 'Counts Who Comes Through', 'folk_corporal', spot(52, -6, P),
    ['Two hundred and ninety-eight, and a pig. I counted the pig because it had stood in line.', 'Nobody has come through since noon. I stay here all the same. If somebody does, somebody ought to be here.'], {
      begun: ['Somebody asked me today which way is out. I had to think. I said {place}.', 'They come through, and they ask what there is here. Yesterday I said, nothing. Today I say, {place}.'],
      lost: ['They come back from {place} by this way, and I count them as well. That is the other list.', 'I had twelve down for {place}. Nine have been to see me. I am staying up.'],
      won: ['I have shut the book. Then I opened it again. One never knows.', 'A man came out of there an hour ago and asked who is winning. I told him to sit down first.'],
    }),
  soul('hanna', 'Hanna Cobb', 'Bakes What There Is', 'folk_innkeeper', spot(-16, 8),
    ['It is not bread. It is flat, and it is warm, and nobody has asked twice.', 'I had a shop. It had a bell on the door. I still look up when a cow goes by.'], {
      begun: ['Forty of them went up to {place}, and I gave each of them a loaf. Three came back for a second one. They had not left yet.', 'I bake for {place} as well now. It gets there as a roof tile, but they say it is a good roof tile.'],
      far: ['{place}. By the time a loaf gets there one can build with it. They write that they do.', 'I had salt today. Real salt. I put it on everything, and then I put it on the salt.'],
      lost: ['I had put the bread for {place} to one side. Now I do not know what to do with it. You have it.', 'Nobody eats when a place is lost. Then in the middle of the night they all do. I leave the oven on.'],
      won: ['I have baked a cake. It has a dent in the middle. That is the chair.', 'They have butter up there. I have asked for the recipe. They say it is not a recipe, it is a cow.'],
    }),
  soul('pim', 'Pim', 'Is Going to Be a Soldier, or a Horse', 'folk_child', spot(14, -4),
    ['I can walk like them. Look. No, you have to be lower down to see it.', 'My mother says we only stay until it is mended. What is it that has to be mended?'], {
      begun: ['When I am big I am going to {place}. I would go now, but there is supper.', 'I have a stick for you. It is a good one. You can take it to {place}, but I want it back.'],
      lost: ['They said {place} is gone. How can it be gone? Did they take the hill as well?', 'I am not allowed to play Vhar today. I was winning, too.'],
      won: ['Did you see the chair? Could I stand up in it? Could a cow?', 'Now I do not know what to be. There is nobody left to be a soldier against. I think it will be a horse.'],
    }),
  soul('hamo', 'Hamo Dask', 'Was at All of Them', 'folk_sergeant', spot(-24, -8),
    ['Six wars I have been in. This is the first one I walked into through a hole.', 'They fight well. I keep saying so, and people keep asking me whose side I am on.'], {
      begun: ['{place}. In my day we would have done that in an afternoon. It would have been a smaller place, mind.', 'You were up at {place}? Good. Do not tell me how it was. I know how it was.'],
      far: ['{place}, already. That is too fast. I am not complaining. I am only looking behind me more often.', 'The further in, the longer the road home. I have seen people win themselves to death.'],
      lost: ['One loses places, and one gets them back. The trick is to remember where one put them. {place} is that way.', 'They did not take {place}. We left the door open. It is always the door.'],
      won: ['That was number seven. I have never been on this side of one before. It is very quiet over here.', 'They want me to tell the young ones how one wins. I said, ask somebody who was there.'],
    }),
  soul('sorrel', 'Silas Sorrel', 'Owned a Sawmill for Nine Days', 'folk_farmer', spot(30, -16),
    ['One can hear them from here, when the wind is right. That is my saw. I would know it anywhere, it says *sss*, and then it says *k*.', 'Nine days. I had only just stopped being afraid of it.'], {
      begun: ['{place} wants beams. Everybody wants beams. I tell them the length, and they tell me yesterday.', 'I hear they have a saw up at {place}. A big one. I am not going to ask. How big?'],
      lost: ['They are burning it, at {place}. All of it was cut to length. I had written the numbers on.', 'One builds it, and then one comes and builds it again. I have kept the drawing.'],
      won: ['Somebody has asked me whether I want to go back to my mill. I said, let me listen first. It is very quiet down there.', 'Now they all want tables. That is how one knows that it is over.'],
    }),
  soul('kit', 'Kit Farrow', 'Six Horses, and One That Thinks So', 'folk_carter', spot(42, 32),
    ['That one bites. That one does not. That one has not made up his mind, so stand still.', 'They went through it backwards. It was the only way they would do it, and I must say I saw their point.'], {
      begun: ['They know the road to {place} by now. I could send them alone. Two of them have gone.', 'If you ride to {place}, get off before the last bend. He stops there. You will not.'],
      lost: ['Four came back from {place} with nobody on them. I have brushed them. I did not know what else one does.', 'They do not want to go up the {place} road. I have stopped telling them that there is nothing there.'],
      won: ['They have been in the grass up at {place}. Now they look at ours, and then they look at me.', 'I have got one of theirs. It is as tall as a door. It only listens when I shout, so now I shout.'],
    }),
  soul('dorcas', 'Dorcas Penn', 'Washes What Comes Back', 'folk_farmwife', spot(60, 24),
    ['Cold water, for blood. People always want to use hot. People always want to be quick.', 'There was one glove in with the shirts. I have hung it up where he can see it.'], {
      begun: ['Everything from {place} comes back the same colour. I know it by now. It brushes off when it is dry.', 'Somebody has written THANK YOU in the collar of a shirt. It was not easy to get out.'],
      lost: ['Nothing came down from {place} this week. One gets to hate an empty tub.', 'I have got eleven shirts here from {place}. They are dry. I have folded them. I am going to fold them again.'],
      won: ['I have got a banner of theirs in the tub. Three days now, and it is still coming out red.', 'They want everything white for the feast. I said, you will have it grey, and be glad of the soap.'],
    }),
  soul('edwin', 'Edwin Marsh', 'Is Writing the Dictionary', 'folk_reeve', spot(-10, 20),
    ['They have eleven words for enemy. We are a new one. I am trying to find out what it means.', 'I asked a prisoner for their word for peace. He thought it over for quite some time, and gave me the one for winter.'], {
      begun: ['They have a name for {place} as well. It is longer than ours, and somebody dies in the middle of it.', 'I have been to {place} to read what is carved on the doorposts. It says who built it, and whom he took it from.'],
      lost: ['I know now what it is they shout. I heard them do it all night, over at {place}. It is only names.', 'They have a word for taking something back. It is the same as the one for breathing in.'],
      won: ['There is a word for whoever sits in that chair. It turns out to be the word for chair.', 'I asked one of them what they call us now. He says, the neighbours. I have put a question mark behind it.'],
    }),
  soul('lettice', 'Lettice Moon', 'Sews Banners Out of Everything', 'folk_grocer', spot(8, -12),
    ['That one was a tablecloth, and that one was a wedding dress. She said it was only hanging there.', 'Double seam. They are going to be pulled at from both ends.'], {
      begun: ['The one at {place} is mine. If you go close to it there is still a button on it.', 'Somebody has brought me the first one back, from {place}. Four holes. I have mended three. One should be able to see something.'],
      lost: ['They have got one of mine, at {place}. I left a needle in it somewhere. I hope they find it.', 'I am sewing another one for {place}. It has the same button. I had two.'],
      won: ['They wanted a big one, for up there. I have used the last sheet. Somebody is sleeping under a map.', 'Can one see it from below? They said one can see it from below. I have not been. I have sewn thirty, and I have never seen one up.'],
    }),
  soul('rufus', 'Rufus Tame', 'Sees to the Lamps', 'folk_warden', spot(18, -26),
    ['I light eleven of them. In the morning ten are burning. It is never the same one that is not.', 'If you hear steps at night, and they stop when you stop, that is me. I am frightened as well.'], {
      begun: ['One can see the fire at {place} from the wall. It is about as big as a crumb. People come up in the evening and look at it.', 'They have asked me for a lamp for {place}. I gave them the one that goes out. It has not gone out since.'],
      lost: ['There was a light at {place}. I still look over there. It is a habit, and it is dark.', 'I have lit all eleven, and the one I had put by. Nobody has said anything about the oil.'],
      won: ['I have been told I may let one go out now, of a night. I have not been able to choose.', 'Somebody left the gate open yesterday, and nothing came in. I stood there and waited for it.'],
    }),
  soul('toby', 'Toby Vell', 'Pulls Teeth, Cuts Hair, Asks First', 'folk_peddler', spot(-2, -12),
    ['Sit down. Which is it, hair or tooth? People get very particular about it afterwards.', 'I had a chair with a lever, back home. I dream about the lever.'], {
      begun: ['Whoever goes up to {place} wants his hair cut first. As if they were sending somebody down to look.', 'I pulled a tooth at {place}. He never made a sound. The one holding him did.'],
      lost: ['The ones who are back from {place} do not want anything cut. They only want to sit in the chair for a while.', 'I had a customer half done when the horn went, up at {place}. I still have his hat.'],
      won: ['They tell me there is a chair up there. Has it got a lever?', 'All of a sudden they all want to look like somebody. I have cut forty since the news. I have run out of ideas, so there are twelve the same.'],
    }),
  soul('nob', 'Nob Tully', 'Is Not to Stand on It', 'folk_corporal', spot(-10, -12),
    ['I was the first one up that cliff. I was also the first one down it.', 'It does not hurt. Sister Oda says that is the wrong sort of not hurting.'], {
      begun: ['You took {place}, and I was lying here. I heard about it, though. I cheered at the right moment.', 'When you are next at {place}, look for a boot. Left. I would like it to have been worth it.'],
      lost: ['If I had been at {place}, it would be exactly as lost, and I would have a second leg to be sorry for.', 'There is somebody in every bed now. We take it in turns to be the one who says it will be all right.'],
      won: ['It is all over, and I have still got the same bandage. I have asked them to run it up a pole.', 'She let me stand on it today. I was facing the wrong way, but I was standing.'],
    }),
  soul('agnes', 'Agnes Lidd', 'Has Marked Out Her Field Already', 'folk_farmwife', spot(34, -10),
    ['From that peg to that peg. No, it is not mine. But the pegs are.', 'It is poor soil. It is the best poor soil I have ever had.'], {
      begun: ['They say there is better ground up by {place}. There always is. My beans are in.', 'Two of the neighbours have gone to {place}. I have moved a peg. They would have done the same.'],
      lost: ['If they come down here from {place} they will have to go through my beans, and I will be standing in them.', 'The neighbours are back from {place}. I have moved the peg back. Nobody has said a word about it.'],
      won: ['A whole land, and I can have any of it, they tell me. I have looked at it. I am staying with my beans.', 'It is up. Two leaves. Go round it. Go further round it.'],
    }),
];

/** What the seven of the first morning say as the war goes on. Where nothing stands here for it, they go by what one has done oneself (people.ts). */
export const CAMP_SAYS: Readonly<Record<string, Moods>> = {
  'front:captain': {
    lost: ['We have lost {place}. I have rubbed it out on the map. One can still see it, if one holds the sheet against the light.', 'I sent them up to {place}. I know what all of them were called. That is the part of it that one does sitting down.'],
    won: ['They ask me what I do now. I sit down, I say. Then I stand up again, because of that road behind it.', 'I have been told that I may be called something else now. I have asked them to leave it. I had just got used to it.'],
  },
  'front:quartermaster': {
    lost: ['Four wagons went up to {place}. I know what was on every one of them. Do not ask me, or I will tell you.', 'They will be eating our beans up at {place}. I hope they soak them for as long as we did.'],
    won: ['We have their stores. Twelve sorts of cheese. I have had to begin a new list, and I keep having to stop.', 'For the first time I have more than I have paper. I thought I would like it better.'],
    far: ['It is all somewhere else now. Half of what we own is on the way to {place}, and the other half is on the way back.', 'If you see my good scales at {place}, they are my good scales.'],
  },
  'front:smith': {
    lost: ['They will be pulling our nails out of the walls at {place}. I hope they bend. I hope all of them bend.', 'Bring me iron. I do not want to talk about {place}, I want to hit something.'],
    won: ['I have been offered the big forge up there. I said I would think it over. I have thought it over. I want a roof, and I want it here.', 'Eight warlords, and not one of them had his sword looked after. It is no wonder.'],
  },
  'front:healer': {
    begun: ['They come in from {place} with sore feet. Feet! I could kiss every one of them. I do not.', 'Sit down. If it is from {place}, it is a scratch. If it is a scratch from {place}, sit down all the same.'],
    lost: ['It is full in here, since {place}. Step over him. He does not mind, he asked me to say so.', 'Do not ask who. I will tell you who when I know that I do not have to.'],
    won: ['Nobody came in today. I rolled up all the bandages. Then I unrolled one, and rolled it up again.', 'I slept for nine hours. I dreamt that somebody called me, and I got up, and nobody had.'],
  },
  'front:carter': {
    begun: ['To {place}? Twice a day. The oxen do it in their sleep. I have started doing it in mine.', 'There is a rut on the {place} road by now. It is ours. I feel quite strongly about it.'],
    lost: ['I do not drive to {place} just now. The oxen stop at the last bend. They were told before I was.', 'We got two wagons out of {place}, and left one. I could tell you which. I had only just greased it.'],
    won: ['They want me to bring the chair down here. I have seen the chair. I said I would sooner take the hill up to it.', 'Every road in this land, and nobody on it who throws anything. I still duck at the usual places.'],
  },
  'front:scout': {
    lost: ['Rook says one can see right into {place} from the grass. He is back in the grass. He says he had missed it.', 'They are sitting at our fires at {place}. They have not even moved the benches. That is what makes me so angry.'],
    won: ['There is nobody left over there to count. I counted gulls today. They do not hold still either.', 'They count us again. No, not those. Those behind them.'],
  },
};
