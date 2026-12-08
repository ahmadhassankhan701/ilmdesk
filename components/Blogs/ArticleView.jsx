"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Avatar, Box, Button, IconButton, Tooltip, Typography } from "@mui/material";
import { Check, FacebookOutlined, LinkOutlined, WhatsApp } from "@mui/icons-material";
import BlogCard from "@/components/Blogs/BlogCard";
import PageTrail from "@/components/PageTrail";
import { formatPostDate } from "@/lib/blogFormat";
import { accent, accentHover, ink, muted, primary } from "@/lib/brand";
import { pageBackground, pageColumnSx } from "@/lib/pageColumn";
import { initialsOf } from "@/components/Quiz/resultMedia";

const proseSx = {
  color: "#1F2A37",
  fontSize: { xs: 17, md: 18 },
  lineHeight: 1.8,
  "& > *:first-of-type": { mt: 0 },
  "& p": { m: "0 0 1.15em" },
  "& h2": { fontSize: { xs: 26, md: 30 }, fontWeight: 700, letterSpacing: -0.6, lineHeight: 1.25, color: ink, m: "1.6em 0 0.6em" },
  "& h3": { fontSize: { xs: 21, md: 23 }, fontWeight: 700, letterSpacing: -0.3, lineHeight: 1.3, color: ink, m: "1.4em 0 0.5em" },
  "& ul, & ol": { m: "0 0 1.2em", pl: "1.4em" },
  "& li": { mb: "0.4em" },
  "& a": { color: primary, fontWeight: 600, textDecorationThickness: "1px", textUnderlineOffset: "3px" },
  "& blockquote": { m: "1.6em 0", px: 2.5, py: 1.5, borderLeft: `4px solid ${primary}`, bgcolor: "rgba(13, 154, 172, 0.06)", borderRadius: "0 14px 14px 0", fontSize: { xs: 18, md: 20 }, fontWeight: 600, color: ink },
  "& blockquote p": { m: 0 },
  "& img": { maxWidth: "100%", height: "auto", borderRadius: "16px", display: "block", my: 2 },
  "& strong": { color: ink },
};

export default function ArticleView({ post, related }) {
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState(`/blog/${post.slug}`);
  useEffect(() => setUrl(window.location.href), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const share = [
    { label: "Share on WhatsApp", icon: <WhatsApp sx={{ fontSize: 19 }} />, href: `https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}` },
    { label: "Share on Facebook", icon: <FacebookOutlined sx={{ fontSize: 19 }} />, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  ];

  return (
    <Box component="main" sx={{ bgcolor: pageBackground, color: ink, pt: { xs: "96px", md: "112px" }, pb: { xs: 8, md: 12 } }}>
      <Box sx={pageColumnSx}>
        <Box component="article" sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: { xs: "24px", md: "32px" }, overflow: "hidden" }}>
          <Box component="header" sx={{ maxWidth: 820, mx: "auto", px: { xs: 2.5, md: 4 }, pt: { xs: 4, md: 6 }, pb: { xs: 3, md: 4 } }}>
            <PageTrail items={[{ label: "Blog", href: "/blog" }, { label: post.title }]} />
            {post.tags.length ? (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 2.5 }}>
                {post.tags.map((tag) => (
                  <Box key={tag} sx={{ color: primary, bgcolor: "rgba(13, 154, 172, 0.08)", borderRadius: 999, px: 1.25, py: 0.35, fontSize: 12, fontWeight: 700, letterSpacing: 0.4 }}>
                    {tag}
                  </Box>
                ))}
              </Box>
            ) : null}
            <Typography component="h1" sx={{ fontWeight: 700, fontSize: { xs: 34, sm: 42, md: 52 }, letterSpacing: { xs: -1, md: -1.6 }, lineHeight: 1.08, mt: 2 }}>
              {post.title}
            </Typography>
            {post.excerpt ? (
              <Typography sx={{ color: muted, fontSize: { xs: 18, md: 20 }, lineHeight: 1.6, mt: 2 }}>{post.excerpt}</Typography>
            ) : null}
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mt: 3, pt: 2.5, borderTop: "1px solid #E2E8EC" }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                <Avatar sx={{ bgcolor: primary, width: 42, height: 42, fontWeight: 700, fontSize: 15 }}>{initialsOf(post.author)}</Avatar>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{post.author}</Typography>
                  <Typography sx={{ color: muted, fontSize: 13 }}>
                    <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time> · {post.readMinutes} min read
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: "flex", gap: 0.5 }}>
                {share.map((item) => (
                  <Tooltip key={item.label} title={item.label}>
                    <IconButton component="a" href={item.href} target="_blank" rel="noreferrer" aria-label={item.label} sx={{ border: "1px solid #E2E8EC", color: ink }}>
                      {item.icon}
                    </IconButton>
                  </Tooltip>
                ))}
                <Tooltip title={copied ? "Link copied" : "Copy link"}>
                  <IconButton onClick={copy} aria-label="Copy link" sx={{ border: "1px solid #E2E8EC", color: copied ? "#1B7F4E" : ink }}>
                    {copied ? <Check sx={{ fontSize: 19 }} /> : <LinkOutlined sx={{ fontSize: 19 }} />}
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Box>
          {post.coverImage ? (
            <Box sx={{ maxWidth: 1040, mx: "auto", px: { xs: 1.5, md: 4 } }}>
              <Box component="img" src={post.coverImage} alt={post.coverAlt || post.title} sx={{ width: "100%", aspectRatio: "1200 / 630", objectFit: "cover", display: "block", borderRadius: { xs: "18px", md: "24px" } }} />
            </Box>
          ) : null}
          <Box sx={{ maxWidth: 720, mx: "auto", px: { xs: 2.5, md: 4 }, py: { xs: 4, md: 6 } }}>
            <Box sx={proseSx} dangerouslySetInnerHTML={{ __html: post.content }} />
          </Box>
          <Box sx={{ maxWidth: 720, mx: "auto", px: { xs: 2.5, md: 4 }, pb: { xs: 4, md: 6 } }}>
            <Box sx={{ borderRadius: "22px", background: "linear-gradient(120deg, #071322 0%, #0A192F 42%, #123044 100%)", color: "#fff", p: { xs: 3, md: 4 } }}>
              <Typography sx={{ fontWeight: 700, fontSize: { xs: 22, md: 26 }, letterSpacing: -0.5, lineHeight: 1.2 }}>Put this into practice</Typography>
              <Typography sx={{ color: "rgba(255,255,255,0.72)", mt: 1, lineHeight: 1.6 }}>
                Free class notes, lecture videos, and a quiz after every topic. Join a course when you want the full plan.
              </Typography>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 2.5 }}>
                <Button component={Link} href="/classes" sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, bgcolor: accent, color: "#fff", "&:hover": { bgcolor: accentHover } }}>
                  Open free classes
                </Button>
                <Button component={Link} href="/courses" sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, color: "#fff", border: "1px solid rgba(255,255,255,0.35)" }}>
                  Browse courses
                </Button>
              </Box>
            </Box>
          </Box>
        </Box>

        {related.length ? (
          <Box component="aside" sx={{ mt: { xs: 5, md: 7 } }}>
            <Typography component="h2" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 700, letterSpacing: -0.6, mb: 2 }}>
              Keep reading
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
              {related.map((item) => (
                <BlogCard key={item.id} post={item} />
              ))}
            </Box>
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}
