// Filipino / Taglish profanity and slurs. Matched per word after normalisation (see moderation.ts).
/** Must equal a whole word, optionally followed by a short suffix (ng, mo, ka). */
export const FIL_WORDS = [
  'puta', 'gago', 'gaga', 'ulol', 'olol', 'tanga', 'bobo', 'tarantado', 'tarantada', 'kupal',
  'leche', 'letse', 'punyeta', 'hinayupak', 'pokpok', 'puke', 'pekpek', 'titi', 'kantot', 'jakol',
  'bilat', 'burat', 'pakshet', 'inutil', 'hayop', 'buwisit', 'bwisit', 'shunga', 'engot', 'bayag',
];
/** May appear at the start of a longer word ("tanginamo", "putanginang"). */
export const FIL_PREFIXES = ['putangina', 'tangina', 'kingina', 'pakyu', 'putragis', 'gagong', 'inamo'];
export const FIL_SUFFIXES = ['', 'ng', 'mo', 'ka', 'ah', 'h'];
