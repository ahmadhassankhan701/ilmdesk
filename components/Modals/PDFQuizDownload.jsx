"use client";

import { useEffect, useState } from "react";
import {
  Circle,
  Document,
  Font,
  Image,
  Page,
  Path,
  PDFViewer,
  pdf,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { Box, Button, CircularProgress, Dialog, IconButton, Typography, useMediaQuery } from "@mui/material";
import { Close, FileDownloadOutlined } from "@mui/icons-material";
import { renderPdfContent, replaceHtmlTags } from "@/utils/helper";
import { primary, resultSignatories, siteContact, siteHost } from "@/lib/brand";
import { formatDuration, formatSubmitted, gradeFor } from "@/lib/quizResults";
import { imageAsDataUrl, initialsOf } from "@/components/Quiz/resultMedia";

const NAVY = "#0A192F";
const TEAL = "#0D9AAC";
const PINK = "#FF3358";
const GOLD = "#C9A227";
const GREEN = "#1B7F4E";
const GREEN_WASH = "#E7F6EE";
const RED = "#D64545";
const RED_WASH = "#FDECEC";
const MUTED = "#5C6B7A";
const LINE = "#E2E8EC";
const CANVAS = "#F4F6F8";

let fontsReady = false;
function registerFonts() {
  if (fontsReady || typeof window === "undefined") return;
  Font.register({ family: "Signature", src: `${window.location.origin}/fonts/GreatVibes-Regular.woff` });
  // Keep words whole: names and options read better unbroken.
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

const styles = StyleSheet.create({
  page: { backgroundColor: "#ffffff", color: NAVY, fontFamily: "Helvetica", fontSize: 10, paddingBottom: 64 },
  stripe: { flexDirection: "row", height: 5 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 36, paddingTop: 18, paddingBottom: 14 },
  logo: { width: 132, height: 44, objectFit: "contain" },
  docLabel: { alignItems: "flex-end" },
  docTitle: { fontSize: 15, fontFamily: "Helvetica-Bold", letterSpacing: 2.4, color: NAVY },
  docMeta: { fontSize: 8, color: MUTED, marginTop: 3, letterSpacing: 0.4 },
  body: { paddingHorizontal: 36 },
  hero: { backgroundColor: NAVY, borderRadius: 16, padding: 22, flexDirection: "row", alignItems: "center" },
  photoRing: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: TEAL, padding: 3, marginRight: 18 },
  photo: { width: 80, height: 80, borderRadius: 40, objectFit: "cover" },
  initials: { width: 80, height: 80, borderRadius: 40, backgroundColor: TEAL, color: "#ffffff", fontSize: 28, fontFamily: "Helvetica-Bold", textAlign: "center", paddingTop: 24 },
  heroText: { flex: 1, paddingRight: 12 },
  eyebrow: { color: TEAL, fontSize: 8, letterSpacing: 1.6, fontFamily: "Helvetica-Bold", marginBottom: 5 },
  studentName: { color: "#ffffff", fontSize: 22, fontFamily: "Helvetica-Bold", lineHeight: 1.15 },
  studentMeta: { color: "#C9D3D9", fontSize: 9, marginTop: 5, lineHeight: 1.45 },
  quizLine: { color: "#ffffff", fontSize: 11, marginTop: 10, fontFamily: "Helvetica-Bold" },
  quizSub: { color: "#9FB0BF", fontSize: 8.5, marginTop: 2 },
  ringWrap: { width: 112, alignItems: "center" },
  ringValue: { position: "absolute", top: 34, left: 0, right: 0, textAlign: "center", color: "#ffffff", fontSize: 22, fontFamily: "Helvetica-Bold" },
  ringLabel: { position: "absolute", top: 60, left: 0, right: 0, textAlign: "center", color: "#9FB0BF", fontSize: 7, letterSpacing: 1.2 },
  gradePill: { marginTop: 6, borderRadius: 10, borderWidth: 1, borderColor: GOLD, paddingVertical: 3, paddingHorizontal: 10, color: GOLD, fontSize: 8.5, fontFamily: "Helvetica-Bold", letterSpacing: 0.6 },
  stats: { flexDirection: "row", marginTop: 14 },
  stat: { flex: 1, backgroundColor: CANVAS, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 8, marginRight: 6, borderTopWidth: 3 },
  statLast: { marginRight: 0 },
  statLabel: { color: MUTED, fontSize: 6.8, letterSpacing: 0.9, fontFamily: "Helvetica-Bold" },
  statValue: { color: NAVY, fontSize: 16, fontFamily: "Helvetica-Bold", marginTop: 4 },
  sectionTitle: { fontSize: 8, color: TEAL, letterSpacing: 1.5, fontFamily: "Helvetica-Bold", marginTop: 18, marginBottom: 7 },
  barTrack: { flexDirection: "row", height: 12, borderRadius: 6, overflow: "hidden", backgroundColor: LINE },
  legend: { flexDirection: "row", marginTop: 7 },
  legendItem: { flexDirection: "row", alignItems: "center", marginRight: 16 },
  legendDot: { width: 7, height: 7, borderRadius: 4, marginRight: 5 },
  legendText: { fontSize: 8, color: MUTED },
  twoCol: { flexDirection: "row", marginTop: 4 },
  remark: { flex: 1.1, backgroundColor: CANVAS, borderRadius: 12, padding: 14, marginRight: 10, borderLeftWidth: 3, borderLeftColor: GOLD },
  remarkGrade: { fontSize: 13, fontFamily: "Helvetica-Bold", color: NAVY },
  remarkText: { fontSize: 9.5, color: MUTED, lineHeight: 1.5, marginTop: 5 },
  details: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: LINE, paddingHorizontal: 12, paddingVertical: 6 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4.5, borderBottomWidth: 1, borderBottomColor: "#F0F3F5" },
  detailRowLast: { borderBottomWidth: 0 },
  detailKey: { fontSize: 8.5, color: MUTED },
  detailValue: { fontSize: 8.5, color: NAVY, fontFamily: "Helvetica-Bold", maxWidth: 150, textAlign: "right" },
  signRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 26 },
  signBlock: { width: 170, alignItems: "center" },
  signature: { fontFamily: "Signature", fontSize: 26, color: NAVY, height: 34 },
  signLine: { width: 160, height: 1, backgroundColor: NAVY, marginTop: 2, marginBottom: 5 },
  signName: { fontSize: 9, fontFamily: "Helvetica-Bold", color: NAVY },
  signTitle: { fontSize: 7.5, color: MUTED, marginTop: 2 },
  sealText: { position: "absolute", top: 32, left: 0, right: 0, textAlign: "center", fontSize: 8, color: GOLD, fontFamily: "Helvetica-Bold", letterSpacing: 1 },
  sealSub: { position: "absolute", top: 45, left: 0, right: 0, textAlign: "center", fontSize: 5.5, color: GOLD, letterSpacing: 0.8 },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0 },
  footerInner: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 36, paddingVertical: 12, borderTopWidth: 1, borderTopColor: LINE },
  footerLogo: { width: 66, height: 22, objectFit: "contain" },
  footerText: { fontSize: 7.5, color: MUTED, textAlign: "center", flex: 1, paddingHorizontal: 10 },
  footerPage: { fontSize: 7.5, color: MUTED, width: 66, textAlign: "right" },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 36, paddingTop: 20, paddingBottom: 12 },
  reviewTitle: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  reviewSub: { fontSize: 8.5, color: MUTED, marginTop: 2 },
  question: { borderRadius: 12, borderWidth: 1, borderColor: LINE, padding: 12, marginBottom: 10 },
  questionTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  questionLabel: { color: MUTED, fontSize: 7.5, letterSpacing: 0.9, fontFamily: "Helvetica-Bold" },
  verdict: { fontSize: 7, fontFamily: "Helvetica-Bold", letterSpacing: 0.8, borderRadius: 8, paddingVertical: 2, paddingHorizontal: 7 },
  questionText: { fontSize: 10.5, fontFamily: "Helvetica-Bold", lineHeight: 1.4, marginBottom: 8 },
  option: { flexDirection: "row", alignItems: "center", borderRadius: 8, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 8, marginBottom: 5 },
  mark: { width: 16, height: 16, borderRadius: 8, textAlign: "center", fontSize: 8, fontFamily: "Helvetica-Bold", paddingTop: 3.5, marginRight: 8 },
  optionBody: { flex: 1 },
  optionText: { fontSize: 9.5, lineHeight: 1.35 },
  optionNote: { fontSize: 7, fontFamily: "Helvetica-Bold", marginTop: 2 },
  explainLabel: { color: TEAL, fontSize: 7.5, letterSpacing: 0.9, marginTop: 6, marginBottom: 3, fontFamily: "Helvetica-Bold" },
  explain: { color: MUTED, fontSize: 9, lineHeight: 1.45 },
});

