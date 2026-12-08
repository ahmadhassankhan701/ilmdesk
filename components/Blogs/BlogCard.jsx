"use client";

import Link from "next/link";
import { Box, Typography } from "@mui/material";
import { ArrowForward } from "@mui/icons-material";
import { formatPostDate } from "@/lib/blogFormat";
import { ink, muted, primary } from "@/lib/brand";

/** One post in a grid. `feature` makes a wide card for the newest post. */
export default function BlogCard({ post, feature = false }) {
  const href = `/blog/${post.slug}`;
  const tag = (post.tags || [])[0];
  return (
    <Box
      component={Link}
      href={href}
      sx={{
        display: "grid",
        gridTemplateColumns: feature ? { xs: "1fr", md: "1.2fr 1fr" } : "1fr",
        textDecoration: "none",
        color: ink,
        bgcolor: "#fff",
        border: "1px solid #E2E8EC",
        borderRadius: "22px",
        overflow: "hidden",
        height: "100%",
        transition: "box-shadow 180ms ease, transform 180ms ease, border-color 180ms ease",
        "&:hover": { boxShadow: "0 16px 40px rgba(10, 25, 47, 0.09)", transform: "translateY(-3px)", borderColor: "rgba(13, 154, 172, 0.4)" },
        "&:hover .post-cover": { transform: "scale(1.03)" },
      }}
    >
      <Box sx={{ overflow: "hidden", bgcolor: "#E2E8EC", aspectRatio: feature ? { xs: "16 / 9", md: "auto" } : "16 / 9", minHeight: feature ? { md: 340 } : 0 }}>
        {post.coverImage ? (
          <Box
            className="post-cover"
            component="img"
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            loading="lazy"
            sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 400ms ease" }}
          />
        ) : (
          <Box sx={{ width: "100%", height: "100%", background: "linear-gradient(145deg, #0A192F 0%, #123044 100%)" }} />
        )}
      </Box>
      <Box sx={{ p: feature ? { xs: 2.5, md: 4 } : 2.5, display: "flex", flexDirection: "column", justifyContent: feature ? "center" : "flex-start" }}>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          {tag ? (
            <Typography sx={{ color: primary, fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>{tag}</Typography>
          ) : null}
          <Typography sx={{ color: muted, fontSize: 13 }}>
            {[formatPostDate(post.publishedAt), `${post.readMinutes || 1} min read`].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        <Typography
          component="h3"
          sx={{ fontWeight: 700, fontSize: feature ? { xs: 24, md: 32 } : 20, letterSpacing: feature ? -0.7 : -0.3, lineHeight: 1.2, mt: 1 }}
        >
          {post.title}
        </Typography>
        {post.excerpt ? (
          <Typography
            sx={{ color: muted, mt: 1.25, lineHeight: 1.6, fontSize: feature ? 16 : 15, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: feature ? 4 : 3, WebkitBoxOrient: "vertical" }}
          >
            {post.excerpt}
          </Typography>
        ) : null}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: "auto", pt: 2, color: primary, fontWeight: 700, fontSize: 14 }}>
          Read article <ArrowForward sx={{ fontSize: 17 }} />
        </Box>
      </Box>
    </Box>
  );
}
