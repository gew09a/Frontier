import { by } from '../../author.ts';
import type { PersonDraft } from '../../draft.ts';

/** Three lots of people who came up for three reasons: to be struck, to complain, and to be left alone. */
export const PEOPLE: Readonly<Record<string, PersonDraft>> = {
  // ── Highanvil ──
  dorit: {
    name: 'Dorit Hale', title: 'Struck Nine Times', look: 'folk_corporal', at: 'highanvil', by: 'mead_hall',
    lines: ['Ground first. Then hands. There. Now we can be friends.', 'Nine. The first one\'s a surprise, the second\'s a coincidence. After the third your neighbours have a word with you.', 'Smell that? Like a hot penny? Then stand over there for a minute.'],
    after: { rope: ['Quiet on the ridge. I had four people on last night and nothing hit them. They came down quite put out. I gave them the soup anyway.'] },
  },
  odd: {
    name: 'Odd of the Twice-Struck', title: 'Struck Once, Badly', look: 'folk_miner', at: 'highanvil', by: 'longhouse',
    lines: ['It took my left eyebrow and it gave me north. That way. Go on, turn me round. That way.', 'I\'m from the wet woods. You\'d never know. I\'ve dried out.'],
    after: { still_shouting: ['"Pudding." He did it on purpose! He never lost that one, that\'s his favourite.'] },
  },
  tessa: {
    name: 'Tessa Clapper', title: 'Bellfounder, Struck Twice', look: 'folk_smith', at: 'highanvil', by: 'smithy#2',
    lines: ['Every one of them\'s got a name in it, on the inside, where it tickles.', 'I\'m deaf in this ear and I\'ve got perfect pitch in the other. So I\'m always right, and I never hear about it.'],
    after: { come_about: ['I\'ve not had the order this year. First time in fifty-five. I went and stood in the yard for a bit.'] },
  },
  amity: { name: 'Amity Crewe', title: 'Taught Lightning to Sit', look: 'folk_monk', at: 'highanvil', by: 'cottage', lines: ['They\'re perfectly bright. It\'s their concentration.', 'Not "zap". We never said "zap". We said "discharge", and we said it with our hands in our laps.'], after: { headmaster: ['I\'ve a few of them in, of an evening. They sit on the curtain rail. I read to them. They can\'t sit still, but they\'ve never once missed.'] } },
  haldis: { name: 'Haldis Rook', title: 'Weapons, Struck Four Times', look: 'folk_smith', at: 'highanvil', by: 'smithy', vendor: 'rook_blades', lines: ['Wooden grip, every one. You only learn that once.', 'I do my best work about a second after it hits.'] },
  corwen: { name: 'Corwen Pitch', title: 'Armour, Wooden Buttons', look: 'folk_armorer', at: 'highanvil', by: 'armory', vendor: 'pitch_coats', lines: ['Mail? Up here? I\'ll sell it you. I\'d wear it at home. I\'d wear it in bed.'] },
  nan: { name: 'Nan Tiller', title: 'Sundries, Not Yet Struck', look: 'folk_grocer', at: 'highanvil', by: 'store', vendor: 'not_yet', lines: ['I only came up with my husband. Eleven years! They\'re all very kind about it. They say it\'s bound to come.', 'I stood on the roof in March, with a spoon. Nothing.'] },
  gil: { name: 'Gilbert Rowe', title: 'Innkeeper, Struck Three Times', look: 'folk_innkeeper', at: 'highanvil', by: 'inn', vendor: 'earth_wire', inn: true, lines: ['The Earth Wire. Tea\'s black, milk\'s a rumour.', 'Don\'t mind the clocks. That one\'s right twice a day, and it\'s never the same twice.'] },
  berrin: { name: 'Berrin Holt', title: 'Warrior Trainer, Struck Six Times', look: 'folk_knight', at: 'highanvil', by: 'longhouse#2', trainer: 'warrior', lines: ['Four hours on. Feet apart. If you\'re thinking about being brave, you\'ve too much time.'] },
  isaura: { name: 'Isaura Quill', title: 'Mage Trainer, Struck on Purpose', look: 'folk_magister', at: 'highanvil', by: 'longhouse#3', trainer: 'mage', lines: ['Once, and I\'d asked for it. I\'d a notebook. I found the notebook later.'] },
  wendel: { name: 'Wendel Tray', title: 'Ranger Trainer, Struck Twice', look: 'folk_huntress', at: 'highanvil', by: 'watchtower', trainer: 'ranger', lines: ['I can hear it coming about as long as it takes to say "oh". I\'ve got quite good at "oh".'] },
  joss: { name: 'Joss Arden', title: 'Stables, Struck Five Times', look: 'folk_carter', at: 'highanvil', by: 'gate', stable: true, lines: ['The horse has had it six. We don\'t talk about it, but he goes in front.'] },
  plate_board: { name: 'Iron Plate', title: 'Work in Highanvil', look: 'quest_board', at: 'highanvil', by: 'notice_board', board: true, lines: ['Everything on it is written in soot. Some of it was not written by anybody.'] },
  // ── Rod Camp ──
  marten: { name: 'Marten Sole', title: 'Watch Leader, Struck Twelve Times', look: 'folk_sergeant', at: 'rod_camp', by: 'square', lines: ['See that valley? No. Well, there\'s one down there. Somebody\'s got washing out. That\'s who that one was for.', 'Twelve. I tell the young ones it doesn\'t hurt. I tell them that afterwards.'], after: { what_didnt: ['We take what we can reach. And he\'s been taking all the rest. I went out and saluted a cloud. I felt a fool. I\'m going to do it again.'] } },
  betha: { name: 'Betha Sole', title: 'Soup', look: 'folk_farmwife', at: 'rod_camp', by: 'tent', vendor: 'soup', lines: ['It\'s hot, it\'s brown, and it\'s got barley in. If it\'s got a spark in, that\'s extra.'] },
  rod_board: { name: 'Watch Roster', title: 'Work at Rod Camp', look: 'quest_board', at: 'rod_camp', by: 'notice_board', board: true, lines: ['Four hours a line. Next to some of the names is a small drawing of a bolt, and under it a tally.'] },
  // ── Thunder Steps ──
  osgood: {
    name: 'Osgood Tilley', title: 'Forty-Third', look: 'folk_farmer', at: 'thunder_steps', by: 'square',
    lines: ['I\'m not one to make a fuss. It was a greenhouse. It was forty-one panes. I\'ve got the number of the panes.', 'Tilley. Forty-third. I was forty-fourth until poor Mr Bream.', 'I\'ll say no more about it. It was a Tuesday, about ten past four.'],
    after: { what_didnt: ['Forty-one panes. I\'ve been over and over it. I had a lovely crop of tomatoes, that year. I\'d never thought to ask what else I\'d had.'], rope: ['I\'ve got a blister. Look! I\'ve written home about it. I said, dear all, I\'ve got it sorted out.'] },
  },
  winifred: { name: 'Winifred Stamp', title: 'Twelfth, Takes the Minutes', look: 'folk_reeve', at: 'thunder_steps', by: 'townhouse', lines: ['It is minuted that nobody pushed.', 'Any other business is on Thursdays. There has always been other business.'], after: { door: ['It is minuted that the door was not locked. I have written it very small.'] } },
  mrs_peverell: { name: 'Mrs Peverell', title: 'Nineteenth, Innkeeper', look: 'folk_innkeeper', at: 'thunder_steps', by: 'inn', vendor: 'short_wait', inn: true, lines: ['The Short Wait. My husband named it. He\'s Twentieth. I looked round one day and there he was.', 'Our eldest\'s in the queue. He was born in it. He\'s got nothing to complain of, poor lamb, he feels it dreadfully.'] },
  clement: { name: 'Clement Voss', title: 'Seventh, Sundries', look: 'folk_grocer', at: 'thunder_steps', by: 'store', vendor: 'seventh', lines: ['Hail, since you ask. On a cake. An outdoor cake, with a hundred and twenty people round it. I\'m only saying.'] },
  tobias: { name: 'Tobias Ling', title: 'Thirty-First, Stables', look: 'folk_carter', at: 'thunder_steps', by: 'gate', stable: true, lines: ['I\'ll take you anywhere, only somebody\'s got to hold my place. No, not him.'] },
  perrock: {
    name: 'Perrock', title: 'Forty-Fourth, About the Salt', look: 'folk_peddler', at: 'thunder_steps', by: 'square',
    lines: ['I\'m behind that gentleman. I don\'t mind. I\'ve been fifty-five years getting here, I can do a few more weeks.', 'I came up the back way, behind the water. My legs went. I\'d forgotten that it was all stairs.', 'They keep asking me what I\'m complaining about. I say, nothing. They\'ve been ever so worried.'],
    after: { come_about: ['I\'m only down here to give up my place. Mam says that I\'m to have my old bed. It\'s this long. I\'ve put a chair on the end of it.'] },
  },
  steps_board: { name: 'Suggestions', title: 'Work at Thunder Steps', look: 'quest_board', at: 'thunder_steps', by: 'notice_board', board: true, lines: ['The oldest one says "Kindly look into this." The newest one says "We refer to our previous."'] },
  // ── The Eyrie ──
  talla: {
    name: 'Talla Tolm', title: 'Had About Enough', look: 'folk_farmwife', at: 'eyrie', by: 'lodge',
    lines: ['He says hello. He didn\'t, he\'s counting, but he\'d want to have.', 'It\'s this knee. It\'s going to do something about four o\'clock. The knee\'s never wrong, it\'s only never specific.', 'Did you get the wet one, in May? Was it all right? You\'d say if it wasn\'t.'],
    after: { come_about: ['Seven cups! What for? He won\'t tell me. He goes red. I said, was it for something nice?'], thank_you: ['I\'ve put it on the shelf, where the salt was. He\'s read it four times. He says that the spelling\'s better than it was in his day.'] },
  },
  hanno: {
    name: 'Hanno Varrick', title: 'Counts', look: 'folk_farmer', at: 'eyrie', by: 'barn',
    lines: ['What? Speak up. No, that\'s her. That\'s thunder. What?', 'Four hundred and eleven. No. Don\'t talk to me. Four hundred and. One, two.', 'How are they, down there? Still at it? Has anyone fixed that dog?'],
    after: { come_about: ['Four hundred and twelve. I\'ve been round five times. It keeps coming out right. I don\'t know what to do with my hands.'], rope: ['Look at them all, hanging on to that. That one\'s got gloves on! I said to her, who are all these people? She said, "They\'ve come to complain." I said, what about?'] },
  },
  dilly: { name: 'Dilly Prosper', title: 'Left Her Own Party', look: 'folk_innkeeper', at: 'eyrie', by: 'inn', vendor: 'quiet_end', inn: true, lines: ['The Quiet End. There\'s a table for people who want to talk, and it\'s outside.', 'I went out for some air. That was, what, the year of the big pears?'] },
  rupert: { name: 'Rupert Amory', title: 'Left a Dance, Sundries', look: 'folk_grocer', at: 'eyrie', by: 'store', vendor: 'left_early', lines: ['They said "one more, Rupert". I have never cared for that sentence. I walked uphill until nobody was saying it.'] },
  ysa: { name: 'Ysa Low', title: 'Left a Meeting, Stables', look: 'folk_carter', at: 'eyrie', by: 'gate', stable: true, lines: ['I still raise my hand before I speak. You can take the woman out of the meeting.'] },
  yard_board: { name: 'Yard Gate', title: 'Work at the Eyrie', look: 'quest_board', at: 'eyrie', by: 'notice_board', board: true, lines: ['Names of beasts, chalked, with a stroke for every one that is in. At the bottom is a line without a stroke. It has been written over so often that the wood is worn.'] },
  // ── Climbers' Rest ──
  gundel: { name: 'Gundel Ott', title: 'Keeps the Last Hut', look: 'folk_innkeeper', at: 'climbers_rest', by: 'lodge', vendor: 'last_hut', inn: true, lines: ['I\'ve a book they all sign, going up. I\'ve another one for coming down. That one\'s thinner.', 'They all ask me what\'s at the top. I say, "Down."'] },
  ranulf: { name: 'Sir Ranulf Peake', title: 'First to the Top, Shortly', look: 'folk_knight', at: 'climbers_rest', by: 'tent', lines: ['Capital conditions! Tomorrow, I think. Or the day after. One mustn\'t be hasty about being first.', 'I have brought eleven flags. In case one of them isn\'t noticed.'], after: { kettle: ['A kettle! Well, well. I\'ve struck out "first". I\'m considering "forty-second, and quite the best dressed".'] } },
  hut_board: { name: 'Hut Door', title: 'Work at Climbers\' Rest', look: 'quest_board', at: 'climbers_rest', by: 'notice_board', board: true, lines: ['Every climber has carved his name on it on the way up. There is hardly any door left.'] },
  // ── Out in it ──
  tirza: { name: 'Tirza', title: 'Washes the Sky', look: 'folk_farmwife', at: 'widow_tarn', spot: by('widow_tarn', 'n', 160, { want: ['flat', 'offroad'] }), camp: [['campfire', 0, 1.4], ['tent', -3.2, -2, 0.6], ['barrels', 2.4, -1], ['fish_rack', 3.6, 1.6]], lines: ['Whites on a Monday, greys on a Tuesday, and a red one in with them by itself in cold, or you\'ll know about it.', 'Widow? No. He\'s in the hut with his feet up. "Widow Tarn" was here before me. I think it\'s a shame about her, whoever she was.'] },
  corin: { name: 'Corin Vane', title: 'Says Where They Are Blowing', look: 'folk_monk', at: 'drying_ground', spot: by('drying_ground', 'e', 110, { want: ['flat', 'offroad'], within: 60 }), camp: [['campfire', 0, 1.6], ['tent', -4, -3, 0.6], ['banner', 4, -2]], lines: ['South-west, and backing. That\'ll be the Highmarch. They\'ll have him in the porridge by six.', 'The shy ones hang about for a bit, and then they go all at once. The loud ones go straight off, and you hear them hit the hill.', 'I\'m not a priest. I just wet my finger.'] },
  wilfred: { name: 'Wilfred Orme', title: 'Looking for a Tree', look: 'folk_farmer', at: 'ledges', spot: by('ledges', 'e', 110, { want: ['flat', 'offroad'], within: 60 }), camp: [['campfire', 0, 1.6], ['tent', -4, -3, 0.6], ['log_pile', 4.6, -2]], lines: ['Have you seen a pear tree? About so high. It was in my garden on the Monday.', 'I followed it. You\'d be surprised how far you can follow a tree, if you know it well.', 'If you find half a cart, that\'s not mine. Mine was the whole cart.'], after: { pear_tree: ['Twelve. There was one round the back that I\'d missed. Sit down, there\'s room, only mind the swing. I know. But I\'ve put it back up.'] } },
  emeric: { name: 'Professor Emeric Lodd', title: 'Observing', look: 'folk_magister', at: 'observatory', spot: by('observatory', 'n', 160, { want: ['flat', 'offroad'] }), camp: [['tent', -3, -2, 0.5], ['campfire', 0, 1.2], ['crates', 2.6, -1.4], ['signpost', 3, 1.4]], lines: ['Cloud. Cloud. Cloud. One has written it eleven thousand times. One had hoped for a star.', 'The instruments are perfect. It\'s the sky that wants adjusting.'], after: { lenses: ['I have written to Miss Crane-Foot. I began "Dear Madam", and then I crossed that out, and put "Help".'] } },
  lucas: { name: 'Lucas Thole', title: 'Came Up for the Quiet', look: 'folk_monk', at: 'stone_choir', spot: by('stone_choir', 'w', 165, { want: ['flat', 'offroad'] }), camp: 'tents', lines: ['Shh. No. It\'s all right. It wasn\'t you, it was the tent.', 'I had a flat over a cooper\'s, and under a dancing master.'], after: { humming: ['It\'s a fifth. I turned that one by mistake, and now it\'s a fifth. I\'ve been up all night. I\'ve written eleven pages.'] } },
  sabeen: { name: 'Sabeen', title: 'Walked for Two Months', look: 'folk_warden', at: 'dry_camp', spot: by('dry_camp', 'e', 170, { want: ['flat', 'offroad'] }), camp: [['campfire', 0, 1.4], ['tent', 3, -2, -0.6], ['barrels', -2.4, -1.2], ['barrels', -3.6, 0.2]], lines: ['I have carried this jar here empty. It weighs more on the way up than you would think.', 'My daughter asked me what rain sounds like. I did it on the table with my fingers.'], after: { nettie: ['It is Thursday. She will be over the ridge by now. My daughter will be standing in the yard, with her mouth open. I hope that nobody tells her to come in.'] } },
  ilka: { name: 'Ilka', title: 'Does the Running', look: 'folk_huntress', at: 'near_cloud', spot: by('near_cloud', 'se', 150, { want: ['flat', 'offroad'] }), camp: 'fold', lines: ['He points and I run. He used to do both.', 'That\'s Marigold, that\'s Gladys, that\'s Old Trouble. That one\'s just some mist, but she\'s keen.'] },
  nettie: { name: 'Nettie', title: 'A Small Brown Cloud', look: 'storm_elemental', at: 'near_cloud', spot: by('near_cloud', 's', 120, { want: ['flat', 'offroad'], within: 30 }), camp: [['fence', -5, -4], ['fence', 5, -4.4], ['barrels', 0, -6]], lines: ['She drifts a little closer. It gets slightly cooler.', 'There are three notches in her left side, very neat. She does not mind being looked at.', 'She rumbles. It might be her stomach.'] },
};
