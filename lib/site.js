// The public address used in canonical links, the sitemap, and link previews.
export const siteUrl = (process.env.NEXT_PUBLIC_URL || "https://www.ilmdesk.com").replace(/\/+$/, "");

export function absoluteUrl(path = "/") {
  if (!path) return siteUrl;
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}
