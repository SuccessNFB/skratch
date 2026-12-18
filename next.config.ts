import path from "node:path";
import type { NextConfig } from "next";
import pkg from "./package.json";

// Cloudflare Workers cap the bundle size and startup CPU; googleapis alone is
// ~206 MB and the read-only demo never calls it. Only the Cloudflare build
// swaps in stubs for integrations the demo cannot use.
const cloudflareBuild = process.env.ICKEY_CLOUDFLARE_BUILD === "1";
const cloudflareAliases: Record<string, string> = {
  postgres: "./node_modules/postgres/cf/src/index.js",
  googleapis: "./src/lib/cloudflare/googleapis-stub.ts",
  "unipile-node-sdk": "./src/lib/cloudflare/unipile-stub.ts",
  "@langfuse/client": "./src/lib/cloudflare/langfuse-stub.ts",
  "@langfuse/otel": "./src/lib/cloudflare/langfuse-stub.ts",
  "@langfuse/tracing": "./src/lib/cloudflare/langfuse-stub.ts",
  "@opentelemetry/context-async-hooks": "./src/lib/cloudflare/otel-stub.ts",
  "@opentelemetry/sdk-trace-base": "./src/lib/cloudflare/otel-stub.ts",
  openai: "./src/lib/cloudflare/openai-stub.ts",
  "@anthropic-ai/sdk": "./src/lib/cloudflare/anthropic-stub.ts",
  "@aws-sdk/client-s3": "./src/lib/cloudflare/aws-s3-stub.ts",
  "@aws-sdk/s3-request-presigner": "./src/lib/cloudflare/aws-s3-stub.ts",
  xlsx: "./src/lib/cloudflare/xlsx-stub.ts",
  "xlsx/dist/cpexcel.full.mjs": "./src/lib/cloudflare/empty-stub.ts",
  axios: "./src/lib/cloudflare/axios-stub.ts",
  "@modelcontextprotocol/server": "./src/lib/cloudflare/mcp-stub.ts",
  "@better-auth/mcp": "./src/lib/cloudflare/better-auth-mcp-stub.ts",
  "@better-auth/cimd": "./src/lib/cloudflare/better-auth-cimd-stub.ts",
  "@better-auth/cimd/node": "./src/lib/cloudflare/better-auth-cimd-stub.ts",
  "@better-auth/oauth-provider": "./src/lib/cloudflare/better-auth-oauth-stub.ts",
  "@better-auth/oauth-provider/client": "./src/lib/cloudflare/better-auth-oauth-stub.ts",
  "@icekey/background": "./src/lib/cloudflare/background-stub.ts",
  "@icekey/grid-worker": "./src/lib/cloudflare/grid-worker-stub.ts",
  "@icekey/backup-runner": "./src/lib/cloudflare/backup-runner-stub.ts",
};

