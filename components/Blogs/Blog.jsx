"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Box, Skeleton, Typography } from "@mui/material";
import BlogCard from "./BlogCard";
import { listPublicPosts } from "@/lib/blog";
import { SAMPLE_POSTS } from "@/lib/blogSamples";
import { primary, primaryHover } from "@/lib/brand";

/** The three newest posts, for the home page. */
export default function Blog() {
  const [posts, setPosts] = useState(null);

  useEffect(() => {
    let active = true;
    listPublicPosts()
      .then(({ posts: found }) => {
        if (active) setPosts(found.slice(0, 3));
      })
      .catch(() => {
        if (active) setPosts(SAMPLE_POSTS.slice(0, 3));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Box component="section" id="blog" sx={{ pt: { xs: 7, md: 10 } }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 2, flexWrap: "wrap", mb: 2.5 }}>
        <Box>
          <Typography sx={{ color: primary, fontSize: 13, fontWeight: 700, letterSpacing: 1.1, textTransform: "uppercase" }}>From the blog</Typography>
          <Typography component="h2" sx={{ fontSize: { xs: 30, md: 40 }, fontWeight: 700, letterSpacing: -0.8, mt: 0.5 }}>
            Study guides and exam advice
          </Typography>
        </Box>
        <Typography component={Link} href="/blog" sx={{ color: primary, fontWeight: 700, textDecoration: "none", "&:hover": { color: primaryHover } }}>
          All articles →
        </Typography>
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
        {posts
          ? posts.map((post) => <BlogCard key={post.id} post={post} />)
          : [0, 1, 2].map((item) => <Skeleton key={item} variant="rounded" height={380} sx={{ borderRadius: "22px", bgcolor: "rgba(10, 25, 47, 0.08)" }} />)}
      </Box>
    </Box>
  );
}
