// Ranking and export rows for course quiz and competition attempts.
// Pure helpers: no Firebase here, so the order can be tested on its own.

function millis(value) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.seconds === "number") return value.seconds * 1000;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

function count(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

function seconds(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
}

/**
 * One row per attempt, with the numbers every screen and export needs.
 * Older attempts have no total or timing, so those fall back to the summary.
 */
export function normalizeAttempt(attempt, totalQuestions = 0) {
  const summary = Array.isArray(attempt?.summary) ? attempt.summary : [];
  const total = count(attempt?.totalQuestions) || count(totalQuestions) || summary.length;
  const correct = count(attempt?.correct);
  const attempted = Math.min(count(attempt?.attempted), total || Infinity);
  const wrongAnswers = Math.max(attempted - correct, 0);
  const skipped = Math.max(total - attempted, 0);
  const stored = Number.parseFloat(attempt?.percentage);
  const percentage = total ? (correct / total) * 100 : Number.isFinite(stored) ? stored : 0;
  return {
    id: attempt?.id || "",
    studentId: attempt?.studentId || "",
    studentName: (attempt?.studentName || "").trim() || "Student",
    studentEmail: attempt?.studentEmail || "",
    total,
    attempted,
    correct,
    // Incorrect counts every question that did not earn a mark, as the quiz page stores it.
    incorrect: Math.max(total - correct, 0),
    wrongAnswers,
    skipped,
    percentage: Math.round(percentage * 100) / 100,
    timeTakenSeconds: seconds(attempt?.timeTakenSeconds),
    submittedAt: millis(attempt?.submittedAt),
  };
}

function compare(a, b) {
  if (b.correct !== a.correct) return b.correct - a.correct;
  if (b.percentage !== a.percentage) return b.percentage - a.percentage;
  const aTime = a.timeTakenSeconds ?? Infinity;
  const bTime = b.timeTakenSeconds ?? Infinity;
  if (aTime !== bTime) return aTime - bTime;
  if (a.wrongAnswers !== b.wrongAnswers) return a.wrongAnswers - b.wrongAnswers;
  const aWhen = a.submittedAt || Infinity;
  const bWhen = b.submittedAt || Infinity;
  if (aWhen !== bWhen) return aWhen - bWhen;
  return a.studentName.localeCompare(b.studentName);
}

function sameStanding(a, b) {
  return a.correct === b.correct && a.percentage === b.percentage && (a.timeTakenSeconds ?? null) === (b.timeTakenSeconds ?? null);
}

/**
 * Top performers first: most correct, then the quicker finish, then fewer wrong answers.
 * A student counts once. When a student has more than one attempt, the first one counts.
 * Equal marks and equal time share a rank (1, 2, 2, 4).
 */
export function rankAttempts(attempts, totalQuestions = 0) {
  const first = new Map();
  (attempts || []).forEach((attempt, index) => {
    const row = { ...normalizeAttempt(attempt, totalQuestions), order: index };
    const key = row.studentId || `anonymous-${index}`;
    const kept = first.get(key);
    if (!kept) {
      first.set(key, row);
      return;
    }
    const keptWhen = kept.submittedAt || Infinity;
    const rowWhen = row.submittedAt || Infinity;
    if (rowWhen < keptWhen || (rowWhen === keptWhen && row.order < kept.order)) first.set(key, row);
  });
  const sorted = [...first.values()].sort(compare);
  let rank = 0;
  return sorted.map((row, index) => {
    if (index === 0 || !sameStanding(sorted[index - 1], row)) rank = index + 1;
    const { order, ...rest } = row;
    return { ...rest, rank };
  });
}

export function formatDuration(totalSeconds) {
  const value = seconds(totalSeconds);
  if (value === null) return "";
  const minutes = Math.floor(value / 60);
  const rest = value % 60;
  if (!minutes) return `${rest}s`;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

export function formatSubmitted(time) {
  if (!time) return "";
  return new Date(time).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function resultStats(ranked) {
  const rows = ranked || [];
  if (!rows.length) return { students: 0, average: 0, highest: 0, lowest: 0, passed: 0 };
  const scores = rows.map((row) => row.percentage);
  const average = scores.reduce((sum, value) => sum + value, 0) / rows.length;
  return {
    students: rows.length,
    average: Math.round(average * 10) / 10,
    highest: Math.max(...scores),
    lowest: Math.min(...scores),
    passed: rows.filter((row) => row.percentage >= 50).length,
  };
}

export const RESULT_COLUMNS = [
  "Rank",
  "Student",
  "Email",
  "Phone",
  "City",
  "Total questions",
  "Attempted",
  "Correct",
  "Incorrect",
  "Wrong answers",
  "Not attempted",
  "Score %",
  "Time taken",
  "Submitted",
];

/** Spreadsheet rows in the same order as RESULT_COLUMNS. */
export function resultTable(ranked, people = {}) {
  return (ranked || []).map((row) => {
    const person = people[row.studentId] || {};
    return [
      row.rank,
      person.name || row.studentName,
      person.email || row.studentEmail || "",
      person.phone || "",
      person.city || "",
      row.total,
      row.attempted,
      row.correct,
      row.incorrect,
      row.wrongAnswers,
      row.skipped,
      row.percentage,
      formatDuration(row.timeTakenSeconds),
      formatSubmitted(row.submittedAt),
    ];
  });
}

/** How many students got each question right, for the second sheet. */
export function questionTable(questions, attempts) {
  const list = Array.isArray(questions) ? questions : [];
  return list.map((question, index) => {
    let answered = 0;
    let right = 0;
    (attempts || []).forEach((attempt) => {
      const row = Array.isArray(attempt?.summary) ? attempt.summary[index] : null;
      if (!row) return;
      if (row.selectedOption !== null && row.selectedOption !== undefined) answered += 1;
      if (row.isCorrect) right += 1;
    });
    const share = answered ? Math.round((right / answered) * 1000) / 10 : 0;
    return [index + 1, String(question?.question || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), answered, right, share];
  });
}

export function resultFileName(title) {
  const base = String(title || "quiz")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `ilmdesk-${base || "quiz"}-results.xlsx`;
}

const GRADES = [
  { min: 90, grade: "A+", label: "Outstanding", note: "A top-tier performance. You have this topic mastered." },
  { min: 80, grade: "A", label: "Excellent", note: "Strong command of the material. A little polish and you are at the top." },
  { min: 70, grade: "B", label: "Very good", note: "Solid understanding. Review the questions you missed to move up a grade." },
  { min: 60, grade: "C", label: "Good", note: "You know the basics. Go over the explanations and try the topic again." },
  { min: 50, grade: "D", label: "Satisfactory", note: "You passed. Spend time on the lessons behind the questions you missed." },
  { min: 0, grade: "F", label: "Needs improvement", note: "Revisit the lessons, read every explanation below, and try again." },
];

export function gradeFor(percentage) {
  const value = Number(percentage) || 0;
  return GRADES.find((band) => value >= band.min) || GRADES[GRADES.length - 1];
}
