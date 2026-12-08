import * as XLSX from "xlsx";
import { RESULT_COLUMNS, questionTable, resultStats, resultTable } from "./quizResults.js";

/**
 * Leaderboard workbook for one quiz.
 * Sheet 1 lists students from the top score down. Sheet 2 shows how each question went.
 */
export function resultsWorkbook({ title, kind, window: when, questions, ranked, attempts, people }) {
  const stats = resultStats(ranked);
  const book = XLSX.utils.book_new();
  const header = [
    [`Ilmdesk · ${title || "Quiz"} · Results`],
    [kind || "Quiz", when || ""],
    [
      `Students: ${stats.students}`,
      `Average: ${stats.average}%`,
      `Highest: ${stats.highest}%`,
      `Lowest: ${stats.lowest}%`,
      `Scored 50% or more: ${stats.passed}`,
    ],
    [],
    RESULT_COLUMNS,
  ];
  const board = XLSX.utils.aoa_to_sheet([...header, ...resultTable(ranked, people)]);
  board["!cols"] = [6, 26, 30, 16, 14, 10, 10, 9, 10, 13, 13, 9, 11, 20].map((wch) => ({ wch }));
  board["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }];
  board["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 4, c: 0 }, e: { r: 4 + Math.max(ranked.length, 1), c: RESULT_COLUMNS.length - 1 } }) };
  XLSX.utils.book_append_sheet(book, board, "Leaderboard");

  const perQuestion = XLSX.utils.aoa_to_sheet([
    ["Question", "Text", "Answered", "Correct", "Correct %"],
    ...questionTable(questions, attempts),
  ]);
  perQuestion["!cols"] = [10, 70, 10, 10, 11].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(book, perQuestion, "Questions");

  return XLSX.write(book, { bookType: "xlsx", type: "array" });
}
