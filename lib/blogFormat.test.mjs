import assert from "node:assert/strict";
import { blogErrors, blogSlug, excerptFrom, postSeo, readingMinutes, serializePost, sortPosts, tagsFrom } from "./blogFormat.js";
import { SAMPLE_POSTS } from "./blogSamples.js";

assert.equal(blogSlug("MDCAT Chemistry: A 60-Day Plan!"), "mdcat-chemistry-a-60-day-plan");
assert.equal(blogSlug("  Ünïcode & more  "), "unicode-and-more");
assert.equal(readingMinutes("<p>word</p>"), 1);
assert.equal(readingMinutes(`<p>${"word ".repeat(1000)}</p>`), 5);
assert.equal(excerptFrom("<p>Short text.</p>"), "Short text.");
assert.ok(excerptFrom(`<p>${"alpha beta ".repeat(40)}</p>`, 50).endsWith("…"));
assert.deepEqual(tagsFrom("MDCAT, chemistry, mdcat, , Physics"), ["MDCAT", "chemistry", "Physics"]);

assert.deepEqual(Object.keys(blogErrors({ title: "", status: "draft" })), ["title"]);
assert.deepEqual(Object.keys(blogErrors({ title: "A", slug: "a", status: "draft", content: "" })), []);
const publishErrors = blogErrors({ title: "A", slug: "", status: "published", content: "<p>tiny</p>" });
assert.ok(publishErrors.slug && publishErrors.content);
assert.ok(blogErrors({ id: "2", title: "A", slug: "taken", status: "draft" }, [{ id: "1", slug: "taken" }]).slug);

assert.deepEqual(postSeo({ title: "Title", metaTitle: "", excerpt: "Excerpt" }), { title: "Title", description: "Excerpt" });
assert.deepEqual(sortPosts([{ publishedAt: "2026-01-01" }, { publishedAt: "2026-05-01" }]).map((post) => post.publishedAt), ["2026-05-01", "2026-01-01"]);

const plain = serializePost({ id: "x", title: "T", content: "<p>Hi</p>", publishedAt: { toMillis: () => Date.UTC(2026, 0, 2) } });
assert.equal(plain.publishedAt, "2026-01-02T00:00:00.000Z");
assert.equal(plain.readMinutes, 1);

assert.equal(new Set(SAMPLE_POSTS.map((post) => post.slug)).size, SAMPLE_POSTS.length);
SAMPLE_POSTS.forEach((post) => assert.deepEqual(blogErrors({ ...post, status: "published" }), {}));

console.log("blog format ok");
