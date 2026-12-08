import BlogIndex from "@/components/Blogs/BlogIndex";
import { listPublicPosts } from "@/lib/blog";
import { serializePost } from "@/lib/blogFormat";

// Rendered on the server so search engines read the list; refreshed every five minutes.
export const revalidate = 300;

export default async function BlogPage() {
  const { posts } = await listPublicPosts();
  return <BlogIndex posts={posts.map(serializePost)} />;
}
