import type { Metadata } from "next";
import { NewsList } from "@/components/creator-news";

export const metadata: Metadata = {
  title: "Creator News · Peerpop",
  description: "Instagram and YouTube updates, creator stories and events for Indian creators.",
};

// MOCKUP ONLY: public page, open to everyone (Google can find it).
export default function NewsPage() {
  return (
    <main className="page">
      <div className="mx-auto w-full max-w-[680px]">
        <NewsList />
      </div>
    </main>
  );
}
