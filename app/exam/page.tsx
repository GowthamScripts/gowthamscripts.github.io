import type { Metadata } from "next";
import { AnswerSheet } from "@/components/exam/answer-sheet";

// Temporary exam feature: not in the nav, sitemap or search, and kept out of search engines.
export const metadata: Metadata = {
  title: "Exam",
  robots: { index: false, follow: false },
  alternates: { canonical: "/exam" },
};

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="sr-only">Exam answer sheet</h1>
      <AnswerSheet />
    </div>
  );
}
