import { listPublishedPosts } from "@/lib/blog";
import { postTime } from "@/lib/blogFormat";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const PAGES = ["/", "/classes", "/courses", "/competitions", "/blog", "/about", "/contact", "/privacy"];

export default async function sitemap() {
  const pages = PAGES.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: path === "/blog" ? "daily" : "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
  let posts = [];
  try {
    posts = await listPublishedPosts();
  } catch (error) {
    console.error(error);
  }
  return [
    ...pages,
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: new Date(postTime(post.updatedAt || post.publishedAt) || Date.now()),
      changeFrequency: "monthly",
      priority: 0.6,
    })),
  ];
}
