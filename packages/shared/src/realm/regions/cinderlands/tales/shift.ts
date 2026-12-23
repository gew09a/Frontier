import { ask, defend, escort, kill, see, use } from "../../../author.ts";
import type { TaleDraft } from "../../../draft.ts";

/** What comes home on the first of the month, and who makes it: the night shift, the man who got out, and a chapel where it all happened before. Levels 42 to 45. */
export const SHIFT: Readonly<Record<string, TaleDraft>> = {
  first_of_month: {
    level: 42, name: "On the First of the Month", giver: "dilys", weight: 0.7,
    text: "Boots off. That's this year's shelf, that's last year's, and that thing at the end is where he started. It's supposed to be a cup.\n\nMy Evan had the grey cough. They gave him till spring. Then the Works said, send him to us, the Foundry's as hot as a loaf in there, he'll breathe. And he does! Ten years. He can't come out, but he gets a wage, and on the first of the month there's a parcel. They all make something. That's a bird. That was a bad month. That's a peony, from March.\n\nNow you look at that peony. He never could sew on a button. Take it to Verity Glim, and ask her who made it. Then ask Hubert what his brother sends.",
    wait: "Both hands! And don't breathe on it, it rings.",
    done: "No breath. What does she mean, no breath? How would you blow a.\n\nPut it back there, please. A bit to the left. Where it was.\n\nI've twelve rooms, there's twelve of us, and every single month we unpack them on this table and say, isn't he getting clever. And we do. We say it, one after the other, and then somebody puts the kettle on.",
    goals: [
      ask("verity", "Show Verity the peony", "Oh, that's. Give me the lamp. That's not my trade, dear, I couldn't do that, nobody could. You see here? When you blow, you've got to stop and breathe in, and it leaves a line, ever so fine. We all have them. You can tell people by them. There's no line on this. Whoever made it never took a breath."),
      ask("hubert", "Ask Hubert about his brother", "Ern? He sends me spoons. The first was more of a shovel. This one's from last month, hold it up. You can read a newspaper through that! It's no good for soup, I tried it, it came back up the handle. It was hot when I unpacked it, too. They always are. They're hot for days."),
    ], pay: { gear: ["wrists", "waist"] },
  },
  hatch: {
    level: 43, name: "The Man Who Hands Them Out", giver: "dilys", ender: "penhallow", after: ["first_of_month"], weight: 0.5,
    text: "I'll tell you who'd know. Mr Penhallow. He's the paymaster. He sits outside the Foundry wall at a hatch, and the parcels come out to him, and he puts the labels on. He brought me the first one himself. He stood in my kitchen with his hat in both hands and said that it was a cup.\n\nIt's round the back of the mountain. I can't leave the house, it's Bridget's day for the stove. Tell him I'd like to know how my husband is. Tell him that's not the same as well.",
    wait: "He'll offer you a form. Take the form, it settles him.",
    done: "Mrs Amory. Yes. Yes, room four. Oh dear.\n\nI'm not allowed to go in, you know. Nobody is, it lets the cold in. I sit on this side, and I push the wages through, and the parcels come out. In the first year they'd have a word with me. There was a man called Tull who did the cuckoo, very well. And one day I noticed that they'd stopped coughing, and I thought, how splendid.\n\nThen I noticed that I couldn't hear them breathe. I didn't write that down anywhere. I'm telling you because you've brought no paper.",
    goals: [see("Ask at the hatch")],
  },
  tags: {
    level: 44, name: "In, Out, In, In, In", giver: "penhallow", after: ["hatch"],
    text: "Every man has a brass tag. He hangs it up when he goes on, and he takes it down when he comes off. The boxes are out in the Yard, and I used to do the books from them. Then the Yardmaster had them locked. He said that there wasn't any need to trouble with it.\n\nIf I had six of those boxes, I could see who's hung up a tag this month. Then I'd know that the people I'm sending wages to are. I should be able to tell Mrs Amory something. The guards call themselves the Sluice, they're new, they're from outside, and I'm sorry to say that they hit people.",
    wait: "The boxes with the blue lids. Do mind yourself. I'd have to fill in the pink one.",
    done: "Ambrey, in. Tull, in. Amory, E., in. In. In. In.\n\nThere aren't any outs. I've three years here. Nobody's come off shift for three years. When do they sleep?\n\nAnd look at the tag. That was stamped brass, with a number on. It's gone soft, it's got a thumb pressed in it. And in the thumb there ought to be lines, oughtn't there? You've got them, I've got them. It's as smooth as a spoon.\n\nI'll get my hat. I'll have to tell her. Would you be so kind as to not say anything for a moment?",
    goals: [use("shift_box", 6, "Tally boxes emptied", "foundry_yard")], pay: { gear: ["shoulders", "neck"] },
  },
  came_off: {
    level: 43, name: "One Came Off", giver: "penhallow", ender: "merrick", after: ["hatch"], weight: 0.4,
    text: "There is something else. One of them did come out. I ought to have reported it, I've had the form here on the table for three weeks, and I keep putting my cup down on it.\n\nMerrick Sale, bench nineteen. There was a gap, one morning, and the same night some children saw a man down by the Low Kilns, trying to get into an oven. They said he was lit up. Would you see if he needs anything? I've got a blanket. I do see that it's a silly thing to send.",
    wait: "Along the river and then left. Please don't tell me how he is, unless it's good.",
    done: "Shut that! Whatever you've opened, shut it, you're letting it out.\n\nIs that a blanket? From Penhallow? Ah, bless him.\n\nPut it over that stone there. When that's warm, I'll sit on it. You've got to do everything one step ahead out here. It's like cooking, and you're the dinner.",
    goals: [see("Look for Merrick Sale")],
  },
  kiln_doors: {
    level: 43, name: "Were You Born in a Barn", giver: "merrick", after: ["came_off"],
    text: "Hold up your hand. See, the light goes round yours. It goes through mine. It begins in the feet, and I'm at about the knees.\n\nIt doesn't hurt, I'd not have you think that. I'd been a year drowning on dry land. And then you're in there, in the warm, and you breathe in, and it goes all the way down! I cried. We all did, the first day, and then we had soup.\n\nI can manage out here if the ovens stay shut. The wicks open them. They like to sit in the door and look out. Seven doors, and put your shoulder into it. And see off a few of those little perishers.",
    wait: "They stick, and then they don't. Mind your nose.",
    done: "Oh, that's better. That's nearly a room, that is.\n\nYou're wondering why I left. It's daft. I'd forgotten what weather was. You lie there after your shift and try to think, was it wet? What was wet like? So I went out to have a look. And there was a bit of drizzle on, only a bit, and I put my face up in it, and I heard my ear go. Tick! Like a cup.\n\nIt was lovely, though. It was just as wet as I'd thought.",
    goals: [use("kiln_door", 7, "Kiln doors shut", "low_kilns"), kill("cinderwick", 8, "Cinderwicks shooed off", "low_kilns")], pay: { gear: ["back", "feet"] },
  },
  granny_flue: {
    level: 44, name: "Mother of Wicks", giver: "merrick", after: ["kiln_doors"], hard: true, weight: 1.6,
    text: "They're open again. It's her. There's a big one. I reckon she was the first house that ever burnt down. She's got a snuffer on a chain, you could wear it for a hat.\n\nShe isn't wicked. She's counting. She goes round and looks in every oven, to see if they're all in, one to each. Only there's forty ovens, and she had thousands when they all lived up there. So it never comes out right, and she starts again, and she leaves every door open behind her. I've got until about Thursday.\n\nWhen she draws the fire in round her, get close, it's always best close in. And if it goes dark and you smell wax, duck.",
    wait: "I'd ask her to stop. But what would I say? I've never been able to find all of mine, either.",
    done: "That's it, then. They've all gone in by themselves, did you see? One to an oven. I can see them through the cracks, sat there like loaves.\n\nI went along and shut the doors on them. Quietly. I said good night to the first one, and then of course I had to do the lot.",
    goals: [kill("granny_flue", 1, "Granny Flue put out", "low_kilns")], pay: { gear: ["weapon", "head", "trinket"], rarity: "rare" },
  },
  walk_back: {
    level: 44, name: "A Bit of Weather", giver: "merrick", ender: "penhallow", after: ["granny_flue"],
    text: "I had another one this morning, in the wrist. Tick.\n\nIt's all right out here, don't think it isn't. I've seen a bird! But I keep on reaching for the rake at the start of shift, and there's no rake, and somebody will be doing mine for me. That'll be Tull. He's got a bad knee.\n\nI'd like to go in again. It's no distance, only it's all cold between here and there, and those Sluice lads don't like people walking about. Would you come along? We could go by the top path. It's further, but there's a view.",
    wait: "Slowly. I'm listening to my feet.",
    done: "I opened the hatch for him. One mustn't, but I did. He wiped his boots. He said, \"You can put down that the weather was very good.\"\n\nHe asked for his blanket to go to somebody who'd use it. So I've got it round me now. It's still warm. It's been warm for hours.\n\nAnd I could hear them inside, all asking him at once. What was it like? What was it like? I've sat here for ten years, and it had never crossed my mind to tell them.",
    goals: [escort("merrick", "foundry_yard", [["sluiceman"], ["sluiceman", "sluice_archer"], ["sluiceman", "sluiceman", "sluice_archer"]], 44, "Merrick seen to the door", "There it is. Look at that sky, though! What would you call that colour? No, don't say. I'll ask Tull, and he'll get it wrong, and that's the whole evening gone.")], pay: { gear: ["chest", "ring"] },
  },
  knocking_off: {
    level: 44, name: "Knocking-Off Time", giver: "penhallow", after: ["tags"],
    text: "There are two whistles. One is for starting, I hear that every evening. The other is for knocking off, and there's a spider living in it.\n\nThey do what the whistle says. That's the whole of the rule in there. So I've been thinking, and I haven't slept, and please stop me if it's wicked. If somebody were to sound the other one, they'd have to come to the door, wouldn't they? All of them. And I'd be at the hatch, and I could simply say, it's time.\n\nThe Sluice would come running. You'd have to stand there and keep on sounding it. I'd do it, but I can't whistle and look at the same time.",
    wait: "The one on the left. It'll cough first.",
    done: "They stopped. Did you hear it? All those hammers. And then the feet, hundreds of feet, they came right up to the other side of the door, and stood there.\n\nI said, it's time. You can go home. I said it twice, my voice went.\n\nAnd somebody said, ever so politely, \"Is it cold out, Mr Penhallow?\"\n\nI looked. I put my hand out. I said, there's a bit of a wind.\n\nAnd they all went back.",
    goals: [defend("shift_whistle", [["sluiceman", "sluice_archer"], ["sluiceman", "sluiceman"], ["sluiceman", "night_stoker", "sluice_archer"]], 44, "The other whistle sounded", "foundry_yard")], pay: { gear: ["legs", "waist"] }, weight: 1.2,
  },
  brandle: {
    level: 45, name: "Shut the Door", giver: "penhallow", after: ["knocking_off"], hard: true, group: 2, weight: 1.8,
    text: "The Yardmaster has told his archers to shoot at the wives. Twelve ladies and a ham. They're coming on the first.\n\nHarl Brandle. He was a good foreman, he used to carry their messages in himself. And one winter one of the wives got past him, she only wanted to see, and she left the door open behind her. It was twenty below. Eleven men went, just like that, all along the first bench, like a shelf coming down. He swept them up. He hasn't let anybody through since, and I can't tell you that he's wrong.\n\nHe'll give you one warning. Then it's a straight line, very fast. I've brought your form, you needn't sign it until afterwards.",
    wait: "He's got a little brush on his belt. Please don't mention it.",
    done: "His keys. And the brush, oh dear, you brought the brush.\n\nThere are eleven jars in his hut. I went in to look for the duty roster. With names on, in a row, by the bed. He'd got all of them, every last bit. And there's a tray, with a lamp, and tweezers. He'd been trying to work out which went where.\n\nI'll take those to Mistress Glim. I'll take them on my knee.",
    goals: [kill("yardmaster_brandle", 1, "Yardmaster Brandle stopped", "foundry_yard")], pay: { gear: ["head", "weapon", "legs"], rarity: "rare" },
  },
  gloves: {
    level: 45, name: "Twelve Pairs", giver: "dilys", after: ["brandle", "walk_back"],
    text: "We went, all twelve of us. And I stood in front of that door with my hand on it, and I could feel it right through my glove, and I thought, if I open this I'll kill him. So I didn't. We ate the ham.\n\nNow there's a hatch, and he could put his arm out. But Sybil says that there's only one thing I could hold him with and still have a hand afterwards, and that's salamander. Not off a live one! They cast them, up on Old Mother, they rub them off on the rocks like a stocking. Six good skins, twelve pair. I've cut the pattern out already, I used the lid off the parcel.",
    wait: "From the belly side, if you can. It's softer. You'll look a sight carrying them.",
    done: "Oh, that's like kid! That's beautiful. I'll have these done by Thursday, and Bridget can do the thumbs, she's got the patience.\n\nMr Penhallow has said he'll leave the hatch on the latch, on the first, at four. He says that he can't know anything about it. He asked me what time would suit, so that he'd know when not to.",
    goals: [use("cast_skin", 6, "Cast skins", "old_mother")], pay: { gear: ["hands", "shoulders"] },
  },
  // ── The Glass Chapel ──
  cards: {
    level: 43, name: "The Best Leading in the Country", giver: "juniper", after: ["tongs"],
    text: "Look at that work, dear! Four hundred years old, not a pane's shifted. And nobody comes, because of the sisters, and they're no trouble, they only don't care for draughts.\n\nI used to think it was a church, but it's got beds in. Rows and rows, all round a great big stove, and at the end of every bed there's a card. I can't read them, I've got my windows on, I can't bend. Would you do me six? I've been walking past those people for years, and I don't even know what to call them.",
    wait: "If one of them holds out a hand, she wants you to shut the door. That's all it ever is.",
    done: "\"Bram Oake. The grey cough. Brought in on a hurdle.\" And then it's, \"Breathes well.\" Oh, that's nice. \"Breathes well. Breathes well. Very cheerful. Asks for nothing.\" And then, \"Please do not open the window.\"\n\nAre they all like that? All six? \"Asks for nothing.\" It's a funny thing to put on a card.\n\nThey weren't sisters at the start, you know, all of them. Some of the wimples have got beards.",
    goals: [use("bed_card", 6, "Cards read", "glass_chapel")], pay: { gear: ["neck", "trinket"] },
  },
  prioress: {
    level: 44, name: "Keeps the Fire In", giver: "juniper", after: ["cards"], hard: true, weight: 1.6,
    text: "I went in at dusk to say thank you. I do that. And there was somebody at the stove, a big tall one, raking it, and there's been nothing in that stove for two hundred years. She turned round. She'd got a face like the inside of a lamp. I said, evening! And she said, \"Were you told?\"\n\nTold what? And then half the west window came down, and I ran, and I broke a pane. I never break a pane.\n\nShe's got a book on a chain. I'd dearly like to know what it is that I ought to have been told. When she rings you round with glass, dear, get in close to her, it's quite calm there.",
    wait: "She did ask nicely. I'll say that for her.",
    done: "Read it out, I've not got my eyes in. \"We took them in and they breathed, and we were glad. But we had not told them that they would never again be cold, or old, or go home. We did not know it. So we have stopped the stove, and stand here, that nobody else be let in who has not been told.\"\n\nOh, my dear.\n\nWhat's the next page? \"In the year of the goats she fell to the lintel, and in the ash the whole house walked abroad for nineteen days, and sang, and were not cracked.\" Well, that's something. I'm glad they got out for a bit.\n\nThere's a name in the front, look, in pencil. It's a boy's hand. \"E. Quarrel, his book.\"",
    goals: [kill("prioress_lucent", 1, "Prioress Lucent answered", "glass_chapel")], pay: { gear: ["offhand", "trinket", "chest"], rarity: "rare" },
  },
  // ── Inside: only once there is a Foundry one can go into. Nothing else waits for these ──
  night_shift: {
    level: 45, name: "Dilys Says Sit", giver: "dilys", after: ["gloves"], hard: true, group: 3, weight: 1.8,
    text: "He put his arm out. It was his, I'd know it anywhere, it's got the kink where the cow stood on him. And I held on to it, and I said, how are you. And it squeezed, and then it went back in, and I heard the rake start up.\n\nThey tell me he's First Stoker, and he doesn't stop. Not for his dinner, not for the others. He was always a one for not sitting down. You're the only person I know who's quick enough through a door not to let the cold in.\n\nMake him stop. Take some people, he's strong as a horse. If he doesn't know you, say, Dilys says sit.",
    wait: "Just five minutes. That's all I ever asked for when he was at home, too.",
    done: "He sat down? What did he say?\n\nYes. That's him. He'd say thank you to a door.\n\nI've got a clean shirt here, I've ironed it four times now. Verity says it would go up like paper, but that she could blow him one, buttons and all. I said, don't be so silly. And then I asked her how long it would take.",
    goals: [kill("evan_amory", 1, "Evan Amory made to stop", "foundry_yard", { inside: "ash_foundry" })], pay: { gear: ["chest", "ring", "hands"], rarity: "rare" },
  },
  overseer: {
    level: 45, name: "For Their Own Good", giver: "penhallow", after: ["brandle"], hard: true, group: 3, weight: 1.8,
    text: "Overseer Gault has bricked up the hatch, from the inside. There's a note. \"To avoid distress.\"\n\nI've known Matthias Gault for ten years, and he's never raised his voice. He believes that they're happy, and that they're only happy as long as nobody asks them. He may be right! I've thought so myself. But now they've heard about the drizzle.\n\nHe has nine pipes down there, and a hand on every valve. When he's desperate he'll open them all, one after the other. I drew you this, it's which one comes next. I've been listening to that wall for a very long time.",
    wait: "The one that's just blown is the safe one. I've written it in capitals.",
    done: "There's a hand. There's a hand through the bricks! Good evening. Good evening, yes, how do you do, it's me, I'm Penhallow. It's raining. No, not much. It's more of a mist, really, it comes and goes. There's a bird on the wall. A brown one.\n\nDo excuse me. They'd like me to describe it.",
    goals: [kill("overseer_gault", 1, "Overseer Gault relieved", "foundry_yard", { inside: "ash_foundry" })], pay: { gear: ["weapon", "shoulders", "back"], rarity: "rare" },
  },
};
