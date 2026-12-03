import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { FIL_PREFIXES, FIL_SUFFIXES, FIL_WORDS } from './words-fil';

export type Verdict =
  | { ok: true; value: string }
  | { ok: false; reason: 'empty' | 'too_long' | 'link' | 'profanity' };

const english = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

const LINK =
  /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|net|org|ly|co|io|ph|xyz|info|me|gg|app|dev|site|shop|link|to|tk)\b/i;

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

function tokens(text: string): string[] {
  const norm = text.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c]);
  const raw = norm.split(/[^a-z]+/).filter(Boolean);
  // re-join runs of single letters: "p u t a" -> "puta"
  const out: string[] = [];
  let run = '';
  for (const t of raw) {
    if (t.length === 1) { run += t; continue; }
    if (run) { out.push(run); run = ''; }
    out.push(t);
  }
  if (run) out.push(run);
  return out;
}

const squeeze = (w: string) => w.replace(/(.)\1+/g, '$1');
const isFilWord = (w: string) =>
  FIL_WORDS.some((b) => FIL_SUFFIXES.some((s) => w === b + s)) || FIL_PREFIXES.some((p) => w.startsWith(p));

function filipinoProfane(text: string): boolean {
  const ws = tokens(text);
  const candidates = [...ws, ...ws.slice(1).map((w, i) => ws[i] + w)]; // "tang ina" -> "tangina"
  return candidates.some((w) => isFilWord(w) || isFilWord(squeeze(w)));
}

function check(input: string, max: number): Verdict {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return { ok: false, reason: 'empty' };
  if (value.length > max) return { ok: false, reason: 'too_long' };
  if (LINK.test(value)) return { ok: false, reason: 'link' };
  if (english.hasMatch(value) || english.hasMatch(tokens(value).join(' ')) || filipinoProfane(value)) return { ok: false, reason: 'profanity' };
  return { ok: true, value };
}

export const checkBody = (input: string): Verdict => check(input, 500);
export const checkName = (input: string): Verdict => check(input, 24);
