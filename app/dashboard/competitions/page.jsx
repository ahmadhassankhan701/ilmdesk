"use client";

import { useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { toast } from "react-toastify";
import SideBar from "@/components/SideBar";
import PageTitle from "@/components/Dashboard/PageTitle";
import { QuizBlock } from "@/components/Dashboard/LessonComposer";
import { deleteQuiz, newBlock, saveQuiz } from "@/lib/curriculum";
import { emptyQuestion } from "@/lib/curriculumFormat";
import { listCompetitions } from "@/lib/competitions";
import { formatQuizWhen, quizAccess } from "@/lib/quizWindow";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

const ink = "#0A192F";
const muted = "#5C6B7A";
const primary = "#0D9AAC";

function blockFromQuiz(quiz) {
  return {
    id: quiz.id,
    type: "quiz",
    quizId: quiz.id,
    quizTitle: quiz.quizTitle || "",
    quizNumber: quiz.quizNumber || "",
    mode: quiz.mode || "online",
    difficulty: quiz.difficulty || "beginner",
    duration: String(quiz.duration || ""),
    startsAt: quiz.startsAt || "",
    endsAt: quiz.endsAt || "",
    questions: quiz.questions?.length ? quiz.questions : [emptyQuestion()],
  };
}

export default function CompetitionsDesk() {
  const { state, ready } = useAuth();
  const router = useRouter();
  const [quizzes, setQuizzes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    if (!state.user) {
      router.replace("/auth");
      return;
    }
    if (state.user.role !== "owner") {
      router.replace("/dashboard");
      return;
    }
    let ignore = false;
    (async () => {
      try {
        const rows = await listCompetitions();
        if (!ignore) setQuizzes(rows);
      } catch (error) {
        console.error(error);
        toast.error("Could not load competitions.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [ready, state.user, router]);

  const save = async () => {
    if (!editing) return;
    try {
      setSaving(true);
      const id = await saveQuiz("course", "", { ...editing, id: editing.quizId, competition: true }, "");
      const next = { ...editing, id, quizId: id };
      setQuizzes((current) => {
        const without = current.filter((item) => item.id !== id);
        return [{ ...next, startsAt: editing.startsAt, endsAt: editing.endsAt, quizTitle: editing.quizTitle }, ...without];
      });
      setEditing(null);
      const rows = await listCompetitions();
      setQuizzes(rows);
      toast.success("Competition saved.");
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Could not save this competition.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (quiz) => {
    if (!window.confirm(`Delete ${quiz.quizTitle || "this competition"}?`)) return;
    try {
      await deleteQuiz("course", quiz.id);
      setQuizzes((current) => current.filter((item) => item.id !== quiz.id));
      if (editing?.quizId === quiz.id) setEditing(null);
      toast.success("Competition deleted.");
    } catch (error) {
      console.error(error);
      toast.error("Could not delete this competition.");
    }
  };

  return (
    <SideBar>
      <PageTitle
        eyebrow="Competitions"
        title="Quiz competitions"
        body="A competition is a timed quiz. It stays locked until the opening time, unlocks for the window you set, then locks again when it closes. Open Results for the leaderboard and Excel download."
      />
      {editing ? (
        <Box sx={{ bgcolor: "#fff", borderRadius: "22px", borderTop: "3px solid #0D9AAC", p: { xs: 2, md: 3 } }}>
          <Button type="button" onClick={() => setEditing(null)} sx={{ textTransform: "none", fontWeight: 700, color: ink, mb: 2 }}>
            Competitions
          </Button>
          <QuizBlock block={editing} scheduled onChange={(patch) => setEditing({ ...editing, ...patch })} />
          <Button
            type="button"
            disabled={saving}
            onClick={save}
            sx={{ mt: 2, textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.5, bgcolor: primary, color: "#fff", boxShadow: "none" }}
          >
            {saving ? "Saving…" : "Save competition"}
          </Button>
        </Box>
      ) : (
        <Box>
          <Button
            type="button"
            onClick={() => setEditing(newBlock("quiz"))}
            sx={{ mb: 2, textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.2, bgcolor: primary, color: "#fff", boxShadow: "none" }}
          >
            New competition
          </Button>
          {loading ? (
            <Typography sx={{ color: muted }}>Loading…</Typography>
          ) : quizzes.length === 0 ? (
            <Box sx={{ bgcolor: "#fff", border: "1px dashed #C9D3D9", borderRadius: "16px", p: 3 }}>
              <Typography sx={{ color: muted }}>No competitions yet.</Typography>
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {quizzes.map((quiz) => {
                const access = quizAccess(quiz);
                const status = access.phase === "open" ? `Open until ${formatQuizWhen(access.end)}` : access.phase === "upcoming" ? `Opens ${formatQuizWhen(access.start)}` : "Closed";
                return (
                  <Box key={quiz.id} sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, alignItems: { xs: "stretch", sm: "center" }, flexDirection: { xs: "column", sm: "row" }, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "16px", px: 1.75, py: 1.5 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700, color: ink }}>{quiz.quizTitle || "Competition"}</Typography>
                      <Typography sx={{ color: muted, fontSize: 13, mt: 0.35 }}>{status}</Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button type="button" onClick={() => router.push(`/dashboard/results?quiz=${quiz.id}`)} sx={{ textTransform: "none", fontWeight: 700, color: primary }}>
                        Results
                      </Button>
                      <Button type="button" onClick={() => setEditing(blockFromQuiz(quiz))} sx={{ textTransform: "none", fontWeight: 700, color: ink }}>
                        Edit
                      </Button>
                      <Button type="button" onClick={() => remove(quiz)} sx={{ textTransform: "none", fontWeight: 700, color: "#FF6B6B" }}>
                        Delete
                      </Button>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
      )}
    </SideBar>
  );
}
