/** @type {import('next').NextConfig} */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "apptraitsolutions.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Keep old links (shared quiz URLs, bookmarks) working after the restructure
  async redirects() {
    return [
      { source: "/quizzes", destination: "/explore", permanent: true },
      { source: "/quiz/create", destination: "/assessments/new", permanent: true },
      { source: "/quiz/edit/:id", destination: "/assessments/:id/edit", permanent: true },
      { source: "/quiz/:id/leaderboard", destination: "/take/:id/leaderboard", permanent: true },
      { source: "/quiz/:id", destination: "/take/:id", permanent: true },
      { source: "/profile", destination: "/account", permanent: true },
    ];
  },
};

export default nextConfig;
