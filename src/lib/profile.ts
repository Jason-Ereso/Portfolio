export const PROFILE = {
  name: 'Jason Ereso',
  handle: 'jasonereso',
  email: 'j.ereso157@gmail.com',
  linkedin: 'https://www.linkedin.com/in/jason-ereso',
  location: 'Laguna, Philippines',
  since: 2022,
  bio: 'Video editor for ads, UGC and Reels. I cut hook-first creatives for Filipino brands, from jewelry and food to travel and services, and I test them in variants so the ad account can pick a winner.',
  hireSubject: 'Project inquiry from your portfolio',
};

export const hireHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(PROFILE.hireSubject)}`;
export const packagesHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent('Asking about your editing packages')}`;
/** Canonical site URL for share previews: explicit setting, then Vercel's production domain. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:3000';
}
export const SITE_URL = siteUrl();
