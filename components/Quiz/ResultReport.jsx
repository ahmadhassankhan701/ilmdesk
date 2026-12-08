"use client";

import { useState } from "react";
import { Avatar, Box, Button, CircularProgress, Typography } from "@mui/material";
import { FileDownloadOutlined, VerifiedOutlined } from "@mui/icons-material";
import renderHTML from "react-render-html";
import PDFQuizDownload, { resultNumbers } from "@/components/Modals/PDFQuizDownload";
import { initialsOf } from "@/components/Quiz/resultMedia";
import { accent, accentHover, ink, muted, navy, primary, primaryHover, resultSignatories } from "@/lib/brand";
import { formatDuration, formatSubmitted, gradeFor } from "@/lib/quizResults";

const GOLD = "#C9A227";
const GREEN = "#1B7F4E";
const RED = "#D64545";
const GREY = "#C9D3D9";

function letter(index) {
  return String.fromCharCode(65 + index);
}

function plain(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sameOption(selected, correct) {
  return selected !== undefined && selected !== null && Number(selected) === Number(correct);
}

/**
 * The result a student sees after a quiz: a branded result card, then an answer review.
 * student: { name, email, phone, city, image }. meta: { kind, course, level, submittedAt, timeTakenSeconds, resultId }.
 */
export default function ResultReport({ quiz, summary, student = {}, meta = {}, actions = null }) {
  const [current, setCurrent] = useState(0);
  const [pdfOpen, setPdfOpen] = useState(false);
  const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
  const title = quiz?.quizTitle || "Quiz";
  const numbers = resultNumbers(summary, questions.length);
  const grade = gradeFor(numbers.percentage);
  const name = student.name || summary?.studentName || "Student";
  const contact = [student.email, student.city].filter(Boolean).join(" · ");
  const question = questions[current];
  const minutes = String(quiz?.duration || "").trim();
  const timeTaken = formatDuration(meta.timeTakenSeconds);
  const details = [
    ["Assessment", meta.kind || "Quiz"],
    ["Course", meta.course],
    ["Level", meta.level],
    ["Allowed time", minutes ? `${minutes} min` : "Untimed"],
    ["Time taken", timeTaken],
    ["Submitted", formatSubmitted(meta.submittedAt)],
    ["Result ID", String(meta.resultId || "").slice(-10).toUpperCase()],
  ].filter(([, value]) => value);
  const share = (value) => (numbers.total ? `${(value / numbers.total) * 100}%` : "0%");

  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          borderRadius: { xs: "24px", md: "28px" },
          background: "linear-gradient(140deg, #0A192F 0%, #071322 52%, #123044 100%)",
          color: "#fff",
          px: { xs: 2.5, md: 4 },
          pt: { xs: 3, md: 4 },
          pb: { xs: 2.5, md: 3.5 },
        }}
      >
        <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, display: "flex" }}>
          <Box sx={{ flex: 3, bgcolor: navy }} />
          <Box sx={{ flex: 2, bgcolor: primary }} />
          <Box sx={{ flex: 1, bgcolor: "#FF3358" }} />
        </Box>
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            right: { xs: -120, md: -60 },
            top: -90,
            width: 320,
            height: 320,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(13,154,172,0.28) 0%, rgba(13,154,172,0) 70%)",
          }}
        />
        <Box sx={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: { xs: 2.5, md: 3 } }}>
          <Box component="img" src="/ilmlogo.png" alt="Ilmdesk" sx={{ height: { xs: 30, md: 36 }, width: "auto", borderRadius: "6px", bgcolor: "#fff", px: 0.75, py: 0.4 }} />
          <Box sx={{ textAlign: "right" }}>
            <Typography sx={{ fontWeight: 700, letterSpacing: 2.4, fontSize: { xs: 12, md: 13 } }}>RESULT CARD</Typography>
            {details.find(([label]) => label === "Result ID") ? (
              <Typography sx={{ color: "rgba(255,255,255,0.55)", fontSize: 11, mt: 0.25 }}>
                No. {String(meta.resultId || "").slice(-10).toUpperCase()}
              </Typography>
            ) : null}
          </Box>
        </Box>
        <Box
          sx={{
            position: "relative",
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "auto minmax(0, 1fr) auto" },
            alignItems: "center",
            gap: { xs: 2.5, md: 3.5 },
          }}
        >
          <Box sx={{ display: "flex", justifyContent: { xs: "flex-start", md: "center" } }}>
            <Box sx={{ p: "4px", borderRadius: "50%", border: `3px solid ${primary}` }}>
              <Avatar src={student.image || undefined} alt={name} sx={{ width: { xs: 76, md: 104 }, height: { xs: 76, md: 104 }, bgcolor: primary, fontSize: { xs: 26, md: 34 }, fontWeight: 700 }}>
                {initialsOf(name)}
              </Avatar>
            </Box>
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ color: primary, fontSize: 12, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase" }}>
              This result is awarded to
            </Typography>
            <Typography component="h1" sx={{ fontWeight: 700, fontSize: { xs: 30, md: 40 }, letterSpacing: -0.9, lineHeight: 1.08, mt: 0.5, overflowWrap: "anywhere" }}>
              {name}
            </Typography>
            {contact ? <Typography sx={{ color: "rgba(255,255,255,0.65)", fontSize: 14, mt: 0.75, overflowWrap: "anywhere" }}>{contact}</Typography> : null}
            <Typography sx={{ fontWeight: 700, fontSize: { xs: 17, md: 19 }, mt: 2 }}>{title}</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1 }}>
              {[meta.kind, meta.course, meta.level].filter(Boolean).map((item) => (
                <Box key={item} sx={{ border: "1px solid rgba(255,255,255,0.18)", borderRadius: 999, px: 1.25, py: 0.3, fontSize: 12, color: "rgba(255,255,255,0.82)", textTransform: "capitalize" }}>
                  {item}
                </Box>
              ))}
            </Box>
          </Box>
          <Box sx={{ display: "flex", flexDirection: { xs: "row", md: "column" }, alignItems: "center", gap: { xs: 2, md: 1.25 } }}>
            <Box sx={{ position: "relative", width: { xs: 120, md: 150 }, height: { xs: 120, md: 150 } }}>
              <CircularProgress variant="determinate" value={100} size="100%" thickness={4.2} sx={{ color: "rgba(255,255,255,0.1)", position: "absolute", inset: 0 }} />
              <CircularProgress
                variant="determinate"
                value={Math.max(0, Math.min(100, numbers.percentage))}
                size="100%"
                thickness={4.2}
                sx={{ color: primary, position: "absolute", inset: 0, "& .MuiCircularProgress-circle": { strokeLinecap: "round" } }}
              />
              <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: { xs: 28, md: 34 }, letterSpacing: -0.8, lineHeight: 1 }}>{Math.round(numbers.percentage)}%</Typography>
                  <Typography sx={{ color: "rgba(255,255,255,0.55)", fontSize: 11, letterSpacing: 1.4, mt: 0.5 }}>SCORE</Typography>
                </Box>
              </Box>
            </Box>
            <Box sx={{ textAlign: "center" }}>
              <Box sx={{ border: `1px solid ${GOLD}`, color: GOLD, borderRadius: 999, px: 1.75, py: 0.4, fontWeight: 700, fontSize: 13, letterSpacing: 0.8, display: "inline-block" }}>
                GRADE {grade.grade}
              </Box>
              <Typography sx={{ color: "rgba(255,255,255,0.72)", fontSize: 13, mt: 0.75 }}>{grade.label}</Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(6, minmax(0, 1fr))" }, gap: 1 }}>
        <StatTile label="Questions" value={numbers.total} color={navy} />
        <StatTile label="Attempted" value={numbers.attempted} color={primary} />
        <StatTile label="Correct" value={numbers.correct} color={GREEN} />
        <StatTile label="Wrong" value={numbers.wrong} color={RED} />
        <StatTile label="Skipped" value={numbers.skipped} color="#9AA8B4" />
        <StatTile label="Time" value={timeTaken || (minutes ? `${minutes}m` : "-")} color={GOLD} />
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.25fr) minmax(0, 1fr)" }, gap: 1.5 }}>
        <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: { xs: 2.5, md: 3 } }}>
          <Typography sx={{ color: primary, fontSize: 12, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase" }}>Performance</Typography>
          <Box sx={{ display: "flex", height: 14, borderRadius: 999, overflow: "hidden", bgcolor: "#E2E8EC", mt: 1.5 }}>
            <Box sx={{ width: share(numbers.correct), bgcolor: GREEN }} />
            <Box sx={{ width: share(numbers.wrong), bgcolor: RED }} />
            <Box sx={{ width: share(numbers.skipped), bgcolor: GREY }} />
          </Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mt: 1.25 }}>
            {[
              ["Correct", numbers.correct, GREEN],
              ["Wrong", numbers.wrong, RED],
              ["Skipped", numbers.skipped, GREY],
            ].map(([label, value, color]) => (
              <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: color }} />
                <Typography sx={{ color: muted, fontSize: 13 }}>
                  {label} {value}
                </Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ mt: 2.5, borderLeft: `3px solid ${GOLD}`, bgcolor: "#F7F8FA", borderRadius: "0 14px 14px 0", px: 2, py: 1.75 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 18 }}>
              {grade.label} · Grade {grade.grade}
            </Typography>
            <Typography sx={{ color: muted, mt: 0.5, lineHeight: 1.6 }}>{grade.note}</Typography>
          </Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2.5 }}>
            <Button
              onClick={() => setPdfOpen(true)}
              startIcon={<FileDownloadOutlined />}
              sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, py: 1, bgcolor: accent, color: "#fff", boxShadow: "none", "&:hover": { bgcolor: accentHover } }}
            >
              Download result PDF
            </Button>
            {actions}
          </Box>
        </Box>
        <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: { xs: 2.5, md: 3 }, display: "flex", flexDirection: "column" }}>
          <Typography sx={{ color: primary, fontSize: 12, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase" }}>Details</Typography>
          <Box sx={{ mt: 1 }}>
            {details.map(([label, value]) => (
              <Box key={label} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 0.9, borderBottom: "1px solid #F0F3F5" }}>
                <Typography sx={{ color: muted, fontSize: 14 }}>{label}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 14, textAlign: "right", textTransform: label === "Level" ? "capitalize" : "none" }}>{value}</Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ mt: "auto", pt: 2.5, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 1 }}>
            <Signature person={resultSignatories[0]} />
            <Box sx={{ display: { xs: "none", sm: "grid" }, placeItems: "center", width: 64, height: 64, borderRadius: "50%", border: `1.5px solid ${GOLD}`, color: GOLD, flexShrink: 0 }}>
              <VerifiedOutlined sx={{ fontSize: 26 }} />
            </Box>
            <Signature person={resultSignatories[1]} />
          </Box>
        </Box>
      </Box>

      {questions.length ? (
        <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "22px", p: { xs: 2, md: 3 } }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2, flexWrap: "wrap" }}>
            <Typography sx={{ fontWeight: 700, fontSize: { xs: 20, md: 22 } }}>Answer review</Typography>
            <Typography sx={{ color: muted, fontSize: 13 }}>Tap a number to jump to a question.</Typography>
          </Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1.5, mb: 2.5 }}>
            {questions.map((_, index) => {
              const row = summary?.summary?.[index];
              const chosen = row?.selectedOption !== null && row?.selectedOption !== undefined;
              return (
                <QuestionChip key={index} index={index} current={index === current} correct={Boolean(row?.isCorrect)} wrong={chosen && !row?.isCorrect} onClick={() => setCurrent(index)} />
              );
            })}
          </Box>
          <Typography sx={{ color: muted, fontSize: 13, fontWeight: 700, letterSpacing: 0.8 }}>
            QUESTION {current + 1} OF {questions.length}
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: 19, md: 22 }, letterSpacing: -0.3, lineHeight: 1.35, mt: 1 }}>{question?.question}</Typography>
          <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
            {(question?.options || []).map((option, index) => {
              const selected = summary?.summary?.[current]?.selectedOption;
              const correct = sameOption(index, question?.correctOption);
              const chosen = sameOption(selected, index);
              const tone = correct ? "correct" : chosen ? "wrong" : "plain";
              const note = correct && chosen ? "Your answer · Correct" : correct ? "Correct answer" : chosen ? "Your answer" : "";
              return <ReviewOption key={`${current}-${index}`} letter={letter(index)} option={option} tone={tone} note={note} />;
            })}
          </Box>
          {plain(question?.explanation) ? (
            <Box sx={{ mt: 2.5, pt: 2, borderTop: "1px solid #E2E8EC" }}>
              <Typography sx={{ color: primary, fontSize: 13, fontWeight: 700, letterSpacing: 1.1, textTransform: "uppercase" }}>Explanation</Typography>
              <Box sx={{ mt: 1, color: ink, lineHeight: 1.7, "& p": { mb: 1 }, "& a": { color: primary }, "& img": { maxWidth: "100%" } }}>{renderHTML(question.explanation)}</Box>
            </Box>
          ) : null}
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 3 }}>
            <Button disabled={current === 0} onClick={() => setCurrent(current - 1)} sx={{ textTransform: "none", fontWeight: 600, color: ink }}>
              Previous
            </Button>
            <Button
              disabled={current >= questions.length - 1}
              variant="contained"
              onClick={() => setCurrent(current + 1)}
              sx={{ textTransform: "none", fontWeight: 600, borderRadius: 999, px: 2.5, bgcolor: primary, boxShadow: "none", "&:hover": { bgcolor: primaryHover, boxShadow: "none" } }}
            >
              Next
            </Button>
          </Box>
        </Box>
      ) : null}

      <PDFQuizDownload
        duration={quiz?.duration || ""}
        questions={questions}
        title={title}
        summary={summary || {}}
        student={{ ...student, name }}
        meta={meta}
        open={pdfOpen}
        setOpen={setPdfOpen}
      />
    </Box>
  );
}