const tones = {
  both: { border: GREEN, fill: GREEN_WASH, mark: GREEN, ink: "#ffffff", note: GREEN, label: "Your answer · Correct" },
  correct: { border: GREEN, fill: GREEN_WASH, mark: GREEN, ink: "#ffffff", note: GREEN, label: "Correct answer" },
  wrong: { border: RED, fill: RED_WASH, mark: RED, ink: "#ffffff", note: RED, label: "Your answer" },
  plain: { border: LINE, fill: "#ffffff", mark: "#F0F3F5", ink: NAVY, note: MUTED, label: "" },
};

function letter(index) {
  return String.fromCharCode(65 + index);
}

function chosenOption(row) {
  const selected = row?.selectedOption;
  return selected !== null && selected !== undefined ? Number(selected) : null;
}

function optionTone(question, row, index) {
  const correct = Number(question?.correctOption) === index;
  const chosen = chosenOption(row) === index;
  if (correct && chosen) return "both";
  if (correct) return "correct";
  if (chosen) return "wrong";
  return "plain";
}

function plainText(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function arcPath(cx, cy, radius, percent) {
  const clamped = Math.max(0, Math.min(99.99, percent));
  const angle = (clamped / 100) * Math.PI * 2;
  const endX = cx + radius * Math.sin(angle);
  const endY = cy - radius * Math.cos(angle);
  const large = clamped > 50 ? 1 : 0;
  return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 ${large} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`;
}

export function resultNumbers(summary, totalQuestions) {
  const total = Number(totalQuestions) || (Array.isArray(summary?.summary) ? summary.summary.length : 0);
  const correct = Number(summary?.correct) || 0;
  const attempted = Math.min(Number(summary?.attempted) || 0, total || Infinity);
  const wrong = Math.max(attempted - correct, 0);
  const skipped = Math.max(total - attempted, 0);
  const percentage = total ? (correct / total) * 100 : Number(summary?.percentage) || 0;
  return { total, correct, attempted, wrong, skipped, percentage: Math.round(percentage * 10) / 10 };
}

function Stripe({ fixed }) {
  return (
    <View style={styles.stripe} fixed={fixed}>
      <View style={{ flex: 3, backgroundColor: NAVY }} />
      <View style={{ flex: 2, backgroundColor: TEAL }} />
      <View style={{ flex: 1, backgroundColor: PINK }} />
    </View>
  );
}

function Footer({ logo }) {
  return (
    <View style={styles.footer} fixed>
      <View style={styles.footerInner}>
        {logo ? <Image src={logo} style={styles.footerLogo} /> : <Text style={styles.footerPage}>ILMDESK</Text>}
        <Text style={styles.footerText}>{`${siteHost}  ·  ${siteContact}`}</Text>
        <Text style={styles.footerPage} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
      <Stripe />
    </View>
  );
}

function Stat({ label, value, color, last }) {
  return (
    <View style={[styles.stat, { borderTopColor: color }, last ? styles.statLast : null]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{String(value)}</Text>
    </View>
  );
}

function SignBlock({ person }) {
  return (
    <View style={styles.signBlock}>
      <Text style={styles.signature}>{person.signature}</Text>
      <View style={styles.signLine} />
      <Text style={styles.signName}>{person.name}</Text>
      <Text style={styles.signTitle}>{person.title}</Text>
    </View>
  );
}

export function ResultDocument({ duration, questions, title, summary, student = {}, meta = {}, logo = "", photo = "" }) {
  const rows = Array.isArray(summary?.summary) ? summary.summary : [];
  const numbers = resultNumbers(summary, questions.length);
  const grade = gradeFor(numbers.percentage);
  const name = student.name || summary?.studentName || "Student";
  const minutes = String(duration || "").trim();
  const issued = formatSubmitted(meta.submittedAt || Date.now());
  const resultId = String(meta.resultId || "").slice(-10).toUpperCase();
  const contact = [student.email, student.phone, student.city].filter(Boolean).join("  ·  ");
  const share = (value) => (numbers.total ? value / numbers.total : 0);
  const details = [
    ["Assessment", meta.kind || "Quiz"],
    ["Course", meta.course],
    ["Level", meta.level ? String(meta.level).replace(/^\w/, (c) => c.toUpperCase()) : ""],
    ["Allowed time", minutes ? `${minutes} min` : "Untimed"],
    ["Time taken", formatDuration(meta.timeTakenSeconds)],
    ["Submitted", issued],
    ["Result ID", resultId],
  ].filter(([, value]) => value);

  return (
    <Document title={`${name} · ${title || "Quiz"} result`} author="Ilmdesk" subject="Quiz result" creator="Ilmdesk">
      <Page size="A4" style={styles.page}>
        <Stripe />
        <View style={styles.topBar}>
          {logo ? <Image src={logo} style={styles.logo} /> : <Text style={styles.docTitle}>ILMDESK</Text>}
          <View style={styles.docLabel}>
            <Text style={styles.docTitle}>RESULT CARD</Text>
            <Text style={styles.docMeta}>{[resultId ? `No. ${resultId}` : "", issued].filter(Boolean).join("  ·  ")}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.hero}>
            <View style={styles.photoRing}>
              {photo ? <Image src={photo} style={styles.photo} /> : <Text style={styles.initials}>{initialsOf(name)}</Text>}
            </View>
            <View style={styles.heroText}>
              <Text style={styles.eyebrow}>THIS RESULT IS AWARDED TO</Text>
              <Text style={styles.studentName}>{name}</Text>
              {contact ? <Text style={styles.studentMeta}>{contact}</Text> : null}
              <Text style={styles.quizLine}>{title || "Quiz"}</Text>
              <Text style={styles.quizSub}>{[meta.kind, meta.course].filter(Boolean).join("  ·  ") || "Ilmdesk assessment"}</Text>
            </View>
            <View style={styles.ringWrap}>
              <View style={{ width: 100, height: 100 }}>
                <Svg width={100} height={100} viewBox="0 0 100 100">
                  <Circle cx={50} cy={50} r={42} stroke="#1E3350" strokeWidth={9} fill="none" />
                  {numbers.percentage >= 100 ? (
                    <Circle cx={50} cy={50} r={42} stroke={TEAL} strokeWidth={9} fill="none" />
                  ) : numbers.percentage > 0 ? (
                    <Path d={arcPath(50, 50, 42, numbers.percentage)} stroke={TEAL} strokeWidth={9} fill="none" strokeLinecap="round" />
                  ) : null}
                </Svg>
                <Text style={styles.ringValue}>{`${Math.round(numbers.percentage)}%`}</Text>
                <Text style={styles.ringLabel}>SCORE</Text>
              </View>
              <Text style={styles.gradePill}>{`GRADE ${grade.grade}`}</Text>
            </View>
          </View>

          <View style={styles.stats}>
            <Stat label="QUESTIONS" value={numbers.total} color={NAVY} />
            <Stat label="ATTEMPTED" value={numbers.attempted} color={TEAL} />
            <Stat label="CORRECT" value={numbers.correct} color={GREEN} />
            <Stat label="WRONG" value={numbers.wrong} color={RED} />
            <Stat label="SKIPPED" value={numbers.skipped} color="#9AA8B4" />
            <Stat label="TIME" value={formatDuration(meta.timeTakenSeconds) || (minutes ? `${minutes}m` : "-")} color={GOLD} last />
          </View>

          <Text style={styles.sectionTitle}>PERFORMANCE</Text>
          <View style={styles.barTrack}>
            {numbers.correct ? <View style={{ flex: share(numbers.correct), backgroundColor: GREEN }} /> : null}
            {numbers.wrong ? <View style={{ flex: share(numbers.wrong), backgroundColor: RED }} /> : null}
            {numbers.skipped ? <View style={{ flex: share(numbers.skipped), backgroundColor: "#C9D3D9" }} /> : null}
          </View>
          <View style={styles.legend}>
            {[
              ["Correct", numbers.correct, GREEN],
              ["Wrong", numbers.wrong, RED],
              ["Skipped", numbers.skipped, "#C9D3D9"],
            ].map(([label, value, color]) => (
              <View key={label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Text style={styles.legendText}>{`${label} ${value}`}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>SUMMARY</Text>
          <View style={styles.twoCol}>
            <View style={styles.remark}>
              <Text style={styles.remarkGrade}>{`${grade.label} · Grade ${grade.grade}`}</Text>
              <Text style={styles.remarkText}>{grade.note}</Text>
              <Text style={[styles.remarkText, { marginTop: 8 }]}>
                {`${name} answered ${numbers.correct} of ${numbers.total} questions correctly in ${title || "this quiz"}.`}
              </Text>
            </View>
            <View style={styles.details}>
              {details.map(([label, value], index) => (
                <View key={label} style={[styles.detailRow, index === details.length - 1 ? styles.detailRowLast : null]}>
                  <Text style={styles.detailKey}>{label}</Text>
                  <Text style={styles.detailValue}>{String(value)}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.signRow} wrap={false}>
            <SignBlock person={resultSignatories[0]} />
            <View style={{ width: 92, height: 92 }}>
              <Svg width={92} height={92} viewBox="0 0 92 92">
                <Circle cx={46} cy={46} r={44} stroke={GOLD} strokeWidth={1.6} fill="none" />
                <Circle cx={46} cy={46} r={37} stroke={GOLD} strokeWidth={0.8} fill="none" strokeDasharray="2 2" />
              </Svg>
              <Text style={styles.sealText}>ILMDESK</Text>
              <Text style={styles.sealSub}>VERIFIED RESULT</Text>
            </View>
            <SignBlock person={resultSignatories[1]} />
          </View>
        </View>
        <Footer logo={logo} />
      </Page>

      {questions.length ? (
        <Page size="A4" style={styles.page}>
          <Stripe fixed />
          <View style={styles.reviewHeader} fixed>
            <View>
              <Text style={styles.reviewTitle}>Answer review</Text>
              <Text style={styles.reviewSub}>{`${name}  ·  ${title || "Quiz"}`}</Text>
            </View>
            {logo ? <Image src={logo} style={styles.footerLogo} /> : null}
          </View>
          <View style={styles.body}>
            {questions.map((question, index) => {
              const row = rows[index];
              const answered = chosenOption(row) !== null;
              const right = answered && chosenOption(row) === Number(question?.correctOption);
              const verdict = right
                ? { text: "CORRECT", color: GREEN, fill: GREEN_WASH }
                : answered
                  ? { text: "WRONG", color: RED, fill: RED_WASH }
                  : { text: "SKIPPED", color: MUTED, fill: "#F0F3F5" };
              const explanation = plainText(question.explanation);
              return (
                <View key={index} style={styles.question} wrap={false}>
                  <View style={styles.questionTop}>
                    <Text style={styles.questionLabel}>{`QUESTION ${index + 1} OF ${questions.length}`}</Text>
                    <Text style={[styles.verdict, { color: verdict.color, backgroundColor: verdict.fill }]}>{verdict.text}</Text>
                  </View>
                  <Text style={styles.questionText}>{plainText(question.question)}</Text>
                  {(question.options || []).map((option, optionIndex) => {
                    const tone = tones[optionTone(question, row, optionIndex)];
                    return (
                      <View key={optionIndex} style={[styles.option, { borderColor: tone.border, backgroundColor: tone.fill }]}>
                        <Text style={[styles.mark, { backgroundColor: tone.mark, color: tone.ink }]}>{letter(optionIndex)}</Text>
                        <View style={styles.optionBody}>
                          <Text style={styles.optionText}>{option}</Text>
                          {tone.label ? <Text style={[styles.optionNote, { color: tone.note }]}>{tone.label}</Text> : null}
                        </View>
                      </View>
                    );
                  })}
                  {explanation ? (
                    <View>
                      <Text style={styles.explainLabel}>EXPLANATION</Text>
                      {/<\/?[a-z][\s\S]*>/i.test(question.explanation) ? (
                        renderPdfContent(replaceHtmlTags(question.explanation))
                      ) : (
                        <Text style={styles.explain}>{explanation}</Text>
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
          <Footer logo={logo} />
        </Page>
      ) : null}
    </Document>
  );
}

function useResultAssets(open, image) {
  const [assets, setAssets] = useState(null);
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    registerFonts();
    (async () => {
      const [logo, photo] = await Promise.all([
        imageAsDataUrl("/ilmlogo.png", { type: "image/png", edge: 1200 }),
        imageAsDataUrl(image),
      ]);
      if (active) setAssets({ logo, photo });
    })();
    return () => {
      active = false;
    };
  }, [open, image]);
  return assets;
}

function pdfFileName(name, title) {
  const base = `${name || "student"} ${title || "quiz"}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return `ilmdesk-${base || "result"}-result.pdf`;
}

export default function PDFQuizDownload({ duration = "", questions = [], title = "", summary = {}, student = {}, meta = {}, open, setOpen }) {
  const fullScreen = useMediaQuery("(max-width:600px)");
  const [saving, setSaving] = useState(false);
  const close = () => setOpen(false);
  const list = Array.isArray(questions) ? questions : [];
  const assets = useResultAssets(open, student?.image || "");
  const name = student?.name || summary?.studentName || "";

  const documentNode = assets ? (
    <ResultDocument
      duration={duration}
      questions={list}
      title={title}
      summary={summary || {}}
      student={student || {}}
      meta={meta || {}}
      logo={assets.logo}
      photo={assets.photo}
    />
  ) : null;

  const download = async () => {
    if (!documentNode) return;
    try {
      setSaving(true);
      const blob = await pdf(documentNode).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFileName(name, title);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="lg"
      aria-labelledby="quiz-result-pdf-title"
      PaperProps={{
        sx: {
          height: fullScreen ? "100%" : "min(90vh, 960px)",
          borderRadius: fullScreen ? 0 : "20px",
          overflow: "hidden",
          bgcolor: "#F0F3F5",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: { xs: 1.5, sm: 2 }, py: 1, bgcolor: NAVY, color: "#fff" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography id="quiz-result-pdf-title" noWrap sx={{ fontWeight: 700, fontSize: 15 }}>
            {title || "Quiz result"}
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.62)", fontSize: 12 }}>Result card · PDF</Typography>
        </Box>
        <Button
          onClick={download}
          disabled={!documentNode || saving}
          startIcon={saving ? <CircularProgress size={14} sx={{ color: "#fff" }} /> : <FileDownloadOutlined />}
          sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2, bgcolor: primary, color: "#fff", "&:hover": { bgcolor: "#0A8494" }, "&.Mui-disabled": { color: "rgba(255,255,255,0.6)" } }}
        >
          {saving ? "Preparing…" : "Download PDF"}
        </Button>
        <IconButton aria-label="Close result" onClick={close} sx={{ color: "#fff", "&:hover": { color: primary } }}>
          <Close />
        </IconButton>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, bgcolor: "#E2E8EC", display: "flex", alignItems: "stretch", justifyContent: "center" }}>
        {!documentNode ? (
          <Box sx={{ alignSelf: "center" }}>
            <CircularProgress sx={{ color: primary }} />
          </Box>
        ) : fullScreen ? (
          <Box sx={{ alignSelf: "center", textAlign: "center", px: 3 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 18, color: NAVY }}>Your result card is ready</Typography>
            <Typography sx={{ color: MUTED, mt: 1, mb: 2 }}>Download the PDF to view, print, or share it.</Typography>
            <Button onClick={download} disabled={saving} variant="contained" sx={{ textTransform: "none", fontWeight: 700, borderRadius: 999, px: 3, boxShadow: "none" }}>
              {saving ? "Preparing…" : "Download PDF"}
            </Button>
          </Box>
        ) : (
          <PDFViewer width="100%" height="100%" style={{ border: 0 }}>
            {documentNode}
          </PDFViewer>
        )}
      </Box>
    </Dialog>
  );
}
