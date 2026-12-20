"use client";
import { useParams } from "next/navigation";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="notice">
      <button onClick={reset}>
        {useParams()?.locale === "en"
          ? "Unable to load. Retry"
          : "تعذّر التحميل. حاول من جديد"}
      </button>
    </main>
  );
}