const nextConfig: NextConfig = {
  poweredByHeader: false,

  // Next 16 refuses a webpack config without a turbopack key; an empty object
  // keeps the default Turbopack build for the Node/Docker/Mac deployments.
  turbopack: cloudflareBuild ? { resolveAlias: cloudflareAliases } : {},

  webpack: (config) => {
    if (cloudflareBuild) {
      config.resolve.alias = {
        ...config.resolve.alias,
        ...Object.fromEntries(
          Object.entries(cloudflareAliases).map(([name, file]) => [name, path.resolve(process.cwd(), file)]),
        ),
      };
    }
    return config;
  },

  experimental: {
    // Keep visited dynamic pages in the client router cache for 30 seconds:
    // back/forward and tab switches come from memory instead of another
    // server round trip. Server data still refreshes after that window.
    staleTimes: { dynamic: 30 },
    // Import only the icons a route uses instead of the whole Remixicon barrel.
    optimizePackageImports: ["@remixicon/react"],
  },

  // Local previews sometimes open http://127.0.0.1:3000 instead of localhost.
  // Next 16 blocks dev resources (HMR, client chunks) from other origins, so
  // without this the page renders but never hydrates: no animations, no menu,
  // blank scroll-reveal sections. localhost stays allowed by default.
  allowedDevOrigins: ["127.0.0.1"],

  // The public pages use a handful of large product screenshots. AVIF first,
  // WebP as the fallback, and a one-year cache for the optimized variants.
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [70, 72, 75, 82],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    minimumCacheTTL: 31536000,
  },

  // Vercel's build machine runs out of memory on this app's type check
  // (SIGKILL after the compile). `bun run typecheck` covers it in CI and
  // locally; the build there only has to produce the output.
  typescript: { ignoreBuildErrors: process.env.VERCEL === "1" },
  // Vercel builds and runs the app itself; the standalone bundle is only
  // for the Docker and Mac deployments.
  output: process.env.VERCEL ? undefined : "standalone",

  // A second dev server beside the usual one (e.g. the demo, DEMO_MODE=true,
  // on its own database) needs its own build directory: two `next dev` in one
  // folder otherwise fight over .next's lock.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  // package.json's version, inlined into client code for the Help menu's bug-report link.
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },

  // The formula sandbox reads these library sources off disk at runtime and
  // evaluates them inside the QuickJS isolate (src/lib/grid/runners/sandbox.ts).
  // A readFileSync path is invisible to Next's module tracer, so without this
  // they are missing from the standalone output and every formula fails with
  // "_ is not defined" in production but works in dev.
  outputFileTracingIncludes: {
    "/api/grid/**": [
      "./node_modules/lodash/lodash.min.js",
      "./node_modules/moment/min/moment.min.js",
      "./node_modules/@formulajs/formulajs/lib/browser/formula.min.js",
    ],
    // The Call Recorder zip, built by `bun run build` and read off disk by the download route.
    "/downloads/call-recorder": ["./extensions/whatsapp-recorder/release/agentsdr-call-recorder.zip"],
  },

  async redirects() {
    // The enrichment grid moved from /grid to /tables, to match what the
    // sidebar has always called it. Existing bookmarks and already-open tabs
    // still point at the old path. Deliberately NOT permanent: a 308 is
    // cached by the browser indefinitely, which would be painful to undo,
    // and there is no SEO to preserve on an authenticated internal tool.
    // Query strings (?folder=, ?table=) are carried over automatically.
    return [
      // One canonical address for the sales site. The Vercel host is the
      // project's old name; www is the usual duplicate of the apex.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.icekey.shop" }],
        destination: "https://icekey.shop/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "skratch-demo.vercel.app" }],
        destination: "https://icekey.shop/:path*",
        permanent: false,
      },

      { source: "/grid", destination: "/tables", permanent: false },
      { source: "/grid/:path*", destination: "/tables/:path*", permanent: false },

      // Settings screens moved into the settings box (src/app/settings). The
      // LinkedIn one matters beyond bookmarks: a Unipile hosted-auth flow
      // started before the move returns to /linkedin/accounts?unipile=…, and
      // the query string is carried over to the page that handles it.
      { source: "/crm/settings", destination: "/settings/lead-categories", permanent: false },
      { source: "/crm/knowledge", destination: "/settings/knowledge", permanent: false },
      { source: "/outreach/mailboxes", destination: "/settings/email-accounts", permanent: false },
      { source: "/linkedin/accounts", destination: "/settings/linkedin-accounts", permanent: false },
      { source: "/calling/accounts", destination: "/settings/whatsapp-accounts", permanent: false },
      // Integrations moved into each channel's own Connection page.
      { source: "/settings/integrations", destination: "/settings/email-connection", permanent: false },

      // People and Companies are the two tabs of Leads.
      { source: "/people", destination: "/leads", permanent: false },
      { source: "/companies", destination: "/leads?tab=companies", permanent: false },
    ];
  },
};

export default nextConfig;
