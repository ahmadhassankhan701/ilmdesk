import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/firebase";

export async function listCompetitions() {
  const snapshot = await getDocs(query(collection(db, "CourseQuizzes"), where("competition", "==", true)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(a.startsAt || "").localeCompare(String(b.startsAt || "")));
}
