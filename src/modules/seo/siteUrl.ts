export function getPublicSiteUrl(): string {
  const candidate =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    "https://canineverse.netlify.app";
  return candidate.replace(/\/+$/, "");
}
