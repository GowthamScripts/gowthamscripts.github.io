import type { Metadata } from "next";
import { LiveBoard } from "@/components/exam/live-board";
import { getProfile } from "@/lib/content";

// Temporary exam feature: not in the nav, sitemap or search, and kept out of search engines.
// The tab shows only the name, so nothing in it says "exam".
export const metadata: Metadata = {
  title: { absolute: getProfile().name },
  robots: { index: false, follow: false },
  alternates: { canonical: "/exam/live" },
};

export default function Page() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="text-2xl font-semibold tracking-tight">Exam live</h1>
      <div className="mt-6">
        <LiveBoard />
      </div>
    </div>
  );
}
