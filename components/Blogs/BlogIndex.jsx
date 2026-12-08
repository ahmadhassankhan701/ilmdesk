"use client";

import { useMemo, useState } from "react";
import { Box, Typography } from "@mui/material";
import BlogCard from "@/components/Blogs/BlogCard";
import { ink, muted, primary } from "@/lib/brand";
import { pageBackground, pageColumnSx } from "@/lib/pageColumn";

export default function BlogIndex({ posts }) {
  const [tag, setTag] = useState("");

  const tags = useMemo(() => {
    const counts = new Map();
    (posts || []).forEach((post) => (post.tags || []).forEach((item) => counts.set(item, (counts.get(item) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name]) => name);
  }, [posts]);

  const shown = (posts || []).filter((post) => !tag || (post.tags || []).includes(tag));
  const [lead, ...rest] = shown;

  return (
    <Box sx={{ bgcolor: pageBackground, color: ink, pt: { xs: "96px", md: "112px" }, pb: { xs: 8, md: 12 } }}>
      <Box sx={pageColumnSx}>
        <Box component="header" sx={{ borderRadius: { xs: "24px", md: "32px" }, background: "linear-gradient(145deg, #0A192F 0%, #071322 55%, #123044 100%)", px: { xs: 3, sm: 4.5, md: 6 }, py: { xs: 5, md: 7 } }}>
          <Typography component="p" sx={{ color: "#fff", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 999, px: 1.5, py: 0.4, fontSize: 12, letterSpacing: 0.6, mb: 2.5, width: "fit-content" }}>
            Blog
          </Typography>
          <Typography component="h1" sx={{ color: "#fff", fontWeight: 700, letterSpacing: -1.4, lineHeight: 1.05, fontSize: { xs: 38, sm: 50, md: 60 }, maxWidth: 760 }}>
            Study guides and exam advice
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.72)", fontSize: 17, lineHeight: 1.65, maxWidth: 560, mt: 2.5 }}>
            Study plans, revision techniques, and what the paper actually asks, from the teachers behind Ilmdesk.
          </Typography>
        </Box>

        {tags.length > 1 ? (
          <Box component="nav" aria-label="Filter by topic" sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 3 }}>
            {["", ...tags].map((item) => {
              const active = tag === item;
              return (
                <Box
                  key={item || "all"}
                  component="button"
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTag(item)}
                  sx={{ font: "inherit", fontSize: 14, fontWeight: 600, cursor: "pointer", borderRadius: 999, px: 1.75, py: 0.7, border: "1px solid", borderColor: active ? ink : "#E2E8EC", bgcolor: active ? ink : "#fff", color: active ? "#fff" : ink, "&:hover": { borderColor: active ? ink : primary } }}
                >
                  {item || "All"}
                </Box>
              );
            })}
          </Box>
        ) : null}

        {shown.length === 0 ? (
          <Box sx={{ mt: 3, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: 3 }}>
            <Typography sx={{ fontWeight: 700 }}>No articles yet</Typography>
            <Typography sx={{ color: muted, mt: 0.5 }}>New articles will appear here.</Typography>
          </Box>
        ) : (
          <Box sx={{ mt: 3, display: "grid", gap: 1.5 }}>
            <BlogCard post={lead} feature />
            {rest.length ? (
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
                {rest.map((post) => (
                  <BlogCard key={post.id} post={post} />
                ))}
              </Box>
            ) : null}
          </Box>
        )}
      </Box>
    </Box>
  );
}
