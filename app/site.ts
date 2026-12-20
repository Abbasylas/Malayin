/**
 * Trusted public origin for canonical URLs, hreflang and structured data. Never derived from request
 * headers, so a forged Host / X-Forwarded-Host cannot poison canonical links.
 * Set SITE_ORIGIN for a launch domain; Vercel's production hostname is the review fallback.
 */
export function siteOrigin(): string {
  const configured = process.env.SITE_ORIGIN?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\/[^\s/]+$/.test(configured)) return configured;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return "https://" + vercel;
  return "http://localhost:3000";
}
