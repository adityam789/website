/**
 * /rq (Meet-cute.exe) content: questions, acts, tropes and line pools.
 * Shared by the quiz page and the /api/rq route (the server re-scores from this file).
 * `aditya` holds 0-based option indexes; any listed index counts as a match.
 * For `type: "guess"` it holds the index of the lie.
 */
export type RqQuestion = {
  id: string;
  act: 1 | 2 | 3;
  scene: number;
  type: 'pick' | 'guess';
  prompt: string;
  options: string[];
  aditya: number[];
  quip: string;
  twistLine?: string;
  truths?: { text: string; link?: { href: string; label: string } }[];
};

export const RQ_URL = 'https://mahicodes.com/rq';

export const RQ_QUESTIONS: RqQuestion[] = [
  { id: 'q01', act: 1, scene: 1, type: 'pick', prompt: "You're planning date #1", options: ['Sunset walk on the beach', 'Museum, then dessert', 'Mini golf, bowling or arcade — loser buys drinks', "Bookstore dare: pick each other's next read"], aditya: [0, 2], quip: 'Beach at golden hour, or me losing at mini golf on purpose. Your call.' },
  { id: 'q02', act: 1, scene: 2, type: 'pick', prompt: 'Texting style', options: ['Paragraph novelist', 'One-word assassin', 'Voice-note podcaster', 'Memes, then I just call you'], aditya: [3], quip: "I'll send you four memes and then just call. Typing is for emails." },
  { id: 'q03', act: 1, scene: 3, type: 'pick', prompt: 'Your rom-com role', options: ['The lead', 'The chaotic best friend', 'The barista who knows everything', 'The one sprinting through the airport'], aditya: [0], quip: 'Aiming for full Jake Peralta. Cool cool cool, no doubt no doubt.' },
  { id: 'q04', act: 1, scene: 4, type: 'pick', prompt: 'Most irrational fear', options: ['Birds that make eye contact', 'Phone at 1% with no charger', 'A “we need to talk” text', 'Stairs when the lights are off'], aditya: [1, 2], quip: 'Both. Cheers to being an overthinker.' },
  { id: 'q05', act: 2, scene: 5, type: 'pick', prompt: "Hot take you'd defend on a first date", options: ['Pineapple belongs on pizza', 'Cereal first, then milk', 'Airports are secretly fun', 'The sequel was better'], aditya: [0, 1], quip: "Pineapple on pizza AND cereal before milk. I'm a menace and at peace with it." },
  { id: 'q06', act: 2, scene: 6, type: 'pick', prompt: 'Pet peeve that ends you', options: ['A “k.” text', 'Slow walkers taking up the whole sidewalk', 'Loud chewing', "“I'm 5 min away” (they have not left)"], aditya: [2], quip: "I'll share my fries. I won't share that soundtrack." },
  { id: 'q07', act: 2, scene: 7, type: 'pick', prompt: 'Toxic trait, honestly', options: ['“On my way” while still in bed', 'Overthinks the reply to someone I like… never sends it', 'Starts a new show instead of finishing one', "Says “I'll remember” and absolutely won't"], aditya: [1], quip: "If I'm giddy about you, I'll draft the perfect reply for three days and send none of it. Working on it." },
  {
    id: 'q08', act: 2, scene: 8, type: 'guess', prompt: "Two truths and a lie. Which one's the lie?",
    options: ['I run a cooking page on Instagram', 'I skip dessert, every time', "I've injured almost every major part of my legs and arms — and I still lift and run"],
    aditya: [1],
    quip: "Correct. There's always room for a dessert stroll after a nice meal.",
    twistLine: "Plot twist: the injury saga is real. The lie? Skipping dessert. There's always room for a dessert stroll after a nice meal.",
    truths: [
      { text: 'The cooking page is real: ', link: { href: 'https://www.instagram.com/aditya_mahi05_cooks/', label: '@aditya_mahi05_cooks' } },
      { text: 'The injuries are real too. Still lifting, and I even ran a half marathon.' },
    ],
  },
  { id: 'q09', act: 3, scene: 9, type: 'pick', prompt: 'Instant ick', options: ['Rude to waiters, delivery folks, anyone', 'Claps when the plane lands', '“I don\'t really listen to music”', 'No snack opinions'], aditya: [0], quip: 'How you treat the delivery guy tells me everything.' },
  { id: 'q10', act: 3, scene: 10, type: 'pick', prompt: 'The first green flag you notice', options: ['They remember small details', "They're kind to waiters", 'They text back when they said they would', 'A real, whole-face smile'], aditya: [0, 3], quip: "Remember the little things and smile like you mean it. That's the whole checklist." },
  { id: 'q11', act: 3, scene: 11, type: 'pick', prompt: 'A typical Sunday', options: ['Farmers market and brunch', 'Gaming marathon', 'Long walk with no destination', 'Reset day: clean, cook, gym, plan the week'], aditya: [2, 3], quip: 'Clean, cook, gym, long walk, and yap the entire time. Bring walking shoes and stories.' },
  { id: 'q12', act: 3, scene: 12, type: 'pick', prompt: 'Together, we could…', options: ['Open a tiny café', 'Take a road trip with no plan', 'Build something dumb and actually ship it', 'Finally finish a 1000-piece puzzle'], aditya: [1, 3], quip: 'Road trip with no plan, then a 1000-piece puzzle when we get back. Balance.' },
];

