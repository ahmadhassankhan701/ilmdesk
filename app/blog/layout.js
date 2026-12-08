import { absoluteUrl } from "@/lib/site";

export const metadata = {
  title: "Blog · Study guides, exam tips and MDCAT advice | Ilmdesk",
  description:
    "Study plans, revision techniques, and exam advice for Matric, Intermediate, O/A Level and MDCAT students, from the teachers at Ilmdesk.",
  alternates: { canonical: absoluteUrl("/blog") },
  openGraph: {
    type: "website",
    siteName: "Ilmdesk",
    title: "Ilmdesk blog",
    description: "Study plans, revision techniques, and exam advice from the teachers at Ilmdesk.",
    url: absoluteUrl("/blog"),
  },
};

export default function BlogLayout({ children }) {
  return children;
}
