const build = (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7);
export default {
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: { cpus: 2 },
  env: { NEXT_PUBLIC_REVIEW_BUILD: build },
  async headers() {
    // Private publisher review: never indexed.
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }];
  },
  async redirects() {
    return [
      { source: "/", has: [{ type: "cookie", key: "language", value: "en" }], destination: "/en", permanent: false },
      { source: "/", destination: "/ar", permanent: false },
    ];
  },
};
