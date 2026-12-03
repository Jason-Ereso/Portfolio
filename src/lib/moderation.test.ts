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

describe('checkName', () => {
  it('accepts and trims', () => expect(checkName('  Maria ')).toEqual({ ok: true, value: 'Maria' }));
  it('rejects empty, long, profane', () => {
    expect(reason(checkName(''))).toBe('empty');
    expect(reason(checkName('x'.repeat(25)))).toBe('too_long');
    expect(reason(checkName('Gago'))).toBe('profanity');
  });
});
