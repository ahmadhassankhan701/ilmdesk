import { notFound } from "next/navigation";
import ArticleView from "@/components/Blogs/ArticleView";
import { findPublicPost, listPublicPosts } from "@/lib/blog";
import { postSeo, serializePost } from "@/lib/blogFormat";
import { absoluteUrl } from "@/lib/site";

// Rendered on the server so the article text is in the page search engines fetch.
export const revalidate = 300;

async function loadPost(slug) {
  return serializePost(await findPublicPost(decodeURIComponent(slug || "")));
}

export async function generateMetadata({ params }) {
  const post = await loadPost(params.slug);
  if (!post) return { title: "Article not found | Ilmdesk", robots: { index: false } };
  const seo = postSeo(post);
  const url = absoluteUrl(`/blog/${post.slug}`);
  const image = post.coverImage ? absoluteUrl(post.coverImage) : absoluteUrl("/homeBanner.jpg");
  return {
    title: `${seo.title} | Ilmdesk`,
    description: seo.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: { canonical: url },
    robots: post.sample ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "article",
      siteName: "Ilmdesk",
      url,
      title: seo.title,
      description: seo.description,
      images: [{ url: image, alt: post.coverAlt || post.title }],
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      authors: [post.author],
      tags: post.tags,
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [image] },
  };
}

export default async function ArticlePage({ params }) {
  const post = await loadPost(params.slug);
  if (!post) notFound();
  const { posts } = await listPublicPosts();
  const related = posts
    .filter((item) => item.slug !== post.slug)
    .map(serializePost)
    .sort((a, b) => b.tags.filter((tag) => post.tags.includes(tag)).length - a.tags.filter((tag) => post.tags.includes(tag)).length)
    .slice(0, 3);
  const seo = postSeo(post);
  const structured = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: seo.title,
    description: seo.description,
    image: post.coverImage ? [absoluteUrl(post.coverImage)] : undefined,
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt || undefined,
    author: { "@type": post.author === "Ilmdesk" ? "Organization" : "Person", name: post.author },
    publisher: { "@type": "Organization", name: "Ilmdesk", logo: { "@type": "ImageObject", url: absoluteUrl("/ilmlogo.png") } },
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    keywords: post.tags.join(", "),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <ArticleView post={post} related={related} />
    </>
  );
}
