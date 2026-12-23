import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

if (process.env.APP_ENV === "production") {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  });
}

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

// The E2E server runs beside the development server, so it needs its own build
// directory and the TypeScript settings that match it.
if (process.env.WORKSI_E2E === "1") {
  nextConfig.distDir = ".next-e2e";
  nextConfig.typescript = { tsconfigPath: "tsconfig.e2e.json" };
}

export default nextConfig;
