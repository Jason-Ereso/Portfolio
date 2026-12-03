import { describe, expect, it } from 'vitest';
import { checkBody, checkName } from './moderation';

const reason = (v: ReturnType<typeof checkBody>) => (v.ok ? 'ok' : v.reason);

describe('checkBody', () => {
  it('accepts and trims normal comments', () => {
    expect(checkBody('  nice cut!  ')).toEqual({ ok: true, value: 'nice cut!' });
    expect(reason(checkBody('Ang ganda ng transitions, idol'))).toBe('ok');
  });
  it('rejects empty and too long', () => {
    expect(reason(checkBody('   '))).toBe('empty');
    expect(reason(checkBody('x'.repeat(501)))).toBe('too_long');
    expect(reason(checkBody('x'.repeat(500)))).toBe('ok');
  });
  it('rejects links', () => {
    for (const s of ['see www.spam.com', 'http://x.co', 'go to bit.ly/abc', 'https://evil.example/path'])
      expect(reason(checkBody(s))).toBe('link');
  });
  it('rejects English profanity including obfuscation', () => {
    for (const s of ['fuck this', 'sh1t edit', 'f u c k', 'what a b1tch']) expect(reason(checkBody(s))).toBe('profanity');
  });
  it('rejects Filipino profanity including spacing and leet', () => {
    for (const s of ['putang ina', 'p u t a', 'gago ka', 'tangina mo', 'pakyu', 'ul0l', 'TANG INA', 'bobo mo', 'kupal'])
      expect(reason(checkBody(s))).toBe('profanity');
  });
  it('does not flag innocent words', () => {
    for (const s of ['Scunthorpe', 'class assignment', 'pakyaw na', 'computer', 'Gagawin ko', 'putahe ng lola'])
      expect(reason(checkBody(s))).toBe('ok');
  });
});

describe('review fixes', () => {
  it('C2: catches Filipino profanity with trailing punctuation or digits', () => {
    for (const s of ['Gago!', 'Puta!', 'tanga!', 'bobo!', 'tarantado!', 'kupal!', 'puta1', 'gago!!!'])
      expect(reason(checkBody(s))).toBe('profanity');
  });
  it('I1: catches common variants and lookalike letters', () => {
    for (const s of ['pota', 'potangina mo', 'tngina', 'ulul', 'bwiset', 'yawa', '\u0440uta', 'hayop ka', 'leche ka'])
      expect(reason(checkBody(s))).toBe('profanity');
  });
  it('I1: allows ordinary Filipino comments', () => {
    for (const s of ['Hayop sa galing ng edit!', 'leche flan', 'Lady Gaga vibes', 'Inamoy ko', 'Ina mo ba yan?', 'tang inaasahan', 'gagawin ko', 'putahe', 'tangkad', 'kantahan'])
      expect(reason(checkBody(s))).toBe('ok');
  });
});

describe('checkName', () => {
  it('I1: allows real names', () => {
    for (const n of ['Ina Morales', 'Ina Montes', 'Titi Reyes']) expect(reason(checkName(n))).toBe('ok');
  });
  it('reserves the owner handle and strips invisible characters', () => {
    for (const n of ['jasonereso', 'Jason Ereso', '@JasonEreso', 'jason\u200Bereso']) expect(reason(checkName(n))).toBe('reserved');
    expect(checkName('Ma\u202Eria')).toEqual({ ok: true, value: 'Maria' });
  });
  it('accepts and trims', () => expect(checkName('  Maria ')).toEqual({ ok: true, value: 'Maria' }));
  it('rejects empty, long, profane', () => {
    expect(reason(checkName(''))).toBe('empty');
    expect(reason(checkName('x'.repeat(25)))).toBe('too_long');
    expect(reason(checkName('Gago'))).toBe('profanity');
  });
});
