import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { formatDuration, normalizeAttempt, rankAttempts, resultStats, resultTable } from "./quizResults.js";
import { resultsWorkbook } from "./resultsWorkbook.js";

const attempts = [
  { id: "a", studentId: "s1", studentName: "Ali", attempted: 8, correct: 6, incorrect: 4, percentage: "60.00", timeTakenSeconds: 300, submittedAt: "2026-11-01T10:10:00Z" },
  { id: "b", studentId: "s2", studentName: "Sara", attempted: 10, correct: 9, incorrect: 1, percentage: "90.00", timeTakenSeconds: 500, submittedAt: "2026-11-01T10:12:00Z" },
  { id: "c", studentId: "s3", studentName: "Omar", attempted: 10, correct: 6, incorrect: 4, percentage: "60.00", timeTakenSeconds: 240, submittedAt: "2026-11-01T10:09:00Z" },
  { id: "d", studentId: "s4", studentName: "Hina", attempted: 9, correct: 6, incorrect: 4, percentage: "60.00", timeTakenSeconds: 300, submittedAt: "2026-11-01T10:20:00Z" },
  // A second attempt from Ali does not replace the first one.
  { id: "e", studentId: "s1", studentName: "Ali", attempted: 10, correct: 10, incorrect: 0, percentage: "100.00", timeTakenSeconds: 100, submittedAt: "2026-11-01T11:00:00Z" },
  // An older attempt with no timing still ranks, below equal marks that were timed.
  { id: "f", studentId: "s5", studentName: "Zain", attempted: 10, correct: 6, incorrect: 4, percentage: "60.00" },
];

const ranked = rankAttempts(attempts, 10);
assert.deepEqual(ranked.map((row) => row.studentName), ["Sara", "Omar", "Ali", "Hina", "Zain"]);
assert.deepEqual(ranked.map((row) => row.rank), [1, 2, 3, 3, 5]);
assert.equal(ranked.find((row) => row.studentId === "s1").id, "a");

const ali = normalizeAttempt(attempts[0], 10);
assert.equal(ali.total, 10);
assert.equal(ali.incorrect, 4);
assert.equal(ali.wrongAnswers, 2);
assert.equal(ali.skipped, 2);
assert.equal(ali.percentage, 60);

assert.equal(formatDuration(65), "1m 05s");
assert.equal(formatDuration(42), "42s");
assert.equal(formatDuration(undefined), "");

const stats = resultStats(ranked);
assert.equal(stats.students, 5);
assert.equal(stats.highest, 90);
assert.equal(stats.passed, 5);

const table = resultTable(ranked, { s2: { name: "Sara Khan", email: "sara@example.com", phone: "+923001234567", city: "Lahore" } });
assert.equal(table[0][1], "Sara Khan");
assert.equal(table[0][2], "sara@example.com");
assert.equal(table[0][11], 90);

const bytes = resultsWorkbook({ title: "Chemistry final", kind: "Competition", questions: [{ question: "Q1" }], ranked, attempts, people: {} });
const book = XLSX.read(bytes, { type: "array" });
assert.deepEqual(book.SheetNames, ["Leaderboard", "Questions"]);
const rows = XLSX.utils.sheet_to_json(book.Sheets.Leaderboard, { header: 1 });
assert.equal(rows[4][0], "Rank");
assert.equal(rows[5][1], "Sara");

console.log("quiz results ok");
