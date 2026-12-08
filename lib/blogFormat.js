// Blog helpers with no Firebase, so they run in tests and on the server.

export const BLOG_STATUS = { draft: "draft", published: "published" };

export function blogSlug(value) {
  const slug = String(value || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug;
}

export function plainFromHtml(html) {
  return String(html || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(html) {
  const words = plainFromHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function excerptFrom(html, limit = 160) {
  const text = plainFromHtml(html);
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[,.;:!?-]+$/, "")}…`;
}

export function tagsFrom(value) {
  const list = Array.isArray(value) ? value : String(value || "").split(",");
  const seen = new Set();
  return list
    .map((tag) => String(tag || "").trim())
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

export function postTime(value) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.seconds === "number") return value.seconds * 1000;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

export function formatPostDate(value) {
  const time = postTime(value);
  if (!time) return "";
  return new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** What search engines and link previews read for a post. */
export function postSeo(post) {
  const title = (post?.metaTitle || post?.title || "Ilmdesk blog").trim();
  const description = (post?.metaDescription || post?.excerpt || excerptFrom(post?.content, 158)).trim();
  return { title, description };
}

/**
 * Checks before a post is saved. A draft only needs a title. A published post needs
 * a body, a slug, and an excerpt so the list, the preview, and search results have text.
 */
export function blogErrors(post, others = []) {
  const errors = {};
  const title = String(post?.title || "").trim();
  const slug = String(post?.slug || "").trim();
  if (!title) errors.title = "Enter a title.";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";
  if (slug && slug !== blogSlug(slug)) errors.slug = "Use lowercase letters, numbers, and dashes only.";
  if (slug && others.some((other) => other.id !== post?.id && other.slug === slug)) errors.slug = "Another post already uses this link.";
  if (post?.status === BLOG_STATUS.published) {
    if (!slug) errors.slug = "Add a link for the post.";
    if (plainFromHtml(post?.content).length < 40) errors.content = "Write at least a short paragraph before publishing.";
  }
  if (String(post?.metaDescription || "").length > 200) errors.metaDescription = "Keep the description under 200 characters.";
  return errors;
}

export function sortPosts(posts) {
  return [...(posts || [])].sort(
    (a, b) => postTime(b.publishedAt || b.createdAt) - postTime(a.publishedAt || a.createdAt)
  );
}

/** Plain data for passing a post from the server to the page (Firestore timestamps become ISO strings). */
export function serializePost(post) {
  if (!post) return null;
  const iso = (value) => {
    const time = postTime(value);
    return time ? new Date(time).toISOString() : "";
  };
  return {
    id: post.id || "",
    sample: Boolean(post.sample),
    slug: post.slug || "",
    title: post.title || "",
    excerpt: post.excerpt || "",
    content: post.content || "",
    coverImage: post.coverImage || "",
    coverAlt: post.coverAlt || "",
    tags: Array.isArray(post.tags) ? post.tags : [],
    author: post.author || "Ilmdesk",
    metaTitle: post.metaTitle || "",
    metaDescription: post.metaDescription || "",
    readMinutes: post.readMinutes || readingMinutes(post.content),
    publishedAt: iso(post.publishedAt || post.createdAt),
    updatedAt: iso(post.updatedAt || post.publishedAt || post.createdAt),
  };
}
