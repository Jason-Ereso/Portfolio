const ADJECTIVES = [
  'Playful', 'Elegant', 'Curious', 'Brave', 'Sleepy', 'Witty', 'Gentle', 'Bold', 'Clever', 'Cosmic',
  'Dapper', 'Eager', 'Fancy', 'Fuzzy', 'Glowing', 'Golden', 'Groovy', 'Happy', 'Humble', 'Icy',
  'Jolly', 'Jumpy', 'Kind', 'Lively', 'Lucky', 'Mellow', 'Mighty', 'Nimble', 'Noble', 'Odd',
  'Peppy', 'Plucky', 'Quick', 'Quiet', 'Radiant', 'Rowdy', 'Rustic', 'Salty', 'Sassy', 'Shiny',
  'Silly', 'Sneaky', 'Snappy', 'Sparkly', 'Spicy', 'Sunny', 'Swift', 'Tiny', 'Tidy', 'Upbeat',
  'Velvet', 'Vivid', 'Wandering', 'Wild', 'Zany', 'Zesty', 'Amber', 'Arty', 'Azure', 'Breezy',
  'Bubbly', 'Calm', 'Cheeky', 'Chill', 'Cozy', 'Crafty', 'Dreamy', 'Dusty', 'Electric', 'Epic',
  'Fearless', 'Fiery', 'Frosty', 'Gleeful', 'Grumpy', 'Hasty', 'Hidden', 'Indigo', 'Inky', 'Jazzy',
  'Kooky', 'Lunar', 'Magic', 'Merry', 'Misty', 'Modest', 'Neon', 'Nifty', 'Olive', 'Orange',
  'Pixel', 'Polite', 'Proud', 'Quirky', 'Retro', 'Rosy', 'Royal', 'Rusty', 'Scarlet', 'Smooth',
  'Solar', 'Steady', 'Stormy', 'Stylish', 'Teal', 'Tropical', 'Ultra', 'Urban', 'Velvety', 'Vintage',
];
const ANIMALS = [
  'Cat', 'Otter', 'Fox', 'Panda', 'Owl', 'Koala', 'Tiger', 'Falcon', 'Dolphin', 'Penguin',
  'Rabbit', 'Hedgehog', 'Lynx', 'Raccoon', 'Sloth', 'Turtle', 'Whale', 'Wolf', 'Badger', 'Beaver',
  'Bison', 'Camel', 'Carabao', 'Cheetah', 'Corgi', 'Crab', 'Crow', 'Deer', 'Duck', 'Eagle',
  'Ferret', 'Flamingo', 'Frog', 'Gecko', 'Giraffe', 'Goat', 'Hamster', 'Heron', 'Ibis', 'Iguana',
  'Jaguar', 'Kitten', 'Lemur', 'Llama', 'Lobster', 'Manatee', 'Meerkat', 'Moose', 'Narwhal', 'Octopus',
  'Orca', 'Parrot', 'Pelican', 'Puffin', 'Pug', 'Quail', 'Seal', 'Shark', 'Squid', 'Swan',
  'Tarsier', 'Toucan', 'Walrus', 'Wombat', 'Yak', 'Zebra', 'Mantis', 'Bee', 'Moth', 'Butterfly',
];

/** Catchy anonymous display name, e.g. "APlayfulCat" or "AnElegantOtter". */
export function anonName(rand: () => number = Math.random): string {
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length) % xs.length];
  const adj = pick(ADJECTIVES);
  const animal = pick(ANIMALS);
  return `${/^[AEIOU]/.test(adj) ? 'An' : 'A'}${adj}${animal}`;
}

/** True for names this module could have generated (used to keep a visitor's anon name stable). */
export function isAnonName(name: string): boolean {
  const m = name.match(/^(An?)([A-Z][a-z]+)([A-Z][a-z]+)$/);
  return !!m && ADJECTIVES.includes(m[2]) && ANIMALS.includes(m[3]);
}
