import { unique } from './make.ts';

/** What is left in one's hand when a country's thread has come to its end: one for each class, and nobody finds it anywhere else. */
export const THREAD_UNIQUES = [
  // The Elderwood (realm/regions/elderwood/tales/twig.ts, `asked_and_answered`). The landlords keep the twig. They are very exact about receipts.
  unique('receipt_mail', 'Receipt in Full', 'charm', 'epic', 21, 'anvil', 'A leaf with holes in it. Held up to the light it says that you asked.'),
  unique('receipt_cloth', 'Receipt in Full, With Change', 'charm', 'epic', 21, 'whetstone', 'A leaf with holes in it. Held up to the light it says that you asked.'),
  unique('receipt_leather', 'Receipt in Full, and a Button', 'charm', 'epic', 21, 'westwind', 'A leaf with holes in it. Held up to the light it says that you asked.'),
  // The Highmarch (realm/regions/highmarch/tales/so.ts, `wedding`). There is salt in the other eleven.
  unique('twelfth_line_mail', 'The Twelfth Line, Pinned On', 'charm', 'epic', 28, 'anvil', 'Torn off the bottom of a ruled sheet. "True. Not commercial."'),
  unique('twelfth_line_cloth', 'The Twelfth Line', 'charm', 'epic', 28, 'whetstone', 'Torn off the bottom of a ruled sheet. "True. Not commercial."'),
  unique('twelfth_line_leather', 'The Twelfth Line, Folded Small', 'charm', 'epic', 28, 'westwind', 'Torn off the bottom of a ruled sheet. "True. Not commercial."'),
];
