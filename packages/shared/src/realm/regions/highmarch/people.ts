import { by } from '../../author.ts';
import type { PersonDraft } from '../../draft.ts';

/** A title in the Highmarch is the verse one is in. Those who are not in any say so, some of them with pride. */
export const PEOPLE: Readonly<Record<string, PersonDraft>> = {
  // ── Stanmoor ──
  morrit: {
    name: 'Morrit Varrick', title: 'Chief, Verses Nine to Twelve', look: 'folk_knight', at: 'stanmoor', by: 'mead_hall',
    lines: ['Sit! You\'re making the room look untidy. Has anybody given you a drink? Has anybody given ME a drink?', 'I\'ve broken four noses in this hall, and three of them were mine.', 'Two hundred and thirteen to them, two hundred and twelve to us. That\'s a rumour. Who told you that?'],
    after: { died_of: ['I sit here and nobody\'s singing, and I can hear the fire. It\'s a perfectly good fire. Seventy years I\'ve talked over it.'], wedding: ['She holds a cup the way she held that ribbon. As if you\'d come to take it off her. We\'ve got a wager on about the baby. There isn\'t one yet.'] },
  },
  brannick: {
    name: 'Brannick Varrick', title: 'Would Like a Verse', look: 'folk_corporal', at: 'stanmoor', by: 'gate',
    lines: ['I once held off six of them. Four. They were leaving.', 'Do I look taller from here? If I stand on this?'],
    after: { better_word: ['Seven feathers. I\'ve got them in my hat. I\'ve got the hat indoors, so it doesn\'t get rained on.'], wedding: ['She says that I snore like a cart. She says it to people. She\'s so proud.'] },
  },
  hedda: { name: 'Hedda Brask', title: 'Innkeeper, Verse Forty', look: 'folk_innkeeper', at: 'stanmoor', by: 'inn', vendor: 'last_word', inn: true, lines: ['The Last Word. You won\'t get it, love, but you\'re welcome to try.', 'Verse forty. "And Hedda poured." It cost me a cow and I\'ve had the custom of nine valleys off it.', 'Nobody stands on that table unless he\'s got his affairs in order.'] },
  stig: { name: 'Stig Half-Ear', title: 'Verse Fifty-One, Disputed', look: 'folk_trapper', at: 'stanmoor', by: 'square', lines: ['It was a bear. It was as big as that house. It was as big as that house\'s shed.', 'Come round this side. No, this side. That one\'s only for show.'], after: { half_ear: ['She came by, last week. The one from Galehold. She said, "How\'s the dog?" I said, "Dead these thirty years." She said, "Well then." WELL THEN! What does that mean?'] } },
  perrock: {
    name: 'Perrock', title: 'Champion Liar, Seven Cups', look: 'folk_peddler', at: 'stanmoor', by: 'well',
    lines: ['It\'s going to rain at four. That\'s my dad\'s brown one, she always goes about four.', 'I\'ve got seven cups. I keep my screws in them.', 'You mustn\'t count them. That\'s what he\'d say. You count them and they lose heart.'],
    after: { bell: ['I\'ve got it on. Under the shirt. It doesn\'t ring if I walk carefully. I\'ve been walking carefully.'], say_it: ['People come up and say sorry. I don\'t know what for. I had a very nice time. They laughed every time.'], wedding: ['Behind the water! I\'ve sat and had my dinner there, looking at it, once a week for fifty-five years.'] },
  },
  ketta: { name: 'Ketta Brask', title: 'Weapons, Verse Forty-Four', look: 'folk_smith', at: 'stanmoor', by: 'smithy', vendor: 'brask_steel', lines: ['Blunt for the feud, sharp for everything else. I\'ll want to know which. I\'ll want it in writing.', 'That one\'s called Difference. Because it settles them.'] },
  urs: { name: 'Urs Holloway-Up', title: 'Armour, Verse Forty-Five', look: 'folk_armorer', at: 'stanmoor', by: 'armory', vendor: 'urs_hides', lines: ['Hit me. Go on! In the coat. Not THERE.', 'I\'ve a coat here that turned nine spears. It was hanging up at the time, but it turned them.'] },
  jutta: { name: 'Jutta Pell-Mell', title: 'Everything Else', look: 'folk_grocer', at: 'stanmoor', by: 'store', vendor: 'everything', lines: ['Best rope in the Highmarch! Second best. It\'s rope. It\'s got two ends, and I\'ll stand by either of them.'] },
  hask: { name: 'Hask Varrick', title: 'Warrior Trainer, Verse Ten', look: 'folk_knight', at: 'stanmoor', by: 'longhouse', trainer: 'warrior', lines: ['Louder! He\'s got to know it\'s coming, or where\'s the honour in it? Where\'s the FUN in it?', 'Any fool can hit a man who\'s not looking. I\'ve done it. It was a very empty feeling. He went down like a tree.'] },
  ottild: { name: 'Ottild Crane-Foot', title: 'Mage Trainer, Reads Clouds', look: 'folk_magister', at: 'stanmoor', by: 'longhouse#2', trainer: 'mage', lines: ['I taught at Dawnhold for eleven years. Then I looked out of the window up here and thought, hello, that\'s not right.', 'They think I\'m mad because I write down the clouds. I think they\'re mad because they don\'t.'] },
  fenn: { name: 'Fenn Brask', title: 'Ranger Trainer, Not in the Song', look: 'folk_huntress', at: 'stanmoor', by: 'longhouse#3', trainer: 'ranger', lines: ['I was at eleven of those fights. I\'m in none of the verses. Think about that. That\'s the first lesson.'] },
  tobi: { name: 'Tobi Rasp', title: 'Stables, Verse Seventy', look: 'folk_carter', at: 'stanmoor', by: 'gate', stable: true, lines: ['Fastest horses in three valleys! Two. That one\'s the fastest. That one\'s the other one.'] },
  boast_board: { name: 'The Boasting Post', title: 'Work in Stanmoor', look: 'quest_board', at: 'stanmoor', by: 'notice_board', board: true, lines: ['Whatever is nailed up here, somebody has said out loud. Most of the nails are bent.'] },
  // ── Ledder's Bar ──
  barto: {
    name: 'Barto Ledder', title: 'Verses Made to Measure', look: 'folk_reeve', at: 'ledders_bar', by: 'townhouse',
    lines: ['What a face! What a stride! That\'s a two-cow face. For you, one and a half.', 'Everybody\'s in it, my dear friend. That\'s what makes it history.', 'We did a goose, once. Lovely family. Very generous about the goose.'],
    after: { say_it: ['Between ourselves, attendance is down. I\'m thinking of going into almanacs. People will always want to be told that it\'s going to rain.'] },
  },
  lisbet: {
    name: 'Lisbet Ledder', title: 'Toll, or a Good Excuse', look: 'folk_warden', at: 'ledders_bar', by: 'gate',
    lines: ['A silver. Or an excuse, if it\'s a good one. "I forgot" is a silver.', 'Yesterday I had a man who said that he was his own brother. I let him through. I\'m still thinking about it.'],
    after: { refrain: ['The pole\'s up. I\'m using it for washing.'], four_lines: ['I\'ve sung it to the baby next door. It went straight off. Not one of the ninety-nine\'s ever done that.'] },
  },
  colm: { name: 'Pip Ledder', title: 'Sundries, Verse Eighty', look: 'folk_grocer', at: 'ledders_bar', by: 'store', vendor: 'pole_side', lines: ['Hats, mostly. You\'d be amazed what comes off people when that pole goes up quickly.'] },
  veit: { name: 'Veit Ledder', title: 'Stables, Verse Eighty-One', look: 'folk_carter', at: 'ledders_bar', by: 'gate', stable: true, lines: ['Verse eighty-one\'s about a horse. I\'m the man holding it.'] },
  rate_board: { name: 'Rate Card', title: 'Work at Ledder\'s Bar', look: 'quest_board', at: 'ledders_bar', by: 'notice_board', board: true, lines: ['"MENTION, 1 cow. DEED, 2 cows. DEATH, HEROIC, 3 cows. WEATHER, included. RHYME, extra, by arrangement."'] },
  // ── Craghollow ──
  agna: {
    name: 'Agna Skarn', title: 'Foreman, Not in the Song', look: 'folk_miner', at: 'craghollow', by: 'mine_entrance',
    lines: ['Mind your head. Everybody minds it after.', 'Forty down, forty up. If it\'s forty I sleep.', 'They sing about swords. Ask one of them where a sword comes from. He\'ll say, "from his father".'],
    after: { held_door: ['I\'ve put a new door on Nine. Two inches thicker. I had a word with it.'] },
  },
  jonna: { name: 'Jonna Skarn', title: 'Saved Two Cows', look: 'folk_farmwife', at: 'craghollow', by: 'cottage', lines: ['Two cows. That\'s what it is, for a deed. I\'ve got them round the back.', 'He was five foot three. I want that got right.'], after: { two_cows: ['I\'ve named them. Door and Goose. I\'m not selling either.'], held_door: ['Nineteen men, and every one of them\'s chopped me a load of wood. I\'ve no more room for wood. I haven\'t said anything.'] } },
  dag: { name: 'Dag Skarn', title: 'Innkeeper, the Prop', look: 'folk_innkeeper', at: 'craghollow', by: 'inn', vendor: 'the_prop', inn: true, lines: ['The Prop. Because it\'s holding up the shop next door.', 'I went over the pass, once, and saw the other side. It\'s yellow. I came back.'] },
  rikke: { name: 'Rikke Skarn', title: 'Smith, Not in the Song', look: 'folk_smith', at: 'craghollow', by: 'smithy', vendor: 'skarn_iron', lines: ['It\'s not got a name. It\'s a hammer.', 'We make them, Stanmoor names them, Galehold loses them. It keeps us going.'] },
  greta: { name: 'Greta Skarn', title: 'Brought Up a Liar', look: 'folk_grocer', at: 'craghollow', by: 'store', vendor: 'greta_store', lines: ['I had the raising of Perrock. I tell people that before they tell me.', 'He was never any trouble. He\'d just come out with it, at table, with his mouth full. Clouds!'], after: { bell: ['Fifty-five years I told him, don\'t tell stories, Perrock. And he\'d look at me, and he\'d say, "I\'m not, Mam." And I\'d send him to bed.'] } },
  bastian: { name: 'Bastian Skarn', title: 'Pit Ponies', look: 'folk_carter', at: 'craghollow', by: 'square', stable: true, lines: ['They\'ll go anywhere, as long as it\'s got a roof on. Outdoors you\'ve to lead them.'] },
  shift_board: { name: 'Shift Slate', title: 'Work in Craghollow', look: 'quest_board', at: 'craghollow', by: 'notice_board', board: true, lines: ['Down on the left, up on the right. Underneath, in smaller chalk, anything that wants doing by somebody who is up.'] },
  // ── Galehold ──
  ulla: {
    name: 'Ulla Tolm', title: 'Chief, Verses Thirteen to Sixteen', look: 'folk_huntress', at: 'galehold', by: 'mead_hall',
    lines: ['You\'ve the look of somebody who\'s been talking to Morrit Varrick. It\'s the ringing in the ears. It\'ll pass.', 'Verse sixteen, I jump off the roof. I did. There was a cart.', 'Hold on to that rail. We lost a tax collector.'],
    after: { died_of: ['I\'ve cut the ribbon in two. She can have half. She can have the end with the jam on.'], wedding: ['Look at the two of them. You\'d think that nobody had ever been called a wet loaf before.'] },
  },
  esk: {
    name: 'Esk Tolm', title: 'Verse Ninety, Threw a Bucket', look: 'folk_corporal', at: 'galehold', by: 'gate',
    lines: ['If you see Brannick Varrick, tell him nothing. Tell him I said "nothing". Tell him how I said it.', 'I can throw a bucket forty feet. There\'s usually something in it.'],
    after: { better_word: ['Has he said anything? What did his FACE do?'], wedding: ['I threw the bouquet like a bucket. It\'s still up there.'] },
  },
  pim: { name: 'Pim Tolm', title: 'Innkeeper, Three Roofs', look: 'folk_innkeeper', at: 'galehold', by: 'inn', vendor: 'open_roof', inn: true, lines: ['The Lee Side. There isn\'t one, but people come in to argue about it.', 'Verse one, fine. Verse two, everybody\'s swaying. Then I put the good cups under the bench.'], after: { was_there: ['We\'ve put it right, the third verse. Thirty-eight people and two dogs. Not a pebble! He hummed.'] } },
  sunniva: { name: 'Sunni Tolm', title: 'Smith, Verse Twenty', look: 'folk_smith', at: 'galehold', by: 'smithy', vendor: 'tolm_smithy', lines: ['Everything up here gets a hole in the handle and a string through the hole. Then it\'s yours for longer.'] },
  hanne: { name: 'Hanne Tolm', title: 'Wool, Rope and Stones', look: 'folk_grocer', at: 'galehold', by: 'store', vendor: 'tolm_store', lines: ['In before he counts! That\'s what you call to children, at dusk. There\'s an old man on the top who counts his flock every night, and he\'s always one short.'] },
  kit: { name: 'Kit Tolm', title: 'Flew Once, Downward', look: 'folk_huntress', at: 'galehold', by: 'hide_hut', lines: ['Four seconds! People say that I fell. If it was falling, why did I have time to wave?', 'It\'s all in the wrist. I\'ve done both wrists.'], after: { long_feathers: ['Six seconds, and I went past the chapel window at the height of the clock. I\'m going to aim for the clock.'] } },
  jarro: { name: 'Jarro Tolm', title: 'Stables, Verse Seventeen', look: 'folk_carter', at: 'galehold', by: 'gate', stable: true, lines: ['We\'ve to put weights in the saddlebags. It\'s not for the load. It\'s for the horse.'] },
  weather_board: { name: 'Weather Door', title: 'Work in Galehold', look: 'quest_board', at: 'galehold', by: 'notice_board', board: true, lines: ['It used to be the north door. Everything is nailed on at all four corners, and somebody has also sewn it.'] },
  // ── The Ring ──
  bodil: {
    name: 'Bodil', title: 'Umpire of the Feud', look: 'folk_reeve', at: 'ring', by: 'square',
    lines: ['I\'m nobody\'s cousin. They had to send to Dawnhold. It took them a year to find me, and that\'s my qualification.', 'The goat went over the wall, came back over the wall and died on the wall. I\'ve had letters about that goat from people who weren\'t born.'],
    after: { no_edges: ['I\'ve been sharpening nothing but pencils for nineteen years, and I nearly missed it.'], say_it: ['I\'ve handed in the whistle. They asked me for the final score. I said, thirty-one, nil.'] },
  },
  runa: { name: 'Marta Sill', title: 'Tent, Pies, Bandages', look: 'folk_peddler', at: 'ring', by: 'tent', vendor: 'ring_side', lines: ['Pie before, bandage after. If it\'s the other way round I do a discount.'] },
  score_board: { name: 'The Score', title: 'Work at the Ring', look: 'quest_board', at: 'ring', by: 'notice_board', board: true, lines: ['TOLM 213, VARRICK 212. Under it: "goat, see over". The back is covered from top to bottom with goat.'] },
  // ── Out of doors ──
  tobber: { name: 'Tobber', title: 'Verse Twenty-Two, Fourth Man', look: 'skeleton', at: 'seven_cairns', spot: by('seven_cairns', 'nw', 175, { want: ['flat', 'offroad'] }), camp: [['gravestone', 0, -2], ['campfire', 0, 1.6], ['log_pile', 2.6, 0.4, 1.2]], lines: ['You wouldn\'t have a cushion?', '"And the fourth man fell." That\'s me. That\'s all of it. I used to keep bees.', 'Shh. Is somebody humming? No. All right.'], after: { kell: ['Nobody\'s got up since Tuesday. I had a whole afternoon. I looked at a beetle.'], wedding: ['Four lines! And I\'m not in one of them. I can\'t tell you how well I\'ve slept.'] } },
  uhl: {
    name: 'Uhl', title: 'Was There', look: 'ogre', at: 'upper_grazings', spot: by('gale_scarp', 'sw', 290, { want: ['flat', 'offroad'] }), camp: [['rubble', 5.6, -5], ['rubble', 7, -3.6, 1], ['log_pile', -5.4, -4.4]],
    lines: ['You have a hole in your coat. It is on the left. You knew about it.', 'It is raining. It will not rain for long. That is not so, I do not know that. It is raining.', 'This is a small rock. It is for "forty". There were thirty-eight.'],
    after: { ugmund: ['He told me that the moon was a cheese. I went out and looked at it for nine nights. I knew it was not. I enjoyed it. I have not told the others.'], say_it: ['They gave me a cup. It was a good cup. There were eleven people between me and the door, and none of them was running.'] },
  },
  rolf: { name: 'Rolf Skarn', title: 'Bareheaded', look: 'folk_miner', at: 'shaft_head', spot: by('shaft_head', 'ne', 165, { want: ['flat', 'offroad'] }), camp: 'fire', lines: ['Helmet? No. That\'s what I\'m doing here.', 'They like them shiny. We tried painting them brown. Now they\'ve got sixty, and two of those are brown.'], after: { gust: ['I\'ve got it back. There\'s still a bit of fluff in it. I\'m not going to take it out.'] } },
};