function StatTile({ label, value, color }) {
  return (
    <Box sx={{ bgcolor: "#fff", border: "1px solid #E2E8EC", borderTop: `3px solid ${color}`, borderRadius: "16px", px: 1.75, py: 1.4 }}>
      <Typography sx={{ color: muted, fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>{label}</Typography>
      <Typography sx={{ fontWeight: 700, fontSize: { xs: 22, md: 26 }, letterSpacing: -0.5, mt: 0.25, fontVariantNumeric: "tabular-nums" }}>{value}</Typography>
    </Box>
  );
}

function Signature({ person }) {
  return (
    <Box sx={{ textAlign: "center", minWidth: 0, flex: 1 }}>
      <Typography sx={{ fontFamily: "'Ilmdesk Signature', cursive", fontSize: { xs: 26, md: 30 }, lineHeight: 1.1, color: ink }}>{person.signature}</Typography>
      <Box sx={{ height: "1px", bgcolor: ink, mx: "auto", mt: 0.25, mb: 0.75, width: "90%" }} />
      <Typography sx={{ fontWeight: 700, fontSize: 12.5 }}>{person.name}</Typography>
      <Typography sx={{ color: muted, fontSize: 11.5 }}>{person.title}</Typography>
    </Box>
  );
}

export function QuestionChip({ index, current, answered, correct, wrong, onClick }) {
  let bgcolor = "#fff";
  let color = ink;
  let border = "1px solid #E2E8EC";
  if (correct) {
    bgcolor = "rgba(27, 127, 78, 0.12)";
    color = GREEN;
    border = `1px solid ${GREEN}`;
  } else if (wrong) {
    bgcolor = "rgba(214, 69, 69, 0.12)";
    color = RED;
    border = `1px solid ${RED}`;
  } else if (answered) {
    bgcolor = "rgba(13, 154, 172, 0.12)";
    color = primary;
    border = `1px solid ${primary}`;
  }
  if (current) {
    bgcolor = navy;
    color = "#fff";
    border = `1px solid ${navy}`;
  }
  return (
    <Box
      component="button"
      type="button"
      aria-label={`Question ${index + 1}`}
      aria-current={current ? "true" : undefined}
      onClick={onClick}
      sx={{ width: 36, height: 36, borderRadius: "10px", border, bgcolor, color, font: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
    >
      {index + 1}
    </Box>
  );
}

function ReviewOption({ letter: mark, option, tone, note }) {
  const toneSx = {
    correct: { borderColor: GREEN, bgcolor: "rgba(27, 127, 78, 0.08)", markBg: GREEN, markColor: "#fff" },
    wrong: { borderColor: RED, bgcolor: "rgba(214, 69, 69, 0.08)", markBg: RED, markColor: "#fff" },
    plain: { borderColor: "#E2E8EC", bgcolor: "#fff", markBg: "#F0F3F5", markColor: ink },
  }[tone];
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, borderRadius: "16px", border: `1px solid ${toneSx.borderColor}`, bgcolor: toneSx.bgcolor, px: 1.5, py: 1.25 }}>
      <Box sx={{ width: 36, height: 36, borderRadius: "50%", display: "grid", placeItems: "center", flexShrink: 0, fontWeight: 700, bgcolor: toneSx.markBg, color: toneSx.markColor }}>{mark}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ lineHeight: 1.45 }}>{option}</Typography>
        {note ? <Typography sx={{ color: tone === "wrong" ? RED : GREEN, fontSize: 12, fontWeight: 700, mt: 0.25 }}>{note}</Typography> : null}
      </Box>
    </Box>
  );
}
