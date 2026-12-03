// Filipino / Taglish (and common Visayan) profanity and slurs, matched per word after normalisation
// (see moderation.ts). Words that are also everyday words ("hayop", "leche", "gaga") only count
// in insulting phrases, so "Hayop sa galing!" and "leche flan" stay allowed.

/** A whole word, optionally followed by a short suffix (ng, mo, ka). */
export const FIL_WORDS = [
  'puta', 'pota', 'gago', 'ulol', 'olol', 'ulul', 'tanga', 'bobo', 'tarantado', 'tarantada', 'kupal',
  'punyeta', 'hinayupak', 'pokpok', 'puke', 'pekpek', 'titi', 'kantot', 'jakol', 'bilat', 'burat',
  'pakshet', 'inutil', 'buwisit', 'bwisit', 'bwiset', 'shunga', 'engot', 'bayag', 'yawa', 'pisti', 'giatay',
];
/** May start a longer word ("tanginamo", "putanginang"). Matched exactly when two words are joined. */
export const FIL_PREFIXES = ['putangina', 'potangina', 'tangina', 'tngina', 'kingina', 'pakyu', 'putragis', 'gagong'];
/** Insulting two-word phrases, matched on joined neighbours: "hayop ka", "leche ka". */
export const FIL_PHRASES = ['hayopka', 'hayupka', 'lecheka', 'letseka', 'gagaka', 'animalka'];
export const FIL_SUFFIXES = ['', 'ng', 'mo', 'ka', 'ah', 'h'];
/** Listed words that are also real given names; not applied to commenter names. */
export const NAME_SAFE = ['titi'];
