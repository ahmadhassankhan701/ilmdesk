"use client";

import { Box, Typography } from "@mui/material";
import { PlayCircleOutline } from "@mui/icons-material";
import { ink, muted, primary } from "@/lib/brand";

/** Lesson videos as cards: the embedded YouTube player, the title underneath. */
export default function VideoCards({ videos }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
      {videos.map((video, index) => {
        const title = video.title || `Lesson video ${index + 1}`;
        return (
          <Box
            key={`${video.videoId}-${index}`}
            component="article"
            sx={{
              bgcolor: "#fff",
              border: "1px solid #E2E8EC",
              borderRadius: "20px",
              overflow: "hidden",
              transition: "box-shadow 180ms ease, transform 180ms ease",
              "&:hover": { boxShadow: "0 14px 34px rgba(10, 25, 47, 0.08)", transform: "translateY(-2px)" },
            }}
          >
            <Box sx={{ position: "relative", pt: "56.25%", bgcolor: ink }}>
              <Box
                component="iframe"
                title={title}
                src={`https://www.youtube-nocookie.com/embed/${video.videoId}?rel=0`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
              />
            </Box>
            <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start", px: 2, py: 1.75 }}>
              <PlayCircleOutline sx={{ color: primary, fontSize: 22, mt: 0.15, flexShrink: 0 }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h3" sx={{ fontWeight: 700, fontSize: 16.5, lineHeight: 1.35, color: ink }}>
                  {title}
                </Typography>
                <Typography sx={{ color: muted, fontSize: 13, mt: 0.25 }}>Video {index + 1} of {videos.length}</Typography>
              </Box>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
