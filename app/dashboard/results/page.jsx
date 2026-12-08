"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar, Box, Button, CircularProgress, InputAdornment, TextField, Typography } from "@mui/material";
import { ArrowBack, EmojiEventsOutlined, FileDownloadOutlined, LockClockOutlined, LockOpenOutlined, LockOutlined, Search } from "@mui/icons-material";
import { toast } from "react-toastify";
import SideBar from "@/components/SideBar";
import PageTitle from "@/components/Dashboard/PageTitle";
import { useAuth } from "@/context/AuthContext";
import { listAttempts, listResultQuizzes, loadPeople } from "@/lib/quizAttempts";
import { formatQuizWhen, quizAccess } from "@/lib/quizWindow";
import { formatDuration, formatSubmitted, rankAttempts, resultFileName, resultStats } from "@/lib/quizResults";
import { initialsOf } from "@/components/Quiz/resultMedia";

const ink = "#0A192F";
const muted = "#5C6B7A";
const primary = "#0D9AAC";
const MEDALS = { 1: "#C9A227", 2: "#9AA8B4", 3: "#B87333" };

const FILTERS = [
  ["all", "All"],
  ["competition", "Competitions"],
  ["course", "Course quizzes"],
];

function windowText(quiz, now) {
  const access = quizAccess(quiz, now);
  if (!access.start) return { phase: access.phase, text: access.open ? "Open" : "Locked" };
  if (access.phase === "open") return { phase: "open", text: `Open until ${formatQuizWhen(access.end)}` };
  if (access.phase === "upcoming") return { phase: "upcoming", text: `Opens ${formatQuizWhen(access.start)}` };
  return { phase: "closed", text: `Closed ${formatQuizWhen(access.end)}` };
}

function PhaseIcon({ phase }) {
  if (phase === "open") return <LockOpenOutlined sx={{ fontSize: 16, color: "#1B7F4E" }} />;
  if (phase === "upcoming") return <LockClockOutlined sx={{ fontSize: 16, color: "#B7791F" }} />;
  return <LockOutlined sx={{ fontSize: 16, color: "#D64545" }} />;
}

