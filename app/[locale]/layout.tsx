import "../globals.css";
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
      <body>{children}</body>
    </html>
  );
}
