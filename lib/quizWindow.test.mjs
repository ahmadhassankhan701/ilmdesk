import assert from "node:assert/strict";
import { quizAccess, toDateTimeLocal } from "./quizWindow.js";

const start = new Date("2026-11-01T10:00:00").getTime();
const end = new Date("2026-11-01T12:00:00").getTime();
const quiz = { startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() };

assert.equal(quizAccess(quiz, start - 1000).phase, "upcoming");
assert.equal(quizAccess(quiz, start).open, true);
assert.equal(quizAccess(quiz, end - 1).phase, "open");
assert.equal(quizAccess(quiz, end).phase, "closed");
assert.equal(quizAccess({ locked: 0 }).open, true);
assert.equal(quizAccess({ locked: 1 }).open, false);
assert.equal(quizAccess({ startsAt: quiz.startsAt, endsAt: quiz.startsAt }).open, false);
assert.match(toDateTimeLocal(quiz.startsAt), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

console.log("quiz window ok");
