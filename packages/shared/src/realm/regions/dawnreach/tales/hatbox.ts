import { collect, kill, see } from '../../../author.ts';
import type { TaleDraft } from '../../../draft.ts';

/** The box nobody has signed for (hollowdown/tales/hatbox.ts), and the book in which it stands. Here one learns where it was meant to go. */
export const HATBOX: Readonly<Record<string, TaleDraft>> = {
  hatbox: {
    level: 20, name: 'Anything With an Address', giver: 'lark', ender: 'thrip', minLevel: 18,
    text: '"By hand", so you\'ll have to walk it! Aubrey Thrip, at the Letter Office. He knows every hand.\n\nThe crows at the Letter Elm go for anything with an address on. Get them first!',
    calls: 'Don\'t RUN with it! Oh, go on, run a bit!',
    wait: 'Past the Letter Elm, and up to Dawnhold. If there\'s a dog, you\'ll be quicker.',
    done: 'Oh dear. That\'s ours. That\'s an Assize label, the good card. It should have gone by the east coach.\n\nIt went by the west one. I remember the handle. I\'m so sorry. It was my first day.',
    cheers: 'Please don\'t tell them it was me!',
    goals: [kill(['letter_crow', 'kennel_hound'], 8, 'Crows and hounds', 'letter_elm'), see('Take it to the Letter Office')], pay: { gear: ['feet', 'wrists'] },
  },
  hatbox_book: {
    level: 21, name: 'The Year With the Wet Summer', giver: 'thrip', ender: 'crabbe', after: ['hatbox'],
    text: 'There was a way-book. It says where everything was meant to go. It\'s in the old Customs House, with Promises printed on the backs.\n\nI want the year with the wet summer. Take it to Justice Crabbe. I\'d sooner not be there.',
    calls: 'It\'s got a ring on the cover! That was my tea!',
    wait: 'The Customs House, page by page. Then the bench. She\'ll ask who sent you. You could say "the post".',
    done: '"One, by hand, to the Keeper of the Gate at Midmost. Within the fortnight." I know of no Midmost. It isn\'t on the map now.\n\nThen somebody was asked to mind a gate for a fortnight. And nobody ever wrote to say stop.',
    cheers: 'East! It says east! As far as there is!',
    goals: [collect(['paper_runner', 'press_hand'], 5, 'Pages of the way-book', 'customs_house', 0.55), see('Lay them before Justice Crabbe')], pay: { gear: ['ring', 'neck'] },
  },
  hatbox_evening: {
    level: 23, name: 'An Offer Has Been Made', giver: 'crabbe', ender: 'harle', after: ['hatbox_book'], hard: true, weight: 1.4,
    text: 'I have been offered forty crowns for that box, by a gentleman with no lamp on his carriage. I don\'t sell evidence.\n\nThey meet at the Evening Cloister. Ask them why they\'d like a gate to go without a keeper. Take a witness.',
    calls: 'I shall want their names! Legibly!',
    wait: 'The cloister. Afterwards ask Tobias Harle, at Aldercote, which road goes east. He\'s the one who knows about roads.',
    done: 'They\'d like all of them without a keeper. That\'s how it gets in.\n\nTwenty-six years. I\'ve had nights as long as that. Not my road. It goes in under the dark. Go over the hills.',
    cheers: 'Tell her the road\'s being watched. Both ends.',
    goals: [kill(['usher', 'reader', 'lamp_bearer'], 8, 'Bidders disappointed', 'cloister'), see('Ask the Warden of the North Road')], pay: { gear: ['weapon', 'chest', 'trinket'], rarity: 'rare' },
  },
  hatbox_on: {
    level: 23, name: 'Not by My Road', giver: 'harle', ender: 'highmarch:lisbet', after: ['hatbox_evening'], minLevel: 20, weight: 0.4,
    text: 'Over the Highmarch. There\'s a pole across the way up, and a woman who wants a silver or a good excuse.\n\nYou\'ve got a good excuse.',
    calls: 'Keep walking. You\'ll warm up.',
    wait: 'Ledder\'s Bar. Tell her the truth. It\'ll do.',
    done: 'A silver, or a good excuse.\n\n"I\'m delivering a hat and it\'s twenty-six years late." Oh, that\'s good. That\'s the best I\'ve had since the man who was his own brother. Barto! Come and hear this! Go through, go through.',
    cheers: 'And if it isn\'t true, I don\'t want to know!',
    goals: [see('Give a good excuse at Ledder\'s Bar')], pay: { goods: { potion: 2 } },
  },
};
