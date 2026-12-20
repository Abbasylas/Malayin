"use client";
import { useParams } from "next/navigation";
export default function Missing() {
  const en = useParams()?.locale === "en";
  return (
    <main className="notice">
      <h1>404</h1>
      <a href={en ? "/en" : "/ar"}>
        {en
          ? "Page missing. Return to the bookstore"
          : "هذه الصفحة غير موجودة. العودة إلى المكتبة"}
      </a>
    </main>
  );
}
