import "../globals.css";
import { introBootstrap } from "../intro";
import OpeningCover from "../OpeningCover";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const en = (await params).locale === "en";
  return (
    <html suppressHydrationWarning lang={en ? "en" : "ar"} dir={en ? "ltr" : "rtl"}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
        <OpeningCover />
        {children}
      </body>
    </html>
  );
}
