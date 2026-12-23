import { collect, escort, kill, see, use } from "../../../author.ts";
import type { TaleDraft } from "../../../draft.ts";

/** Cinderwell: ground that is tired, wells that are warm, and two hundred people waiting for the weather. Levels 40 to 42. */
export const FIELDS: Readonly<Record<string, TaleDraft>> = {
  arrivals: {
    level: 40, name: "Where Is the Smoke", giver: "ferrin", ender: "tamar", weight: 0.4,
    text: "Look up. No, higher. That's her. That's Old Mother. People come all this way and they say, where's the smoke? And I say, you're eleven years late, madam, have a crust.\n\nIf it's work you want, see Tamar Threefall, by the longhouse. If she's got a stick in her hand, don't ask about the stick. Or do, I've a load of squash to get out from under these horses before they find out what it is.",
    wait: "The longhouse. It's the long one.",
    done: "Did he do the one about the smoke? He does it for everybody. His father used to do one the other way round.\n\nSo. You've legs, you've a weapon, and you didn't laugh. Sit down and I'll tell you what we've got. It won't take long, because what we've got is nothing, and I mean that as a measurement.",
    goals: [see("Speak with Tamar Threefall")],
  },
  depth: {
    level: 40, name: "Nothing, to the Nearest Finger", giver: "tamar", after: ["arrivals"],
    text: "There's a stick in every field on the Long Acres, and on the first of the month somebody reads them. Three fingers of ash is a year. Four's a good one. An arm, and you dig for the goat. And then you sow in it, and you can sow buttons.\n\nI've written nought for eleven years. I know what the sticks say. But my knees are done, and if nobody goes and reads them then it isn't nought any more, it's only nothing. Six will do me for this month.",
    wait: "Read it at the ground, not standing up. People cheat without meaning to.",
    done: "Nought, nought, nought, nought, nought, and here you've put \"none\". Well, that's a stranger's hand. I'll leave it in, it brightens the page.\n\nThe rye used to come up to my shoulder. You'll have seen where it comes to now. It's got very polite, that rye. It doesn't want to be in anybody's way.",
    goals: [use("depth_stick", 6, "Depth sticks read", "long_acres")], pay: { gear: ["head", "feet"] },
  },
  rye: {
    level: 40, name: "Bread of the Eleventh Year", giver: "bethan",
    text: "You'll be hungry, and I'll be honest with you, it's squash. It's been squash since spring, because Dob grows it and he can't stop. What I want is to bake. And for that I want seven sheaves of black rye off the Long Acres, the good ears, if you can tell which those are.\n\nThere'll be beetle in it. It crunches, so you'll know. I had a gentleman from the harbour tell me that was the finest seed loaf he'd ever eaten, and I said, yes, seeds.",
    wait: "If it's black, that's right. If it walks, put it back.",
    done: "Look at that. Half of this is only straw with ideas. When I was a girl you couldn't close your hand round an ear of it.\n\nIt'll do. There's a loaf in there if I'm stern. You have the crust, that's the best part. It's the part that's had to put up with the most.",
    goals: [use("rye_sheaf", 7, "Sheaves of black rye", "long_acres")], pay: { goods: { black_crust: 4, potion: 2 } }, weight: 0.9,
  },
  beetles: {
    level: 40, name: "A Little House for Her", giver: "dob",
    text: "There she is. Isn't she coming on? A hundred and ten pounds. I know you're not supposed to have a favourite. She's going up to the show at Slagholm, if I can get her there without anything taking a bite out of her.\n\nIt's the beetles, you see. They come up for the warm, and they'll go through a squash like it was a door, I mean like it was open. But the shells on them! Hard as plate. If I had six good backs I could build her a little house. Would you? They come at you in threes, so it's soon over.",
    wait: "Shells, mind, not legs. I've got legs.",
    done: "Oh, that's lovely. Those are proper slates. She's got a better roof than I have, now.\n\nI was up half the night, I thought it was finally coming down. The sky had that look. It was a goose. Here, have these, they were in the shed under the string. I don't know whose they were, but he must have been careful, look, they're hardly bent.",
    goals: [collect("clinker_beetle", 6, "Good beetle shells", "long_acres", 0.5)], pay: { gear: ["hands", "wrists"] },
  },
  old_iron: {
    level: 40, name: "Good Iron, Badly Thrown Away", giver: "ragna",
    text: "Slagholm throws away more iron than I've ever owned. It's down on the Clinker Heaps, stuck in the slag like currants. They'd sell it to me, if I went up there. At their price, with a form.\n\nSix lumps. Knock the glass off. There's a crew down there who call themselves Slagjacks and say the heap is theirs, and I've seen no form for that either. Move a few of them along, so I can send the boy tomorrow.",
    wait: "If it rings, it's iron. If it swears, it's a Slagjack.",
    done: "Good weight. Now that's odd, look at this one. That was the end of a pipe. Thick as my leg, and it's cooked right through.\n\nThirty years I've worked iron and I couldn't get it that colour. I'd have to climb up there and hold it in her mouth.",
    goals: [use("old_iron", 6, "Lumps of old iron", "clinker_halt"), kill(["slagjack", "slagjack_slinger"], 6, "Slagjacks moved along", "clinker_halt")], pay: { gear: ["waist", "legs"] },
  },
  hot_wells: {
    level: 41, name: "Warm", giver: "corm", after: ["depth"],
    text: "Well's warm.\n\nWasn't. In my father's time it made your teeth ache. Field wells, I couldn't say. Never asked them.\n\nDraw four. Put your hand in. Count ten.",
    wait: "Hand in. Ten.",
    done: "All four? And hotter the nearer to her?\n\nThen she isn't dying. People say it, she's old, she's dying, be kind to her. I've buried people. They don't get warmer.\n\nThat's the most I've said since the wedding, and there I was asked.",
    goals: [use("field_well", 4, "Wells tried by hand", "long_acres")], pay: { gear: ["neck", "ring"] }, weight: 0.9,
  },
  ricks: {
    level: 41, name: "Lights in the Acres", giver: "tamar", after: ["depth"],
    text: "You'll have seen lights in the fields, after dark. We used to think it was people. It's cinderwicks. They're what is left over when a house burns down with nobody there to put it out. My grandmother told me that, and she was against candles generally.\n\nThey used to live up in her, by the thousand, like sparrows in a chimney. Now they're in my ricks. They only want to get in out of the cold, and you can see where that leads. Beat out five, and see off whatever's standing round them looking sorry.",
    wait: "Wet sacking. Beat down, not across.",
    done: "Five saved, or near enough. That one's only good for smoking hens.\n\nIt isn't spite, is it? I was watching you from the gate. The last one got away from you, and it went and stood by the lamp on the wall and held out both hands to it. I've seen my own father stand like that.",
    goals: [use("smoking_rick", 5, "Ricks beaten out", "long_acres"), kill("cinderwick", 8, "Cinderwicks seen off", "long_acres")], pay: { gear: ["back", "shoulders"] },
  },
  old_harrow: {
    level: 42, name: "Who Ploughs at Night", giver: "dob", after: ["beetles", "depth"], hard: true, weight: 1.6,
    text: "Now don't tell Tamar, she's enough on. Somebody's ploughing my north field. By night, straight as a ruler, four foot deep, and no hoof marks. My first thought was, that's neighbourly.\n\nThen he ploughed the shed. It's a worm. Old Harrow, my dad called him, he said he was as long as a Sunday. And he's coming this way a furrow a night, and she's only got a little house made of beetles.\n\nSquash'll fetch him up. Not her! Three of her sisters, in the open rows. He comes up right where you're standing, so don't get fond of the place.",
    wait: "If the ground hums, step off it. If it stops humming, I'd run.",
    done: "Is he? Right through? Oh.\n\nOnly I went and had a look, while you were at it, at the rows he turned in the spring. There's rye in them. It's up to here. It's green. He's been fetching it up from underneath, all the old deep ash, the good stuff, every night, for nothing. And we were asleep.\n\nI'll have to tell her about it. She'll want to know why it's gone quiet.",
    goals: [[use("bait_spot", 3, "Squash laid out", "long_acres")], [kill("old_harrow", 1, "Old Harrow slain", "long_acres")]], pay: { gear: ["weapon", "chest"], rarity: "rare" },
  },
  // ── The Waiting Ground ──
  bowls: {
    level: 41, name: "What Is in the Bowl", giver: "wick", ender: "sanna",
    text: "My mum's at the tents. It's not far. You can see it from the wall if somebody lifts you up.\n\nShe's got a bowl, and when there's ash in it she's coming home. She went when I was eight, and I'm ten. I'm not allowed over there, because of the shouting ones. So would you look? In some of the bowls. You don't have to say it was for me.\n\nAnd if you see her, she's called Sanna. She's got my ears.",
    wait: "They don't like it if you look. Be quick, and say sorry.",
    done: "Dust. Yes, it would be. It's been so dry. He says dust is how it begins.\n\nWho asked you to look? No, don't tell me. Somebody with ears.\n\nSay I've nearly finished. I know I said that the last time. But if I get up now, then what was it all for?",
    goals: [use("waiting_bowl", 5, "Bowls looked into", "waiting_ground"), { t: "talk", label: "Find Wick's mother" }], pay: { gear: ["trinket", "neck"] },
  },
  tokens: {
    level: 41, name: "White Barley", giver: "tamar", after: ["bowls"],
    text: "Two hundred people sitting in that field, and they've not sown a row between them in years. I'm not a hard woman, but I've wondered what they eat.\n\nBarley, Bethan says. White barley. You can't grow that here. That's bought, by the sack. Now who's buying it? That lot gave away their shoes. Have a look up their sleeves for me. People who've given everything away always keep one thing.",
    wait: "I've nothing against waiting. I've done it myself. I brought my own barley.",
    done: "Glass. A glass token, with a finger on its lips. That's Slagholm. That's the Works.\n\nI've written to Slagholm. Eleven letters the Provost's had from me, one a year, asking what's to be done about the ground. And all that time there's been a man in that field with a lovely voice, telling everybody that the thing to do was sit down.",
    goals: [collect(["bowl_bearer", "barefoot"], 5, "Glass tokens", "waiting_ground", 0.5)], pay: { gear: ["feet", "waist"] },
  },
  full_bowl: {
    level: 42, name: "The Full Bowl", giver: "tamar", after: ["tokens"], hard: true, weight: 1.6,
    text: "Ivo Brim. He came the winter after she stopped, in good boots, and he's still got them. He tells them she's listening. He tells them it only needs one to go home, and that one will have spoiled it for everybody.\n\nI'd have let him be. But they carried a woman in to us last month who'd starved, sitting next to a sack of barley, because he'd told her she was close.\n\nHe calls down cinders. When he's hurt he'll stop and pray himself better, so be rude and interrupt. And bring me that bowl of his. It's the only one with anything in it.",
    wait: "It really is a lovely voice. I always thought it was a pity.",
    done: "It is full. Look at that. That's real, that's good grey ash.\n\nIt's sweepings. He'll have topped it up at night, a spoonful at a time, so they could see how it was coming on. And his orders in the bottom of it, underneath, where nobody'd dare put a hand. So much a month, for as long as they stay seated.\n\nI'm keeping the bowl. There's not been any in this house since the year of the goat.",
    goals: [kill("ivo_brim", 1, "Ivo Brim silenced", "waiting_ground")], pay: { gear: ["offhand", "weapon", "neck"], rarity: "rare" },
  },
  sanna_home: {
    level: 42, name: "Somebody to Go in Front", giver: "sanna", ender: "wick", after: ["bowls", "full_bowl"],
    text: "They've gone very quiet over there. Some of them are putting shoes on. I've been looking at mine.\n\nI know about the barley. I think I knew. It was very good barley. I'm not asking about that. It's only that I've sat here for two years, and the way home goes straight through the rest of them, and they'll look at me.\n\nWould you go in front? I don't mind if you talk. Not about her. Tell me about somewhere with a lot of weather.",
    wait: "I've left the bowl. My hands keep feeling about for it.",
    done: "She's asleep. She sat down by the stove, and she went to sleep with her mouth open. She's got dust all in her hair. I looked at it for ages. It's only dust.\n\nShe said sorry, and I said what for. I know what for. I only wanted her to have to say it a bit longer.",
    goals: [escort("sanna", "cinderwell", [["barefoot"], ["barefoot", "bowl_bearer"], ["barefoot", "barefoot"]], 42, "Sanna brought home", "That's our wall. That's her, up on the wall. She isn't waving. She's counting us, to see if it's right. Go on. I'll do the last bit by myself.")], pay: { gear: ["shoulders", "back"] },
  },
  to_slagholm: {
    level: 41, name: "Not a Twelfth Letter", giver: "tamar", ender: "juniper", after: ["hot_wells", "ricks"], weight: 0.4,
    text: "I'll not write a twelfth. You can carry it in your head. Say this: the wells are warm, the wicks are in the ricks, the ground's finished, and Cinderwell would like to know what they've done to her.\n\nIt's the best part of a day. Halfway there you'll find a woman called Juniper Stile, with forty windows on her back. Talk to her first. She knows everybody in Slagholm by what they've broken.",
    wait: "When the ground starts showing you your own face, slow down.",
    done: "From Tamar? Is she well? Is she still cross? I did her back window, eighteen years ago, four panes, and she paid me in rye, and I'm still finding it.\n\nSit down, dear, sit. Not there. That's a window. That's a window too. There, that's a rock.",
    goals: [see("Find Juniper Stile on the way")],
  },
  // ── Juniper, halfway ──
  panes: {
    level: 42, name: "One to a Glass", giver: "juniper",
    text: "Now you've got arms, I noticed that at once. There's four hundred years of windows down at the Glass Chapel. The sisters used to blow their own dead into the pane, a spoonful of ash to each, and set them where the light comes through. And then one day they were all in the windows, and there was nobody left to dust.\n\nMost of it's smashed. I want six whole ones. I'm not going to sell them, don't look at me like that. I'm going to hang them up somewhere with a bit of sun. The ones in the wimples won't like it. I've tried explaining.",
    wait: "Lift from the bottom. If there's a face in it, turn it outwards, they like to see where they're going.",
    done: "Oh, look at her. Look at this one, she's laughing, somebody must have said something. Six sisters and not a chip!\n\nThere's writing scratched along the lead. It's the same on every one of them. \"One to a glass.\" I used to think that was a measure, like eggs. But you'd not need telling that six hundred times, would you? Not about eggs.",
    goals: [use("whole_pane", 6, "Whole panes", "glass_chapel")], pay: { gear: ["ring", "head"] },
  },
  prioress: {
    level: 42, name: "The Rule of the House", giver: "juniper", after: ["panes"], hard: true, weight: 1.6,
    text: "I went down there at dusk to say thank you. I do that. And right in the middle there's a window I'd not seen before, as big as a barn door, and it's got three in it. Three sisters. And they were talking.\n\nNot to me. To each other, ever so fast, as if they'd been at it for two hundred years. And then the Prioress came and stood in front of it with her arms out, and I ran, and I broke a pane. I never break a pane.\n\nShe drops windows on people. When she rings you round, get close. And see if there's a book. I've a feeling somebody ought to know what that rule's for.",
    wait: "Three in a glass. Who'd do that to a person? Who'd do it to three?",
    done: "Read it out, I've not got my eyes in. \"One to a glass, and never more. One sleeps. But two will wake each other. We put three in the great window, for want of sand, and they hold on to one another, and it has grown so strong that nothing will break it. And they do not sleep.\"\n\nWell. I don't like that at all.\n\nYou know there's a man in Slagholm who learned his trade down there? As a boy, before the last of them went. Old Pell. Cleverest hands in the country. He'd have read that book.",
    goals: [kill("prioress_lucent", 1, "Prioress Lucent laid to rest", "glass_chapel")], pay: { gear: ["trinket", "offhand", "shoulders"], rarity: "rare" },
  },
  message: {
    level: 42, name: "Mind the Step", giver: "juniper", ender: "sund", after: ["to_slagholm"], weight: 0.4,
    text: "It's the Provost you'll want. He's easy to find, he'll be at the top of something. They went mad for stairs up there, afterwards. When you've had four hundred years of not daring to put a second floor on, you put a second floor on. There's some who've put in stairs with nothing at the top, only to go up.\n\nTell him what Tamar told you. He'll laugh, and then he'll show you things. You let him, dear. It's all true, what he'll show you. That's what's the matter with it.",
    wait: "If somebody in a window seems to be looking at you, she is. Nod.",
    done: "From Cinderwell. Then there's a twelfth letter? There's always a letter. No? She's sent a person. Well, now it's serious.\n\nMy friend, I've nothing against ground. I was born on it. But before you tell me that it's all a great pity, I'd like you to go and look at what it bought.",
    goals: [see("Speak with Provost Sund")],
  },
};
