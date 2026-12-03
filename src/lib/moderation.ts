import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { PROFILE } from './profile';
import { FIL_PHRASES, FIL_PREFIXES, FIL_SUFFIXES, FIL_WORDS, NAME_SAFE } from './words-fil';

export type Verdict =
  | { ok: true; value: string }
  | { ok: false; reason: 'empty' | 'too_long' | 'link' | 'profanity' | 'reserved' };

const english = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

const LINK =
  /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|ly|co|io|ph|xyz|info|me|gg|app|dev|site|shop|link|to|tk)\b/i;

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
// Cyrillic and Greek letters that look Latin.
const CONFUSABLE: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', к: 'k', м: 'm', т: 't', н: 'h', в: 'b',
  α: 'a', ο: 'o', ρ: 'p', τ: 't', ι: 'i', κ: 'k', ν: 'v', υ: 'u',
};
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;

const fold = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/./gu, (c) => CONFUSABLE[c] ?? c);

/** Split into words, re-joining runs of single letters ("p u t a" -> "puta"). */
function words(text: string): string[] {
  const out: string[] = [];
  let run = '';
  for (const t of text.split(/[^a-z]+/).filter(Boolean)) {
    if (t.length === 1) { run += t; continue; }
    if (run) { out.push(run); run = ''; }
    out.push(t);
  }
  if (run) out.push(run);
  return out;
}

/** Two readings of the text: leetspeak mapped ("sh1t" -> "shit") and symbols dropped ("gago!" -> "gago"). */
function readings(text: string): string[][] {
  const f = fold(text);
  return [words(f.replace(/[013457@$!]/g, (c) => LEET[c])), words(f)];
}

const squeeze = (w: string) => w.replace(/(.)\1+/g, '$1');

function filipinoProfane(text: string, exclude: string[] = []): boolean {
  const list = FIL_WORDS.filter((w) => !exclude.includes(w));
  const isWord = (w: string) =>
    list.some((b) => FIL_SUFFIXES.some((s) => w === b + s)) || FIL_PREFIXES.some((p) => w.startsWith(p));
  const isPair = (w: string) =>
    [...list, ...FIL_PREFIXES, ...FIL_PHRASES].some((b) => FIL_SUFFIXES.some((s) => w === b + s));
  return readings(text).some((ws) =>
    ws.some((w) => isWord(w) || isWord(squeeze(w))) ||
    ws.slice(1).some((w, i) => isPair(ws[i] + w) || isPair(squeeze(ws[i] + w))),
  );
}

const englishProfane = (text: string) =>
  english.hasMatch(text) || readings(text).some((ws) => english.hasMatch(ws.join(' ')));

const RESERVED = [PROFILE.handle, PROFILE.name].map((n) => fold(n).replace(/[^a-z0-9]/g, ''));

function check(input: string, max: number, kind: 'body' | 'name'): Verdict {
  const value = input.replace(INVISIBLE, '').trim().replace(/\s+/g, ' ');
  if (!value) return { ok: false, reason: 'empty' };
  if (value.length > max) return { ok: false, reason: 'too_long' };
  if (LINK.test(value)) return { ok: false, reason: 'link' };
  if (englishProfane(value) || filipinoProfane(value, kind === 'name' ? NAME_SAFE : [])) return { ok: false, reason: 'profanity' };
  if (kind === 'name' && RESERVED.includes(fold(value).replace(/[^a-z0-9]/g, ''))) return { ok: false, reason: 'reserved' };
  return { ok: true, value };
}

export const checkBody = (input: string): Verdict => check(input, 500, 'body');
export const checkName = (input: string): Verdict => check(input, 24, 'name');
