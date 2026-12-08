"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar, Box, Button, Skeleton, Typography } from "@mui/material";
import { LockClockOutlined, LockOpenOutlined, LockOutlined } from "@mui/icons-material";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { db } from "@/firebase";
import { useAuth } from "@/context/AuthContext";
import { accent, accentHover, ink, muted, navy, primary, primaryHover } from "@/lib/brand";
import { pageBackground, pageColumnSx } from "@/lib/pageColumn";
import { quizAccess, quizMoment } from "@/lib/quizWindow";
import { findAttempt, saveAttempt } from "@/lib/quizAttempts";
import ResultReport, { QuestionChip } from "@/components/Quiz/ResultReport";
import { initialsOf } from "@/components/Quiz/resultMedia";

function formatClock(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return hours ? `${hours}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

function countdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (days) return `${days}d ${hours}h ${mins}m`;
  if (hours) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function letter(index) {
  return String.fromCharCode(65 + index);
}

function sameOption(selected, correct) {
  return selected !== undefined && selected !== null && Number(selected) === Number(correct);
}

function whenLabel(time) {
  return time
    ? new Date(time).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "";
}

export default function CourseQuizPage({ params }) {
  const router = useRouter();
  const { state, ready } = useAuth();
  const quizId = params?.quizId;
  const user = state?.user;
  const [quiz, setQuiz] = useState(null);
  const [status, setStatus] = useState("loading");
  const [student, setStudent] = useState({});
  const [meta, setMeta] = useState({});
  const [summary, setSummary] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [now, setNow] = useState(Date.now());
  const submitted = useRef(false);
  const startedAt = useRef(0);
  const deadline = useRef(0);
  const answersRef = useRef({});
  const finishRef = useRef(() => {});

  answersRef.current = selectedAnswers;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    if (!user) {
      router.replace(`/auth?redirect=${encodeURIComponent(`/courses/quiz/${quizId}`)}`);
      return undefined;
    }
    let ignore = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "CourseQuizzes", quizId));
        if (ignore) return;
        if (!snap.exists()) {
          setStatus("missing");
          return;
        }
        const next = { id: snap.id, ...snap.data() };
        if (next.mode === "offline") {
          router.replace(`/courses/offquiz/${snap.id}`);
          return;
        }
        const [account, course, attempt] = await Promise.all([
          getDoc(doc(db, "Users", user.uid)).then((item) => (item.exists() ? item.data() : {})).catch(() => ({})),
          next.courseId && !next.competition
            ? getDoc(doc(db, "courses", next.courseId)).then((item) => (item.exists() ? item.data() : null)).catch(() => null)
            : Promise.resolve(null),
          findAttempt(snap.id, user.uid),
        ]);
        if (ignore) return;
        setQuiz(next);
        setStudent({
          name: account.name || user.name || "",
          email: account.email || user.email || "",
          phone: account.phone || "",
          city: account.city || "",
          image: account.image || user.image || "",
        });
        const baseMeta = {
          kind: next.competition ? "Competition" : "Course quiz",
          course: next.competition ? "Ilmdesk quiz competition" : course?.title || "",
          level: next.difficulty || "",
        };
        if (attempt) {
          setSummary(attempt);
          setMeta({ ...baseMeta, submittedAt: quizMoment(attempt.submittedAt), timeTakenSeconds: attempt.timeTakenSeconds, resultId: attempt.id });
          setStatus("done");
          return;
        }
        setMeta(baseMeta);
        setStatus("intro");
      } catch (error) {
        console.error(error);
        if (!ignore) setStatus("failed");
      }
    })();
    return () => {
      ignore = true;
    };
  }, [ready, user, quizId, router]);

  const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
  const quizLength = questions.length;
  const minutes = Number.parseInt(quiz?.duration, 10);
  const access = quizAccess(quiz, now);
  const answeredCount = Object.keys(selectedAnswers).length;
  const question = questions[current];
  const lowTime = status === "running" && timeLeft !== null && timeLeft <= 60;
  const title = quiz?.quizTitle || "Quiz";

  const finish = async (reason) => {
    if (!quizLength || submitted.current || !user) return;
    submitted.current = true;
    const answers = answersRef.current;
    let correct = 0;
    const rows = questions.map((item, index) => {
      const selected = Object.prototype.hasOwnProperty.call(answers, index) ? answers[index] : null;
      const isCorrect = sameOption(selected, item.correctOption);
      if (isCorrect) correct += 1;
      return { title: item.question, selectedOption: selected, correctOption: item.correctOption, isCorrect };
    });
    const submittedAt = new Date();
    const timeTakenSeconds = Math.max(1, Math.round((submittedAt.getTime() - startedAt.current) / 1000));
    const attempt = {
      studentName: student.name || user.name || "Student",
      studentEmail: student.email || "",
      studentId: user.uid,
      quizId,
      quizTitle: title,
      courseId: quiz?.courseId || "",
      competition: Boolean(quiz?.competition),
      totalQuestions: quizLength,
      attempted: Object.keys(answers).length,
      correct,
      incorrect: quizLength - correct,
      percentage: ((correct / quizLength) * 100).toFixed(2),
      timeTakenSeconds,
      startedAt: new Date(startedAt.current),
      submittedAt,
      summary: rows,
    };
    setSaving(true);
    let resultId = "";
    try {
      resultId = await saveAttempt(attempt);
      setUnsaved(false);
      if (reason === "time") toast.info("Time is up. Your answers were submitted.");
      else if (reason === "closed") toast.info("The quiz closed. Your answers were submitted.");
      else toast.success("Your answers were submitted.");
    } catch (error) {
      console.error(error);
      setUnsaved(true);
      toast.error(
        error?.code === "permission-denied"
          ? "This quiz has closed or was already attempted, so this attempt was not recorded."
          : "Your answers could not be saved. Check your connection and contact the desk."
      );
    } finally {
      setSaving(false);
    }
    setSummary(attempt);
    setMeta((currentMeta) => ({ ...currentMeta, submittedAt: submittedAt.getTime(), timeTakenSeconds, resultId }));
    setNeedsConfirm(false);
    setCurrent(0);
    setStatus("done");
  };
  finishRef.current = finish;

  useEffect(() => {
    if (status !== "running") return;
    const remaining = Math.max(0, Math.ceil((deadline.current - now) / 1000));
    setTimeLeft(remaining);
    if (remaining <= 0) {
      const windowEnd = quizMoment(quiz?.endsAt);
      finishRef.current(windowEnd && now >= windowEnd ? "closed" : "time");
    }
  }, [now, status, quiz]);

  const start = () => {
    const live = quizAccess(quiz, Date.now());
    if (!live.open) {
      toast.info(live.phase === "upcoming" ? "This quiz is not open yet." : "This quiz is closed.");
      return;
    }
    if (!quizLength) return;
    const durationMs = Number.isFinite(minutes) && minutes > 0 ? minutes * 60 * 1000 : 0;
    const windowEnd = quizMoment(quiz.endsAt);
    const begin = Date.now();
    const caps = [durationMs ? begin + durationMs : 0, windowEnd].filter(Boolean);
    deadline.current = caps.length ? Math.min(...caps) : begin + 60 * 60 * 1000;
    startedAt.current = begin;
    submitted.current = false;
    setSelectedAnswers({});
    setCurrent(0);
    setNeedsConfirm(false);
    setTimeLeft(Math.ceil((deadline.current - begin) / 1000));
    setStatus("running");
  };

  const choose = (index) => {
    setSelectedAnswers((currentAnswers) => ({ ...currentAnswers, [current]: index }));
    setNeedsConfirm(false);
  };

  const goTo = (index) => {
    setCurrent(index);
    setNeedsConfirm(false);
  };

  const submit = () => {
    if (answeredCount < quizLength && !needsConfirm) {
      setNeedsConfirm(true);
      return;
    }
    finish("submit");
  };

  const back = quiz?.competition ? { href: "/competitions", label: "All competitions" } : { href: "/dashboard/courses", label: "My courses" };

  return (
    <Box sx={{ bgcolor: pageBackground, color: ink, pt: { xs: "96px", md: "112px" }, pb: { xs: 8, md: 12 }, minHeight: "70vh" }}>
      <Box sx={pageColumnSx}>
        {status === "loading" ? (
          <Skeleton variant="rounded" height={320} sx={{ borderRadius: "28px", bgcolor: "rgba(10, 25, 47, 0.08)" }} />
        ) : status === "failed" ? (
          <Notice title="This quiz could not be loaded" body="Refresh the page and try again." />
        ) : status === "missing" ? (
          <Notice title="This quiz is not available" body="It may have been removed by the desk." />
        ) : status === "done" ? (
          <>
            {unsaved ? (
              <Box sx={{ mb: 1.5, bgcolor: "rgba(214, 69, 69, 0.08)", border: "1px solid #D64545", borderRadius: "16px", px: 2, py: 1.5 }}>
                <Typography sx={{ fontWeight: 700, color: "#D64545" }}>This attempt was not recorded</Typography>
                <Typography sx={{ color: muted, fontSize: 14, mt: 0.25 }}>You can still review and download it, but it does not count on the results sheet.</Typography>
              </Box>
            ) : null}
            <ResultReport
              quiz={quiz}
              summary={summary}
              student={student}
              meta={meta}
              actions={
                <Button component={Link} href={back.href} sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, color: ink, border: "1px solid #C9D3D9" }}>
                  {back.label}
                </Button>
              }
            />
          </>
        ) : status === "intro" ? (
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.15fr) minmax(300px, 0.85fr)" } }}>
            <Box sx={{ borderRadius: { xs: "24px", md: "28px" }, background: "linear-gradient(145deg, #0A192F 0%, #071322 55%, #123044 100%)", px: { xs: 2.5, md: 4 }, py: { xs: 3, md: 4 }, color: "#fff" }}>
              <Typography component="p" sx={{ border: "1px solid rgba(255,255,255,0.16)", borderRadius: 999, px: 1.5, py: 0.4, fontSize: 12, letterSpacing: 0.6, mb: 2, width: "fit-content" }}>
                {quiz?.competition ? "Competition" : "Course quiz"}
              </Typography>
              <Typography component="h1" sx={{ fontWeight: 700, letterSpacing: -0.8, lineHeight: 1.1, fontSize: { xs: 32, md: 44 } }}>
                {title}
              </Typography>
              <Typography sx={{ color: "rgba(255,255,255,0.72)", fontSize: 16, lineHeight: 1.65, mt: 1.5, maxWidth: 520 }}>
                You get one attempt. The timer starts when you press Start, and the quiz submits itself when time runs out or the window closes.
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1, mt: 3 }}>
                <Meta label="Questions" value={quizLength || "None"} />
                <Meta label="Time" value={Number.isFinite(minutes) && minutes > 0 ? `${minutes} min` : "Window"} />
                <Meta label="Level" value={quiz?.difficulty || "-"} />
              </Box>
              {access.start ? (
                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, mt: 1 }}>
                  <Meta label="Opens" value={whenLabel(access.start)} small />
                  <Meta label="Closes" value={whenLabel(access.end)} small />
                </Box>
              ) : null}
            </Box>
            <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: { xs: "24px", md: "28px" }, p: { xs: 2.5, md: 3.5 }, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <WindowBadge access={access} now={now} />
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 2.5 }}>
                <Avatar src={student.image || undefined} sx={{ width: 52, height: 52, bgcolor: primary, fontWeight: 700 }}>
                  {initialsOf(student.name)}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 18 }} noWrap>
                    {student.name || "Student"}
                  </Typography>
                  <Typography sx={{ color: muted, fontSize: 13 }} noWrap>
                    {student.email}
                  </Typography>
                </Box>
              </Box>
              <Typography sx={{ color: muted, mt: 2, lineHeight: 1.6, fontSize: 14 }}>
                Your name, photo, and score are printed on the result card you can download at the end.
              </Typography>
              <Button
                fullWidth
                variant="contained"
                disabled={!access.open || quizLength === 0}
                onClick={start}
                sx={{ mt: 2.5, textTransform: "none", fontWeight: 700, borderRadius: 999, py: 1.2, bgcolor: accent, boxShadow: "none", "&:hover": { bgcolor: accentHover, boxShadow: "none" } }}
              >
                {access.open ? "Start quiz" : access.phase === "upcoming" ? "Locked until it opens" : "Quiz closed"}
              </Button>
              <Button component={Link} href={back.href} sx={{ mt: 1, textTransform: "none", fontWeight: 600, color: primary }}>
                {back.label}
              </Button>
            </Box>
          </Box>
        ) : (
          <>
            <Box sx={{ position: { xs: "static", md: "sticky" }, top: { md: 88 }, zIndex: { md: 4 }, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, bgcolor: navy, color: "#fff", borderRadius: "18px", px: { xs: 2, md: 2.5 }, py: 1.5 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 12, letterSpacing: 1, fontWeight: 700, color: primary, textTransform: "uppercase" }}>{quiz?.competition ? "Competition" : "Quiz"}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 16, md: 18 }, lineHeight: 1.3, mt: 0.25 }} noWrap>
                  {title}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1.5, md: 2.5 }, flexShrink: 0 }}>
                <Typography sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", color: lowTime ? accent : "#fff", fontSize: 18 }} aria-label="Time remaining">
                  {formatClock(timeLeft)}
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.78)", fontSize: 14 }}>
                  {answeredCount} / {quizLength}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ mt: 1.5, display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.6fr) minmax(220px, 0.55fr)" }, alignItems: "start" }}>
              <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: { xs: 2, md: 3 } }}>
                <Typography sx={{ color: muted, fontSize: 13, fontWeight: 700, letterSpacing: 0.8 }}>
                  QUESTION {current + 1} OF {quizLength}
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 20, md: 24 }, letterSpacing: -0.4, lineHeight: 1.35, mt: 1 }}>{question?.question}</Typography>
                <Box sx={{ display: "grid", gap: 1, mt: 2.5 }}>
                  {(question?.options || []).map((option, index) => {
                    const selected = selectedAnswers[current] === index;
                    return (
                      <Box
                        key={`${current}-${index}`}
                        component="button"
                        type="button"
                        aria-pressed={selected}
                        onClick={() => choose(index)}
                        disabled={saving}
                        sx={{
                          width: "100%",
                          textAlign: "left",
                          font: "inherit",
                          color: ink,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          borderRadius: "16px",
                          border: selected ? `1px solid ${primary}` : "1px solid #E2E8EC",
                          bgcolor: selected ? "rgba(13, 154, 172, 0.08)" : "#fff",
                          px: 1.5,
                          py: 1.25,
                          "&:hover": { borderColor: primary },
                        }}
                      >
                        <Box sx={{ width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0, fontWeight: 700, bgcolor: selected ? primary : "#F0F3F5", color: selected ? "#fff" : ink }}>
                          {letter(index)}
                        </Box>
                        <Typography sx={{ lineHeight: 1.45 }}>{option}</Typography>
                      </Box>
                    );
                  })}
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 3 }}>
                  <Button disabled={current === 0} onClick={() => goTo(current - 1)} sx={{ textTransform: "none", fontWeight: 600, color: ink }}>
                    Previous
                  </Button>
                  {current < quizLength - 1 ? (
                    <Button variant="contained" onClick={() => goTo(current + 1)} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 999, px: 2.5, bgcolor: primary, boxShadow: "none", "&:hover": { bgcolor: primaryHover, boxShadow: "none" } }}>
                      Next
                    </Button>
                  ) : (
                    <Button variant="contained" disabled={saving} onClick={submit} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 999, px: 2.5, bgcolor: accent, boxShadow: "none", "&:hover": { bgcolor: accentHover, boxShadow: "none" } }}>
                      {saving ? "Submitting…" : needsConfirm ? "Submit anyway" : "Submit"}
                    </Button>
                  )}
                </Box>
              </Box>
              <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: { xs: 2, md: 2.5 }, position: { md: "sticky" }, top: { md: 156 } }}>
                <Typography sx={{ color: primary, fontSize: 13, fontWeight: 700, letterSpacing: 1.1, textTransform: "uppercase" }}>Questions</Typography>
                <Typography sx={{ color: muted, fontSize: 14, mt: 0.75, lineHeight: 1.5 }}>
                  {needsConfirm ? `${quizLength - answeredCount} still open. Submit again to hand it in.` : `${answeredCount} answered. You can jump to any question.`}
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1.75 }}>
                  {questions.map((_, index) => (
                    <QuestionChip key={index} index={index} current={index === current} answered={Object.prototype.hasOwnProperty.call(selectedAnswers, index)} onClick={() => goTo(index)} />
                  ))}
                </Box>
                <Button fullWidth variant="contained" disabled={saving} onClick={submit} sx={{ mt: 2, textTransform: "none", fontWeight: 600, borderRadius: 999, py: 1.05, bgcolor: accent, boxShadow: "none", "&:hover": { bgcolor: accentHover, boxShadow: "none" } }}>
                  {saving ? "Submitting…" : needsConfirm ? "Submit anyway" : "Submit"}
                </Button>
              </Box>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}

function WindowBadge({ access, now }) {
  const tone = access.open
    ? { icon: <LockOpenOutlined />, color: "#1B7F4E", bg: "rgba(27, 127, 78, 0.08)", title: "Open now", body: access.end ? `Closes in ${countdown(access.end - now)}` : "Open until the desk locks it." }
    : access.phase === "upcoming"
      ? { icon: <LockClockOutlined />, color: "#B7791F", bg: "rgba(183, 121, 31, 0.1)", title: "Locked", body: `Opens in ${countdown(access.start - now)}` }
      : { icon: <LockOutlined />, color: "#D64545", bg: "rgba(214, 69, 69, 0.08)", title: "Closed", body: access.end ? `Closed ${whenLabel(access.end)}` : "The desk has locked this quiz." };
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, bgcolor: tone.bg, borderRadius: "16px", px: 1.75, py: 1.4, color: tone.color }}>
      {tone.icon}
      <Box>
        <Typography sx={{ fontWeight: 700 }}>{tone.title}</Typography>
        <Typography sx={{ fontSize: 14, color: muted, fontVariantNumeric: "tabular-nums" }}>{tone.body}</Typography>
      </Box>
    </Box>
  );
}

function Meta({ label, value, small = false }) {
  return (
    <Box sx={{ borderRadius: "16px", px: 1.5, py: 1.25, bgcolor: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", minWidth: 0 }}>
      <Typography sx={{ color: "rgba(255,255,255,0.62)", fontSize: 12, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase" }}>{label}</Typography>
      <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: small ? 14 : 18, mt: 0.35, textTransform: small ? "none" : "capitalize" }}>{value}</Typography>
    </Box>
  );
}

function Notice({ title, body }) {
  return (
    <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "24px", p: { xs: 3, md: 4 } }}>
      <Typography sx={{ fontWeight: 700, fontSize: 22 }}>{title}</Typography>
      <Typography sx={{ color: muted, mt: 1 }}>{body}</Typography>
      <Typography component={Link} href="/competitions" sx={{ display: "inline-block", color: primary, fontWeight: 600, mt: 1.5, textDecoration: "none" }}>
        Back to competitions
      </Typography>
    </Box>
  );
}