export const RQ_ACTS: Record<1 | 2 | 3, { num: string; title: string; sub: string }> = {
  1: { num: 'act 01', title: 'The meet-cute', sub: 'Light stuff. First impressions. Zero pressure.' },
  2: { num: 'act 02', title: 'The plot thickens', sub: 'Hot takes, pet peeves, and one guessing game.' },
  3: { num: 'act 03', title: 'The rain scene', sub: 'A little softer. Still funny. Mostly.' },
};

export const RQ_LOADING = [
  'compiling chemistry…',
  'buffering the dramatic pause…',
  'rendering slow-motion hair flip…',
  'cueing the indie soundtrack…',
  'resolving merge conflicts in the plot…',
];

export const RQ_MATCH_LINES = [
  'Same brain cell. Respect.',
  "We'd survive a road trip together.",
  'Chemistry meter goes brrr.',
  'Writing this one into the script.',
  'Okay, the audience is cheering.',
];

export const RQ_TWIST_LINES = [
  'Opposites make better movies.',
  'The writers love a little conflict.',
  'Noted. Respectfully disagreeing over dessert.',
  'This is where the soundtrack gets interesting.',
  'Character development incoming.',
];

export const RQ_ORIGINAL_LINES = [
  'Noted for the script.',
  'Okay, you wrote a better line than the writers.',
  'Stealing this. With credit.',
  "That's going in the director's cut.",
];

/** Every ending is a win: the trope comes from how they played (see tropeFor), never from a score. */
export const RQ_TROPES = {
  'written-in-the-stars': { title: 'Written in the stars', blurbs: ['Same brain cell most of the way through. Suspiciously compatible. Someone call the screenwriters.'] },
  'main-character-energy': { title: 'Main character energy', blurbs: ['You wrote your own lines. Directors love that. So do I.'] },
  'opposites-attract': { title: 'Opposites attract', blurbs: ['Different picks, same movie. These are the ones people rewatch.'] },
  'slow-burn': { title: 'Slow burn', blurbs: ['Enough in common to vibe, enough different to keep it interesting. The best kind of movie.'] },
  // Shown on rotation: one is picked at random on the result screen.
  'enemies-to-lovers': {
    title: 'Enemies-to-lovers arc',
    blurbs: [
      "We'd argue about pizza toppings and then split one anyway. Iconic, honestly.",
      "We'd fight over the aux cord for an hour, then scream-sing the same song. Iconic, honestly.",
      "Rival critics at the same taco truck. By the third taco, we're sharing salsa.",
      "We'd bicker about the thermostat and end up under the same blanket anyway.",
      'Two people, one armrest, zero chill. Give it a week and we\'re splitting dessert.',
      "We'd argue for 40 minutes about what to watch, then fall asleep 20 minutes into it. Together.",
    ],
  },
} as const;

export type RqTropeKey = keyof typeof RQ_TROPES;

/** Max length of a write-in answer. */
export const RQ_WRITE_IN_MAX = 120;

/** Handles first, phone last: dating-safety guidance advises against giving out a number early. */
export const RQ_PLATFORMS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'snapchat', label: 'Snapchat' },
  { value: 'discord', label: 'Discord' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'text', label: 'Text' },
  { value: 'other', label: 'Other' },
] as const;

export type RqPlatform = (typeof RQ_PLATFORMS)[number]['value'];
