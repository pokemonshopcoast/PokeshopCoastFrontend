import { expect, it } from 'vitest';
import robots from '@/app/robots';

it('frena a los que entrenan IA y a nadie que traiga visitas', () => {
  const { rules } = robots();
  const all = rules.find((rule) => rule.userAgent === '*');
  const blocked = rules.find((rule) => rule.disallow === '/').userAgent;
  expect(all.allow).toBe('/');
  expect(blocked).toContain('GPTBot');
  for (const bot of ['Googlebot', 'Google-Extended', 'bingbot', 'facebookexternalhit', 'WhatsApp', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot']) {
    expect(blocked, bot).not.toContain(bot);
  }
});
