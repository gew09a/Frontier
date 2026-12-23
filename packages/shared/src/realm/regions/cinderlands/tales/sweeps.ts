import { by, collect, explore, kill, see, use } from "../../../author.ts";
import type { TaleDraft } from "../../../draft.ts";

/** Nine Brooms: forty people who used to be needed once a year, and what else has lost its place on the mountain. Levels 43 to 45. */
export const SWEEPS: Readonly<Record<string, TaleDraft>> = {
  forty_ladders: {
    level: 43, name: "A Vote of Thanks", giver: "sund", ender: "gwenda", after: ["eleven_years"], weight: 0.4,
    text: "There's one debt in this town that embarrasses me, so I shall say it quickly. The sweeps. When she fell, they went up on the roofs in it, in the dark, tied to one another, and swept, for three days. That's why there is a Slagholm. And then it stopped, and we gave them a vote of thanks.\n\nThey went off and pitched camp where they can see her. Nine Brooms, they call it. This is their pension. It's ten years' pension, somebody came across it in a drawer. It was my drawer! There. Would you take it to Gwenda Rake?",
    wait: "If she throws it at you that's quite in order. Bring it back, and I'll send it again.",
    done: "From the Provost! Lads, we're rich! What's it in, beads?\n\nI was going to throw it. I've had that throw ready for years, I've practised it. But there's forty of us up here and the tea's run out.\n\nHow did you come up, by the scree? In those boots? You didn't look down once. Have you ever been on a roof?",
    goals: [see("Find Gwenda Rake at Nine Brooms")],
  },
  supper: {
    level: 44, name: "Nine Brooms, Nine Brooms", giver: "edda",
    text: "One for the pot, two for the rope! There's forty of us and we still eat as if it was work. Along the coast there's a place where she comes down into the sea. You put your supper in a pot, you tie it on a rope, you let it over the edge, you sing \"Nine Brooms, Nine Brooms, Nine Brooms, up!\" and that's done.\n\nI let down eight this morning. And then something with claws came and took an interest. I'm a rope woman. I'm not a claw woman! Bring six up for me, there's a love, and give it a clip if it wants one. And don't sing it four times, that's soup.",
    wait: "Nine Brooms, Nine Brooms, Nine Brooms, up!",
    done: "Done to a turn! Done to a turn! That's done to a turn and a half, that's Nat's.\n\nWe did this on the roofs. On the chimneys, you know, in between, to keep going. My mother could do an egg on a tile. People say, how dreadful it must have been, and well, it was, I lost a sister. But everybody was up there! You could hear them all down the street, singing the same daft song so as not to fall asleep. You never got that for a wedding.\n\nI don't know why I'm crying. It's onions.",
    goals: [use("steam_pot", 6, "Pots hauled up", "steaming_shore"), kill("stone_crab", 6, "Crabs clipped", "steaming_shore")], pay: { gear: ["waist", "wrists"] },
  },
  good_ash: {
    level: 44, name: "Four Hundred Years of Dirt", giver: "gwenda", after: ["forty_ladders"],
    text: "See that hill? That's no hill. That's Slagholm! Every fall there's ever been, we swept it off and we carted it out here and tipped it. My mother tipped there, and hers. Four hundred years of it, and nobody's done a thing with it but complain of the view.\n\nAnd now you tell me that they've got tired ground in Cinderwell. Since when? Ten years? And nobody said? I could spit!\n\nFill me seven sacks. Not off the top. The deep stuff, the black. The wind lives on that heap, and it throws things, it never did like us, we were always taking its toys away.",
    wait: "From the bottom! Grandmothers, not mothers!",
    done: "That's it. Smell that. That's the year of the two goats, that is. That's older than the Provost.\n\nNat's taking the first cart down tonight. I asked him what he meant to charge them. He looked at me like I'd asked what he'd charge his mum. Ten years, two days apart, them with none, and us sat next to a mountain of it! It wasn't that anybody was hard. It's just that nobody ever swept in that direction.\n\nHow deep do they like it? Three fingers? I'll give them four.",
    goals: [use("good_ash", 7, "Sacks of good old ash", "sweepings"), kill("ash_devil", 6, "Ash devils blown out", "sweepings")], pay: { gear: ["shoulders", "legs"] },
  },
  roof_taker: {
    level: 45, name: "In My Mother's Voice", giver: "gwenda", after: ["good_ash"], hard: true, weight: 1.7,
    text: "In my mother's time a roof went off with five sweeps on it, roped. It went up, and it never came down. You think, well, it must have come down somewhere.\n\nThere's a wind that lives on the Sweepings. It's been collecting tiles since there were tiles. Now it's got nothing to do either, and it's been coming down to the camp at night, trying the ladders. I heard it last night. It was doing the calls. \"Mind your edge.\" It had her voice, it had it exactly, she'd a bit of a whistle on the S.\n\nWhen it opens out, get right in under it! It's always quiet in the middle. She taught me that.",
    wait: "Rope yourself to something. If you've brought a friend, rope yourself to that.",
    done: "It came down all over the camp! Tiles, gutters, somebody's bath, a cat. The cat's all right. And a rope. Old hemp, nobody makes it now, and it's got five loops in it.\n\nThey'd untied themselves. Every one of them, look, neatly, that's how you do it when you've got down. You wouldn't bother, if you were falling.\n\nWe've hung it up. And you'll laugh, but there's been a good deal of talk tonight about where you'd get to, if you kept on going.",
    goals: [kill("roof_taker", 1, "The Roof-Taker brought down", "sweepings")], pay: { gear: ["back", "weapon", "feet"], rarity: "rare" },
  },
  his_warmth: {
    level: 45, name: "A Sweep's Thinking", giver: "nat", after: ["forty_ladders"], hard: true, weight: 1.7,
    text: "I'm not supposed to give out work, I'm only the apprentice. But I've done a drawing. Can I show you the drawing?\n\nThat's the Red Seam. That's the gate. That there is the wheel that shuts it, there's two of them. And that's a salamander. I couldn't fit him on, that's his tail, over the page. He's got a court! They bring him stones to look at. And he's found out that it's warm on the wheel-house, and he sleeps on it. So even if somebody wanted to shut that gate, and I'm not saying anybody does, I'm only the Lad. They couldn't. Could they?\n\nI've been waiting three weeks for one of the others to notice.",
    wait: "He puffs himself up before he spits. I've done a drawing of that as well.",
    done: "Really? Off it altogether? Can I tell her?\n\nGwenda! Gwenda, the wheel's free! What wheel? The wheel, on the gate, there was a. I did a drawing!\n\nShe looked at it for ever so long. Then she looked up at Old Mother, and then she looked at the ladders. And she's told them all to start oiling.",
    goals: [kill("his_warmth", 1, "His Warmth moved on", "red_seam")], pay: { gear: ["chest", "neck", "offhand"], rarity: "rare" },
  },
  // ── On the rim ──
  behind_you: {
    level: 45, name: "Something Behind You", giver: "kester", ender: "warming_pan", after: ["kettle_home"], weight: 0.6,
    text: "You didn't notice? When you were up there with Kettle? I've been up as far as the ridge with a glass, to see if I could see, well, never mind what for. And there's something lying along the rim. I thought it was the rim.\n\nIt's been there as long as I've had the forge. When it rains it steams, only it steams less every year. I think it might be old. I think it might be waiting for something.\n\nWould you go and ask? Take your hat off. Say good evening, whatever time it is.",
    wait: "Up, until there isn't any more up. Then cough.",
    done: "Good evening. Do come round where I can see you. No, further. There's a good deal of me, and most of it is nose.\n\nI am called Warming Pan. You may laugh, people do. It was the first thing I ever stole, and that's how it's done with us, one's stuck with it. I was very small, and it was a very cold night.\n\nI came up for a light. One goes out, you know, at my age. One comes here, one leans over, it's a moment's work. And I found her like this, all run down to the bottom. So I thought, I'll wait. Is it still the same year?",
    goals: [explore("old_mother", "Up on the rim", { at: by("old_mother", "s", 185, { want: "flat", within: 120 }), r: 40 }), { t: "talk", label: "Say good evening" }], pay: { goods: { acre_squash: 3, bark: 1 } },
  },
  a_light: {
    level: 45, name: "A Light for a Lady", giver: "warming_pan", after: ["behind_you"],
    text: "I'm not dying, don't look like that. We don't, from going out. We grow slower, and fonder of sleep, and one day somebody builds a village on one.\n\nThere are fires walking about on this slope that used to live inside. I knew several of them, I'd nod. They would each have a coal to spare, if one asked, but I'm afraid they've forgotten what asking is. Five might do it. I'd like to see whether I still know how. And put them down on this side, where my good ear is. I've got nobody to talk to but the mountain, and her conversation's fallen off dreadfully.",
    wait: "From the middle, where it's yellow. Mind your sleeves, child.",
    done: "One moment. No. It's only smoke. There was a knack to it.\n\nNever mind! Come round out of the wind. It isn't coals that one wants, it's her. When I was young we'd fly over for the falling, thirty or forty of us, one brought the children. We'd lie out in it. You have never slept until you've slept in it! It's like a bed that somebody's just got out of, and it stays so, oh, for weeks.\n\nNobody's hatched properly since it stopped. They come out small, and cold, with no wings. But that's a sad story, and I expect they'll tell it to you over there.",
    goals: [collect("homeless_hearth", 5, "Coals", "old_mother", 0.5)], pay: { gear: ["ring", "head"] },
  },
};
