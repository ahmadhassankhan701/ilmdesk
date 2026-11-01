"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Box, Typography } from "@mui/material";
import { listCompetitions } from "@/lib/competitions";
import { formatQuizWhen, quizAccess } from "@/lib/quizWindow";
import { pageBackground, pageColumnSx } from "@/lib/pageColumn";
import { ink, muted, primary } from "@/lib/brand";

export default function CompetitionsPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const rows = await listCompetitions();
        if (!ignore) setQuizzes(rows);
      } catch (error) {
        console.error(error);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <Box sx={{ bgcolor: pageBackground, color: ink, pt: { xs: "96px", md: "112px" }, pb: { xs: 8, md: 12 } }}>
      <Box sx={pageColumnSx}>
        <Typography sx={{ color: primary, fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase" }}>Competitions</Typography>
        <Typography component="h1" sx={{ fontWeight: 700, fontSize: { xs: 32, md: 44 }, letterSpacing: -0.8, lineHeight: 1.1, mt: 1 }}>
          Quiz competitions
        </Typography>
        <Typography sx={{ color: muted, mt: 1.5, maxWidth: 560, lineHeight: 1.6 }}>
          A competition opens at the set time and closes when that time ends. Sign in before you start.
        </Typography>
        <Box sx={{ display: "grid", gap: 1.25, mt: 3 }}>
          {loading ? (
            <Typography sx={{ color: muted }}>Loading…</Typography>
          ) : quizzes.length === 0 ? (
            <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: 3 }}>
              <Typography sx={{ fontWeight: 700 }}>No competitions yet</Typography>
              <Typography sx={{ color: muted, mt: 0.75 }}>The desk has not opened one.</Typography>
            </Box>
          ) : (
            quizzes.map((quiz) => {
              const access = quizAccess(quiz, now);
              const href = quiz.mode === "offline" ? `/courses/offquiz/${quiz.id}` : `/courses/quiz/${quiz.id}`;
              const status = access.phase === "open" ? `Open until ${formatQuizWhen(access.end)}` : access.phase === "upcoming" ? `Opens ${formatQuizWhen(access.start)}` : "Closed";
              const card = (
                <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "18px", px: 2, py: 1.75 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 18 }}>{quiz.quizTitle || "Competition"}</Typography>
                  <Typography sx={{ color: muted, fontSize: 14, mt: 0.4 }}>{status}</Typography>
                </Box>
              );
              if (!access.open) return <Box key={quiz.id}>{card}</Box>;
              return (
                <Box key={quiz.id} component={Link} href={href} sx={{ textDecoration: "none", color: "inherit", "&:hover": { outline: `1px solid ${primary}` }, borderRadius: "18px" }}>
                  {card}
                </Box>
              );
            })
          )}
        </Box>
      </Box>
    </Box>
  );
}
