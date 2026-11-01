export function quizMoment(value) {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

export function toDateTimeLocal(value) {
  const time = quizMoment(value);
  if (!time) return "";
  const date = new Date(time);
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function quizAccess(quiz, now = Date.now()) {
  if (!quiz || Array.isArray(quiz)) return { open: false, phase: "closed", start: 0, end: 0 };
  const start = quizMoment(quiz.startsAt);
  const end = quizMoment(quiz.endsAt);
  if (start || end) {
    if (!start || !end || end <= start) return { open: false, phase: "closed", start, end };
    if (now < start) return { open: false, phase: "upcoming", start, end };
    if (now >= end) return { open: false, phase: "closed", start, end };
    return { open: true, phase: "open", start, end };
  }
  const locked = Boolean(quiz.locked);
  return { open: !locked, phase: locked ? "closed" : "open", start: 0, end: 0 };
}

export function formatQuizWhen(value) {
  const time = quizMoment(value);
  if (!time) return "";
  return new Date(time).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
