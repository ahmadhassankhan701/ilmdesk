import { collection, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "@/firebase";

// One attempt per student per quiz. The id is fixed so a second submit cannot add another row.
export function attemptDocId(quizId, studentId) {
  return `${quizId}_${studentId}`;
}

export async function findAttempt(quizId, studentId) {
  if (!quizId || !studentId) return null;
  try {
    const fixed = await getDoc(doc(db, "CourseQuizAttempts", attemptDocId(quizId, studentId)));
    if (fixed.exists()) return { id: fixed.id, ...fixed.data() };
  } catch (error) {
    // Rules deployed before the fixed id refuse a read of a missing attempt. The query below still works.
    if (error?.code !== "permission-denied") throw error;
  }
  // Attempts saved before the fixed id used random ids.
  const snapshot = await getDocs(
    query(collection(db, "CourseQuizAttempts"), where("studentId", "==", studentId), where("quizId", "==", quizId))
  );
  if (snapshot.empty) return null;
  const first = snapshot.docs[0];
  return { id: first.id, ...first.data() };
}

export async function saveAttempt(attempt) {
  const id = attemptDocId(attempt.quizId, attempt.studentId);
  await setDoc(doc(db, "CourseQuizAttempts", id), attempt);
  return id;
}

export async function listAttempts(quizId) {
  const snapshot = await getDocs(query(collection(db, "CourseQuizAttempts"), where("quizId", "==", quizId)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

/** Account details for the export. A student whose account cannot be read keeps the name on the attempt. */
export async function loadPeople(ids) {
  const unique = [...new Set((ids || []).filter(Boolean))];
  const people = {};
  await Promise.all(
    unique.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, "Users", id));
        if (!snap.exists()) return;
        const data = snap.data();
        people[id] = { name: data.name || "", email: data.email || "", phone: data.phone || "", city: data.city || "", image: data.image || "" };
      } catch (error) {
        console.error(error);
      }
    })
  );
  return people;
}

/** Every timed quiz a student signs in for: competitions and course quizzes. */
export async function listResultQuizzes() {
  const [quizSnap, courseSnap] = await Promise.all([getDocs(collection(db, "CourseQuizzes")), getDocs(collection(db, "courses"))]);
  const courses = {};
  const modules = {};
  courseSnap.docs.forEach((item) => {
    const data = item.data();
    courses[item.id] = data.title || "Course";
    (data.modules || []).forEach((module) => {
      modules[module.id] = { course: item.id, name: module.name || "" };
      (module.submodules || []).forEach((sub) => {
        modules[sub.id] = { course: item.id, name: sub.name || module.name || "" };
      });
    });
  });
  return quizSnap.docs.map((item) => {
    const data = item.data();
    const place = modules[data.moduleId] || {};
    const courseId = data.courseId || place.course || "";
    return {
      id: item.id,
      ...data,
      competition: Boolean(data.competition),
      courseId,
      courseName: data.competition ? "Competition" : courses[courseId] || "Course",
      moduleName: place.name || "",
    };
  });
}