function downloadBytes(name, bytes) {
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ResultsDesk() {
  const { state, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get("quiz") || "";
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const now = Date.now();

  useEffect(() => {
    if (!ready) return undefined;
    if (!state.user) {
      router.replace("/auth");
      return undefined;
    }
    if (state.user.role !== "owner") {
      router.replace("/dashboard");
      return undefined;
    }
    let ignore = false;
    (async () => {
      try {
        const rows = await listResultQuizzes();
        if (!ignore) setQuizzes(rows);
      } catch (error) {
        console.error(error);
        toast.error("Could not load quizzes.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [ready, state.user, router]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return quizzes
      .filter((quiz) => (filter === "all" ? true : filter === "competition" ? quiz.competition : !quiz.competition))
      .filter((quiz) => !needle || `${quiz.quizTitle} ${quiz.courseName} ${quiz.moduleName}`.toLowerCase().includes(needle))
      .sort((a, b) => (b.startsAtMs || Date.parse(b.startsAt || "") || 0) - (a.startsAtMs || Date.parse(a.startsAt || "") || 0));
  }, [quizzes, filter, search]);

  const selected = quizzes.find((quiz) => quiz.id === selectedId) || null;

  return (
    <SideBar>
      {selected ? (
        <Leaderboard quiz={selected} onBack={() => router.push("/dashboard/results")} />
      ) : (
        <>
          <PageTitle
            eyebrow="Results"
            title="Quiz results"
            body="Every competition and course quiz a student signs in for. Open one to see the leaderboard, top scorer first, and download it as Excel."
          />
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center", mb: 2 }}>
            {FILTERS.map(([value, label]) => (
              <Button
                key={value}
                onClick={() => setFilter(value)}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 999,
                  px: 2,
                  bgcolor: filter === value ? ink : "#fff",
                  color: filter === value ? "#fff" : ink,
                  border: "1px solid #E2E8EC",
                  "&:hover": { bgcolor: filter === value ? ink : "#F0F3F5" },
                }}
              >
                {label}
              </Button>
            ))}
            <TextField
              size="small"
              placeholder="Search quizzes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18 }} /></InputAdornment> }}
              sx={{ ml: { sm: "auto" }, minWidth: { xs: "100%", sm: 260 }, "& .MuiOutlinedInput-root": { borderRadius: 999, bgcolor: "#fff" } }}
            />
          </Box>
          {loading ? (
            <Typography sx={{ color: muted }}>Loading…</Typography>
          ) : visible.length === 0 ? (
            <Box sx={{ bgcolor: "#fff", border: "1px dashed #C9D3D9", borderRadius: "16px", p: 3 }}>
              <Typography sx={{ color: muted }}>No quizzes match.</Typography>
            </Box>
          ) : (
            <Box sx={{ display: "grid", gap: 1 }}>
              {visible.map((quiz) => {
                const when = windowText(quiz, now);
                return (
                  <Box
                    key={quiz.id}
                    sx={{
                      display: "flex",
                      alignItems: { xs: "stretch", sm: "center" },
                      flexDirection: { xs: "column", sm: "row" },
                      justifyContent: "space-between",
                      gap: 1.5,
                      bgcolor: "#fff",
                      border: "1px solid #E2E8EC",
                      borderRadius: "16px",
                      px: 2,
                      py: 1.5,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                        <Typography sx={{ fontWeight: 700, color: ink }}>{quiz.quizTitle || "Quiz"}</Typography>
                        <Box sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", borderRadius: 999, px: 1, py: 0.2, bgcolor: quiz.competition ? "rgba(201, 162, 39, 0.14)" : "rgba(13, 154, 172, 0.1)", color: quiz.competition ? "#8A6D12" : primary }}>
                          {quiz.competition ? "Competition" : quiz.courseName}
                        </Box>
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 0.5, color: muted, fontSize: 13 }}>
                        <PhaseIcon phase={when.phase} />
                        <Typography sx={{ color: muted, fontSize: 13 }}>
                          {[when.text, quiz.moduleName, `${quiz.questions?.length || 0} questions`].filter(Boolean).join(" · ")}
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      onClick={() => router.push(`/dashboard/results?quiz=${quiz.id}`)}
                      startIcon={<EmojiEventsOutlined />}
                      sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2, bgcolor: primary, color: "#fff", flexShrink: 0, "&:hover": { bgcolor: "#0A8494" } }}
                    >
                      View results
                    </Button>
                  </Box>
                );
              })}
            </Box>
          )}
        </>
      )}
    </SideBar>
  );
}

function Leaderboard({ quiz, onBack }) {
  const [attempts, setAttempts] = useState([]);
  const [people, setPeople] = useState({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const total = quiz.questions?.length || 0;

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        const rows = await listAttempts(quiz.id);
        const found = await loadPeople(rows.map((row) => row.studentId));
        if (ignore) return;
        setAttempts(rows);
        setPeople(found);
      } catch (error) {
        console.error(error);
        toast.error("Could not load the results.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [quiz.id]);

  const ranked = useMemo(() => rankAttempts(attempts, total), [attempts, total]);
  const stats = resultStats(ranked);
  const when = windowText(quiz, Date.now());

  const exportExcel = async () => {
    try {
      setExporting(true);
      const { resultsWorkbook } = await import("@/lib/resultsWorkbook");
      const counted = new Set(ranked.map((row) => row.id));
      const bytes = resultsWorkbook({
        title: quiz.quizTitle,
        kind: quiz.competition ? "Competition" : `Course quiz · ${quiz.courseName}`,
        window: when.text,
        questions: quiz.questions || [],
        ranked,
        attempts: attempts.filter((attempt) => counted.has(attempt.id)),
        people,
      });
      downloadBytes(resultFileName(quiz.quizTitle), bytes);
    } catch (error) {
      console.error(error);
      toast.error("Could not prepare the Excel file.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Box>
      <Button onClick={onBack} startIcon={<ArrowBack />} sx={{ textTransform: "none", fontWeight: 700, color: ink, mb: 1.5, px: 0 }}>
        All quizzes
      </Button>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", md: "flex-end" }, flexDirection: { xs: "column", md: "row" }, gap: 2, mb: 2.5 }}>
        <Box>
          <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase", color: muted }}>
            {quiz.competition ? "Competition" : quiz.courseName} · Leaderboard
          </Typography>
          <Typography sx={{ mt: 0.6, fontSize: { xs: 28, md: 38 }, fontWeight: 700, letterSpacing: -1, lineHeight: 1.08, color: ink }}>{quiz.quizTitle || "Quiz"}</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1 }}>
            <PhaseIcon phase={when.phase} />
            <Typography sx={{ color: muted, fontSize: 14 }}>{when.text}</Typography>
          </Box>
        </Box>
        <Button
          onClick={exportExcel}
          disabled={loading || exporting || ranked.length === 0}
          startIcon={exporting ? <CircularProgress size={14} sx={{ color: "#fff" }} /> : <FileDownloadOutlined />}
          sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, py: 1, bgcolor: "#1B7F4E", color: "#fff", "&:hover": { bgcolor: "#166A41" }, "&.Mui-disabled": { bgcolor: "#C9D3D9", color: "#fff" } }}
        >
          {exporting ? "Preparing…" : "Download Excel"}
        </Button>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(5, minmax(0, 1fr))" }, gap: 1, mb: 2 }}>
        {[
          ["Students", stats.students],
          ["Average", `${stats.average}%`],
          ["Highest", `${stats.highest}%`],
          ["Lowest", `${stats.lowest}%`],
          ["Scored 50%+", stats.passed],
        ].map(([label, value]) => (
          <Box key={label} sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "16px", px: 1.75, py: 1.4 }}>
            <Typography sx={{ color: muted, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>{label}</Typography>
            <Typography sx={{ color: ink, fontWeight: 700, fontSize: 24, mt: 0.25 }}>{value}</Typography>
          </Box>
        ))}
      </Box>

      {loading ? (
        <Typography sx={{ color: muted }}>Loading results…</Typography>
      ) : ranked.length === 0 ? (
        <Box sx={{ bgcolor: "#fff", border: "1px dashed #C9D3D9", borderRadius: "16px", p: 3 }}>
          <Typography sx={{ color: muted }}>No student has attempted this quiz yet.</Typography>
        </Box>
      ) : (
        <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "18px", overflowX: "auto" }}>
          <Box component="table" sx={{ width: "100%", minWidth: 860, borderCollapse: "collapse", "& th": { textAlign: "left", fontSize: 11, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: muted, px: 1.5, py: 1.25, borderBottom: "1px solid #E2E8EC", bgcolor: "#F7F8FA", whiteSpace: "nowrap" }, "& td": { px: 1.5, py: 1.1, borderBottom: "1px solid #F0F3F5", fontSize: 14, color: ink, whiteSpace: "nowrap" }, "& tr:last-of-type td": { borderBottom: 0 } }}>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Attempted</th>
                <th>Correct</th>
                <th>Incorrect</th>
                <th>Skipped</th>
                <th>Score</th>
                <th>Time</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row) => {
                const person = people[row.studentId] || {};
                const medal = MEDALS[row.rank];
                return (
                  <Box component="tr" key={row.id || row.studentId} sx={{ bgcolor: row.rank <= 3 ? "rgba(201, 162, 39, 0.04)" : "transparent" }}>
                    <td>
                      <Box sx={{ width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13, bgcolor: medal || "#F0F3F5", color: medal ? "#fff" : ink }}>{row.rank}</Box>
                    </td>
                    <td>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                        <Avatar src={person.image || undefined} sx={{ width: 34, height: 34, fontSize: 13, fontWeight: 700, bgcolor: primary }}>
                          {initialsOf(person.name || row.studentName)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{person.name || row.studentName}</Typography>
                          <Typography sx={{ color: muted, fontSize: 12 }}>{person.email || row.studentEmail}</Typography>
                        </Box>
                      </Box>
                    </td>
                    <td>{`${row.attempted} / ${row.total}`}</td>
                    <td style={{ color: "#1B7F4E", fontWeight: 700 }}>{row.correct}</td>
                    <td style={{ color: "#D64545", fontWeight: 700 }}>{row.incorrect}</td>
                    <td>{row.skipped}</td>
                    <td>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Box sx={{ width: 64, height: 6, borderRadius: 999, bgcolor: "#E2E8EC", overflow: "hidden" }}>
                          <Box sx={{ width: `${Math.min(100, row.percentage)}%`, height: "100%", bgcolor: row.percentage >= 50 ? "#1B7F4E" : "#D64545" }} />
                        </Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{row.percentage}%</Typography>
                      </Box>
                    </td>
                    <td>{formatDuration(row.timeTakenSeconds) || "-"}</td>
                    <td>{formatSubmitted(row.submittedAt) || "-"}</td>
                  </Box>
                );
              })}
            </tbody>
          </Box>
        </Box>
      )}
      <Typography sx={{ color: muted, fontSize: 13, mt: 1.5, lineHeight: 1.6 }}>
        Order: most correct answers first, then the quicker finish. Incorrect counts every question without a mark (wrong or skipped). Each student counts once.
      </Typography>
    </Box>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={null}>
      <ResultsDesk />
    </Suspense>
  );
}
